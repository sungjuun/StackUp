package stackup.learning;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import stackup.auth.Account;
import tools.jackson.databind.json.JsonMapper;

@Repository
public class LessonStore {
  private final JdbcClient db;
  private final JsonMapper json;
  private final XpLedger xp;

  public LessonStore(JdbcClient db, JsonMapper json, XpLedger xp) {
    this.db = db;
    this.json = json;
    this.xp = xp;
  }

  public record Card(
      long id,
      long lessonId,
      String category,
      String title,
      String summary,
      int minutes,
      String level,
      String kind,
      boolean done,
      List<String> tags) {}

  public record Result(
      long id,
      String title,
      LocalDate day,
      String question,
      String submitted,
      boolean correct,
      String answer,
      String explanation,
      List<String> reasons,
      List<String> options,
      int version,
      int earnedXp) {}

  public record Detail(
      long id,
      LocalDate day,
      String category,
      String title,
      String concept,
      String example,
      String caution,
      String source,
      String kind,
      String question,
      List<String> options,
      List<String> tags,
      Result result) {}

  public record Tag(long id, String name) {}

  private static final String TAG_NAMES =
      "array(select t.name from revision_tags rt join tags t on t.id=rt.tag_id"
          + " where rt.revision_id=r.id order by t.name,t.id) as tags";

  static final String CARD_FIELDS =
      """
      r.id, l.id as lesson_id, c.name, r.body->>'title' as title, r.body->>'summary' as summary,
      (r.body->>'minutes')::int as minutes, r.body->>'level' as level, r.body->>'kind' as kind
      ,
      """
          + TAG_NAMES;

  static Card readCard(ResultSet r) throws SQLException {
    return new Card(
        r.getLong("id"),
        r.getLong("lesson_id"),
        r.getString("name"),
        r.getString("title"),
        r.getString("summary"),
        r.getInt("minutes"),
        r.getString("level"),
        r.getString("kind"),
        r.getBoolean("done"),
        readTags(r));
  }

  private static List<String> readTags(ResultSet row) throws SQLException {
    var array = row.getArray("tags");
    try {
      return List.of((String[]) array.getArray());
    } finally {
      array.free();
    }
  }

  private static final String PUBLIC =
      " from revisions r join lessons l on l.id=r.lesson_id join categories c on c.id=l.category_id"
          + " where r.status='PUBLISHED' and c.active ";

  public List<String> categories() {
    return db.sql("select distinct c.name" + PUBLIC + "order by c.name").query(String.class).list();
  }

  public List<Tag> tags() {
    return db.sql(
            """
            select t.id,t.name from tags t where exists(
              select 1 from revision_tags rt join revisions r on r.id=rt.revision_id
              join lessons l on l.id=r.lesson_id join categories c on c.id=l.category_id
              where rt.tag_id=t.id and r.status='PUBLISHED' and c.active)
            order by t.name,t.id
            """)
        .query(Tag.class)
        .list();
  }

  public List<Card> catalog(
      Long user, LocalDate day, long after, String category, List<Long> ids, Long tag) {
    String filter = " and l.id>?";
    var args = new ArrayList<Object>();
    args.add(user);
    args.add(day);
    args.add(after);
    if (category != null) {
      filter += " and c.name=?";
      args.add(category);
    }
    if (ids != null) {
      if (ids.isEmpty() || ids.size() > 3) throw new IllegalArgumentException();
      filter += " and r.id in (" + String.join(",", Collections.nCopies(ids.size(), "?")) + ")";
      args.addAll(ids);
    }
    if (tag != null) {
      filter +=
          " and exists(select 1 from revision_tags rt where rt.revision_id=r.id and rt.tag_id=?)";
      args.add(tag);
    }
    return db.sql(
            "select "
                + CARD_FIELDS
                + """
                , exists(select 1 from attempts t where t.user_id=? and t.day=? and t.revision_id=r.id) as done
                """
                + PUBLIC
                + filter
                + " order by l.id limit 25")
        .params(args)
        .query((r, i) -> readCard(r))
        .list();
  }

  public Detail detail(long user, long id, LocalDate day) {
    var prior =
        results(user, "and t.revision_id=? and t.day=?", id, day).stream().findFirst().orElse(null);
    return db.sql("select c.name,r.body," + TAG_NAMES + PUBLIC + "and r.id=?")
        .param(id)
        .query(
            (r, i) -> {
              Content b = json.readValue(r.getString(2), Content.class);
              return new Detail(
                  id,
                  day,
                  r.getString(1),
                  b.title(),
                  b.concept(),
                  b.example(),
                  b.caution(),
                  b.source(),
                  b.kind(),
                  b.question(),
                  b.options(),
                  readTags(r),
                  prior);
            })
        .optional()
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  public List<Result> history(Account a, long before, int limit) {
    return results(a.id, "and t.id<? order by t.id desc limit ?", before, limit);
  }

  private List<Result> results(long user, String filter, Object... args) {
    return db.sql(
            """
            select t.id,r.body,t.day,t.answer,t.correct,r.version,coalesce(x.xp,0)
            from attempts t join revisions r on r.id=t.revision_id
            left join learning_xp x on x.attempt_id=t.id where t.user_id=?
            """
                + filter)
        .param(user)
        .params(args)
        .query(
            (r, i) -> {
              Content b = json.readValue(r.getString(2), Content.class);
              return new Result(
                  r.getLong(1),
                  b.title(),
                  r.getObject(3, LocalDate.class),
                  b.question(),
                  r.getString(4),
                  r.getBoolean(5),
                  b.answer(),
                  b.explanation(),
                  b.reasons(),
                  b.options(),
                  r.getInt(6),
                  r.getInt(7));
            })
        .list();
  }

  public Result submit(long user, long id, LocalDate day, String answer) {
    // Lock visibility until the attempt commits.
    String body =
        db.sql("select r.body" + PUBLIC + "and r.id=? for share of r,c")
            .param(id)
            .query(String.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    Content b = json.readValue(body, Content.class);
    var inserted =
        db.sql(
                "insert into attempts(user_id,revision_id,day,answer,correct) values(?,?,?,?,?) on"
                    + " conflict(user_id,day,revision_id) do nothing returning id")
            .params(user, id, day, answer, b.grade(answer))
            .query(Long.class)
            .optional();
    inserted.ifPresent(xp::record);
    return results(user, "and t.revision_id=? and t.day=?", id, day).getFirst();
  }

  public void report(long user, long id, String reason) {
    if (reason.isBlank() || reason.indexOf(0) >= 0) throw new IllegalArgumentException();
    var visible =
        db.sql("select r.id" + PUBLIC + "and r.id=? for share of r,c")
            .param(id)
            .query(Long.class)
            .optional();
    if (visible.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    int added =
        db.sql(
                """
                insert into content_reports(revision_id,reporter_id,reason) values(?,?,?)
                on conflict(reporter_id,revision_id) do nothing
                """)
            .params(id, user, reason)
            .update();
    if (added == 0) throw new ResponseStatusException(HttpStatus.CONFLICT);
  }
}
