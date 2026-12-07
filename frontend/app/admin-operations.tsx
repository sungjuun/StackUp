import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { api, ApiError, message, pageOf, Tag } from "./api";
import { Failure } from "./ui";

export function TagDictionary({
  tags,
  busy,
  save,
}: {
  tags: Tag[];
  busy: boolean;
  save: (tag: { id?: number; name: string }) => Promise<boolean>;
}) {
  return (
    <section className="panel study">
      <h2>태그 관리</h2>
      {[{ id: 0, name: "" }, ...tags].map((tag) => (
        <form
          className="row category"
          key={JSON.stringify(tag)}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const name = String(new FormData(form).get("name") ?? "").trim();
            if (
              name &&
              (await save({ id: tag.id || undefined, name })) &&
              !tag.id
            )
              form.reset();
          }}
        >
          <input
            name="name"
            aria-label={tag.id ? tag.name + " 태그 이름" : "새 태그 이름"}
            required
            maxLength={40}
            defaultValue={tag.name}
          />
          <button disabled={busy}>{tag.id ? "이름 저장" : "태그 추가"}</button>
        </form>
      ))}
    </section>
  );
}

type Report = {
  id: number;
  revisionId: number;
  version: number;
  title: string;
  reason: string;
  createdAt: string;
  resolvedAt: string | null;
};

type Audit = {
  id: number;
  actor: number | null;
  action: string;
  target: number;
  createdAt: string;
};

const auditActions: Record<string, string> = {
  CATEGORY: "카테고리 저장",
  TAG: "태그 저장",
  DRAFT: "초안 생성",
  IN_REVIEW: "검토 요청",
  REVIEWED: "검토 완료",
  PUBLISHED: "공개",
  ARCHIVED: "보관",
  REPORT_RESOLVED: "신고 처리",
};

function Time({ value }: { value: string }) {
  return (
    <time dateTime={value}>{new Date(value).toLocaleString("ko-KR")}</time>
  );
}

function useAdminPage<T>(resource: string, filter = "") {
  return useInfiniteQuery({
    queryKey: ["admin", resource, filter],
    staleTime: 0,
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      pageOf<T>(
        "/admin/" +
          resource +
          "?" +
          filter +
          (pageParam ? "before=" + pageParam : ""),
      ),
    getNextPageParam: (page) => page.next,
  });
}

export function Reports() {
  const [resolved, setResolved] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, fail] = useState("");
  const q = useAdminPage<Report>("reports", "resolved=" + resolved + "&");
  const rows = q.data?.pages.flatMap((page) => page.items);
  return (
    <section className="study">
      <h2>신고 검토</h2>
      <div className="row">
        <button
          aria-pressed={!resolved}
          disabled={busy !== null}
          onClick={() => setResolved(false)}
        >
          접수
        </button>
        <button
          aria-pressed={resolved}
          disabled={busy !== null}
          onClick={() => setResolved(true)}
        >
          처리 완료
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {q.error ? (
        <Failure error={q.error} />
      ) : !rows ? (
        <p>신고를 불러오는 중…</p>
      ) : (
        <>
          {!rows.length && <p className="empty">이 상태의 신고가 없습니다.</p>}
          {rows.map((report) => (
            <article className="panel prose" key={report.id}>
              <h3>
                {report.title} · v{report.version}
              </h3>
              <p>
                버전 #{report.revisionId} · <Time value={report.createdAt} />
              </p>
              <p>{report.reason}</p>
              {report.resolvedAt ? (
                <p>
                  처리 <Time value={report.resolvedAt} />
                </p>
              ) : (
                <button
                  disabled={busy !== null}
                  onClick={async () => {
                    setBusy(report.id);
                    fail("");
                    try {
                      await api(
                        "/admin/reports/" + report.id + "/resolve",
                        "PUT",
                      );
                      await q.refetch();
                    } catch (e) {
                      fail(message(e));
                    } finally {
                      setBusy(null);
                    }
                  }}
                >
                  처리 완료로 표시
                </button>
              )}
            </article>
          ))}
          {q.hasNextPage && (
            <button
              disabled={q.isFetchingNextPage}
              onClick={() => q.fetchNextPage()}
            >
              신고 더 보기
            </button>
          )}
        </>
      )}
    </section>
  );
}

