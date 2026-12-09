import { releases } from "@/lib/catalog";
import Link from "next/link";
import { notFound } from "next/navigation";
export const generateStaticParams = () =>
  releases.map(({ version }) => ({ version }));
export default async function Page({
  params,
}: {
  params: Promise<{ version: string }>;
}) {
  const { version } = await params,
    r = releases.find((x) => x.version === version) ?? notFound();
  return (
    <div className="reading page">
      <Link className="back" href="/patch-notes">
        ← 패치노트
      </Link>
      <h1>{r.title}</h1>
      <p>
        v{version} · {r.date}
      </p>
      <ul className="list-disc pl-5 space-y-4">
        {r.changes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );
}
