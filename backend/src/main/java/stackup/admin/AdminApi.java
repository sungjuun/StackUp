package stackup.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import stackup.auth.Accounts;
import stackup.learning.Content;

@RestController
@RequestMapping("/api/admin")
public class AdminApi {
  private final Publishing service;
  private final Accounts users;

  AdminApi(Publishing s, Accounts u) {
    service = s;
    users = u;
  }

  public record Draft(Long lessonId, @Positive long categoryId, @NotNull @Valid Content body) {}

  public record State(@NotBlank String status) {}

  public record Category(Long id, @NotBlank @Size(max = 40) String name, boolean active) {}

  @GetMapping
  LessonOverview list() {
    return new LessonOverview(service.categories(), service.revisions());
  }

  public record LessonOverview(List<Category> categories, List<Publishing.Revision> revisions) {}

  @PostMapping("/categories")
  long category(Principal p, @Valid @RequestBody Category c) {
    return service.category(users.current(p).id, c);
  }

  @PostMapping("/revisions")
  long create(Principal p, @Valid @RequestBody Draft d) {
    return service.create(users.current(p).id, d);
  }

  @PutMapping("/revisions/{id}")
  void transition(Principal p, @PathVariable long id, @Valid @RequestBody State s) {
    service.move(users.current(p).id, id, s.status);
  }
}
