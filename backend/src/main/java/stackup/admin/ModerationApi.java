package stackup.admin;

import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.function.ToLongFunction;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin")
class ModerationApi {
  private final JdbcClient db;
  private final Publishing publishing;

  ModerationApi(JdbcClient db, Publishing publishing) {
    this.db = db;
    this.publishing = publishing;
  }

  record Report(
      long id,
      long revisionId,
      int version,
      String title,
      String reason,
      OffsetDateTime createdAt,
      OffsetDateTime resolvedAt) {}

  record Audit(long id, Long actor, String action, long target, OffsetDateTime createdAt) {}

  @GetMapping("/reports")
  List<Report> reports(
      @RequestParam(defaultValue = "false") boolean resolved,
      @RequestParam(defaultValue = "9223372036854775807") long before,
      HttpServletResponse response) {
    var rows =
        db.sql(
                """
                select p.id,p.revision_id,r.version,r.body->>'title' as title,p.reason,p.created_at,p.resolved_at
                from content_reports p join revisions r on r.id=p.revision_id
                where p.id<:before and
                """
                    + (resolved ? " p.resolved_at is not null" : " p.resolved_at is null")
                    + " order by p.id desc limit 21")
            .param("before", before)
            .query(Report.class)
            .list();
    return page(rows, Report::id, response);
  }

  @GetMapping("/audit")
  List<Audit> audit(
      @RequestParam(defaultValue = "9223372036854775807") long before,
      HttpServletResponse response) {
    var rows =
        db.sql(
                "select id,actor,action,target,created_at from audit_log where id<? order by id"
                    + " desc limit 21")
            .param(before)
            .query(Audit.class)
            .list();
    return page(rows, Audit::id, response);
  }

  @PutMapping("/reports/{id}/resolve")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  @Transactional
  public void resolve(Principal p, @PathVariable long id) {
    long actor = Long.parseLong(p.getName());
    publishing.requireEditor(actor);
    int changed =
        db.sql(
                "update content_reports set resolved_at=now(),resolver_id=? where id=? and"
                    + " resolved_at is null")
            .params(actor, id)
            .update();
    if (changed == 1) {
      publishing.audit(actor, "REPORT_RESOLVED", id);
    } else if (db.sql("select id from content_reports where id=?")
        .param(id)
        .query(Long.class)
        .optional()
        .isEmpty()) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
  }

  private static <T> List<T> page(
      List<T> rows, ToLongFunction<T> id, HttpServletResponse response) {
    if (rows.size() <= 20) return rows;
    response.setHeader("X-Next-Cursor", Long.toString(id.applyAsLong(rows.get(19))));
    return rows.subList(0, 20);
  }
}
