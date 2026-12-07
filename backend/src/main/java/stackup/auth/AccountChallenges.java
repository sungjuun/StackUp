package stackup.auth;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class AccountChallenges {
  enum Purpose {
    VERIFY("이메일 확인", 30),
    RESET("비밀번호 변경", 15),
    ADMIN("관리자 추가 인증", 10);

    final String label;
    final int minutes;

    Purpose(String label, int minutes) {
      this.label = label;
      this.minutes = minutes;
    }
  }

  record Delivery(String email, Purpose purpose, String code) {}

  private record Identity(String email, String role, String hash, boolean verified) {}

  private final JdbcClient db;
  private final PasswordEncoder encoder;
  private final SecureRandom random = new SecureRandom();

  AccountChallenges(JdbcClient db, PasswordEncoder encoder) {
    this.db = db;
    this.encoder = encoder;
  }

  @Transactional
  public Optional<Delivery> issue(Long user, String email, Purpose purpose, String sessionRef) {
    var identity =
        user == null
            ? db.sql("select id from users where email=?").param(email).query(Long.class).optional()
            : Optional.of(user);
    if (identity.isEmpty()) return Optional.empty();
    long id = identity.get();
    var account = lock(id).orElse(null);
    if (account == null
        || purpose == Purpose.VERIFY && account.verified()
        || purpose == Purpose.ADMIN && (!account.verified() || !account.role().equals("ADMIN")))
      return Optional.empty();

    byte[] bytes = new byte[32];
    random.nextBytes(bytes);
    String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    int changed =
        db.sql(
                """
                insert into account_challenges(user_id,purpose,token_hash,session_ref,expires_at)
                values(?,?,?,?,now()+make_interval(mins => ?))
                on conflict (user_id,purpose) do update set token_hash=excluded.token_hash,
                  session_ref=excluded.session_ref, expires_at=excluded.expires_at, issued_at=now()
                where account_challenges.issued_at <= now()-interval '60 seconds'
                """)
            .params(id, purpose.name(), AccountSessions.digest(code), sessionRef, purpose.minutes)
            .update();
    return changed == 1
        ? Optional.of(new Delivery(account.email(), purpose, code))
        : Optional.empty();
  }

  private Optional<Identity> lock(long user) {
    return db.sql(
            """
            select email,role,password_hash as hash,email_verified_at is not null as verified
            from users where id=? for update
            """)
        .param(user)
        .query(Identity.class)
        .optional();
  }

  private static ResponseStatusException invalidCode() {
    return new ResponseStatusException(HttpStatus.BAD_REQUEST);
  }

  private void consume(long user, Purpose purpose, String hash, String sessionRef) {
    int count =
        db.sql(
                """
                delete from account_challenges where user_id=? and purpose=? and token_hash=?
                  and session_ref is not distinct from ? and expires_at>now()
                """)
            .params(user, purpose.name(), hash, sessionRef)
            .update();
    if (count == 0) throw invalidCode();
  }

  @Transactional
  public void confirm(long user, Purpose purpose, String code, String sessionRef) {
    var identity = lock(user).orElseThrow(AccountChallenges::invalidCode);
    if (purpose == Purpose.ADMIN && (!identity.verified() || !identity.role().equals("ADMIN")))
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    consume(user, purpose, AccountSessions.digest(code), sessionRef);
    if (purpose == Purpose.VERIFY)
      db.sql("update users set email_verified_at=coalesce(email_verified_at,now()) where id=?")
          .param(user)
          .update();
  }

  @Transactional
  public long reset(String code, String password) {
    String hash = AccountSessions.digest(code);
    long id =
        db.sql(
                """
                select user_id from account_challenges where token_hash=? and purpose='RESET' and expires_at>now()
                """)
            .param(hash)
            .query(Long.class)
            .optional()
            .orElseThrow(AccountChallenges::invalidCode);
    lock(id).orElseThrow(AccountChallenges::invalidCode);
    consume(id, Purpose.RESET, hash, null);
    db.sql(
            """
            update users set password_hash=?, credential_version=credential_version+1,
              email_verified_at=coalesce(email_verified_at,now()), updated_at=now() where id=?
            """)
        .params(encoder.encode(password), id)
        .update();
    db.sql("delete from account_challenges where user_id=?").param(id).update();
    return id;
  }

  @Transactional
  public void delete(long user, String password) {
    var identity =
        lock(user).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    if (!encoder.matches(password, identity.hash()))
      throw new ResponseStatusException(HttpStatus.FORBIDDEN);
    db.sql("delete from users where id=?").param(user).update();
  }

  @Scheduled(fixedDelay = 3_600_000, initialDelay = 3_600_000)
  public void purgeExpired() {
    db.sql("delete from account_challenges where expires_at<=now()").update();
  }
}
