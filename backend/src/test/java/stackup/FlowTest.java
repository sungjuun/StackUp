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
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class FlowTest {
  static final PostgreSQLContainer pg = new PostgreSQLContainer("postgres:17.12-alpine");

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

  Client editor() throws Exception {
    Client c = new Client();
    c.register();
    db.sql("update users set role='ADMIN' where email=?").param(c.email).update();
    c.login();
    return c;
  }

  @Test
  void revokedRoleAndReusedEmailDoNotInheritSessions() throws Exception {
    Client c = editor();
    c.get("/admin");
    db.sql("update users set role='USER' where email=?").param(c.email).update();
    c.call("GET", "/admin", null, 403);
    c.call("POST", "/admin/categories", Map.of("name", "blocked", "active", true), 403);
    db.sql("delete from users where email=?").param(c.email).update();
    Client replacement = new Client();
    replacement.csrf();
    replacement.call(
        "POST", "/signup", Map.of("email", c.email, "password", replacement.pass), 201);
    c.call("GET", "/history", null, 401);
    c.call("PUT", "/me", Map.of("nickname", "wrong", "goal", 1, "zone", "UTC"), 401);
  }

  @Test
  void olderReviewCannotReplacePublishedOrArchivedNewerVersion() throws Exception {
    Client c = editor();
    var body = c.get("/admin").get("revisions").get(0).get("body");
    long first =
        c.call("POST", "/admin/revisions", Map.of("categoryId", 1, "body", body), 200).asLong();
    long lesson = c.get("/admin").get("revisions").get(0).get("lessonId").asLong();
    long second =
        c.call(
                "POST",
                "/admin/revisions",
                Map.of("categoryId", 1, "lessonId", lesson, "body", body),
                200)
            .asLong();
    String path = "/admin/revisions/" + first;
    c.call("PUT", path, Map.of("status", "IN_REVIEW"), 200);
    publish(c, second);
    c.call("PUT", path, Map.of("status", "PUBLISHED"), 409);
    c.get("/lessons/" + second);
    c.call("PUT", "/admin/revisions/" + second, Map.of("status", "ARCHIVED"), 200);
    c.call("PUT", path, Map.of("status", "PUBLISHED"), 409);
    c.call("POST", "/lessons/" + second + "/attempts", Map.of("answer", "x"), 404);
  }

  @Test
  void oversizedChunkedJsonAndUnsafeLinksAreRejected() throws Exception {
    Client c = editor();
    var body =
        (tools.jackson.databind.node.ObjectNode)
            c.get("/admin").get("revisions").get(0).get("body").deepCopy();
    body.put("source", "javascript:alert(1)");
    c.call("POST", "/admin/revisions", Map.of("categoryId", 1, "body", body), 400);
    for (int size : new int[] {32, 70000}) {
      byte[] payload =
          ("{\"nickname\":\"tester\",\"goal\":1,\"zone\":\"UTC\"}" + " ".repeat(size)).getBytes();
      var req =
          HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/me"))
              .header("Cookie", c.cookie)
              .header("X-CSRF-TOKEN", c.token)
              .header("Content-Type", "application/json")
              .PUT(
                  HttpRequest.BodyPublishers.ofInputStream(
                      () -> new java.io.ByteArrayInputStream(payload)))
              .build();
      assertEquals(
          size > 65536 ? 413 : 200,
          c.http.send(req, HttpResponse.BodyHandlers.discarding()).statusCode());
    }
  }

  @Test
  @Order(Integer.MAX_VALUE)
  void cursorPagesAndHistoryRetainTheOriginalQuestion() throws Exception {
    Client c = editor();
    long category =
        c.call("POST", "/admin/categories", Map.of("name", "Paging", "active", true), 200).asLong();
    var body = c.get("/admin").get("revisions").get(0).get("body");
    for (int i = 0; i < 25; i++) {
      long id =
          c.call("POST", "/admin/revisions", Map.of("categoryId", category, "body", body), 200)
              .asLong();
      publish(c, id);
      c.submit(id, body.get("answer").asString());
    }
    var page = c.get("/catalog?category=Paging");
    assertEquals(24, page.size());
    assertEquals(
        1, c.get("/catalog?category=Paging&after=" + page.get(23).get("lessonId").asLong()).size());
    var history = c.get("/history");
    assertEquals(20, history.size());
    assertEquals(body.get("question"), history.get(0).get("question"));
    assertEquals(5, c.get("/history?before=" + history.get(19).get("id").asLong()).size());
    assertEquals(3, c.get("/history?limit=3").size());
    c.call("GET", "/history?limit=1000", null, 400);
    var admin = c.get("/admin");
    assertEquals(20, admin.get("revisions").size());
    assertTrue(c.get("/admin?before=" + admin.get("next").asLong()).get("revisions").size() >= 5);
    c.call(
        "POST",
        "/admin/categories",
        Map.of("id", category, "name", "Paging", "active", false),
        200);
    assertEquals(0, c.get("/catalog?category=Paging").size());
    assertEquals(20, c.get("/history").size());
  }

  void publish(Client c, long id) throws Exception {
    for (String s : List.of("IN_REVIEW", "PUBLISHED"))
      c.call("PUT", "/admin/revisions/" + id, Map.of("status", s), 200);
  }
}
