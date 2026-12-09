"use client";
import { useRef, useState } from "react";

const messages = {
  empty: "피드백 내용을 입력해 주세요.",
  saved: "피드백을 저장했습니다. 감사합니다!",
  failed: "저장하지 못했습니다. 잠시 후 다시 보내 주세요.",
};

export default function Feedback({ slug }: { slug: string }) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<keyof typeof messages | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="panel feedback"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        if (!message.trim()) {
          setStatus("empty");
          field.current?.focus();
          return;
        }
        setBusy(true);
        setStatus(null);
        try {
          const res = await fetch("/api/feedback", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug, message }),
          });
          if (!res.ok || !(await res.json()).ok) throw Error();
          setMessage("");
          setStatus("saved");
        } catch {
          setStatus("failed");
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>
        <label htmlFor="feedback">익명 피드백</label>
      </h2>
      <p>
        헷갈린 부분이나 오류를 알려 주세요. 운영자만 확인합니다. 개인정보는 적지
        마세요.
      </p>
      <textarea
        id="feedback"
        ref={field}
        required
        aria-invalid={status === "empty" || undefined}
        aria-describedby="feedback-status"
        maxLength={1000}
        rows={4}
        disabled={busy}
        placeholder="의견을 남겨 주세요 (최대 1,000자)"
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          setStatus(null);
        }}
      />
      <button className="primary" disabled={busy}>
        {busy ? "저장 중…" : "피드백 보내기"}
      </button>
      <div id="feedback-status" role="status">
        {status && messages[status]}
      </div>
    </form>
  );
}
