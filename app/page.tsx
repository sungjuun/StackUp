import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  MousePointerClick,
  MessageSquareText,
  Timer,
} from "lucide-react";
import { cards, categoryCount, labCount } from "@/lib/catalog";
import { Section } from "@/components/cards";
import { ArticleList } from "@/components/search";
import { Books } from "@/components/books";
import Lab from "@/components/lab";
const features = [
  {
    icon: MousePointerClick,
    title: "읽는 CS가 아니라, 움직이는 CS",
    body: "조건을 바꾸고 한 단계씩 넘기며 요청, 패킷, 트랜잭션이 실제로 어떻게 흘러가는지 직접 확인합니다.",
  },
  {
    icon: MessageSquareText,
    title: "면접 질문에서 시작해 꼬리질문까지",
    body: "모든 글은 질문 하나와 짧은 답변 가이드로 시작하고, 이어질 꼬리질문과 해설로 끝납니다.",
  },
  {
    icon: Timer,
    title: "하루 10분, 한 가지 원리",
    body: "한 편을 5~10분 안에 끝낼 수 있게 핵심 동작 하나에 집중했습니다.",
  },
];
export default function Home() {
  return (
    <>
      <section className="landing">
        <div className="wrap">
          <div className="pill eyebrow">Interactive CS Simulation</div>
          <h1>
            외워서 아는 CS 말고,
            <br />
            <em>움직여 보고</em> 아는 CS
          </h1>
          <p>
            개발 원리를 인터랙티브 시뮬레이션으로 익히는 한국어 아티클.
            <br />
            면접 질문 하나가 눈앞에서 움직입니다.
          </p>
          <div className="landingActions">
            <Link className="primary" href="/articles">
              아티클 둘러보기 <ArrowRight size={18} />
            </Link>
            <Link className="secondary" href="/books">
              <BookOpen size={18} /> Books
            </Link>
          </div>
        </div>
        <div className="wrap demo">
          <Lab kind="nginx" />
        </div>
      </section>
      <section className="wrap block">
        <div className="eyebrow">How it works</div>
        <h2>StackUp은 이렇게 배웁니다</h2>
        <dl className="stats">
          <div>
            <dd>{cards.length}</dd>
            <dt>아티클</dt>
          </div>
          <div>
            <dd>{categoryCount}</dd>
            <dt>분야</dt>
          </div>
          <div>
            <dd>{labCount}</dd>
            <dt>실습</dt>
          </div>
          <div>
            <dd>10분</dd>
            <dt>하루 학습</dt>
          </div>
        </dl>
        <div className="features">
          {features.map(({ icon: Icon, title, body }) => (
            <div className="feature" key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>
      <Section title="최신 아티클" url="/articles">
        <ArticleList items={cards.slice(0, 5)} />
      </Section>
      <Section title="Books" url="/books">
        <Books />
      </Section>
    </>
  );
}
