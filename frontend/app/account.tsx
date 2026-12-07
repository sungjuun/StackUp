import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { api, message, User } from "./api";
const schema = z.object({
  email: z.email("이메일 형식을 확인해 주세요.").max(254),
  password: z
    .string()
    .min(10, "10자 이상 입력해 주세요.")
    .refine(
      (v) => new TextEncoder().encode(v).length <= 72,
      "비밀번호는 UTF-8 기준 72바이트까지 가능합니다.",
    ),
});
function target(query: string) {
  const id = new URLSearchParams(query).get("lesson");
  return id && /^\d+$/.test(id) ? "/learn/" + id : "/home";
}
export function Auth({
  signup,
  query,
  mailEnabled,
}: {
  signup: boolean;
  query: string;
  mailEnabled?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });
  const [error, set] = useState("");
  return (
    <form
      className="panel form narrow"
      onSubmit={handleSubmit(async (values) => {
        try {
          if (signup) await api("/signup", "POST", values);
          await api("/login", "POST", new URLSearchParams(values));
          location.assign(signup ? "/settings" + query : target(query));
        } catch (e) {
          set(message(e));
        }
      })}
    >
      <small>STACKUP</small>
      <h1>{signup ? "무료로 시작하기" : "로그인"}</h1>
      <p>
        {signup
          ? "계정을 만들고 첫 학습을 시작하세요."
          : "오늘의 학습을 이어 가세요."}
      </p>
      <label>
        이메일
        <input
          type="email"
          autoComplete="email"
          {...register("email")}
          required
        />
      </label>
      <label>
        비밀번호
        <input
          type="password"
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder="10자 이상"
          {...register("password")}
          required
        />
      </label>
      <p role="alert">
        {errors.email?.message || errors.password?.message || error}
      </p>
      <button className="primary" disabled={isSubmitting}>
        {signup ? "가입하고 계속하기" : "로그인"}
      </button>
      <a className="ink" href={(signup ? "/login" : "/signup") + query}>
        {signup ? "이미 계정이 있나요? 로그인" : "처음이신가요? 회원가입"}
      </a>
      {!signup && mailEnabled && (
        <Link className="ink" href="/reset">
          비밀번호 재설정
        </Link>
      )}
    </form>
  );
}
export function Settings({ user: u, query }: { user: User; query: string }) {
  const [error, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      className="panel form narrow"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        wait(true);
        try {
          await api("/me", "PUT", {
            nickname: f.get("nickname"),
            goal: Number(f.get("goal")),
            zone: f.get("zone"),
          });
          location.assign(target(query));
        } catch (e) {
          set(message(e));
          wait(false);
        }
      }}
    >
      <small>MY STACK</small>
      <h1>{u.nickname ? "학습 설정" : "나의 학습 목표 정하기"}</h1>
      <p>{u.email}</p>
      <label>
        닉네임
        <input
          name="nickname"
          required
          maxLength={32}
          defaultValue={u.nickname || ""}
        />
      </label>
      <label>
        하루 학습 목표
        <select name="goal" defaultValue={u.goal}>
          {[1, 2, 3].map((n) => (
            <option value={n} key={n}>
              {n}개
            </option>
          ))}
        </select>
      </label>
      <label>
        학습 날짜 기준
        <select name="zone" defaultValue={u.zone}>
          {Array.from(
            new Set([u.zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
          ).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {u.nickname && (
        <p>진행 중인 오늘의 학습이 끝나면 새 목표와 날짜 기준이 적용됩니다.</p>
      )}
      <p role="alert">{error}</p>
      <button className="primary" disabled={busy}>
        저장하고 학습하기
      </button>
      <button
        type="button"
        onClick={async () => {
          try {
            await api("/logout", "POST");
            location.replace(new URL("/login", location.origin));
          } catch (e) {
            set(message(e));
          }
        }}
      >
        로그아웃
      </button>
      <Link className="ink" href="/security">
        계정 보안
      </Link>
    </form>
  );
}
