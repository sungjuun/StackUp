import Link from "next/link";
import {
  Clock3,
  ArrowRight,
  CodeXml,
  Cpu,
  Layers3,
  Server,
  Workflow,
} from "lucide-react";
import type { Card } from "@/lib/catalog";
import { Cover } from "./art";
const topicIcons = {
  Spring: Layers3,
  서버: Server,
  운영체제: Cpu,
  설계: Workflow,
  "시스템 설계": Workflow,
};

function TopicCover({ category }: { category: string }) {
  const Icon = topicIcons[category as keyof typeof topicIcons] ?? CodeXml;
  return (
    <div className="cover topic topic-cover dotted" aria-hidden="true">
      <Icon size={58} strokeWidth={1.4} />
    </div>
  );
}

export function Cards({ items }: { items: Card[] }) {
  return (
    <div className="cards">
      {items.map((a) => (
        <Link className="card" href={"/articles/" + a.slug} key={a.slug}>
          {a.cover === "topic" ? (
            <TopicCover category={a.category} />
          ) : (
            <Cover kind={a.cover} />
          )}
          <div className="cardBody">
            <div className="meta">
              <span className={"tag " + a.cover}>{a.category}</span>
              <Clock3 size={15} />
              {a.minutes}분
            </div>
            <h3>{a.title}</h3>
            <p>{a.summary}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
export function Section({
  title,
  url,
  children,
}: {
  title: string;
  url: string;
  children: React.ReactNode;
}) {
  return (
    <section className="section wrap">
      <div className="sectionHead">
        <h2>{title}</h2>
        <Link href={url}>
          전체 보기 <ArrowRight size={17} />
        </Link>
      </div>
      {children}
    </section>
  );
}
