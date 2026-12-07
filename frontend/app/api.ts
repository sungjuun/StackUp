export type User = {
  email?: string;
  nickname?: string;
  goal: number;
  zone: string;
  role: string;
  today: string;
  emailVerified?: boolean;
  mailEnabled?: boolean;
  protectionRequired?: boolean;
  adminVerified?: boolean;
};
export type Tag = { id: number; name: string };

export type Card = {
  lessonId: number;
  id: number;
  title: string;
  category: string;
  summary: string;
  level: string;
  minutes: number;
  kind: string;
  done: boolean;
  tags: string[];
};
export type Result = {
  id: number;
  title: string;
  day: string;
  question: string;
  submitted: string;
  correct: boolean;
  answer: string;
  explanation: string;
  options: string[];
  reasons: string[];
  version: number;
  earnedXp: number;
};
export type Detail = {
  id: number;
  day: string;
  title: string;
  category: string;
  concept: string;
  example: string;
  caution: string;
  source: string;
  kind: string;
  question: string;
  options: string[];
  tags: string[];
  result: Result | null;
};
export const kinds: Record<string, string> = {
  SINGLE: "객관식",
  OX: "OX",
  COMMAND: "명령어 입력",
  OUTPUT: "출력 예측",
};
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
// Keep the token associated with the document that rendered the form.
// Fetching a fresh token on submit could silently write into another tab's new session.
let pageToken: string | null = null;
export function lessonQuery(path: string, query: string) {
  const direct = /^learn\/(\d+)$/.exec(path)?.[1];
  const id = direct || new URLSearchParams(query).get("lesson");
  return id && /^\d+$/.test(id) ? "?lesson=" + id : "";
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
  readHeaders?: (headers: Headers) => void,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET")
    headers["X-CSRF-TOKEN"] =
      pageToken ?? (await api<{ token: string }>("/csrf")).token;
  const form = data instanceof URLSearchParams;
  if (data && !form) headers["Content-Type"] = "application/json";
  const res = await fetch("/api" + path, {
    method,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
    body: form ? data : JSON.stringify(data),
  });
  if (path === "/me" && res.ok) pageToken ??= res.headers.get("X-CSRF-TOKEN");
  if (!res.ok)
    throw new ApiError(
      res.status,
      (
        {
          400: "입력 형식과 필수 항목을 확인해 주세요.",
          401: "로그인 정보 또는 세션을 확인해 주세요.",
          403: "권한이 없거나 로그인 상태가 바뀌었습니다. 새로고침 후 다시 확인해 주세요.",
          413: "요청이 너무 큽니다. 입력 내용을 줄여 주세요.",
          404: "현재 공개된 자료를 찾을 수 없습니다.",
          409: "이미 등록된 정보이거나 상태가 바뀌었습니다.",
          429: "요청이 많습니다. 잠시 후 다시 시도해 주세요.",
        } as Record<number, string>
      )[res.status] || "서버에 연결하지 못했습니다. 다시 시도해 주세요.",
    );
  readHeaders?.(res.headers);
  const text = await res.text();
  return text ? JSON.parse(text) : (undefined as T);
}
export async function pageOf<T>(path: string) {
  let next: number | undefined;
  const items = await api<T[]>(path, "GET", undefined, (headers) => {
    const cursor = headers.get("X-Next-Cursor");
    if (cursor) next = Number(cursor);
  });
  return { items, next };
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : "잠시 후 다시 시도해 주세요.";
}
