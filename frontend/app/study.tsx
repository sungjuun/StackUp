import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { ArrowRight, ExternalLink, CheckCircle2 } from "lucide-react";
import {
  api,
  ApiError,
  pageOf,
  Detail,
  Result,
  User,
  kinds,
  message,
} from "./api";
import { useDaily } from "./daily";
import { Failure, Feedback } from "./ui";

export function HistoryList({ recent = false }: { recent?: boolean }) {
  const q = useInfiniteQuery({
    queryKey: ["history", recent],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      pageOf<Result>(
        "/history?limit=" +
          (recent ? 3 : 20) +
          (pageParam ? "&before=" + pageParam : ""),
      ),
    getNextPageParam: (page) => page.next,
  });
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>기록을 불러오는 중…</p>;
  const rows = q.data.pages.flatMap((page) => page.items);
  return rows.length ? (
    <div className="records">
      {rows.map((r) => (
        <details key={r.id}>
          <summary>
            <span className={r.correct ? "good" : "ink"}>
              {r.correct ? "정답" : "오답"}
            </span>{" "}
            {r.title}{" "}
            <time>
              {r.day} · v{r.version}
            </time>
          </summary>
          <p className="question">{r.question}</p>
          <Feedback result={r} />
        </details>
      ))}
      {!recent && q.hasNextPage && (
        <button
          disabled={q.isFetchingNextPage}
          onClick={() => q.fetchNextPage()}
        >
          더 보기
        </button>
      )}
    </div>
  ) : (
    <p className="empty">
      아직 학습 기록이 없어요. 첫 퀴즈를 풀면 여기에 저장됩니다.
    </p>
  );
}
export function Lesson({ id, user }: { id: number; user: User }) {
  const q = useQuery({
    queryKey: ["lesson", user.email, id],
    queryFn: () => api<Detail>("/lessons/" + id),
  });
  const catalog = useDaily(user);
  const day = q.data?.day;
  const dailyDay = catalog.data?.day;
  const refreshLesson = q.refetch;
  useEffect(() => {
    if (day && dailyDay && dailyDay > day) void refreshLesson();
  }, [day, dailyDay, refreshLesson]);
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>학습을 불러오는 중…</p>;
  const next = catalog.error
    ? undefined
    : catalog.data?.items.find((c) => !c.done && c.id !== id);
  return (
    <LessonContent
      key={q.data.day}
      detail={q.data}
      next={next?.id}
      refreshDaily={async () => {
        await catalog.refetch();
      }}
      refreshLesson={async () => {
        await q.refetch();
      }}
    />
  );
}

function LessonContent({
  detail: d,
  next,
  refreshDaily,
  refreshLesson,
}: {
  detail: Detail;
  next?: number;
  refreshDaily: () => Promise<void>;
  refreshLesson: () => Promise<void>;
}) {
  const [quiz, open] = useState(false),
    [answer, set] = useState(""),
    [result, save] = useState<Result | null>(null),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const r = result || d.result;
  return (
    <article className="study">
      <Link href="/library">← 학습 목록</Link>
      <p className="eyebrow">
        {d.category} ·{" "}
        {r ? "학습 완료" : quiz ? "2 / 2 확인 문제" : "1 / 2 개념 학습"}
      </p>
      <h1>{d.title}</h1>
      {d.tags.length > 0 && <p>{d.tags.join(" · ")}</p>}
      {!quiz && !r ? (
        <>
          <section className="panel prose">
            <h2>핵심 개념</h2>
            <p>{d.concept}</p>
            <h2>실무에서는</h2>
            <p>{d.example}</p>
            <h2>자주 하는 실수</h2>
            <p>{d.caution}</p>
            <a className="ink" href={d.source} target="_blank" rel="noreferrer">
              참고 문서 <ExternalLink size={15} />
            </a>
          </section>
          <button
            className="primary"
            onClick={() => {
              open(true);
              window.scrollTo(0, 0);
            }}
          >
            확인 문제 풀기 <ArrowRight size={18} />
          </button>
        </>
      ) : (
        <>
          <form
            className="panel form"
            onSubmit={async (e) => {
              e.preventDefault();
              wait(true);
              fail("");
              try {
                const graded = await api<Result>(
                  "/lessons/" + d.id + "/attempts",
                  "POST",
                  {
                    answer,
                    day: d.day,
                  },
                );
                await refreshDaily();
                save(graded);
              } catch (e) {
                fail(message(e));
                if (e instanceof ApiError && e.status === 409) {
                  await Promise.all([refreshDaily(), refreshLesson()]);
                }
              } finally {
                wait(false);
              }
            }}
          >
            <small>{kinds[d.kind]}</small>
            <h2 className="question">{d.question}</h2>
            {!r && (
              <>
                {d.options.length ? (
                  d.options.map((o) => (
                    <label className="option" key={o}>
                      <input
                        type="radio"
                        name="answer"
                        checked={answer === o}
                        onChange={() => set(o)}
                      />
                      {o}
                    </label>
                  ))
                ) : (
                  <label>
                    내 답
                    <input
                      value={answer}
                      maxLength={300}
                      autoComplete="off"
                      spellCheck={false}
                      onChange={(e) => set(e.target.value)}
                    />
                  </label>
                )}
                <p>오늘 이 버전의 첫 답이 기록됩니다.</p>
                <p role="alert">{error}</p>
                <button className="primary" disabled={busy || !answer.trim()}>
                  제출하고 채점하기
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => open(false)}
                >
                  개념 다시 보기
                </button>
              </>
            )}
          </form>
          {r && (
            <>
              <Feedback result={r} />
              <details className="panel">
                <summary>개념 다시 보기</summary>
                <p>{d.concept}</p>
                <p>{d.example}</p>
                <p>{d.caution}</p>
                <a className="ink" href={d.source}>
                  참고 문서
                </a>
              </details>
              <div className="row">
                <a className="primary" href={next ? "/learn/" + next : "/home"}>
                  <CheckCircle2 size={19} />
                  {next ? "다음 학습" : "홈으로"}
                </a>
                <Link href="/history">학습 기록 보기</Link>
              </div>
            </>
          )}
        </>
      )}
      <ReportForm revision={d.id} />
    </article>
  );
}

function ReportForm({ revision }: { revision: number }) {
  const [expanded, setExpanded] = useState(false);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        콘텐츠 오류 신고
      </button>
      {expanded &&
        (notice ? (
          <p role="status">{notice}</p>
        ) : (
          <form
            className="form panel section"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setFailure("");
              try {
                await api("/lessons/" + revision + "/reports", "POST", {
                  reason: reason.trim(),
                });
                setNotice("신고를 접수했습니다.");
              } catch (e) {
                if (e instanceof ApiError && e.status === 409)
                  setNotice("이 버전은 이미 신고했습니다.");
                else setFailure(message(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              오류 내용
              <textarea
                rows={3}
                maxLength={500}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <p>비밀번호나 개인정보를 포함하지 마세요.</p>
            {failure && <p role="alert">{failure}</p>}
            <button disabled={busy || !reason.trim()}>신고 보내기</button>
          </form>
        ))}
    </div>
  );
}
