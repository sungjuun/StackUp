package stackup.auth;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.time.*;
import java.util.Map;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthApi {
  private final Accounts users;
  private final PasswordEncoder encoder;

  AuthApi(Accounts users, PasswordEncoder encoder) {
    this.users = users;
    this.encoder = encoder;
  }

  public record Signup(
      @NotBlank @Email @Size(max = 254) String email,
      @NotBlank @Size(min = 10, max = 72) String password) {}

  public record Settings(
      @NotBlank @Size(max = 32) String nickname, @Min(1) @Max(3) int goal, @NotBlank String zone) {}

  @GetMapping("/csrf")
  Map<String, String> csrf(CsrfToken token) {
    return Map.of("token", token.getToken());
  }

  @PostMapping("/signup")
  @ResponseStatus(org.springframework.http.HttpStatus.CREATED)
  void signup(@Valid @RequestBody Signup s) {
    if (s.password.indexOf(0) >= 0
        || s.password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException();
    if (users.register(Accounts.normalize(s.email), encoder.encode(s.password)) == 0)
      throw new org.springframework.web.server.ResponseStatusException(
          org.springframework.http.HttpStatus.CONFLICT);
  }

  @GetMapping("/me")
  Object me(Principal p, CsrfToken token, jakarta.servlet.http.HttpServletResponse response) {
    response.setHeader("X-CSRF-TOKEN", token.getToken());
    return p == null ? Map.of() : users.current(p).profile();
  }

  @PutMapping("/me")
  @Transactional
  Account.Profile update(Principal p, @Valid @RequestBody Settings s) {
    if (!ZoneId.getAvailableZoneIds().contains(s.zone)) throw new IllegalArgumentException();
    Account a = users.current(p);
    a.nickname = s.nickname.strip();
    a.goal = s.goal;
    a.zone = s.zone;
    a.updated = Instant.now();
    return a.profile();
  }
}
