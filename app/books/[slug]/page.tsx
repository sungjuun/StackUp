import Link from "next/link";
import { notFound } from "next/navigation";
import { books } from "@/lib/catalog";
import { BookStats, Progress } from "@/components/books";
export const generateStaticParams = () => books.map(({ slug }) => ({ slug }));
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params,
    b = books.find((g) => g.slug === slug) ?? notFound();
  return (
    <>
      <div className="bookHero">
        <div className="reading">
          <Link className="back" href="/books">
            ← Books
          </Link>
          <div className="eyebrow pill">인터랙티브 북</div>
          <h1>{b.title}</h1>
          <p>{b.intro}</p>
          <BookStats book={b} />
          <Progress book={b} />
        </div>
      </div>
      <div className="reading page">
        <h2 className="tocTitle">목차</h2>
        {b.chapters.map((c, i) => {
          const done = c.sections.filter((s) => s.live).length;
          return (
            <section key={c.title} className="chapter">
              <h2>
                <span className="chapNo mono">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {c.title}
                <span className="chapCount mono">
                  {done}/{c.sections.length}
                </span>
              </h2>
              {c.sections.map((s, j) =>
                s.live ? (
                  <Link
                    className="row"
                    key={s.slug}
                    href={"/articles/" + s.slug}
                  >
                    <span className="secTitle">
                      {i + 1}-{j + 1}. {s.title}
                    </span>
                    <span className="badge open">공개</span>
                  </Link>
                ) : (
                  <div className="row muted" key={s.slug}>
                    <span className="secTitle">
                      {i + 1}-{j + 1}. {s.title}
                    </span>
                    <span className="badge">준비 중</span>
                  </div>
                ),
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
