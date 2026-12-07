import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, kinds, message, Tag } from "./api";
import { Failure } from "./ui";
import {
  AuditLog,
  ContentImport,
  Reports,
  TagDictionary,
} from "./admin-operations";

type Category = { id: number; name: string; active: boolean };
const blank = {
  title: "",
  summary: "",
  minutes: 3,
  level: "입문",
  concept: "",
  example: "",
  caution: "",
  source: "",
  kind: "SINGLE",
  question: "",
  options: ["", ""],
  reasons: ["", ""],
  answer: "",
  explanation: "",
};
type Revision = {
  id: number;
  lessonId: number;
  categoryId: number;
  version: number;
  status: string;
  body: typeof blank;
  tagIds: number[];
  reviewerId: number | null;
  reviewedAt: string | null;
};
const views = [
  "학습 버전",
  "태그 관리",
  "신고 검토",
  "감사 로그",
  "JSON 일괄 등록",
] as const;
const status: Record<string, string> = {
  DRAFT: "초안",
  IN_REVIEW: "검토 중",
  PUBLISHED: "공개",
  ARCHIVED: "보관",
};
const fields = {
  title: "제목",
  summary: "한 줄 소개",
  concept: "핵심 개념",
  example: "실무 사례",
  caution: "주의점",
  source: "HTTPS 출처",
  question: "확인 문제",
  answer: "정답",
  explanation: "정답 해설",
};
export default function Admin() {
  const q = useInfiniteQuery({
    queryKey: ["admin"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      api<{
        categories: Category[];
        tags: Tag[];
        revisions: Revision[];
        next: number | null;
      }>("/admin" + (pageParam ? "?before=" + pageParam : "")),
    getNextPageParam: (page) => page.next ?? undefined,
  });
  const [edit, set] = useState<Revision | null | undefined>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [view, setView] = useState<(typeof views)[number]>("학습 버전");
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>관리 자료를 불러오는 중…</p>;
  const categories = q.data.pages[0].categories,
    tags = q.data.pages[0].tags,
    revisions = q.data.pages.flatMap((p) => p.revisions);
  async function send(path: string, data: unknown, method = "POST") {
    wait(true);
    fail("");
    try {
      await api("/admin/" + path, method, data);
      await q.refetch();
      set(undefined);
      window.scrollTo(0, 0);
      return true;
    } catch (e) {
      fail(message(e));
      return false;
    } finally {
      wait(false);
    }
  }
  return (
    <section className="study">
      <h1>콘텐츠 관리</h1>
      <p className="alert" role="alert">
        {error}
      </p>
      {edit === undefined && (
        <div className="filters" role="group" aria-label="콘텐츠 운영">
          {views.map((name) => (
            <button
              key={name}
              aria-pressed={view === name}
              disabled={busy}
              onClick={() => {
                fail("");
                setView(name);
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {edit !== undefined ? (
        <Editor
          categories={categories}
          tags={tags}
          initial={edit}
          busy={busy}
          cancel={() => set(undefined)}
          save={(data) => send("revisions", data)}
        />
      ) : view === "태그 관리" ? (
        <TagDictionary
          tags={tags}
          busy={busy}
          save={(tag) => send("tags", tag)}
        />
      ) : view === "신고 검토" ? (
        <Reports />
      ) : view === "감사 로그" ? (
        <AuditLog />
      ) : view === "JSON 일괄 등록" ? (
        <ContentImport categories={categories} refresh={() => q.refetch()} />
      ) : (
        <>
          <details className="panel">
            <summary>카테고리 관리</summary>
            {[...categories, { id: 0, name: "", active: true }].map((c) => (
              <form
                className="row category"
                key={JSON.stringify(c)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const f = new FormData(form);
                  void send("categories", {
                    id: c.id || null,
                    name: f.get("name"),
                    active: f.has("active"),
                  }).then((ok) => {
                    if (ok && !c.id) form.reset();
                  });
                }}
              >
                <input
                  name="name"
                  aria-label={c.id ? c.name + " 이름" : "새 카테고리 이름"}
                  required
                  maxLength={40}
                  defaultValue={c.name}
                />
                <label>
                  <input
                    name="active"
                    type="checkbox"
                    defaultChecked={c.active}
                  />{" "}
                  활성
                </label>
                <button disabled={busy}>{c.id ? "저장" : "추가"}</button>
              </form>
            ))}
          </details>
          <button className="primary" onClick={() => set(null)}>
            새 학습 작성
          </button>
          {revisions.map((r) => (
            <details className="panel" key={r.id}>
              <summary>
                {r.body.title} · v{r.version} · {status[r.status]}
              </summary>
              <Preview b={r.body} />
              {!!r.tagIds.length && (
                <p>
                  {r.tagIds
                    .map((id) => tags.find((tag) => tag.id === id)?.name)
                    .join(" · ")}
                </p>
              )}
              {r.reviewedAt && (
                <p>
                  검토{" "}
                  {r.reviewerId == null
                    ? "계정 삭제됨"
                    : "관리자 #" + r.reviewerId}{" "}
                  ·{" "}
                  <time dateTime={r.reviewedAt}>
                    {new Date(r.reviewedAt).toLocaleString("ko-KR")}
                  </time>
                </p>
              )}
              <div className="actions">
                <button
                  onClick={() => {
                    set(r);
                    window.scrollTo(0, 0);
                  }}
                >
                  수정본 작성
                </button>
                {["DRAFT", "IN_REVIEW"].includes(r.status) && (
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() =>
                      send(
                        "revisions/" + r.id,
                        {
                          status:
                            r.status === "DRAFT" ? "IN_REVIEW" : "PUBLISHED",
                        },
                        "PUT",
                      )
                    }
                  >
                    {r.status === "DRAFT" ? "검토 요청" : "공개하기"}
                  </button>
                )}
                {r.status === "IN_REVIEW" && !r.reviewedAt && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      send("revisions/" + r.id + "/review", undefined)
                    }
                  >
                    검토 완료 기록
                  </button>
                )}
                {r.status !== "ARCHIVED" && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          "이 버전을 보관할까요? 학습 목록에서 사라집니다.",
                        )
                      )
                        void send(
                          "revisions/" + r.id,
                          { status: "ARCHIVED" },
                          "PUT",
                        );
                    }}
                  >
                    보관
                  </button>
                )}
              </div>
            </details>
          ))}
          {q.hasNextPage && (
            <button
              disabled={busy || q.isFetchingNextPage}
              onClick={() => q.fetchNextPage()}
            >
              이전 버전 더 보기
            </button>
          )}
        </>
      )}
    </section>
  );
}
function Preview({ b }: { b: typeof blank }) {
  return (
    <div className="prose">
      <h2>{b.title}</h2>
      <p>
        {b.level} · {b.minutes}분 · {b.summary}
      </p>
      <p>{b.concept}</p>
      <p>{b.example}</p>
      <p>{b.caution}</p>
      <p>{b.source}</p>
      <h3>{b.question}</h3>
      {b.options.map((o, i) => (
        <p key={i}>
          {o} · {b.reasons[i]}
        </p>
      ))}
      <p>
        정답 {b.answer} · {b.explanation}
      </p>
    </div>
  );
}
function Editor({
  categories,
  tags,
  initial,
  busy,
  cancel,
  save,
}: {
  categories: Category[];
  tags: Tag[];
  initial: Revision | null;
  busy: boolean;
  cancel: () => void;
  save: (data: unknown) => void;
}) {
  const [b, set] = useState(initial?.body || blank),
    [cat, choose] = useState(initial?.categoryId || categories[0]?.id);
  const [tagIds, setTagIds] = useState(initial?.tagIds || []);
  const limits = {
    title: 100,
    summary: 180,
    concept: 3000,
    example: 2000,
    caution: 1000,
    source: 500,
    question: 1200,
    answer: 300,
    explanation: 1500,
  };
  function field(k: keyof typeof fields) {
    return (
      <label key={k}>
        {fields[k]}
        <textarea
          maxLength={limits[k]}
          rows={["concept", "example", "question"].includes(k) ? 4 : 2}
          required
          value={b[k]}
          onChange={(e) => set({ ...b, [k]: e.target.value })}
        />
      </label>
    );
  }
  return (
    <form
      className="form panel"
      onSubmit={(e) => {
        e.preventDefault();
        save({
          lessonId: initial?.lessonId,
          categoryId: cat,
          tagIds,
          body: {
            ...b,
            answer: b.answer.trim(),
            source: b.source.trim(),
            options: b.options.map((o) => o.trim()),
          },
        });
      }}
    >
      <h2>{initial ? "새 버전 작성" : "새 학습 작성"}</h2>
      <label>
        카테고리
        <select
          required
          value={cat}
          disabled={!!initial}
          onChange={(e) => choose(+e.target.value)}
        >
          {categories.map((c) => (
            <option value={c.id} key={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {!!tags.length && (
        <fieldset>
          <legend>태그 (최대 5개)</legend>
          {tags.map((tag) => (
            <label className="option" key={tag.id}>
              <input
                type="checkbox"
                checked={tagIds.includes(tag.id)}
                disabled={tagIds.length >= 5 && !tagIds.includes(tag.id)}
                onChange={(e) =>
                  setTagIds(
                    e.target.checked
                      ? [...tagIds, tag.id]
                      : tagIds.filter((id) => id !== tag.id),
                  )
                }
              />
              {tag.name}
            </label>
          ))}
        </fieldset>
      )}
      {field("title")}
      {field("summary")}
      <label>
        난이도
        <select
          value={b.level}
          onChange={(e) => set({ ...b, level: e.target.value })}
        >
          {["입문", "초급", "중급"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        예상 시간(분)
        <input
          type="number"
          required
          min={1}
          max={10}
          value={b.minutes}
          onChange={(e) => set({ ...b, minutes: +e.target.value })}
        />
      </label>
      {field("concept")}
      {field("example")}
      {field("caution")}
      {field("source")}
      <label>
        유형
        <select
          value={b.kind}
          onChange={(e) => {
            const kind = e.target.value,
              options =
                kind === "OX" ? ["O", "X"] : kind === "SINGLE" ? ["", ""] : [];
            set({
              ...b,
              kind,
              options,
              reasons: options.map(() => ""),
              answer: "",
            });
          }}
        >
          {Object.entries(kinds).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {field("question")}
      {b.options.map((o, i) => (
        <div key={i}>
          <label>
            보기 {i + 1}
            <input
              required
              maxLength={300}
              readOnly={b.kind === "OX"}
              value={o}
              onChange={(e) =>
                set({
                  ...b,
                  answer: "",
                  options: b.options.map((v, j) =>
                    i === j ? e.target.value : v,
                  ),
                })
              }
            />
          </label>
          <label>
            보기 해설
            <input
              required
              maxLength={500}
              value={b.reasons[i]}
              onChange={(e) =>
                set({
                  ...b,
                  reasons: b.reasons.map((v, j) =>
                    i === j ? e.target.value : v,
                  ),
                })
              }
            />
          </label>
        </div>
      ))}
      {b.kind === "SINGLE" && (
        <div className="row">
          <button
            type="button"
            disabled={b.options.length >= 6}
            onClick={() =>
              set({
                ...b,
                options: [...b.options, ""],
                reasons: [...b.reasons, ""],
              })
            }
          >
            보기 추가
          </button>
          <button
            type="button"
            disabled={b.options.length <= 2}
            onClick={() =>
              set({
                ...b,
                options: b.options.slice(0, -1),
                reasons: b.reasons.slice(0, -1),
                answer: "",
              })
            }
          >
            마지막 보기 삭제
          </button>
        </div>
      )}
      {b.options.length ? (
        <label>
          정답
          <select
            required
            value={b.answer}
            onChange={(e) => set({ ...b, answer: e.target.value })}
          >
            <option value="">선택하세요</option>
            {b.options.map((o, i) => (
              <option key={i}>{o}</option>
            ))}
          </select>
        </label>
      ) : (
        field("answer")
      )}
      {field("explanation")}
      <details>
        <summary>미리보기</summary>
        <Preview b={b} />
      </details>
      <button className="primary" disabled={busy}>
        초안 저장
      </button>
      <button type="button" onClick={cancel}>
        취소
      </button>
    </form>
  );
}
