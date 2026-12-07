package stackup.learning;

import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import stackup.auth.Account;

@Service
public class DailyStudy {
  private final JdbcClient db;
  private final Clock clock;

  DailyStudy(JdbcClient db, Clock clock) {
    this.db = db;
    this.clock = clock;
  }

  record Plan(LocalDate day, int goal, String zone) {}

  record Window(Plan plan, Instant endsAt) {}

  private record Settings(int goal, String zone) {}

  public record Feed(
      LocalDate day,
      long refreshAfterMs,
      int assigned,
      int completed,
      List<LessonStore.Card> items) {}

  private record Slot(LessonStore.Card card, boolean done) {}

  private Plan latest(long user) {
    return db.sql("select day,goal,zone from daily_study where user_id=? order by day desc limit 1")
        .param(user)
        .query(Plan.class)
        .optional()
        .orElse(null);
  }

  static Window window(Instant now, int goal, String zone, Plan latest) {
    ZoneId preferred = ZoneId.of(zone);
    if (latest != null) {
      LocalDate nextDay = latest.day().plusDays(1);
      Instant previousEnd = nextDay.atStartOfDay(ZoneId.of(latest.zone())).toInstant();
      Instant preferredStart = nextDay.atStartOfDay(preferred).toInstant();
      Instant transition = previousEnd.isAfter(preferredStart) ? previousEnd : preferredStart;
      if (now.isBefore(transition)) return new Window(latest, transition);
    }
    LocalDate day = now.atZone(preferred).toLocalDate();
    return new Window(
        new Plan(day, goal, zone), day.plusDays(1).atStartOfDay(preferred).toInstant());
  }

  LocalDate day(Account account) {
    return window(clock.instant(), account.goal, account.zone, latest(account.id)).plan().day();
  }

  // Called within the feed or submission transaction. The user row also serializes settings edits.
  Window prepare(long user) {
    var settings =
        db.sql("select goal,zone from users where id=? for update")
            .param(user)
            .query(Settings.class)
            .optional()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    Plan previous = latest(user);
    Window window = window(clock.instant(), settings.goal(), settings.zone(), previous);
    Plan plan = window.plan();
    if (!plan.equals(previous)) {
      db.sql("insert into daily_study(user_id,day,goal,zone) values(?,?,?,?)")
          .params(user, plan.day(), plan.goal(), plan.zone())
          .update();
    }

    db.sql(
            """
            delete from daily_slots s using revisions r, lessons l, categories c
            where s.user_id=:user and s.day=:day and s.revision_id=r.id
              and r.lesson_id=l.id and l.category_id=c.id and (r.status<>'PUBLISHED' or not c.active)
              and not exists(select 1 from attempts a where a.user_id=s.user_id and a.day=s.day
                             and a.revision_id=s.revision_id)
            """)
        .param("user", user)
        .param("day", plan.day())
        .update();

    int slots =
        db.sql("select count(*) from daily_slots where user_id=? and day=?")
            .params(user, plan.day())
            .query(Integer.class)
            .single();
    if (slots < plan.goal()) fill(user, plan);
    return window;
  }

  private void fill(long user, Plan plan) {
    db.sql(
            """
            with available as (
              select r.id, row_number() over(order by l.id) - 1 as idx, count(*) over() as total
              from lessons l join categories c on c.id=l.category_id join revisions r on r.lesson_id=l.id
              where c.active and r.status='PUBLISHED' and not exists(
                select 1 from daily_slots s join revisions assigned on assigned.id=s.revision_id
                where s.user_id=:user and s.day=:day and assigned.lesson_id=l.id)
            ), missing as (
              select n, row_number() over (order by n) as idx from generate_series(1,:goal) as n
              where not exists(select 1 from daily_slots s
                where s.user_id=:user and s.day=:day and s.position=n)
            ), selected as (
              select id, row_number() over(order by mod(idx - mod(:epoch,total) + total,total)) as idx
              from available order by 2 limit :goal
            )
            insert into daily_slots(user_id,day,position,revision_id)
            select :user,:day,missing.n,selected.id from missing join selected using(idx)
            """)
        .param("user", user)
        .param("day", plan.day())
        .param("goal", plan.goal())
        .param("epoch", plan.day().toEpochDay())
        .update();
  }

  @Transactional
  public Feed feed(long user) {
    Window window = prepare(user);
    LocalDate day = window.plan().day();
    var slots =
        db.sql(
                "select "
                    + LessonStore.CARD_FIELDS
                    + """
                    , exists(select 1 from attempts a where a.user_id=s.user_id and a.day=s.day
                             and a.revision_id=s.revision_id) as done, r.status='PUBLISHED' and c.active as visible
                    from daily_slots s join revisions r on r.id=s.revision_id
                    join lessons l on l.id=r.lesson_id join categories c on c.id=l.category_id
                    where s.user_id=? and s.day=? order by s.position
                    """)
            .params(user, day)
            .query(
                (row, i) ->
                    new Slot(
                        row.getBoolean("visible") ? LessonStore.readCard(row) : null,
                        row.getBoolean("done")))
            .list();
    var items = slots.stream().map(Slot::card).filter(Objects::nonNull).toList();
    int completed = (int) slots.stream().filter(Slot::done).count();
    int assigned = completed + (int) items.stream().filter(card -> !card.done()).count();
    return new Feed(
        day,
        Math.max(1, Duration.between(clock.instant(), window.endsAt()).toMillis()),
        assigned,
        completed,
        items);
  }
}
