package stackup.admin;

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
      long id, long lessonId, long categoryId, int version, String status, Content body) {}

  List<AdminApi.Category> categories() {
    return db.sql("select id,name,active from categories order by id")
        .query(AdminApi.Category.class)
        .list();
  }

  List<Revision> revisions() {
    return db.sql(
            "select r.id,l.id,l.category_id,r.version,r.status,r.body from revisions r join lessons"
                + " l on l.id=r.lesson_id order by r.id desc")
        .query(
            (r, i) ->
                new Revision(
                    r.getLong(1),
                    r.getLong(2),
                    r.getLong(3),
                    r.getInt(4),
                    r.getString(5),
                    json.readValue(r.getString(6), Content.class)))
        .list();
  }

  private void audit(long actor, String action, long target) {
    db.sql("insert into audit_log(actor,action,target) values(?,?,?)")
        .params(actor, action, target)
        .update();
  }

  private static ResponseStatusException missing() {
    return new ResponseStatusException(HttpStatus.NOT_FOUND);
  }

  @Transactional
  public long category(long actor, AdminApi.Category c) {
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
  public long create(long actor, AdminApi.Draft d) {
    d.body().check();
    long lesson =
        d.lessonId() == null
            ? db.sql("insert into lessons(category_id) values(?) returning id")
                .param(d.categoryId())
                .query(Long.class)
                .single()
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
    audit(actor, "DRAFT", id);
    return id;
  }

  @Transactional
  public void move(long actor, long id, String next) {
    long lesson =
        db.sql(
                "select l.id from lessons l join revisions r on r.lesson_id=l.id where r.id=? for"
                    + " update of l")
            .param(id)
            .query(Long.class)
            .optional()
            .orElseThrow(Publishing::missing);
    String old =
        db.sql("select status from revisions where id=?").param(id).query(String.class).single();
    if (!(next.equals("ARCHIVED") && !old.equals(next)
        || old.equals("DRAFT") && next.equals("IN_REVIEW")
        || old.equals("IN_REVIEW") && next.equals("PUBLISHED")))
      throw new ResponseStatusException(HttpStatus.CONFLICT);
    if (next.equals("PUBLISHED")) {
      db.sql(
              "update revisions set status='ARCHIVED',updated_at=now() where lesson_id=? and"
                  + " status='PUBLISHED' returning id")
          .param(lesson)
          .query(Long.class)
          .list()
          .forEach(prev -> audit(actor, "ARCHIVED", prev));
    }
    db.sql("update revisions set status=?,updated_at=now() where id=?").params(next, id).update();
    audit(actor, next, id);
  }
}
