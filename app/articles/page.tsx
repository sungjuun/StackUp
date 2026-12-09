import Browse from "@/components/search";
import { cards, groups } from "@/lib/catalog";
export const metadata = { title: "전체 아티클" };
export default function Page() {
  return (
    <>
      <div className="pageHead">
        <div className="wrap">
          <div className="eyebrow">Articles</div>
          <h1>전체 아티클</h1>
          <p>총 {cards.length}개의 인터랙티브 아티클</p>
        </div>
      </div>
      <div className="wrap page">
        <Browse items={cards} groups={groups} />
      </div>
    </>
  );
}
