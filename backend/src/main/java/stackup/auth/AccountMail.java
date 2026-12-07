package stackup.auth;

import jakarta.annotation.PreDestroy;
import java.util.concurrent.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import stackup.auth.AccountChallenges.Purpose;

@Service
class AccountMail {
  private static final Logger LOG = LoggerFactory.getLogger(AccountMail.class);
  private final AccountPolicy policy;
  private final AccountChallenges challenges;
  private final JavaMailSender sender;
  private final String from;
  private final ExecutorService queue =
      new ThreadPoolExecutor(
          1,
          2,
          30,
          TimeUnit.SECONDS,
          new ArrayBlockingQueue<>(24),
          Thread.ofPlatform().name("stackup-account-mail-", 0).factory());

  AccountMail(
      AccountPolicy policy,
      AccountChallenges challenges,
      JavaMailSender sender,
      @Value("${stackup.account.mail-from}") String from) {
    this.policy = policy;
    this.challenges = challenges;
    this.sender = sender;
    this.from = from;
  }

  void request(Long user, String email, Purpose purpose, String sessionRef) {
    requireEnabled();
    try {
      queue.execute(
          () -> {
            try {
              challenges
                  .issue(user, email, purpose, sessionRef)
                  .ifPresent(
                      delivery -> {
                        var mail = new SimpleMailMessage();
                        mail.setFrom(from);
                        mail.setTo(delivery.email());
                        mail.setSubject("StackUp " + purpose.label);
                        mail.setText(
                            "StackUp 화면에서 아래 코드를 입력하세요. 코드는 "
                                + purpose.minutes
                                + "분 동안 유효합니다.\n\n"
                                + delivery.code()
                                + "\n\n직접 요청한 경우에만 사용하세요.");
                        sender.send(mail);
                      });
            } catch (RuntimeException e) {
              // Mail exceptions may carry recipient and message details.
              LOG.warn("Account mail could not be processed");
            }
          });
    } catch (RejectedExecutionException e) {
      throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  void requireEnabled() {
    if (!policy.mailEnabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE);
  }

  @PreDestroy
  void stop() {
    queue.shutdownNow();
  }
}
