package stackup.learning;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import stackup.auth.*;

@RestController
@RequestMapping("/api")
public class LearningApi {
  private final Accounts users;
  private final LessonStore store;
  private final DailyStudy daily;
  private final XpLedger xp;
  private final LearningActivity activity;

  LearningApi(Accounts u, LessonStore s, DailyStudy daily, XpLedger xp, LearningActivity activity) {
    users = u;
    store = s;
    this.daily = daily;
    this.xp = xp;
    this.activity = activity;
  }

  @GetMapping("/progress")
  XpLedger.Progress progress(Principal p) {
    return xp.progress(Long.parseLong(p.getName()));
  }

  @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
  @GetMapping("/activity")
  LearningActivity.Activity activity(Principal p) {
    var account = users.current(p);
    return activity.forDay(account.id, daily.day(account));
  }

  @GetMapping("/catalog")
  List<LessonStore.Card> catalog(
      Principal p,
      @RequestParam(defaultValue = "0") long after,
      @RequestParam(required = false) String category,
      @RequestParam(required = false) List<Long> ids,
      @RequestParam(required = false) Long tag,
      HttpServletResponse response) {
    var account = p == null ? null : users.current(p);
    var rows =
        store.catalog(
            account == null ? 0L : account.id,
            account == null ? LocalDate.EPOCH : daily.day(account),
            after,
            category,
            ids,
            tag);
    if (rows.size() > 24)
      response.setHeader("X-Next-Cursor", Long.toString(rows.get(23).lessonId()));
    return rows.stream().limit(24).toList();
  }

  @GetMapping("/catalog/categories")
  List<String> categories() {
    return store.categories();
  }

  @GetMapping("/catalog/tags")
  List<LessonStore.Tag> tags() {
    return store.tags();
  }

  @GetMapping("/daily")
  DailyStudy.Feed daily(Principal p) {
    return daily.feed(Long.parseLong(p.getName()));
  }

  @GetMapping("/lessons/{id}")
  LessonStore.Detail lesson(Principal p, @PathVariable long id) {
    var account = users.current(p);
    return store.detail(account.id, id, daily.day(account));
  }

  public record Answer(@NotBlank @Size(max = 300) String answer, LocalDate day) {}

  public record Report(@NotBlank @Size(max = 500) String reason) {}

  @Transactional
  @ResponseStatus(HttpStatus.CREATED)
  @PostMapping("/lessons/{id}/reports")
  void report(Principal p, @PathVariable long id, @Valid @RequestBody Report report) {
    store.report(users.current(p).id, id, report.reason().strip());
  }

  @Transactional
  @PostMapping("/lessons/{id}/attempts")
  LessonStore.Result submit(Principal p, @PathVariable long id, @Valid @RequestBody Answer input) {
    long user = Long.parseLong(p.getName());
    LocalDate day = daily.prepare(user).plan().day();
    if (input.day() != null && !input.day().equals(day))
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Learning day changed");
    return store.submit(user, id, day, input.answer.strip());
  }

  @GetMapping("/history")
  List<LessonStore.Result> history(
      Principal p,
      @RequestParam(required = false) Long before,
      @RequestParam(defaultValue = "20") int limit,
      HttpServletResponse response) {
    if (limit < 1 || limit > 20) throw new IllegalArgumentException();
    var rows = store.history(users.current(p), before == null ? Long.MAX_VALUE : before, limit + 1);
    if (rows.size() > limit)
      response.setHeader("X-Next-Cursor", Long.toString(rows.get(limit - 1).id()));
    return rows.stream().limit(limit).toList();
  }
}
