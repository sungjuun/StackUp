package stackup;

import static org.junit.jupiter.api.Assertions.*;

import java.net.*;
import java.net.http.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.*;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.*;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {"server.servlet.session.cookie.secure=false", "springdoc.api-docs.enabled=true"})
class FlowTest {
  static final PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17.6-alpine");

  @DynamicPropertySource
  static void database(DynamicPropertyRegistry r) {
    pg.start();
    r.add("spring.datasource.url", pg::getJdbcUrl);
    r.add("spring.datasource.username", pg::getUsername);
    r.add("spring.datasource.password", pg::getPassword);
  }

  @Value("${local.server.port}")
  int port;

  @Autowired JdbcClient db;
  final JsonMapper json = new JsonMapper();

  class Client {
    final HttpClient http = HttpClient.newHttpClient();
    volatile String cookie = "", token = "";
    final String email = UUID.randomUUID() + "@example.test", pass = UUID.randomUUID().toString();

    JsonNode call(String method, String path, Object data, int status) throws Exception {
      var b = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api" + path));
      if (!cookie.isEmpty()) b.header("Cookie", cookie);
      if (!token.isEmpty()) b.header("X-CSRF-TOKEN", token);
      boolean form = data instanceof String;
      b.header("Content-Type", form ? "application/x-www-form-urlencoded" : "application/json");
      var response =
          http.send(
              b.method(
                      method,
                      data == null
                          ? HttpRequest.BodyPublishers.noBody()
                          : HttpRequest.BodyPublishers.ofString(
                              form ? (String) data : json.writeValueAsString(data)))
                  .build(),
              HttpResponse.BodyHandlers.ofString());
      assertEquals(status, response.statusCode(), method + " " + path + " " + response.body());
      response.headers().firstValue("set-cookie").ifPresent(c -> cookie = c.split(";")[0]);
      return response.body().isBlank() ? json.nullNode() : json.readTree(response.body());
    }

    JsonNode get(String path) throws Exception {
      return call("GET", path, null, 200);
    }

    void csrf() throws Exception {
      token = get("/csrf").get("token").asString();
    }

    void register() throws Exception {
      csrf();
      call("POST", "/signup", Map.of("email", email, "password", pass), 201);
    }

    void login() throws Exception {
      csrf();
      call("POST", "/login", "email=" + email + "&password=" + pass, 204);
      csrf();
    }

    JsonNode submit(long id, String answer) throws Exception {
      return call("POST", "/lessons/" + id + "/attempts", Map.of("answer", answer), 200);
    }
  }

  @Test
  void authenticationAndIsolation() throws Exception {
    Client a = new Client(), b = new Client();
    a.call("GET", "/history", null, 401);
    a.call("POST", "/signup", Map.of(), 403);
    a.register();
    a.call("POST", "/signup", Map.of("email", a.email, "password", a.pass), 409);
    a.call("POST", "/login", "email=" + a.email + "&password=wrong", 401);
    a.login();
    a.call("GET", "/admin", null, 403);
    a.call("PUT", "/me", Map.of("nickname", "테스터", "goal", 2, "zone", "Bad/Zone"), 400);
    a.call("PUT", "/me", Map.of("nickname", "테스터", "goal", 2, "zone", "Asia/Seoul"), 200);
    assertFalse(a.get("/catalog").toString().contains("answer"));
    String detail = a.get("/lessons/1").toString();
    assertFalse(detail.contains("explanation"));
    assertFalse(detail.contains("\"answer\""));
    assertFalse(a.submit(1, "; echo invalid").get("correct").asBoolean());
    assertFalse(a.submit(1, "df -h").get("correct").asBoolean());
    b.register();
    b.login();
    assertEquals(0, b.get("/history").size());
    assertTrue(b.get("/lessons/1").get("result").isNull());
    a.call("POST", "/logout", null, 204);
    a.call("GET", "/history", null, 401);
  }

  @Test
  void concurrentFirstAttemptAndTypes() throws Exception {
    Client a = new Client();
    a.register();
    a.login();
    try (var pool = Executors.newFixedThreadPool(6)) {
      var futures = new ArrayList<Future<JsonNode>>();
      for (int i = 0; i < 6; i++) futures.add(pool.submit(() -> a.submit(1, " df -h ")));
      for (var f : futures) assertTrue(f.get().get("correct").asBoolean());
    }
    assertEquals(1, a.get("/history").size());
    a.call("POST", "/lessons/2/attempts", Map.of("answer", "not an option"), 400);
    assertTrue(a.submit(2, "502").get("correct").asBoolean());
    assertTrue(a.submit(3, "X").get("correct").asBoolean());
    assertTrue(a.submit(7, "0").get("correct").asBoolean());
  }

  @Test
  void publicationPreservesHistory() throws Exception {
    Client admin = new Client(), reader = new Client();
    admin.register();
    db.sql("update users set role='ADMIN' where email=?").param(admin.email).update();
    admin.login();
    reader.register();
    reader.login();
    var body =
        admin
            .get("/admin")
            .get("revisions")
            .valueStream()
            .filter(v -> v.get("id").asLong() == 7)
            .findFirst()
            .orElseThrow()
            .get("body");
    long first =
        admin.call("POST", "/admin/revisions", Map.of("categoryId", 1, "body", body), 200).asLong();
    reader.call("GET", "/lessons/" + first, null, 404);
    admin.call("PUT", "/admin/revisions/" + first, Map.of("status", "PUBLISHED"), 409);
    publish(admin, first);
    assertTrue(reader.submit(first, "0").get("correct").asBoolean());
    long lesson = admin.get("/admin").get("revisions").get(0).get("lessonId").asLong();
    var changed = (tools.jackson.databind.node.ObjectNode) body.deepCopy();
    changed.put("answer", "1");
    long second =
        admin
            .call(
                "POST",
                "/admin/revisions",
                Map.of("lessonId", lesson, "categoryId", 1, "body", changed),
                200)
            .asLong();
    publish(admin, second);
    reader.call("GET", "/lessons/" + first, null, 404);
    assertEquals("0", reader.get("/history").get(0).get("answer").asString());
    assertTrue(reader.submit(second, "1").get("correct").asBoolean());
  }

  void publish(Client c, long id) throws Exception {
    for (String s : List.of("IN_REVIEW", "PUBLISHED"))
      c.call("PUT", "/admin/revisions/" + id, Map.of("status", s), 200);
  }
}
