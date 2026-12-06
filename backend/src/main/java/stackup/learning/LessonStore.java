package stackup.learning;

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

  public LessonStore(JdbcClient db, JsonMapper json) {
    this.db = db;
    this.json = json;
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
      boolean done) {}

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
      int version) {}

  public record Detail(
      long id,
      String category,
      String title,
      String concept,
      String example,
      String caution,
      String source,
      String kind,
      String question,
      List<String> options,
      Result result) {}

  private static final String PUBLIC =
      " from revisions r join lessons l on l.id=r.lesson_id join categories c on c.id=l.category_id"
          + " where r.status='PUBLISHED' and c.active ";

  public List<String> categories() {
    return db.sql("select distinct c.name" + PUBLIC + "order by c.name").query(String.class).list();
  }

  public List<Long> publishedIds() {
    return db.sql("select r.id" + PUBLIC + "order by l.id").query(Long.class).list();
  }

  public List<Card> catalog(Account a, long after, String category, List<Long> ids) {
    String filter = " and l.id>?";
    var args = new ArrayList<Object>();
    args.add(a == null ? 0L : a.id);
    args.add(a == null ? LocalDate.EPOCH : a.today());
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
    return db.sql(
            """
            select r.id,c.name,r.body->>'title',r.body->>'summary',(r.body->>'minutes')::int,r.body->>'level',r.body->>'kind',
            exists(select 1 from attempts t where t.user_id=? and t.day=? and t.revision_id=r.id),l.id
            """
                + PUBLIC
                + filter
                + " order by l.id limit 25")
        .params(args)
        .query(
            (r, i) ->
                new Card(
                    r.getLong(1),
                    r.getLong(9),
                    r.getString(2),
                    r.getString(3),
                    r.getString(4),
                    r.getInt(5),
                    r.getString(6),
                    r.getString(7),
                    r.getBoolean(8)))
        .list();
  }

  public Detail detail(Account a, long id) {
    var prior =
        results(a.id, "and t.revision_id=? and t.day=?", id, a.today()).stream()
            .findFirst()
            .orElse(null);
    return db.sql("select c.name,r.body" + PUBLIC + "and r.id=?")
        .param(id)
        .query(
            (r, i) -> {
              Content b = json.readValue(r.getString(2), Content.class);
              return new Detail(
                  id,
                  r.getString(1),
                  b.title(),
                  b.concept(),
                  b.example(),
                  b.caution(),
                  b.source(),
                  b.kind(),
                  b.question(),
                  b.options(),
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
            "select t.id,r.body,t.day,t.answer,t.correct,r.version from attempts t join revisions r"
                + " on r.id=t.revision_id where t.user_id=? "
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
                  r.getInt(6));
            })
        .list();
  }

  public Result submit(Account a, long id, String answer) {
    LocalDate day = a.today();
    // Lock visibility until the attempt commits.
    String body =
        db.sql("select r.body" + PUBLIC + "and r.id=? for share of r,c")
            .param(id)
            .query(String.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    Content b = json.readValue(body, Content.class);
    db.sql(
            "insert into attempts(user_id,revision_id,day,answer,correct) values(?,?,?,?,?) on"
                + " conflict(user_id,day,revision_id) do nothing")
        .params(a.id, id, day, answer, b.grade(answer))
        .update();
    return results(a.id, "and t.revision_id=? and t.day=?", id, day).getFirst();
  }
}
