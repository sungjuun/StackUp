package stackup.auth;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import stackup.auth.AccountChallenges.Purpose;

@RestController
@RequestMapping("/api/account")
class AccountProtectionApi {
  private static final String CODE = "[A-Za-z0-9_-]{43}";
  private final Accounts users;
  private final AccountChallenges challenges;
  private final AccountMail mail;
  private final AccountSessions sessions;

  AccountProtectionApi(
      Accounts users, AccountChallenges challenges, AccountMail mail, AccountSessions sessions) {
    this.users = users;
    this.challenges = challenges;
    this.mail = mail;
    this.sessions = sessions;
  }

  record ResetRequest(@NotBlank @Email @Size(max = 254) String email) {}

  record Code(@NotBlank @Pattern(regexp = CODE) String code) {}

  record Reset(
      @NotBlank @Pattern(regexp = CODE) String code,
      @NotBlank @Size(min = 10, max = 72) String password) {}

  record Password(@NotBlank @Size(max = 72) String password) {}

  @PostMapping("/verify/request")
  @ResponseStatus(HttpStatus.ACCEPTED)
  void requestVerification(Principal p) {
    mail.request(Long.valueOf(p.getName()), null, Purpose.VERIFY, null);
  }

  @PostMapping("/verify/confirm")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void verify(Principal p, @Valid @RequestBody Code input) {
    mail.requireEnabled();
    challenges.confirm(Long.parseLong(p.getName()), Purpose.VERIFY, input.code(), null);
  }

  @PostMapping("/reset/request")
  @ResponseStatus(HttpStatus.ACCEPTED)
  void requestReset(@Valid @RequestBody ResetRequest input) {
    mail.request(null, Accounts.normalize(input.email()), Purpose.RESET, null);
  }

  @PostMapping("/reset/confirm")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void reset(@Valid @RequestBody Reset input) {
    mail.requireEnabled();
    AuthApi.checkPassword(input.password());
    long id = challenges.reset(input.code(), input.password());
    sessions.revokeAll(Long.toString(id));
  }

  @PostMapping("/admin/request")
  @ResponseStatus(HttpStatus.ACCEPTED)
  void requestAdmin(Principal p, HttpSession session) {
    var account = users.current(p);
    if (!account.role.equals("ADMIN") || account.emailVerifiedAt == null)
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    mail.request(account.id, null, Purpose.ADMIN, AccountSessions.digest(session.getId()));
  }

  @PostMapping("/admin/confirm")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void confirmAdmin(Principal p, HttpSession session, @Valid @RequestBody Code input) {
    mail.requireEnabled();
    challenges.confirm(
        Long.parseLong(p.getName()),
        Purpose.ADMIN,
        input.code(),
        AccountSessions.digest(session.getId()));
    AccountSessions.verifyAdmin(session);
  }

  @GetMapping("/sessions")
  List<AccountSessions.View> sessions(Principal p, HttpSession session) {
    return sessions.list(p.getName(), session);
  }

  @PostMapping("/sessions/{reference}/revoke")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void revoke(Principal p, HttpSession session, @PathVariable String reference) {
    sessions.revoke(p.getName(), reference, session);
  }

  @PostMapping("/delete")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void delete(Principal p, HttpSession session, @Valid @RequestBody Password input) {
    AuthApi.checkPassword(input.password());
    challenges.delete(Long.parseLong(p.getName()), input.password());
    sessions.revokeAll(p.getName());
    session.invalidate();
  }
}
