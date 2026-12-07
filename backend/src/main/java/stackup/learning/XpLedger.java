package stackup.learning;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class XpLedger {
  private static final int FIRST_SUBMISSION_XP = 10;
  private static final int XP_PER_LEVEL = 50;
  private final JdbcClient db;

  XpLedger(JdbcClient db) {
    this.db = db;
  }

  public record Progress(long totalXp, long level, int xpInLevel, int xpPerLevel) {}

  @Transactional(propagation = Propagation.MANDATORY)
  public void record(long attemptId) {
    db.sql(
            """
            insert into learning_xp(user_id,lesson_id,attempt_id,xp)
            select a.user_id,r.lesson_id,a.id,?
            from attempts a join revisions r on r.id=a.revision_id
            where a.id=?
            on conflict(user_id,lesson_id) do nothing
            """)
        .params(FIRST_SUBMISSION_XP, attemptId)
        .update();
  }

  Progress progress(long user) {
    long total =
        db.sql("select coalesce(sum(xp),0) from learning_xp where user_id=?")
            .param(user)
            .query(Long.class)
            .single();
    return new Progress(
        total, 1 + total / XP_PER_LEVEL, (int) (total % XP_PER_LEVEL), XP_PER_LEVEL);
  }
}
