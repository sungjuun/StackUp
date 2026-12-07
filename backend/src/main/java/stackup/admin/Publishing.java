package stackup.admin;

import java.sql.Array;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import stackup.learning.Content;
import tools.jackson.databind.json.JsonMapper;

@Service
public class Publishing {
  private final JdbcClient db;
  private final JsonMapper json;

  public Publishing(JdbcClient db, JsonMapper json) {
    this.db = db;
    this.json = json;
  }

  public record Revision(
      long id,
      long lessonId,
      long categoryId,
      int version,
      String status,
      Content body,
      List<Long> tagIds,
      Long reviewerId,
      OffsetDateTime reviewedAt) {}

  List<AdminApi.Category> categories() {
    return db.sql("select id,name,active from categories order by id")
        .query(AdminApi.Category.class)
        .list();
  }

  List<AdminApi.Tag> tags() {
    return db.sql("select id,name from tags order by name,id").query(AdminApi.Tag.class).list();
  }

  List<Revision> revisions(long before) {
    return db.sql(
            """
            select r.id,l.id,l.category_id,r.version,r.status,r.body,
                   array(select rt.tag_id from revision_tags rt where rt.revision_id=r.id order by rt.tag_id),
                   v.reviewer_id,v.reviewed_at
            from revisions r join lessons l on l.id=r.lesson_id
            left join revision_reviews v on v.revision_id=r.id
            where r.id < ? order by r.id desc limit 21
            """)
        .param(before)
        .query(
            (r, i) ->
                new Revision(
                    r.getLong(1),
                    r.getLong(2),
                    r.getLong(3),
                    r.getInt(4),
                    r.getString(5),
                    json.readValue(r.getString(6), Content.class),
                    readTagIds(r.getArray(7)),
                    r.getObject(8, Long.class),
                    r.getObject(9, OffsetDateTime.class)))
        .list();
  }

  private static List<Long> readTagIds(Array array) throws SQLException {
    try {
      return List.of((Long[]) array.getArray());
    } finally {
      array.free();
    }
  }

  // Serialize role revocation against writes already in flight.
  void requireEditor(long actor) {
    if (db.sql("select id from users where id=? and role='ADMIN' for share")
        .param(actor)
        .query(Long.class)
        .optional()
        .isEmpty()) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
  }

  void audit(long actor, String action, long target) {
    db.sql("insert into audit_log(actor,action,target) values(?,?,?)")
        .params(actor, action, target)
        .update();
  }

  private static ResponseStatusException missing() {
    return new ResponseStatusException(HttpStatus.NOT_FOUND);
  }

  @Transactional
  public long category(long actor, AdminApi.Category c) {
    requireEditor(actor);
    long id =
        (c.id() == null
                ? db.sql("insert into categories(name,active) values(?,?) returning id")
                    .params(c.name().strip(), c.active())
                : db.sql("update categories set name=?,active=? where id=? returning id")
                    .params(c.name().strip(), c.active(), c.id()))
            .query(Long.class)
            .optional()
            .orElseThrow(Publishing::missing);
    audit(actor, "CATEGORY", id);
    return id;
  }

  @Transactional
  public long tag(long actor, AdminApi.Tag tag) {
    requireEditor(actor);
    String name = tag.name().strip();
    if (name.codePoints().anyMatch(Character::isISOControl)) throw new IllegalArgumentException();
    long id =
        (tag.id() == null
                ? db.sql("insert into tags(name) values(?) returning id").param(name)
                : db.sql("update tags set name=? where id=? returning id").params(name, tag.id()))
            .query(Long.class)
            .optional()
            .orElseThrow(Publishing::missing);
    audit(actor, "TAG", id);
    return id;
  }

  @Transactional
  public long create(long actor, AdminApi.Draft d) {
    requireEditor(actor);
    lockCategories(List.of(d.categoryId()));
    return createDraft(actor, d);
  }

  void lockCategories(Collection<Long> categoryIds) {
    if (categoryIds.isEmpty()) return;
    db.sql("select id from categories where id in (:ids) order by id for no key update")
        .param("ids", categoryIds)
        .query(Long.class)
        .list();
  }

