package stackup.auth;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;

import java.net.*;
import java.net.http.*;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "server.servlet.session.cookie.secure=false",
      "stackup.account.mail-enabled=true",
      "stackup.account.require-protection=true"
    })
class AccountProtectionTest {
  static final PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17.12-alpine");

  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    pg.start();
    registry.add("spring.datasource.url", pg::getJdbcUrl);
    registry.add("spring.datasource.username", pg::getUsername);
    registry.add("spring.datasource.password", pg::getPassword);
  }

  @Value("${local.server.port}")
  int port;

  @Autowired JdbcClient db;
  @MockitoBean JavaMailSenderImpl sender;
  final JsonMapper json = new JsonMapper();
  final LinkedBlockingQueue<SimpleMailMessage> inbox = new LinkedBlockingQueue<>();

  @BeforeEach
  void captureDelivery() {
    doAnswer(
            call -> {
              inbox.add(call.getArgument(0));
              return null;
            })
        .when(sender)
        .send(any(SimpleMailMessage.class));
  }

  class Browser {
    final CookieManager cookies = new CookieManager();
    final HttpClient http = HttpClient.newBuilder().cookieHandler(cookies).build();
    String csrf;

    JsonNode call(String method, String path, Object input, int expected) throws Exception {
      boolean form = input instanceof String;
      var request =
          HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api" + path))
              .header(
                  "Content-Type", form ? "application/x-www-form-urlencoded" : "application/json");
      if (csrf != null) request.header("X-CSRF-TOKEN", csrf);
      var payload =
          input == null
              ? HttpRequest.BodyPublishers.noBody()
              : HttpRequest.BodyPublishers.ofString(
                  form ? (String) input : json.writeValueAsString(input));
      var response =
          http.send(request.method(method, payload).build(), HttpResponse.BodyHandlers.ofString());
      assertEquals(expected, response.statusCode(), method + " " + path);
      return response.body().isBlank() ? json.nullNode() : json.readTree(response.body());
    }

    void csrf() throws Exception {
      csrf = call("GET", "/csrf", null, 200).path("token").asString();
    }

    void login(String email, String password, int status) throws Exception {
      csrf();
      call("POST", "/login", "email=" + email + "&password=" + password, status);
      if (status == 204) csrf();
    }
  }

  private String codeFor(String subject) throws InterruptedException {
    var mail = inbox.poll(10, TimeUnit.SECONDS);
    assertNotNull(mail);
    assertEquals("StackUp " + subject, mail.getSubject());
    return mail.getText().split("\\n\\n")[1];
  }

  @Test
  void verifiesOwnershipLimitsAdminSessionsAndRecoversAndDeletesAccount() throws Exception {
    String email = UUID.randomUUID() + "@example.test", original = UUID.randomUUID().toString();
    var first = new Browser();
    first.csrf();
    first.call("POST", "/signup", Map.of("email", email, "password", original), 201);
    long id =
        db.sql("update users set role='ADMIN' where email=? returning id")
            .param(email)
            .query(Long.class)
            .single();
    first.login(email, original, 204);
    first.call("GET", "/daily", null, 403);
    first.call("GET", "/admin", null, 403);
    first.call("POST", "/account/verify/request", null, 202);
    String verification = codeFor("이메일 확인");
    assertNotEquals(
        verification,
        db.sql("select token_hash from account_challenges where user_id=?")
            .param(id)
            .query(String.class)
            .single());
    first.call("POST", "/account/verify/confirm", Map.of("code", verification), 204);
    first.call("POST", "/account/verify/confirm", Map.of("code", verification), 400);
    first.call("GET", "/daily", null, 200);
    first.call("GET", "/admin", null, 403);
    first.call("POST", "/account/admin/request", null, 202);
    String admin = codeFor("관리자 추가 인증");

    var second = new Browser();
    second.login(email, original, 204);
    second.call("POST", "/account/admin/confirm", Map.of("code", admin), 400);
    first.call("POST", "/account/admin/confirm", Map.of("code", admin), 204);
    first.call("GET", "/admin", null, 200);
    second.call("GET", "/admin", null, 403);
    var active = first.call("GET", "/account/sessions", null, 200);
    assertEquals(2, active.size());
    assertTrue(active.get(0).path("current").asBoolean());
    String reference = active.get(1).path("id").asString();
    assertEquals(64, reference.length());
    first.call("POST", "/account/sessions/" + reference + "/revoke", null, 204);
    second.call("GET", "/daily", null, 401);

    first.call("POST", "/lessons/1/attempts", Map.of("answer", "df -h"), 200);
    first.call("POST", "/lessons/1/reports", Map.of("reason", "test report"), 201);
    var visitor = new Browser();
    visitor.csrf();
    visitor.call("POST", "/account/reset/request", Map.of("email", "missing@example.test"), 202);
    visitor.call("POST", "/account/reset/request", Map.of("email", email), 202);
    String expired = codeFor("비밀번호 변경");
    db.sql(
            "update account_challenges set expires_at=now()-interval '1 second',"
                + " issued_at=now()-interval '2 minutes' where user_id=?")
        .param(id)
        .update();
    String replacement = UUID.randomUUID().toString();
    visitor.call(
        "POST", "/account/reset/confirm", Map.of("code", expired, "password", replacement), 400);
    visitor.call("POST", "/account/reset/request", Map.of("email", email), 202);
    String reset = codeFor("비밀번호 변경");
    visitor.call(
        "POST", "/account/reset/confirm", Map.of("code", reset, "password", replacement), 204);
    visitor.call(
        "POST", "/account/reset/confirm", Map.of("code", reset, "password", replacement), 400);
    first.call("GET", "/history", null, 401);
    visitor.login(email, original, 401);
    visitor.login(email, replacement, 204);
    visitor.call("POST", "/account/delete", Map.of("password", original), 403);
    assertEquals(1, visitor.call("GET", "/history", null, 200).size());
    visitor.call("POST", "/account/delete", Map.of("password", replacement), 204);
    for (String table :
        java.util.List.of("attempts", "daily_study", "daily_slots", "account_challenges"))
      assertEquals(
          0,
          db.sql("select count(*) from " + table + " where user_id=?")
              .param(id)
              .query(Integer.class)
              .single());
    assertEquals(
        0,
        db.sql("select count(*) from content_reports where reporter_id=?")
            .param(id)
            .query(Integer.class)
            .single());
    assertEquals(
        0, db.sql("select count(*) from users where id=?").param(id).query(Integer.class).single());
    visitor.csrf();
    visitor.call("POST", "/signup", Map.of("email", email, "password", replacement), 201);
    visitor.login(email, replacement, 204);
    assertFalse(visitor.call("GET", "/me", null, 200).path("emailVerified").asBoolean());
    visitor.call("GET", "/history", null, 403);
  }
}
