package stackup;

import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import stackup.auth.Account;

class DayTest {
  @Test
  void midnightUsesAccountZone() {
    Account a = new Account();
    Instant boundary = Instant.parse("2026-12-31T15:00:00Z");
    assertEquals("2026-12-31", a.learningDay(boundary.minusNanos(1)).toString());
    assertEquals("2027-01-01", a.learningDay(boundary).toString());
    a.zone = "America/Los_Angeles";
    assertEquals("2026-12-31", a.learningDay(boundary).toString());
  }
}
