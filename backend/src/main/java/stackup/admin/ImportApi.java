package stackup.admin;

import jakarta.validation.Validator;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@RestController
@RequestMapping("/api/admin/import")
class ImportApi {
  private static final Set<String> ITEM_FIELDS = Set.of("categoryId", "body", "tagIds");
  private static final Set<String> NON_TEXT_FIELDS = Set.of("minutes", "options", "reasons");
  private static final Set<String> BODY_FIELDS =
      Set.of(
          "title",
          "summary",
          "minutes",
          "level",
          "concept",
          "example",
          "caution",
          "source",
          "kind",
          "question",
          "options",
          "answer",
          "explanation",
          "reasons");
  private final JdbcClient db;
  private final Publishing publishing;
  private final JsonMapper json;
  private final Validator validator;

  ImportApi(JdbcClient db, Publishing publishing, JsonMapper json, Validator validator) {
    this.db = db;
    this.publishing = publishing;
    this.json = json;
    this.validator = validator;
  }

  record Row(int row, String title, List<String> errors) {}

  record Result(boolean ready, List<Row> rows, List<Long> revisionIds) {}

  private record Candidate(AdminApi.Draft draft, String title, List<String> errors) {}

  private record TitleKey(long categoryId, String title) {}

  @PostMapping("/preview")
  Result preview(@RequestBody JsonNode batch) {
    return check(parseBatch(batch));
  }

  @PostMapping("/commit")
  @Transactional
  public ResponseEntity<Result> commit(Principal principal, @RequestBody JsonNode batch) {
    long actor = Long.parseLong(principal.getName());
    publishing.requireEditor(actor);
    var candidates = parseBatch(batch);
    publishing.lockCategories(
        candidates.stream()
            .map(Candidate::draft)
            .filter(Objects::nonNull)
            .map(AdminApi.Draft::categoryId)
            .distinct()
            .toList());
    var preview = check(candidates);
    if (!preview.ready()) return ResponseEntity.status(HttpStatus.CONFLICT).body(preview);
    var ids = candidates.stream().map(c -> publishing.createDraft(actor, c.draft())).toList();
    return ResponseEntity.status(HttpStatus.CREATED).body(new Result(true, preview.rows(), ids));
  }

  private static boolean only(JsonNode node, Set<String> fields) {
    return node != null
        && node.isObject()
        && fields.stream().filter(node::has).count() == node.size();
  }

  private List<Candidate> parseBatch(JsonNode batch) {
    if (!only(batch, Set.of("items"))) throw new IllegalArgumentException();
    var items = batch.path("items");
    if (!items.isArray() || items.size() < 1 || items.size() > 20)
      throw new IllegalArgumentException();
    var rows = new ArrayList<Candidate>();
    items.forEach(item -> rows.add(parse(item)));
    return rows;
  }

  private static boolean numeric(JsonNode node) {
    return node.isIntegralNumber() && node.canConvertToLong();
  }

  private static boolean arrayOf(JsonNode node, java.util.function.Predicate<JsonNode> test) {
    return node.isArray() && node.valueStream().allMatch(test);
  }

  private Candidate parse(JsonNode node) {
    var errors = new ArrayList<String>();
    JsonNode body = node == null ? null : node.get("body");
    if (!only(node, ITEM_FIELDS) || !only(body, BODY_FIELDS)) {
      errors.add("categoryId, tagIds 또는 body 필드를 확인하세요.");
      return new Candidate(null, "", errors);
    }
    if (!numeric(node.path("categoryId"))
        || node.hasNonNull("tagIds") && !arrayOf(node.path("tagIds"), ImportApi::numeric)
        || !body.path("minutes").isIntegralNumber()
        || !body.path("minutes").canConvertToInt()
        || !arrayOf(body.path("options"), JsonNode::isString)
        || !arrayOf(body.path("reasons"), JsonNode::isString)
        || BODY_FIELDS.stream()
            .filter(field -> !NON_TEXT_FIELDS.contains(field))
            .anyMatch(field -> !body.path(field).isString())) {
      errors.add("카테고리 ID, 본문과 태그의 JSON 타입을 확인하세요.");
      return new Candidate(null, "", errors);
    }
    try {
      var draft = json.treeToValue(node, AdminApi.Draft.class);
      validator.validate(draft).stream()
          .map(v -> v.getPropertyPath().toString())
          .distinct()
          .sorted()
          .forEach(field -> errors.add(field + " 항목을 확인하세요."));
      if (errors.isEmpty()) {
        try {
          draft.body().check();
        } catch (IllegalArgumentException e) {
          errors.add("HTTPS 출처, 정답과 보기, 보기 해설을 확인하세요.");
        }
      }
      return new Candidate(errors.isEmpty() ? draft : null, draft.body().title(), errors);
    } catch (JacksonException e) {
      errors.add("JSON 항목의 타입을 확인하세요.");
      return new Candidate(null, "", errors);
    }
  }

  private Result check(List<Candidate> candidates) {
    var titleRows = new HashMap<TitleKey, List<Candidate>>();
    for (var candidate : candidates) {
      var draft = candidate.draft();
      if (draft == null) continue;
      if (db.sql("select id from categories where id=?")
          .param(draft.categoryId())
          .query(Long.class)
          .optional()
          .isEmpty()) {
        candidate.errors().add("카테고리가 존재하지 않습니다.");
      }
      if (draft.tagIds() != null && !draft.tagIds().isEmpty()) {
        var tags = new HashSet<>(draft.tagIds());
        if (tags.size() != draft.tagIds().size()
            || db.sql("select count(*) from tags where id in (:ids)")
                    .param("ids", tags)
                    .query(Integer.class)
                    .single()
                != tags.size()) {
          candidate.errors().add("태그가 존재하지 않거나 중복되었습니다.");
        }
      }
      String title =
          db.sql("select lower(btrim(cast(? as text)))")
              .param(candidate.title())
              .query(String.class)
              .single();
      titleRows
          .computeIfAbsent(new TitleKey(draft.categoryId(), title), key -> new ArrayList<>())
          .add(candidate);
    }
    titleRows.forEach(
        (key, matches) -> {
          if (matches.size() > 1) matches.forEach(c -> c.errors().add("묶음에 같은 카테고리와 제목이 있습니다."));
          boolean exists =
              db.sql(
                      """
                      select exists(select 1 from revisions r join lessons l on l.id=r.lesson_id
                        where l.category_id=? and lower(btrim(r.body->>'title'))=?)
                      """)
                  .params(key.categoryId(), key.title())
                  .query(Boolean.class)
                  .single();
          if (exists) matches.forEach(c -> c.errors().add("이 카테고리에 같은 제목이 이미 있습니다."));
        });
    var rows = new ArrayList<Row>();
    for (int i = 0; i < candidates.size(); i++) {
      var candidate = candidates.get(i);
      rows.add(new Row(i + 1, candidate.title(), List.copyOf(candidate.errors())));
    }
    return new Result(rows.stream().allMatch(row -> row.errors().isEmpty()), rows, List.of());
  }
}
