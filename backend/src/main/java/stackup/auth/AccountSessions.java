package stackup.auth;

import jakarta.servlet.http.HttpSession;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.session.SessionRegistry;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
class AccountSessions {
  private static final String ADMIN_UNTIL = AccountSessions.class.getName() + ".adminUntil";
  private final SessionRegistry registry;

  AccountSessions(SessionRegistry registry) {
    this.registry = registry;
  }

  record View(String id, Instant lastSeen, boolean current) {}

  static String digest(String value) {
    try {
      return HexFormat.of()
          .formatHex(
              MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  List<View> list(String user, HttpSession current) {
    return registry.getAllSessions(user, false).stream()
        .map(
            info ->
                new View(
                    digest(info.getSessionId()),
                    info.getLastRequest().toInstant(),
                    info.getSessionId().equals(current.getId())))
        .sorted(
            java.util.Comparator.comparing(View::current)
                .reversed()
                .thenComparing(View::lastSeen, java.util.Comparator.reverseOrder()))
        .toList();
  }

  void revoke(String user, String reference, HttpSession current) {
    var info =
        registry.getAllSessions(user, true).stream()
            .filter(session -> digest(session.getSessionId()).equals(reference))
            .findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    info.expireNow();
    if (info.getSessionId().equals(current.getId())) current.invalidate();
  }

  void revokeAll(String user) {
    registry.getAllSessions(user, false).forEach(info -> info.expireNow());
  }

  static boolean adminVerified(HttpSession session) {
    return session != null
        && session.getAttribute(ADMIN_UNTIL) instanceof Instant until
        && Instant.now().isBefore(until);
  }

  static void verifyAdmin(HttpSession session) {
    session.setAttribute(ADMIN_UNTIL, Instant.now().plusSeconds(900));
  }

  static void clearAdmin(HttpSession session) {
    session.removeAttribute(ADMIN_UNTIL);
  }
}
