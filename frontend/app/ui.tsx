import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Terminal,
  GitBranch,
  Database,
  Server,
  Boxes,
  Braces,
  Globe,
  Layers3,
  BookOpen,
} from "lucide-react";
import { Card, Result } from "./api";
export function Logo() {
  return (
    <Link className="logo" href="/">
      <Layers3 size={30} strokeWidth={2.6} />
      StackUp
    </Link>
  );
}
export function Failure({ error }: { error: Error }) {
  return (
    <section className="panel empty" role="alert">
      <p>{error.message}</p>
      <button onClick={() => location.reload()}>다시 시도</button>{" "}
      <Link href="/">홈으로</Link>
    </section>
  );
}
export function Icon({ name }: { name: string }) {
  const icons: Record<string, typeof Terminal> = {
    Linux: Terminal,
    Git: GitBranch,
    Database,
    Backend: Server,
    Docker: Boxes,
    JavaScript: Braces,
    "Web Server": Globe,
  };
  const I = Object.hasOwn(icons, name) ? icons[name] : BookOpen;
  return (
    <span className="tile" data-name={name}>
      <I size={23} />
    </span>
  );
}
export function Cards({
  items,
  guest = false,
}: {
  items: Card[];
  guest?: boolean;
}) {
  return items.length ? (
    <div className="cards">
      {items.map((c) => (
        <a
          key={c.id}
          className="card"
          href={guest ? "/signup?lesson=" + c.id : "/learn/" + c.id}
        >
          <div className="row">
            <Icon name={c.category} />
            <strong>{c.category}</strong>
            {c.done && <CheckCircle2 className="good push" aria-label="완료" />}
          </div>
          <h3>{c.title}</h3>
          <p>{c.summary}</p>
          {c.tags.length > 0 && <small>{c.tags.join(" · ")}</small>}
          <div className="meta">
            <span className="badge">{c.level}</span>
            <Clock3 size={15} />
            {c.minutes}분<ArrowRight className="push" size={19} />
          </div>
        </a>
      ))}
    </div>
  ) : (
    <p className="empty">공개된 학습이 없습니다.</p>
  );
}
export function Feedback({ result: r }: { result: Result }) {
  return (
    <section className="panel feedback" aria-live="polite">
      <h2 className={r.correct ? "good" : "ink"}>
        {r.correct ? "정답입니다!" : "정답과 이유를 확인해 보세요"}
      </h2>
      {r.earnedXp > 0 && <p className="good">첫 제출 · +{r.earnedXp} XP</p>}
      <p>
        내 답 <b>{r.submitted}</b>
      </p>
      <p>
        정답 <b>{r.answer}</b>
      </p>
      <p>{r.explanation}</p>
      {r.options.map((o, i) => (
        <p key={o}>
          <strong>{o}</strong> · {r.reasons[i]}
        </p>
      ))}
    </section>
  );
}
