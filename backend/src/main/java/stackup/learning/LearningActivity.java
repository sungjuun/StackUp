package stackup.learning;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class LearningActivity {
  private final JdbcClient db;

  LearningActivity(JdbcClient db) {
    this.db = db;
  }

  public record Day(LocalDate date, long lessons) {}

  private record Streaks(long current, long longest) {}

  public record Activity(LocalDate day, long currentStreak, long longestStreak, List<Day> days) {}

  Activity forDay(long user, LocalDate today) {
    // Consecutive dates share the same difference from their position in the sorted series.
    var streaks =
        db.sql(
                """
                with study_days as (
                  select distinct day from attempts where user_id=:user and day<=:today
                ), numbered as (
                  select day, day - row_number() over (order by day)::int as run
                  from study_days
                ), runs as (
                  select max(day) as last_day, count(*) as length from numbered group by run
                )
                select coalesce(max(length) filter (where last_day>=:yesterday),0) as current,
                  coalesce(max(length),0) as longest from runs
                """)
            .param("user", user)
            .param("today", today)
            .param("yesterday", today.minusDays(1))
            .query(Streaks.class)
            .single();

    LocalDate first = today.minusDays(364);
    var counts =
        db
            .sql(
                """
                select a.day as date, count(distinct r.lesson_id) as lessons
                from attempts a join revisions r on r.id=a.revision_id
                where a.user_id=? and a.day between ? and ?
                group by a.day
                """)
            .params(user, first, today)
            .query(Day.class)
            .list()
            .stream()
            .collect(Collectors.toMap(Day::date, Day::lessons));
    var days =
        first
            .datesUntil(today.plusDays(1))
            .map(date -> new Day(date, counts.getOrDefault(date, 0L)))
            .toList();
    return new Activity(today, streaks.current(), streaks.longest(), days);
  }
}
