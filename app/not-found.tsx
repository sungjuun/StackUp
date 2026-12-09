import Link from "next/link";
export default function Missing() {
  return (
    <div className="reading page">
      <h1>페이지를 찾을 수 없습니다.</h1>
      <Link className="back" href="/articles">
        공개 아티클 보기 →
      </Link>
    </div>
  );
}
