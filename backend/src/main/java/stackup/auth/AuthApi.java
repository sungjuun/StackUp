package stackup.auth;

import jakarta.servlet.http.HttpServletRequest;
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
  private final AccountPolicy policy;

  AuthApi(Accounts users, PasswordEncoder encoder, AccountPolicy policy) {
    this.users = users;
    this.encoder = encoder;
    this.policy = policy;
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
    checkPassword(s.password);
    if (users.register(Accounts.normalize(s.email), encoder.encode(s.password)) == 0)
      throw new org.springframework.web.server.ResponseStatusException(
          org.springframework.http.HttpStatus.CONFLICT);
  }

  static void checkPassword(String password) {
    if (password.indexOf(0) >= 0
        || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72)
      throw new IllegalArgumentException();
  }

  @GetMapping("/me")
  Object me(
      Principal p,
      CsrfToken token,
      HttpServletRequest request,
      jakarta.servlet.http.HttpServletResponse response) {
    response.setHeader("X-CSRF-TOKEN", token.getToken());
    return p == null
        ? Map.of("mailEnabled", policy.mailEnabled())
        : users
            .current(p)
            .profile(policy, AccountSessions.adminVerified(request.getSession(false)));
  }

  @PutMapping("/me")
  @Transactional
  Account.Profile update(Principal p, @Valid @RequestBody Settings s, HttpServletRequest request) {
    if (!ZoneId.getAvailableZoneIds().contains(s.zone)) throw new IllegalArgumentException();
    Account a = users.current(p);
    a.nickname = s.nickname.strip();
    a.goal = s.goal;
    a.zone = s.zone;
    a.updated = Instant.now();
    return a.profile(policy, AccountSessions.adminVerified(request.getSession(false)));
  }
}