export function AuditLog() {
  const q = useAdminPage<Audit>("audit");
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>감사 로그를 불러오는 중…</p>;
  const rows = q.data.pages.flatMap((page) => page.items);
  return (
    <section className="study">
      <h2>감사 로그</h2>
      {rows.length ? (
        <ul className="records">
          {rows.map((event) => (
            <li className="panel" key={event.id}>
              <strong>{auditActions[event.action] || event.action}</strong> ·
              대상 #{event.target}
              <div>
                {event.actor == null ? "계정 삭제됨" : "관리자 #" + event.actor}{" "}
                · <Time value={event.createdAt} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">아직 감사 로그가 없습니다.</p>
      )}
      {q.hasNextPage && (
        <button
          disabled={q.isFetchingNextPage}
          onClick={() => q.fetchNextPage()}
        >
          감사 로그 더 보기
        </button>
      )}
    </section>
  );
}

type ImportResult = {
  ready: boolean;
  rows: { row: number; title: string | null; errors: string[] }[];
  revisionIds: number[];
};
const limit = 65_536;

export function ContentImport({
  categories,
  refresh,
}: {
  categories: { id: number; name: string }[];
  refresh: () => Promise<unknown>;
}) {
  const [text, setText] = useState("");
  const [result, show] = useState<ImportResult | null>(null);
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const [categoryId, setCategoryId] = useState(categories[0]?.id);

  function change(value: string) {
    setText(value);
    show(null);
    fail("");
  }

  async function submit(commit = false) {
    fail("");
    wait(true);
    try {
      let input: unknown;
      try {
        input = JSON.parse(text);
      } catch {
        throw new Error("올바른 JSON 형식인지 확인해 주세요.");
      }
      if (new TextEncoder().encode(JSON.stringify(input)).length > limit)
        throw new Error("JSON은 64 KiB 이하로 나눠 주세요.");
      if (commit) {
        try {
          const saved = await api<ImportResult>(
            "/admin/import/commit",
            "POST",
            input,
          );
          setText("");
          show(saved);
          await refresh();
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 409)) throw e;
          show(await api<ImportResult>("/admin/import/preview", "POST", input));
          throw new Error(
            "등록할 수 없는 항목이 있습니다. 미리보기 결과를 확인해 주세요.",
          );
        }
      } else {
        show(await api<ImportResult>("/admin/import/preview", "POST", input));
      }
    } catch (e) {
      fail(message(e));
    } finally {
      wait(false);
    }
  }

  return (
    <section className="panel form">
      <h2>JSON 일괄 등록</h2>
      <p>
        한 번에 새 학습 초안 1~20개를 등록합니다. 미리보기로 입력과 중복을
        확인하세요.
      </p>
      {!!categories.length && (
        <div className="row">
          <label>
            양식 카테고리
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (#{c.id})
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={busy || !!text.trim()}
            onClick={() =>
              change(
                JSON.stringify(
                  {
                    items: [
                      {
                        categoryId,
                        tagIds: [],
                        body: {
                          title: "",
                          summary: "",
                          minutes: 3,
                          level: "입문",
                          concept: "",
                          example: "",
                          caution: "",
                          source: "",
                          kind: "OUTPUT",
                          question: "",
                          options: [],
                          answer: "",
                          explanation: "",
                          reasons: [],
                        },
                      },
                    ],
                  },
                  null,
                  2,
                ),
              )
            }
          >
            JSON 양식 넣기
          </button>
        </div>
      )}
      <label>
        등록할 JSON
        <textarea
          rows={14}
          spellCheck={false}
          autoComplete="off"
          disabled={busy}
          value={text}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <div className="row">
        <button disabled={busy || !text.trim()} onClick={() => submit()}>
          중복 및 입력 미리보기
        </button>
        {result?.ready && !result.revisionIds.length && (
          <button
            className="primary"
            disabled={busy}
            onClick={() => submit(true)}
          >
            초안 일괄 등록
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!!result?.revisionIds.length && (
        <p role="status">초안 {result.revisionIds.length}개를 등록했습니다.</p>
      )}
      {result && !result.revisionIds.length && (
        <ol>
          {result.rows.map((row) => (
            <li key={row.row}>
              {row.title || "제목 없음"} ·{" "}
              {row.errors.length ? row.errors.join(" ") : "등록 가능"}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
