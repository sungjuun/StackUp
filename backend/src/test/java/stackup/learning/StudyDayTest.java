package stackup.learning;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.*;
import org.junit.jupiter.api.Test;

class StudyDayTest {
  @Test
  void settingsCannotReopenOrAdvanceAnAssignedDay() {
    LocalDate day = LocalDate.parse("2026-12-31");
    var current = new DailyStudy.Plan(day, 2, "Asia/Seoul");
    Instant seoulMidnight = Instant.parse("2026-12-31T15:00:00Z");
    var east = DailyStudy.window(seoulMidnight.minusSeconds(1), 3, "Pacific/Kiritimati", current);
    assertEquals(current, east.plan());
    assertEquals(seoulMidnight, east.endsAt());
    assertEquals(
        day.plusDays(1), DailyStudy.window(seoulMidnight, 3, "Asia/Seoul", current).plan().day());

    Instant westMidnight = Instant.parse("2027-01-01T08:00:00Z");
    var west = DailyStudy.window(seoulMidnight, 1, "America/Los_Angeles", current);
    assertEquals(current, west.plan());
    assertEquals(westMidnight, west.endsAt());
    assertEquals(
        new DailyStudy.Plan(day.plusDays(1), 1, "America/Los_Angeles"),
        DailyStudy.window(westMidnight, 1, "America/Los_Angeles", current).plan());
  }

  @Test
  void usesBothShortAndLongLocalDaysDuringDaylightSavingChanges() {
    String zone = "America/Los_Angeles";
    var spring = DailyStudy.window(Instant.parse("2026-03-08T08:00:00Z"), 1, zone, null);
    assertEquals(LocalDate.parse("2026-03-08"), spring.plan().day());
    assertEquals(Instant.parse("2026-03-09T07:00:00Z"), spring.endsAt());
    assertEquals(spring, DailyStudy.window(spring.endsAt().minusNanos(1), 2, zone, spring.plan()));
    var fall = DailyStudy.window(Instant.parse("2026-11-01T07:00:00Z"), 2, zone, null);
    assertEquals(Instant.parse("2026-11-02T08:00:00Z"), fall.endsAt());
    assertEquals(
        fall, DailyStudy.window(Instant.parse("2026-11-01T09:30:00Z"), 1, zone, fall.plan()));
    assertEquals(
        fall.plan().day().plusDays(1),
        DailyStudy.window(fall.endsAt(), 1, zone, fall.plan()).plan().day());
  }
}