  long createDraft(long actor, AdminApi.Draft d) {
    d.body().check();
    long lesson =
        d.lessonId() == null
            ? db.sql(
                    "insert into lessons(category_id) select id from categories where id=?"
                        + " returning id")
                .param(d.categoryId())
                .query(Long.class)
                .optional()
                .orElseThrow(Publishing::missing)
            : db.sql("select id from lessons where id=? and category_id=? for update")
                .params(d.lessonId(), d.categoryId())
                .query(Long.class)
                .optional()
                .orElseThrow(Publishing::missing);
    long id =
        db.sql(
                "insert into revisions(lesson_id,version,status,body) select"
                    + " ?,coalesce(max(version),0)+1,'DRAFT',cast(? as jsonb) from revisions where"
                    + " lesson_id=? returning id")
            .params(lesson, json.writeValueAsString(d.body()), lesson)
            .query(Long.class)
            .single();
    if (d.tagIds() != null) {
      for (long tag : new LinkedHashSet<>(d.tagIds())) {
        int inserted =
            db.sql("insert into revision_tags select ?,id from tags where id=?")
                .params(id, tag)
                .update();
        if (inserted != 1) throw missing();
      }
    } else if (d.lessonId() != null) {
      db.sql(
              """
              insert into revision_tags select ?,tag_id from revision_tags where revision_id=(
                select id from revisions where lesson_id=? and id<>? order by version desc limit 1)
              """)
          .params(id, lesson, id)
          .update();
    }
    audit(actor, "DRAFT", id);
    return id;
  }

  private long lockLesson(long id) {
    return db.sql(
            "select l.id from lessons l join revisions r on r.lesson_id=l.id where r.id=? for"
                + " update of l")
        .param(id)
        .query(Long.class)
        .optional()
        .orElseThrow(Publishing::missing);
  }

  @Transactional
  public void review(long actor, long id) {
    requireEditor(actor);
    lockLesson(id);
    if (!revisionStatus(id).equals("IN_REVIEW"))
      throw new ResponseStatusException(HttpStatus.CONFLICT);
    recordReview(actor, id);
  }

  private String revisionStatus(long id) {
    return db.sql("select status from revisions where id=?").param(id).query(String.class).single();
  }

  private void recordReview(long actor, long id) {
    int added =
        db.sql(
                "insert into revision_reviews(revision_id,reviewer_id) values(?,?) on conflict do"
                    + " nothing")
            .params(id, actor)
            .update();
    if (added == 1) audit(actor, "REVIEWED", id);
  }

  @Transactional
  public void move(long actor, long id, String next) {
    requireEditor(actor);
    long lesson = lockLesson(id);
    String old = revisionStatus(id);
    if (!(next.equals("ARCHIVED") && !old.equals(next)
        || old.equals("DRAFT") && next.equals("IN_REVIEW")
        || old.equals("IN_REVIEW") && next.equals("PUBLISHED")))
      throw new ResponseStatusException(HttpStatus.CONFLICT);
    if (next.equals("PUBLISHED")) {
      boolean superseded =
          db.sql(
                  """
                  select exists(select 1 from revisions where lesson_id=? and published_at is not null
                    and version>(select version from revisions where id=?))
                  """)
              .params(lesson, id)
              .query(Boolean.class)
              .single();
      if (superseded) throw new ResponseStatusException(HttpStatus.CONFLICT);
      recordReview(actor, id);
      db.sql(
              "update revisions set status='ARCHIVED',updated_at=now() where lesson_id=? and"
                  + " status='PUBLISHED' returning id")
          .param(lesson)
          .query(Long.class)
          .list()
          .forEach(prev -> audit(actor, "ARCHIVED", prev));
    }
    db.sql(
            "update revisions set status=?,updated_at=now(),published_at=case when ? then now()"
                + " else published_at end where id=?")
        .params(next, next.equals("PUBLISHED"), id)
        .update();
    audit(actor, next, id);
  }
}
