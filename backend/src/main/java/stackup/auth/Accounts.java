package stackup.auth;

import java.security.Principal;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.transaction.annotation.Transactional;

public interface Accounts extends JpaRepository<Account, Long> {
  Optional<Account> findByEmail(String email);

  // Avoid a duplicate-key exception containing the email in Hibernate logs.
  @Transactional
  @Modifying
  @Query(
      value = "insert into users(email,password_hash) values (?1,?2) on conflict(email) do nothing",
      nativeQuery = true)
  int register(String email, String hash);

  default Account current(Principal p) {
    return findById(Long.valueOf(p.getName()))
        .orElseThrow(
            () ->
                new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.UNAUTHORIZED));
  }

  static String normalize(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }
}
