package stackup.learning;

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
  List<LessonStore.Card> catalog(Principal p) {
    return store.catalog(p == null ? null : users.current(p));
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
  List<LessonStore.Result> history(Principal p, @RequestParam(required = false) Long before) {
    return store.history(users.current(p), before == null ? Long.MAX_VALUE : before);
  }
}
