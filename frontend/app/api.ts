export type User = {
  email?: string;
  nickname?: string;
  goal: number;
  zone: string;
  role: string;
  today: string;
};
export type Card = {
  id: number;
  title: string;
  category: string;
  summary: string;
  level: string;
  minutes: number;
  kind: string;
  done: boolean;
};
export type Result = {
  id: number;
  title: string;
  day: string;
  submitted: string;
  correct: boolean;
  answer: string;
  explanation: string;
  options: string[];
  reasons: string[];
  version: number;
};
export type Detail = {
  id: number;
  title: string;
  category: string;
  concept: string;
  example: string;
  caution: string;
  source: string;
  kind: string;
  question: string;
  options: string[];
  result: Result | null;
};
export const kinds: Record<string, string> = {
  SINGLE: "객관식",
  OX: "OX",
  COMMAND: "명령어 입력",
  OUTPUT: "출력 예측",
};
export function daily(cards: Card[], day: string, goal: number) {
  if (!cards.length) return [];
  const start =
    Math.floor(Date.parse(day + "T00:00:00Z") / 86400000) % cards.length;
  return [...cards.slice(start), ...cards.slice(0, start)].slice(0, goal);
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== "GET")
    headers["X-CSRF-TOKEN"] = (await api<{ token: string }>("/csrf")).token;
  const form = data instanceof URLSearchParams;
  if (data && !form) headers["Content-Type"] = "application/json";
  const res = await fetch("/api" + path, {
    method,
    headers,
    cache: "no-store",
    body: form ? data : JSON.stringify(data),
  });
  if (!res.ok)
    throw new Error(
      (
        {
          400: "입력 형식과 필수 항목을 확인해 주세요.",
          401: "로그인 정보 또는 세션을 확인해 주세요.",
          403: "권한 또는 세션을 확인하고 다시 시도해 주세요.",
          404: "현재 공개된 자료를 찾을 수 없습니다.",
          409: "이미 등록된 정보이거나 상태가 바뀌었습니다.",
          429: "요청이 많습니다. 잠시 후 다시 시도해 주세요.",
        } as Record<number, string>
      )[res.status] || "서버에 연결하지 못했습니다. 다시 시도해 주세요.",
    );
  const text = await res.text();
  return text ? JSON.parse(text) : (undefined as T);
}
export function message(e: unknown) {
  return e instanceof Error ? e.message : "잠시 후 다시 시도해 주세요.";
}
