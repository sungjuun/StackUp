"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import type { Card, groups as Groups } from "@/lib/catalog";
type Group = (typeof Groups)[number];
export function ArticleList({ items }: { items: Card[] }) {
  return (
    <ol className="articleList">
      {items.map((a, i) => (
        <li key={a.slug}>
          <Link className="card listItem" href={"/articles/" + a.slug}>
            <span className="num mono">{i + 1}.</span>
            <span className="listBody">
              <h3>{a.title}</h3>
              <p>{a.summary}</p>
            </span>
            <span className="read mono">{a.minutes}분 읽기</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
export default function Browse({
  items,
  groups,
}: {
  items: Card[];
  groups: Group[];
}) {
  const [q, set] = useState(""),
    [category, select] = useState("전체"),
    [group, pick] = useState<string | null>(null);
  const shelf = groups.find((g) => g.id === group);
  const results = items.filter(
    (a) =>
      (!shelf || shelf.slugs.includes(a.slug)) &&
      (category === "전체" || category === a.category) &&
      [a.title, a.summary, ...a.tags].some((v) =>
        v.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
  return (
    <>
      <div className="shelves">
        {groups.map((g) => (
          <button
            key={g.id}
            className="shelf"
            aria-pressed={group === g.id}
            disabled={g.count === 0}
            onClick={() => {
              pick(group === g.id ? null : g.id);
              select("전체");
            }}
          >
            <span className="shelfHead">
              <b>{g.name}</b>
              <span className="mono">{g.label}</span>
            </span>
            <span className="shelfIntro">{g.intro}</span>
            <span className="shelfFoot mono">
              {g.count ? (
                <>
                  <em>{g.count}개 아티클</em>
                  <span>
                    BROWSE <ArrowRight size={13} />
                  </span>
                </>
              ) : (
                <>
                  <span>준비 중인 분야</span>
                  <span>COMING SOON</span>
                </>
              )}
            </span>
          </button>
        ))}
      </div>
      {shelf && <h2 className="shelfTitle">{shelf.name}</h2>}
      <label className="search">
        <Search />
        <input
          id="search"
          type="search"
          aria-label="아티클 검색"
          placeholder="제목, 요약, 태그로 검색"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <div className="filters">
        {[
          "전체",
          ...new Set(
            items
              .filter((a) => !shelf || shelf.slugs.includes(a.slug))
              .map((a) => a.category),
          ),
        ].map((c) => (
          <button
            key={c}
            aria-pressed={category === c}
            onClick={() => select(c)}
          >
            {c}
          </button>
        ))}
      </div>
      {results.length ? (
        <ArticleList items={results} />
      ) : (
        <p role="status">
          검색 결과가 없습니다. 다른 키워드나 카테고리를 선택해 보세요.
        </p>
      )}
    </>
  );
}
