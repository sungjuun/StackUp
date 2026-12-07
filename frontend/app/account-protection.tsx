import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError, message, User } from "./api";

const sent =
  "메일함을 확인하세요. 메일이 도착하지 않으면 1분 후 다시 요청하세요.";
const codePattern = "([A-Za-z0-9_]|-){43}";

function CodeInput({
  value,
  change,
}: {
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label>
      이메일로 받은 코드
      <input
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        required
        pattern={codePattern}
        maxLength={43}
        value={value}
        onChange={(e) => change(e.target.value.trim())}
      />
    </label>
  );
}

export function ChallengeForm({
  kind,
  confirmed,
}: {
  kind: "verify" | "admin";
  confirmed: () => void | Promise<unknown>;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const root = "/account/" + kind;
  async function send(confirm: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (confirm) {
        await api(root + "/confirm", "POST", { code });
        await confirmed();
      } else {
        await api(root + "/request", "POST");
        setNotice(sent);
      }
    } catch (e) {
      setError(
        confirm && e instanceof ApiError && e.status === 400
          ? "유효한 코드를 입력하세요. 코드는 만료되거나 한 번만 사용할 수 있습니다."
          : message(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="panel form"
      onSubmit={(e) => {
        e.preventDefault();
        void send(true);
      }}
    >
      <h2>{kind === "admin" ? "관리자 추가 인증" : "이메일 소유 확인"}</h2>
      <p>
        {kind === "admin"
          ? "콘텐츠 관리에 들어가려면 이메일로 받은 코드를 입력하세요."
          : "가입에 사용한 이메일로 받은 코드를 입력하세요."}
      </p>
      <button type="button" disabled={busy} onClick={() => send(false)}>
        이메일 코드 요청
      </button>
      <CodeInput value={code} change={setCode} />
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy || code.length !== 43}>
        코드 확인
      </button>
    </form>
  );
}

export function ResetPassword() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  async function submit(confirm: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (confirm) {
        if (new TextEncoder().encode(password).length > 72)
          throw new Error("비밀번호는 UTF-8 기준 72바이트까지 가능합니다.");
        await api("/account/reset/confirm", "POST", { code, password });
        setComplete(true);
      } else {
        await api("/account/reset/request", "POST", { email });
        setNotice("등록된 주소라면 재설정 메일을 받을 수 있습니다. " + sent);
      }
    } catch (e) {
      setError(
        confirm && e instanceof ApiError && e.status === 400
          ? "코드가 유효한지 확인하고 10자 이상의 새 비밀번호를 입력하세요."
          : message(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="study narrow">
      <h1>비밀번호 재설정</h1>
      {complete ? (
        <div className="panel">
          <p role="status">
            비밀번호를 바꾸고 기존 로그인 세션을 종료했습니다.
          </p>
          <Link href="/login" className="primary">
            새 비밀번호로 로그인
          </Link>
        </div>
      ) : (
        <>
          <form
            className="panel form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(false);
            }}
          >
            <label>
              가입 이메일
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button disabled={busy}>재설정 코드 요청</button>
          </form>
          <form
            className="panel form"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(true);
            }}
          >
            <CodeInput value={code} change={setCode} />
            <label>
              새 비밀번호
              <input
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={72}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <button className="primary" disabled={busy || code.length !== 43}>
              비밀번호 변경
            </button>
          </form>
          {notice && <p role="status">{notice}</p>}
          {error && <p role="alert">{error}</p>}
          <Link href="/login">로그인으로 돌아가기</Link>
        </>
      )}
    </section>
  );
}

type Session = { id: string; lastSeen: string; current: boolean };

export function AccountSecurity({
  user,
  query,
}: {
  user: User;
  query: string;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const sessions = useQuery({
    queryKey: ["account-sessions", user.email],
    queryFn: () => api<Session[]>("/account/sessions"),
    staleTime: 0,
  });
  const mustVerify = user.protectionRequired && !user.emailVerified;
  async function change(path: string, data?: unknown, signOut = false) {
    setBusy(true);
    setError("");
    try {
      await api(path, "POST", data);
      if (signOut) location.replace("/login");
      else await sessions.refetch();
    } catch (e) {
      setError(
        path === "/account/delete" && e instanceof ApiError && e.status === 403
          ? "현재 비밀번호와 로그인 상태를 확인해 주세요."
          : message(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="study narrow">
      <h1>계정 보안</h1>
      <p>
        {user.email} · {user.emailVerified ? "확인된 이메일" : "이메일 확인 전"}
      </p>
      {user.mailEnabled && !user.emailVerified && (
        <ChallengeForm
          kind="verify"
          confirmed={() => location.replace("/settings" + query)}
        />
      )}
      {error && <p role="alert">{error}</p>}
      <section className="panel study">
        <h2>로그인 세션</h2>
        {sessions.error ? (
          <button onClick={() => sessions.refetch()}>세션 다시 불러오기</button>
        ) : !sessions.data ? (
          <p>세션을 불러오는 중…</p>
        ) : (
          sessions.data.map((session) => (
            <div className="row" key={session.id}>
              {session.current && <strong>현재 세션</strong>}
              <time dateTime={session.lastSeen}>
                {new Date(session.lastSeen).toLocaleString("ko-KR")}
              </time>
              <button
                disabled={busy}
                onClick={() =>
                  change(
                    "/account/sessions/" + session.id + "/revoke",
                    undefined,
                    session.current,
                  )
                }
              >
                {session.current ? "현재 세션 종료" : "다른 세션 종료"}
              </button>
            </div>
          ))
        )}
      </section>
      <details className="panel">
        <summary>계정 삭제</summary>
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            if (agreed) void change("/account/delete", { password }, true);
          }}
        >
          <p>
            삭제하면 계정, 학습 기록, 배정과 제출한 신고가 삭제됩니다. 삭제한
            학습 기록은 복구할 수 없습니다.
          </p>
          <label>
            현재 비밀번호
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={72}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="option">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
            />
            계정과 학습 기록의 삭제를 확인했습니다.
          </label>
          <button disabled={busy || !agreed || !password}>계정 삭제하기</button>
        </form>
      </details>
      {!mustVerify && <Link href="/settings">학습 설정으로 돌아가기</Link>}
    </section>
  );
}
