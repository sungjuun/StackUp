package stackup.auth;

import java.security.Principal;
import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;

public interface Accounts extends JpaRepository<Account, Long> {
  Optional<Account> findByEmail(String email);

  default Account current(Principal p) {
    return findByEmail(p.getName()).orElseThrow();
  }

  static String normalize(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }
}
