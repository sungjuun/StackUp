package stackup.learning;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import stackup.auth.*;

@RestController
@RequestMapping("/api")
public class LearningApi {
  private final Accounts users;
  private final LessonStore store;

  LearningApi(Accounts u, LessonStore s) {
    users = u;
    store = s;
  }

  @GetMapping("/catalog")
  List<LessonStore.Card> catalog(
      Principal p,
      @RequestParam(defaultValue = "0") long after,
      @RequestParam(required = false) String category,
      @RequestParam(required = false) List<Long> ids,
      HttpServletResponse response) {
    var rows = store.catalog(p == null ? null : users.current(p), after, category, ids);
    if (rows.size() > 24)
      response.setHeader("X-Next-Cursor", Long.toString(rows.get(23).lessonId()));
    return rows.stream().limit(24).toList();
  }

  @GetMapping("/catalog/categories")
  List<String> categories() {
    return store.categories();
  }

  @GetMapping("/catalog/ids")
  List<Long> publishedIds() {
    return store.publishedIds();
  }

  @GetMapping("/lessons/{id}")
  LessonStore.Detail lesson(Principal p, @PathVariable long id) {
    return store.detail(users.current(p), id);
  }

  public record Answer(@NotBlank @Size(max = 300) String answer) {}

  @Transactional
  @PostMapping("/lessons/{id}/attempts")
  LessonStore.Result submit(Principal p, @PathVariable long id, @Valid @RequestBody Answer input) {
    return store.submit(users.current(p), id, input.answer.strip());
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
