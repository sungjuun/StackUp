import { Books } from "@/components/books";
export const metadata = { title: "Books" };
export default function Page() {
  return (
    <>
      <div className="pageHead">
        <div className="wrap">
          <div className="eyebrow">Books</div>
          <h1>Books</h1>
          <p>주제별 인터랙티브 가이드를 목차 순서대로 읽어 보세요.</p>
        </div>
      </div>
      <div className="wrap page">
        <Books />
      </div>
    </>
  );
}
