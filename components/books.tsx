import Link from "next/link";
import { books } from "@/lib/catalog";
import { ChevronRight } from "lucide-react";
type Book = (typeof books)[number];
export function Progress({ book: b }: { book: Book }) {
  return (
    <div className="progress">
      <div className="flex justify-between">
        <span>
          작성 진행률 · {b.live.length}/{b.total}개 공개
        </span>
        <b>{b.percent}%</b>
      </div>
      <progress aria-label="작성 진행률" value={b.live.length} max={b.total} />
    </div>
  );
}
export function BookStats({ book: b }: { book: Book }) {
  return (
    <dl className="bookStats">
      <div>
        <dd>{b.chapters.length}</dd>
        <dt>챕터</dt>
      </div>
      <div>
        <dd>{b.total}</dd>
        <dt>섹션</dt>
      </div>
      <div className="hot">
        <dd>{b.live.length}</dd>
        <dt>읽기 가능</dt>
      </div>
    </dl>
  );
}
export function Books() {
  return (
    <div className="bookList">
      {books.map((b) => (
        <Link key={b.slug} className="bookRow" href={"/books/" + b.slug}>
          <span className="bookMain">
            <span className="status mono">
              {b.live.length === b.total ? "완결" : "집필 중"}
            </span>
            <h3>{b.title}</h3>
            <p>{b.intro}</p>
            <span className="bookMeta mono">
              {b.chapters.length}개 챕터 · {b.total}개 섹션 · {b.live.length}개
              읽기 가능 · {b.percent}%
            </span>
          </span>
          <ChevronRight className="chev" />
        </Link>
      ))}
    </div>
  );
}
