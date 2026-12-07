package stackup.auth;

import jakarta.persistence.*;
import java.time.*;

@Entity
@Table(name = "users")
public class Account {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  public Long id;

  @Column(updatable = false)
  public String email;

  @Column(name = "password_hash", updatable = false)
  String hash;

  @Column(updatable = false)
  public String role = "USER";

  @Column(name = "email_verified_at", updatable = false)
  Instant emailVerifiedAt;

  @Column(name = "credential_version", updatable = false)
  long credentialVersion;

  public String nickname, zone = "Asia/Seoul";
  public int goal = 2;

  @Column(name = "updated_at")
  Instant updated = Instant.now();

  public LocalDate today() {
    return learningDay(Instant.now());
  }

  public LocalDate learningDay(Instant instant) {
    return instant.atZone(ZoneId.of(zone)).toLocalDate();
  }

  public record Profile(
      String email,
      String role,
      String nickname,
      int goal,
      String zone,
      LocalDate today,
      boolean emailVerified,
      boolean mailEnabled,
      boolean protectionRequired,
      boolean adminVerified) {}

  Profile profile(AccountPolicy policy, boolean adminVerified) {
    return new Profile(
        email,
        role,
        nickname,
        goal,
        zone,
        today(),
        emailVerifiedAt != null,
        policy.mailEnabled(),
        policy.required(),
        adminVerified);
  }
}
