import { notFound } from "next/navigation";
import Link from "next/link";
import Markdown from "react-markdown";
import { article, books, cards, base } from "@/lib/catalog";
import Lab, { CaseLab } from "@/components/lab";
import Feedback from "@/components/feedback";
import MvcLab from "@/components/mvc-labs";
import ReviewLab from "@/components/article-review";
import { mvcWidgets } from "@/lib/mvc-lesson";
import { interview, withoutGuide, anchor } from "@/lib/interview";
import type { ReactNode } from "react";
const text = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(text).join("")
      : node && typeof node === "object" && "props" in node
        ? text((node.props as { children?: ReactNode }).children)
        : "";
const headings = {
  h3: ({ children }: { children?: ReactNode }) => (
    <h3 id={anchor(text(children))}>{children}</h3>
  ),
};
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => cards.map(({ slug }) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: Props) {
  const a = article((await params).slug) ?? notFound(),
    url = new URL("/articles/" + a.slug, base).href;
  return {
    title: a.title,
    description: a.summary,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      locale: "ko_KR",
      siteName: "StackUp",
      url,
      title: a.title,
      description: a.summary,
      publishedTime: a.date,
      tags: a.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: a.title,
      description: a.summary,
    },
  };
}
export default async function Page({ params }: Props) {
  const a = article((await params).slug) ?? notFound();
  const qa = interview(a.blocks.map((b) => b.markdown ?? ""));
  const guides = books.filter((b) => b.live.some((s) => s.slug === a.slug));
  const firstPractice = a.review
    ? a.blocks.findIndex((block) => block.lab || block.exercise)
    : -1;
  const widgets = a.blocks.flatMap((block) =>
    block.mvc
      ? [{ id: block.mvc, label: mvcWidgets[block.mvc] }]
      : block.review
        ? [{ id: "review-example", label: "실무 비교" }]
        : [],
  );
  return (
    <article
      className={"reading page" + (widgets.length ? " mvc-reading" : "")}
    >
      <div className={widgets.length ? "mvc-intro" : undefined}>
        <Link className="back" href="/articles">
          ← 아티클 목록
        </Link>
        {guides.map((b) => (
          <Link className="back" key={b.slug} href={"/books/" + b.slug}>
            {b.title} 목차
          </Link>
        ))}
        <div className="articleHead">
          <span className="kicker">{a.category}</span>
          <h1>{a.title}</h1>
          {!widgets.length && <p className="lede">{a.summary}</p>}
          <div className="meta mono">
            {a.date.replaceAll("-", ". ")} · 약 {a.minutes}분 읽기
          </div>
        </div>
        {widgets.length > 0 && (
          <>
            <p className="mvc-summary">{a.summary}</p>
            <nav className="mvc-jumps" aria-label="실습 바로가기">
              {firstPractice >= 0 && <a href="#article-flow">동작 실습</a>}
              {widgets.map(({ id, label }) => (
                <a key={id} href={"#" + id}>
                  {label}
                </a>
              ))}
            </nav>
          </>
        )}
      </div>
      {(qa.guide || qa.followUps.length > 0) && (
        <section className="qbox" aria-label="면접 질문">
          <p className="q">
            <b>Q.</b> &ldquo;{a.title}&rdquo;
          </p>
          {qa.followUps.length > 0 && (
            <>
              <div className="qlabel">예상 꼬리질문</div>
              <ol>
                {qa.followUps.map((f) => (
                  <li key={f.id}>
                    <a href={"#" + f.id}>{f.text}</a>
                  </li>
                ))}
              </ol>
            </>
          )}
          {qa.guide && (
            <div className="guide">
              <div className="qlabel">답변 가이드</div>
              <p>&ldquo;{qa.guide}&rdquo;</p>
            </div>
          )}
        </section>
      )}
      {a.blocks.map((block, i) =>
        block.review !== undefined ? (
          <div key={i} className="mvc-widget" id="review-example">
            <ReviewLab review={block.review} />
          </div>
        ) : block.mvc !== undefined ? (
          <MvcLab key={i} kind={block.mvc} />
        ) : block.exercise !== undefined ? (
          i === firstPractice ? (
            <div key={i} className="mvc-widget" id="article-flow">
              <CaseLab exercise={block.exercise} />
            </div>
          ) : (
            <CaseLab key={i} exercise={block.exercise} />
          )
        ) : block.lab !== undefined ? (
          i === firstPractice ? (
            <div key={i} className="mvc-widget" id="article-flow">
              <Lab kind={block.lab} />
            </div>
          ) : (
            <Lab key={i} kind={block.lab} />
          )
        ) : (
          <div key={i} className="prose">
            <Markdown components={headings}>
              {withoutGuide(block.markdown)}
            </Markdown>
          </div>
        ),
      )}
      <h2 className="plain">면접 체크리스트</h2>
      {a.checks.map((c) => (
        <label className="check" key={c}>
          <input type="checkbox" />
          {c}
        </label>
      ))}
      <h2 className="plain">참고 자료</h2>
      <ul className="sources">
        {a.sources.map(([name, url]) => (
          <li key={url}>
            <a href={url}>{name} ↗</a>
          </li>
        ))}
      </ul>
      {guides.map((b) => {
        const i = b.live.findIndex((s) => s.slug === a.slug),
          prev = b.live[i - 1],
          next = b.live[i + 1];
        return (
          <nav className="chapter" key={b.slug} aria-label={b.title}>
            <Link className="back" href={"/books/" + b.slug}>
              {b.title} 목차로 돌아가기
            </Link>
            {prev && (
              <Link className="row" href={"/articles/" + prev.slug}>
                ← 이전 섹션 · {prev.title}
              </Link>
            )}
            {next && (
              <Link className="row" href={"/articles/" + next.slug}>
                다음 섹션 · {next.title} →
              </Link>
            )}
          </nav>
        );
      })}
      <Feedback slug={a.slug} />
    </article>
  );
}
