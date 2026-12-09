import { releases } from "@/lib/catalog";
import Link from "next/link";
export const metadata = { title: "패치노트" };
export default function Page() {
  return (
    <div className="reading page">
      <div className="eyebrow">Patch notes</div>
      <h1>패치노트</h1>
      <p className="muted">
        StackUp에 추가되고 바뀐 내용을 버전별로 기록합니다.
      </p>
      {releases.map((r) => (
        <Link
          key={r.version}
          className="row"
          href={"/patch-notes/" + r.version}
        >
          <span className="noteDate mono">{r.date}</span>
          <strong>
            <span className="ver mono">v{r.version}</span> {r.title}
          </strong>
        </Link>
      ))}
    </div>
  );
}
