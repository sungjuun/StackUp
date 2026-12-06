"use client";
import Link from "next/link";
import { useState } from "react";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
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
import { api, Card, User, daily } from "./api";
import { Cards, Failure, Logo } from "./ui";
import { Auth, Settings } from "./account";
import { Lesson, HistoryList } from "./study";
import { Progress } from "./components/ui/progress";
import Admin from "./admin";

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
        localStorage.theme = el.dataset.theme =
          el.dataset.theme === "dark" ? "light" : "dark";
      }}
    >
      <Sun className="sun" />
      <Moon className="moon" />
    </button>
  );
}
function Screen({ path }: { path: string }) {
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
              <Link href="/login">로그인</Link>
              <Link className="primary" href="/signup">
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
          ) : (
            <Auth signup={path === "signup"} />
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
  const active = !u.nickname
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
        <nav>
          {menu.map(([id, name, I]) => (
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
          {active === "settings" ? (
            <Settings user={u} />
          ) : active === "admin" ? (
            <Admin />
          ) : active === "history" ? (
            <>
              <h1>학습 기록</h1>
              <HistoryList />
            </>
          ) : path.startsWith("learn/") ? (
            <Lesson id={Number(path.split("/")[1])} user={u} />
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
function useCatalog() {
  return useQuery({
    queryKey: ["catalog"],
    queryFn: () => api<Card[]>("/catalog"),
  });
}
function Library({
  guest = false,
  landing = false,
}: {
  guest?: boolean;
  landing?: boolean;
}) {
  const q = useCatalog(),
    [filter, set] = useState("전체");
  const items = q.data || [];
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
      {q.error ? (
        <Failure error={q.error} />
      ) : q.isPending ? (
        <p>목록을 불러오는 중…</p>
      ) : (
        <>
          <div className="filters">
            {["전체", ...new Set(items.map((c) => c.category))].map((x) => (
              <button
                key={x}
                aria-pressed={filter === x}
                onClick={() => set(x)}
              >
                {x}
              </button>
            ))}
          </div>
          <Cards
            guest={guest}
            items={items
              .filter((c) => filter === "전체" || c.category === filter)
              .slice(0, landing && filter === "전체" ? 6 : undefined)}
          />
        </>
      )}
    </section>
  );
}
function Home({ user: u }: { user: User }) {
  const q = useCatalog();
  if (q.error) return <Failure error={q.error} />;
  if (!q.data) return <p>오늘의 학습을 준비하는 중…</p>;
  const list = daily(q.data, u.today, u.goal),
    done = list.filter((x) => x.done).length,
    next = list.find((x) => !x.done);
  return (
    <>
      <small>{u.today} · DAILY STACK</small>
      <h1>{u.nickname}님, 반가워요!</h1>
      <section className="goal panel">
        <div>
          <h2>
            {next
              ? "오늘의 학습 목표"
              : list.length
                ? "오늘의 목표를 달성했어요!"
                : "공개된 학습을 기다리고 있어요"}
          </h2>
          <p>
            {done} / {list.length}개 완료 · 남은 학습{" "}
            {list.filter((x) => !x.done).reduce((n, c) => n + c.minutes, 0)}분
          </p>
          <Progress
            max={list.length || 1}
            value={done}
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
      <Cards items={list} />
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
