"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDaily } from "./daily";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useInfiniteQuery,
} from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  House,
  History,
  Settings2,
  Shield,
  Sun,
  Moon,
  ChevronRight,
  Layers3,
} from "lucide-react";
import { api, Card, Tag, User, pageOf, lessonQuery } from "./api";
import { Cards, Failure, Logo } from "./ui";
import { Auth, Settings } from "./account";
import { Lesson, HistoryList } from "./study";
import { LearningProgress } from "./learning-progress";
import { LearningActivity } from "./learning-activity";
import { Progress } from "./components/ui/progress";
import Admin from "./admin";
import {
  AccountSecurity,
  ChallengeForm,
  ResetPassword,
} from "./account-protection";

export default function App({ path }: { path: string }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { retry: 1, staleTime: 15000 } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Screen path={path} />
    </QueryClientProvider>
  );
}
function Theme() {
  return (
    <button
      className="theme"
      aria-label="밝은 테마와 어두운 테마 전환"
      onClick={() => {
        const el = document.documentElement;
        el.dataset.theme = el.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.theme = el.dataset.theme;
        } catch {
          /* Theme still applies to this page. */
        }
      }}
    >
      <Sun className="sun" />
      <Moon className="moon" />
    </button>
  );
}
function Screen({ path }: { path: string }) {
  const query = lessonQuery(path, useSearchParams().toString());
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<User>("/me") });
  if (me.error) return <Failure error={me.error} />;
  const u = me.data;
  if (!u)
    return (
      <p className="empty" role="status">
        학습 공간을 불러오는 중…
      </p>
    );
  if (!u.email)
    return (
      <>
        <header className="public">
          <div className="wrap row">
            <Logo />
            <Link className="browse" href="/library">
              학습 둘러보기
            </Link>
            <div className="push row">
              <Theme />
              <Link href={"/login" + query}>로그인</Link>
              <Link className="primary" href={"/signup" + query}>
                무료 시작
              </Link>
            </div>
          </div>
        </header>
        <main className="wrap">
          {path === "" ? (
            <Landing />
          ) : path === "library" ? (
            <Library guest />
          ) : path === "reset" && u.mailEnabled ? (
            <ResetPassword />
          ) : (
            <Auth
              signup={path === "signup"}
              query={query}
              mailEnabled={u.mailEnabled}
            />
          )}
        </main>
      </>
    );
  const menu = [
    ["home", "홈", House],
    ["library", "학습 목록", BookOpen],
    ["history", "학습 기록", History],
    ["settings", "설정", Settings2],
    ...(u.role === "ADMIN" ? [["admin", "콘텐츠 관리", Shield] as const] : []),
  ] as const;
  const mustVerify = u.protectionRequired && !u.emailVerified;
  const security = path === "security" || mustVerify;
  const active =
    !u.nickname || security
      ? "settings"
      : path.startsWith("learn/")
        ? "library"
        : menu.some(([id]) => id === path)
          ? path
          : "home";
  return (
    <div className="workspace">
      <aside>
        <Logo />
        <nav aria-label="주 메뉴">
          {(u.nickname && !mustVerify
            ? menu
            : menu.filter(([id]) => id === "settings")
          ).map(([id, name, I]) => (
            <a
              key={id}
              aria-current={active === id ? "page" : undefined}
              href={"/" + id}
            >
              <I size={20} />
              {name}
            </a>
          ))}
        </nav>
      </aside>
      <div className="body">
        <header className="bar row">
          <Logo />
          <b>{menu.find(([id]) => id === active)?.[1]}</b>
          <div className="push row">
            <Theme />
            <Link className="avatar" href="/settings" aria-label="내 설정">
              {u.nickname?.slice(0, 1) || "S"}
            </Link>
          </div>
        </header>
        <main className="wrap inside">
          {security ? (
            <AccountSecurity user={u} query={query} />
          ) : active === "settings" ? (
            <Settings user={u} query={query} />
          ) : active === "admin" ? (
            u.protectionRequired && !u.adminVerified ? (
              <ChallengeForm kind="admin" confirmed={() => me.refetch()} />
            ) : (
              <Admin />
            )
          ) : active === "history" ? (
            <>
              <h1>학습 기록</h1>
              <HistoryList />
            </>
          ) : path.startsWith("learn/") ? (
            <Lesson key={path} id={Number(path.split("/")[1])} user={u} />
          ) : active === "library" ? (
            <Library />
          ) : (
            <Home user={u} />
          )}
        </main>
      </div>
    </div>
  );
}
function Landing() {
  return (
    <>
      <section className="hero">
        <div className="copy">
          <div className="eyebrow">
            <Layers3 size={17} /> BUILD SKILLS. LEVEL UP.
          </div>
          <h1>
            하루 10분,
            <br />
            <em>개발 실력</em>을 쌓아 올리다.
          </h1>
          <p>
            짧은 개념 학습부터 실무 퀴즈까지.
            <br />
            매일 한 단계씩, 나만의 개발 스택을 쌓아 보세요.
          </p>
          <div className="row">
            <Link className="primary" href="/signup">
              무료로 학습 시작 <ArrowRight size={19} />
            </Link>
            <a className="button" href="#explore">
              학습 둘러보기
            </a>
          </div>
        </div>
        <div className="art" aria-hidden="true" />
      </section>
      <Library guest landing />
      <footer>StackUp · Build Skills. Level Up.</footer>
    </>
  );
}
function Library({
  guest = false,
  landing = false,
}: {
  guest?: boolean;
  landing?: boolean;
}) {
  const [filter, set] = useState("");
  const [tag, setTag] = useState("");
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<string[]>("/catalog/categories"),
  });
  const q = useInfiniteQuery({
    queryKey: ["catalog", filter, tag],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      pageOf<Card>(
        "/catalog?after=" +
          pageParam +
          (filter ? "&category=" + encodeURIComponent(filter) : "") +
          (tag ? "&tag=" + tag : ""),
      ),
    getNextPageParam: (page) => page.next,
  });
  const tags = useQuery({
    queryKey: ["catalog-tags"],
    queryFn: () => api<Tag[]>("/catalog/tags"),
    enabled: !landing,
  });
  const items = q.data?.pages.flatMap((page) => page.items) || [];
  if (categories.error) return <Failure error={categories.error} />;
  return (
    <section id="explore" className="library">
      <div className="row">
        <h2>{landing ? "어떤 기술부터 쌓아 볼까요?" : "학습 목록"}</h2>
        {landing && (
          <Link className="push more" href="/library">
            전체 보기 <ChevronRight size={16} />
          </Link>
        )}
      </div>
      <div className="filters">
        {["", ...(categories.data || [])].map((x) => (
          <button key={x} aria-pressed={filter === x} onClick={() => set(x)}>
            {x || "전체"}
          </button>
        ))}
      </div>
      {!!tags.data?.length && (
        <div className="row">
          <label htmlFor="catalog-tag">태그</label>
          <select
            id="catalog-tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          >
            <option value="">모든 태그</option>
            {tags.data.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
      )}
      {tags.error && (
        <button onClick={() => tags.refetch()}>태그 다시 불러오기</button>
      )}
      {q.error ? (
        <Failure error={q.error} />
      ) : q.isPending ? (
        <p role="status">목록을 불러오는 중…</p>
      ) : (
        <>
          <Cards
            guest={guest}
            items={landing && !filter ? items.slice(0, 6) : items}
          />
          {(!landing || filter) && q.hasNextPage && (
            <button
              className="section"
              disabled={q.isFetchingNextPage}
              onClick={() => q.fetchNextPage()}
            >
              학습 더 보기
            </button>
          )}
        </>
      )}
    </section>
  );
}
function Home({ user: u }: { user: User }) {
  const q = useDaily(u);
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>오늘의 학습을 준비하는 중…</p>;
  const { day, assigned, completed, items } = q.data;
  const next = items.find((x) => !x.done);
  const hidden = completed - items.filter((x) => x.done).length;
  return (
    <>
      <small>{day} · DAILY STACK</small>
      <h1>{u.nickname}님, 반가워요!</h1>
      <section className="goal panel">
        <div>
          <h2>
            {next
              ? "오늘의 학습 목표"
              : assigned
                ? "오늘의 목표를 달성했어요!"
                : "공개된 학습을 기다리고 있어요"}
          </h2>
          <p>
            {completed} / {assigned}개 완료 · 남은 학습{" "}
            {items.filter((x) => !x.done).reduce((n, c) => n + c.minutes, 0)}분
          </p>
          <Progress
            max={assigned || 1}
            value={completed}
            aria-label="오늘의 학습 진행률"
          />
          <a className="primary" href={next ? "/learn/" + next.id : "/library"}>
            {next ? "오늘의 학습 시작" : "학습 목록 보기"}
            <ArrowRight size={18} />
          </a>
        </div>
        <div className="art" />
      </section>
      <h2>오늘의 추천 학습</h2>
      <Cards items={items} />
      {hidden > 0 && (
        <p>공개가 종료된 학습은 학습 기록에서 확인할 수 있어요.</p>
      )}
      <LearningProgress user={u} />
      <LearningActivity user={u} day={day} />
      <div className="row section">
        <h2>최근 학습 기록</h2>
        <Link className="push ink" href="/history">
          전체 보기
        </Link>
      </div>
      <HistoryList recent />
    </>
  );
}
