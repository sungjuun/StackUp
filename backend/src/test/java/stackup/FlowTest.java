package stackup;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

import java.net.*;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;
import stackup.learning.LessonStore;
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
  @Autowired PasswordEncoder encoder;
  @Autowired PlatformTransactionManager transactions;
  @Autowired LessonStore lessons;
  @MockitoBean Clock clock;
  final JsonMapper json = new JsonMapper();

  @BeforeEach
  void setLearningClock() {
    when(clock.instant()).thenReturn(Instant.parse("2026-12-07T00:00:00Z"));
  }

  class Client {
    final HttpClient http = HttpClient.newHttpClient();
    volatile String cookie = "", token = "";
    final String email = UUID.randomUUID() + "@example.test", pass = UUID.randomUUID().toString();

    JsonNode call(String method, String path, Object data, int... statuses) throws Exception {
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
      assertTrue(
          Arrays.stream(statuses).anyMatch(status -> status == response.statusCode()),
          method + " " + path + " returned " + response.statusCode() + ": " + response.body());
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

    long seed() {
      return db.sql("insert into users(email,password_hash) values(?,?) returning id")
          .params(email, encoder.encode(pass))
          .query(Long.class)
          .single();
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
    a.call("GET", "/progress", null, 401);
    a.call("GET", "/activity", null, 401);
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
    assertEquals(0, b.get("/progress").path("totalXp").asLong());
    assertEquals(10, a.get("/progress").path("totalXp").asLong());
    var empty = b.get("/activity");
    assertEquals(0, empty.path("currentStreak").asLong());
    assertEquals(0, empty.path("longestStreak").asLong());
    assertEquals(365, empty.path("days").size());
    assertTrue(empty.path("days").valueStream().allMatch(day -> day.path("lessons").asLong() == 0));
    assertTrue(b.get("/lessons/1").get("result").isNull());
    a.call("POST", "/logout", null, 204);
    a.call("GET", "/history", null, 401);
  }

  @Test
  void activityUsesStoredDaysAcrossYearEndAndTimeZoneChange() throws Exception {
    Client learner = new Client();
    long user = learner.seed();
    learner.login();
    when(clock.instant()).thenReturn(Instant.parse("2027-01-01T00:00:00Z"));
    learner.get("/daily");
    for (String date :
        List.of(
            "2025-12-20",
            "2025-12-21",
            "2025-12-22",
            "2025-12-23",
            "2026-12-30",
            "2026-12-31",
            "2027-01-01",
            "2027-02-01")) {
      db.sql(
              "insert into attempts(user_id,revision_id,day,answer,correct)"
                  + " values(?,1,?,'wrong',false)")
          .params(user, LocalDate.parse(date))
          .update();
    }
    db.sql("insert into attempts(user_id,revision_id,day,answer,correct) values(?,3,?,'X',true)")
        .params(user, LocalDate.parse("2026-12-31"))
        .update();
    var first = learner.get("/activity");
    assertEquals("2027-01-01", first.path("day").asString());
    assertEquals(3, first.path("currentStreak").asLong());
    assertEquals(4, first.path("longestStreak").asLong());
    var days = first.path("days");
    assertEquals(365, days.size());
    assertEquals("2026-01-02", days.get(0).path("date").asString());
    assertEquals("2027-01-01", days.get(364).path("date").asString());
    assertEquals(1, days.get(364).path("lessons").asLong());
    assertEquals(2, days.get(363).path("lessons").asLong());
    assertEquals(0, days.get(361).path("lessons").asLong());
    assertEquals(4, days.valueStream().mapToLong(day -> day.path("lessons").asLong()).sum());
    learner.call(
        "PUT", "/me", Map.of("nickname", "학습자", "goal", 2, "zone", "America/Los_Angeles"), 200);
    assertEquals(first, learner.get("/activity"));

    when(clock.instant()).thenReturn(Instant.parse("2027-01-02T08:00:00Z"));
    var grace = learner.get("/activity");
    assertEquals("2027-01-02", grace.path("day").asString());
    assertEquals(3, grace.path("currentStreak").asLong());
    assertEquals(0, grace.path("days").get(364).path("lessons").asLong());

    when(clock.instant()).thenReturn(Instant.parse("2027-01-03T08:00:00Z"));
    assertEquals(0, learner.get("/activity").path("currentStreak").asLong());
    learner.submit(1, "df -h");
    var restarted = learner.get("/activity");
    assertEquals(1, restarted.path("currentStreak").asLong());
    assertEquals(4, restarted.path("longestStreak").asLong());
    assertEquals(1, restarted.path("days").get(364).path("lessons").asLong());
  }

  @Test
  void concurrentFirstAttemptAndTypes() throws Exception {
    Client a = new Client();
    a.register();
    a.login();
    try (var pool = Executors.newFixedThreadPool(6)) {
      var futures = new ArrayList<Future<JsonNode>>();
      for (int i = 0; i < 6; i++) futures.add(pool.submit(() -> a.submit(1, " df -h ")));
      for (var f : futures) {
        var result = f.get();
        assertTrue(result.path("correct").asBoolean());
        assertEquals(10, result.path("earnedXp").asInt());
      }
    }
    assertEquals(1, a.get("/history").size());
    a.call("POST", "/lessons/2/attempts", Map.of("answer", "not an option"), 400);
    assertEquals(10, a.get("/progress").path("totalXp").asLong());
    assertTrue(a.submit(2, "502").get("correct").asBoolean());
    assertTrue(a.submit(3, "X").get("correct").asBoolean());
    assertTrue(a.submit(7, "0").get("correct").asBoolean());
    var before = a.get("/progress");
    assertEquals(40, before.path("totalXp").asLong());
    assertEquals(1, before.path("level").asLong());
    assertEquals(40, before.path("xpInLevel").asInt());
    a.submit(4, "ROLLBACK");
    var leveled = a.get("/progress");
    assertEquals(50, leveled.path("totalXp").asLong());
    assertEquals(2, leveled.path("level").asLong());
    assertEquals(0, leveled.path("xpInLevel").asInt());
    when(clock.instant()).thenReturn(Instant.parse("2026-12-08T00:00:00Z"));
    assertEquals(0, a.submit(1, "df -h").path("earnedXp").asInt());
    assertEquals(6, a.get("/history").size());
    assertEquals(leveled, a.get("/progress"));
  }

  @Test
  void xpAndSubmissionRollBackTogether() {
    long user = new Client().seed();
    var transaction = new TransactionTemplate(transactions);
    transaction.executeWithoutResult(
        status -> {
          var result = lessons.submit(user, 1, LocalDate.parse("2026-12-07"), "df -h");
          assertEquals(10, result.earnedXp());
          status.setRollbackOnly();
        });
    assertEquals(
        0,
        db.sql("select count(*) from attempts where user_id=?")
            .param(user)
            .query(Integer.class)
            .single());
    assertEquals(
        0,
        db.sql("select count(*) from learning_xp where user_id=?")
            .param(user)
            .query(Integer.class)
            .single());
    transaction.executeWithoutResult(
        status -> lessons.submit(user, 1, LocalDate.parse("2026-12-07"), "df -h"));
    db.sql("delete from users where id=?").param(user).update();
    assertEquals(
        0,
        db.sql("select count(*) from learning_xp where user_id=?")
            .param(user)
            .query(Integer.class)
            .single());
  }

  @Test
  void dailyAssignmentIsSharedByConcurrentRequestsAndRollsOverWithSettings() throws Exception {
    Client a = new Client();
    a.call("GET", "/daily", null, 401);
    a.seed();
    a.login();
    a.call("PUT", "/me", Map.of("nickname", "테스터", "goal", 3, "zone", "Asia/Seoul"), 200);
    JsonNode feed;
    try (var pool = Executors.newFixedThreadPool(6)) {
      var requests = Collections.nCopies(6, (Callable<JsonNode>) () -> a.get("/daily"));
      var results = pool.invokeAll(requests);
      feed = results.getFirst().get();
      for (var f : results) assertEquals(feed, f.get());
    }
    assertEquals("2026-12-07", feed.path("day").asString());
    assertEquals(3, feed.path("items").size());
    assertEquals(
        3L, feed.path("items").valueStream().map(x -> x.path("id").asLong()).distinct().count());
    assertFalse(feed.toString().contains("\"answer\""));
    assertEquals(
        1,
        db.sql("select count(*) from daily_study d join users u on u.id=d.user_id where u.email=?")
            .param(a.email)
            .query(Integer.class)
            .single());
    // The security filter denies the error dispatch for unmapped API paths.
    a.call("GET", "/catalog/ids", null, 403);

    long id = feed.path("items").get(0).path("id").asLong();
    String answer = answerFor(id);
    a.submit(id, answer);
    var complete = a.get("/daily");
    assertEquals(1, complete.path("completed").asInt());
    assertTrue(complete.path("items").get(0).path("done").asBoolean());
    Client b = new Client();
    b.seed();
    b.login();
    assertEquals(0, b.get("/daily").path("completed").asInt());
    a.call("PUT", "/me", Map.of("nickname", "테스터", "goal", 1, "zone", "America/Los_Angeles"), 200);
    a.login();
    when(clock.instant()).thenReturn(Instant.parse("2026-12-07T15:00:00Z"));
    assertEquals(complete.path("items"), a.get("/daily").path("items"));
    when(clock.instant()).thenReturn(Instant.parse("2026-12-08T08:00:00Z"));
    var tomorrow = a.get("/daily");
    assertEquals("2026-12-08", tomorrow.path("day").asString());
    assertEquals(1, tomorrow.path("assigned").asInt());
    assertEquals(0, tomorrow.path("completed").asInt());
    a.call(
        "POST", "/lessons/" + id + "/attempts", Map.of("answer", answer, "day", "2026-12-07"), 409);
    assertEquals(1, a.get("/history").size());
    assertEquals("2026-12-07", a.get("/history").get(0).path("day").asString());
    assertTrue(a.get("/lessons/" + id).path("result").isNull());
    assertEquals("2026-12-08", a.submit(id, answer).path("day").asString());
  }

  private String answerFor(long id) {
    return db.sql("select body->>'answer' from revisions where id=?")
        .param(id)
        .query(String.class)
        .single();
  }

  @Test
  void dailyKeepsArchivedCompletionAndOnlyReplacesUnavailablePendingSlots() throws Exception {
    Client admin = editor(), learner = new Client();
    learner.register();
    learner.login();
    var initial = learner.get("/daily").path("items");
    long done = initial.get(0).path("id").asLong(), pending = initial.get(1).path("id").asLong();
    long completedLesson = initial.get(0).path("lessonId").asLong();
    learner.submit(done, answerFor(done));
    long replacement = publishRevisionOf(admin, done);
    learner.call("GET", "/lessons/" + done, null, 404);
    learner.call("POST", "/lessons/" + done + "/attempts", Map.of("answer", answerFor(done)), 404);

    var afterPublish = learner.get("/daily");
    assertEquals(1, afterPublish.path("completed").asInt());
    assertEquals(2, afterPublish.path("assigned").asInt());
    assertEquals(pending, afterPublish.path("items").get(0).path("id").asLong());
    assertEquals(answerFor(done), learner.get("/history").get(0).path("answer").asString());
    publishRevisionOf(admin, pending);

    var repaired = learner.get("/daily");
    assertEquals(1, repaired.path("completed").asInt());
    assertEquals(2, repaired.path("assigned").asInt());
    var card = repaired.path("items").get(0);
    assertNotEquals(pending, card.path("id").asLong());
    assertNotEquals(replacement, card.path("id").asLong());
    assertNotEquals(completedLesson, card.path("lessonId").asLong());
    assertEquals(repaired, learner.get("/daily"));
    long category =
        db.sql("select category_id from lessons where id=?")
            .param(card.path("lessonId").asLong())
            .query(Long.class)
            .single();
    setCategory(admin, category, false);
    try {
      learner.call("GET", "/lessons/" + card.path("id").asLong(), null, 404);
      var afterDisable = learner.get("/daily");
      assertEquals(1, afterDisable.path("completed").asInt());
      assertNotEquals(card.path("id"), afterDisable.path("items").get(0).path("id"));
    } finally {
      setCategory(admin, category, true);
      admin.call("PUT", "/admin/revisions/" + replacement, Map.of("status", "ARCHIVED"), 200);
      // Restore seed visibility in this isolated fixture for independent test methods.
      db.sql(
              "update revisions set status='ARCHIVED' where lesson_id=(select lesson_id from"
                  + " revisions where id=?) and status='PUBLISHED'")
          .param(pending)
          .update();
      db.sql("update revisions set status='PUBLISHED' where id in (?,?)")
          .params(done, pending)
          .update();
    }
  }

  private long publishRevisionOf(Client admin, long id) throws Exception {
    long lesson =
        db.sql("select lesson_id from revisions where id=?").param(id).query(Long.class).single();
    long category =
        db.sql("select category_id from lessons where id=?")
            .param(lesson)
            .query(Long.class)
            .single();
    var body =
        json.readTree(
            db.sql("select body::text from revisions where id=?")
                .param(id)
                .query(String.class)
                .single());
    long revision =
        admin
            .call(
                "POST",
                "/admin/revisions",
                Map.of("lessonId", lesson, "categoryId", category, "body", body),
                200)
            .asLong();
    publish(admin, revision);
    return revision;
  }

  private void setCategory(Client admin, long id, boolean active) throws Exception {
    String name =
        db.sql("select name from categories where id=?").param(id).query(String.class).single();
    admin.call("POST", "/admin/categories", Map.of("id", id, "name", name, "active", active), 200);
  }

  @Test
  void dailyCanFillAnEmptyCatalogLaterAndRecognizeAnExistingAttempt() throws Exception {
    Client learner = new Client();
    long user = learner.seed();
    learner.login();
    var active =
        db.sql("update categories set active=false where active returning id")
            .query(Long.class)
            .list();
    long category =
        db.sql("insert into categories(name,active) values('Daily fixture',false) returning id")
            .query(Long.class)
            .single();
    long lesson =
        db.sql("insert into lessons(category_id) values(?) returning id")
            .param(category)
            .query(Long.class)
            .single();
    long revision =
        db.sql(
                """
                insert into revisions(lesson_id,version,status,body,published_at)
                select ?,1,'PUBLISHED',body,now() from revisions where id=1 returning id
                """)
            .param(lesson)
            .query(Long.class)
            .single();
    db.sql(
            "insert into attempts(user_id,revision_id,day,answer,correct) values(?,?,?,'df"
                + " -h',true)")
        .params(user, revision, LocalDate.parse("2026-12-07"))
        .update();
    try {
      var empty = learner.get("/daily");
      assertEquals(0, empty.path("assigned").asInt());
      assertEquals(0, empty.path("items").size());
      db.sql("update categories set active=true where id=?").param(category).update();
      var partial = learner.get("/daily");
      assertEquals(1, partial.path("assigned").asInt());
      assertEquals(1, partial.path("completed").asInt());
      assertTrue(partial.path("items").get(0).path("done").asBoolean());
      db.sql("update categories set active=false where id=?").param(category).update();
      var retired = learner.get("/daily");
      assertEquals(1, retired.path("assigned").asInt());
      assertEquals(1, retired.path("completed").asInt());
      assertEquals(0, retired.path("items").size());
    } finally {
      db.sql("update categories set active=false where id=?").param(category).update();
      for (long id : active)
        db.sql("update categories set active=true where id=?").param(id).update();
    }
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
    long tag = admin.call("POST", "/admin/tags", Map.of("name", "운영 검사"), 200).asLong();
    long first =
        admin
            .call(
                "POST",
                "/admin/revisions",
                Map.of("categoryId", 1, "body", body, "tagIds", List.of(tag)),
                200)
            .asLong();
    reader.call("GET", "/lessons/" + first, null, 404);
    reader.call("POST", "/lessons/" + first + "/reports", Map.of("reason", "비공개"), 404);
    assertFalse(
        reader.get("/catalog/tags").valueStream().anyMatch(t -> t.path("id").asLong() == tag));
    admin.call("PUT", "/admin/revisions/" + first, Map.of("status", "PUBLISHED"), 409);
    admin.call("PUT", "/admin/revisions/" + first, Map.of("status", "IN_REVIEW"), 200);
    reader.call("POST", "/admin/revisions/" + first + "/review", null, 403);
    admin.call("POST", "/admin/revisions/" + first + "/review", null, 200);
    var reviewed = admin.get("/admin").path("revisions").get(0);
    assertTrue(reviewed.path("reviewerId").asLong() > 0);
    admin.call("PUT", "/admin/revisions/" + first, Map.of("status", "PUBLISHED"), 200);
    assertEquals(
        reviewed.path("reviewedAt"),
        admin.get("/admin").path("revisions").get(0).path("reviewedAt"));
    assertEquals(first, new Client().get("/catalog?tag=" + tag).get(0).path("id").asLong());
    assertEquals("운영 검사", reader.get("/lessons/" + first).path("tags").get(0).asString());
    String report = "/lessons/" + first + "/reports";
    reader.call("POST", report, Map.of("reason", "설명에서 확인이 필요한 부분"), 201);
    reader.call("POST", report, Map.of("reason", "재전송"), 409);
    reader.call("GET", "/admin/reports", null, 403);
    var ticket = admin.get("/admin/reports").get(0);
    assertEquals(first, ticket.path("revisionId").asLong());
    assertFalse(ticket.has("reporterId"));
    String resolve = "/admin/reports/" + ticket.path("id").asLong() + "/resolve";
    admin.call("PUT", resolve, null, 204);
    admin.call("PUT", resolve, null, 204);
    assertEquals(0, admin.get("/admin/reports").size());
    assertEquals(ticket.path("id"), admin.get("/admin/reports?resolved=true").get(0).path("id"));
    reader.call("GET", "/admin/audit", null, 403);
    assertEquals(
        1L,
        admin
            .get("/admin/audit")
            .valueStream()
            .filter(event -> event.path("action").asString().equals("REPORT_RESOLVED"))
            .count());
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
    reader.call("POST", report, Map.of("reason", "보관 기록"), 404);
    assertEquals(second, reader.get("/catalog?tag=" + tag).get(0).path("id").asLong());
    assertEquals("0", reader.get("/history").get(0).get("answer").asString());
    var revised = reader.submit(second, "1");
    assertTrue(revised.path("correct").asBoolean());
    assertEquals(0, revised.path("earnedXp").asInt());
    assertEquals(10, reader.get("/progress").path("totalXp").asLong());
    var activity = reader.get("/activity");
    assertEquals(1, activity.path("currentStreak").asLong());
    assertEquals(1, activity.path("days").get(364).path("lessons").asLong());
  }

  @Test
  void bulkPreviewRejectsDuplicatesAndCommitsExactlyOneConcurrentBatch() throws Exception {
    Client admin = new Client();
    long actor = admin.seed();
    db.sql("update users set role='ADMIN' where id=?").param(actor).update();
    admin.login();
    long category =
        admin
            .call("POST", "/admin/categories", Map.of("name", "Import QA", "active", true), 200)
            .asLong();
    var first =
        (tools.jackson.databind.node.ObjectNode)
            json.readTree(
                db.sql("select body::text from revisions where id=1").query(String.class).single());
    first.put("title", "Import sample");
    var second = first.deepCopy().put("title", "Import second");
    var bad = second.deepCopy().put("source", "http://example.test");
    var valid =
        Map.of(
            "items",
            List.of(
                Map.of("categoryId", category, "body", first),
                Map.of("categoryId", category, "body", second)));
    var invalid =
        Map.of(
            "items",
            List.of(
                Map.of("categoryId", category, "body", first),
                Map.of("categoryId", category, "body", bad)));
    var duplicate =
        Map.of(
            "items",
            List.of(
                Map.of("categoryId", category, "body", first),
                Map.of(
                    "categoryId",
                    category,
                    "body",
                    first.deepCopy().put("title", " IMPORT SAMPLE "))));
    String endpoint = "/admin/import/";
    assertTrue(admin.call("POST", endpoint + "preview", valid, 200).path("ready").asBoolean());
    assertFalse(admin.call("POST", endpoint + "preview", duplicate, 200).path("ready").asBoolean());
    assertFalse(admin.call("POST", endpoint + "commit", invalid, 409).path("ready").asBoolean());
    assertEquals(
        0,
        db.sql("select count(*) from lessons where category_id=?")
            .param(category)
            .query(Integer.class)
            .single());
    try (var pool = Executors.newFixedThreadPool(2)) {
      var requests =
          Collections.nCopies(
              2,
              (Callable<JsonNode>) () -> admin.call("POST", endpoint + "commit", valid, 201, 409));
      var futures = pool.invokeAll(requests);
      int inserted =
          futures.get(0).get().path("revisionIds").size()
              + futures.get(1).get().path("revisionIds").size();
      assertEquals(2, inserted);
    }
    assertFalse(admin.call("POST", endpoint + "preview", valid, 200).path("ready").asBoolean());
    assertEquals(
        2,
        db.sql("select count(*) from lessons where category_id=?")
            .param(category)
            .query(Integer.class)
            .single());
    assertEquals(0, admin.get("/catalog?category=Import%20QA").size());
  }

  Client editor() throws Exception {
    Client c = new Client();
    long id = c.seed();
    db.sql("update users set role='ADMIN' where id=?").param(id).update();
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
    c.call("PUT", "/me", Map.of("nickname", "wrong", "goal", 1, "zone", "UTC"), 403);
    c.csrf();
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
