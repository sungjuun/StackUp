import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { caseStudySchema } from "./case-study";
import { reviewSchema } from "./article-review";
import { mvcWidgets, type MvcWidget } from "./mvc-lesson";
import { widgetSchema, pitfallSchema, quizSchema } from "./widgets";
const field = z.string().trim().min(1);
const covers = ["nginx", "dns", "index", "topic"] as const;
const labs = [
  "nginx",
  "dns",
  "index",
  "dns-records",
  "tcp",
  "tls",
  "http",
  "http-status",
] as const;
const guideChapters = {
  web: [
    "네트워크 기초",
    "DNS와 트래픽 분산",
    "전송 계층",
    "HTTP 의미와 전송",
    "빌드와 배포",
  ],
  database: ["트랜잭션", "스키마 설계"],
  spring: [
    "컨테이너와 빈",
    "AOP와 프록시",
    "웹 요청 처리",
    "트랜잭션 경계",
    "인증과 인가",
  ],
  java: [
    "자바 기초 문법",
    "객체 지향 기본",
    "객체와 값",
    "JVM과 메모리",
    "컬렉션과 동시성",
  ],
  "java-start": [
    "Hello World",
    "변수",
    "연산자",
    "조건문",
    "반복문",
    "스코프와 형변환",
    "훈련",
    "배열",
    "메서드",
  ],
  "java-basic": [
    "클래스와 데이터",
    "기본형과 참조형",
    "객체 지향 프로그래밍",
    "생성자",
    "패키지",
    "접근 제어자",
    "자바 메모리 구조와 static",
    "final",
    "상속",
    "다형성 1",
    "다형성 2",
    "다형성과 설계",
  ],
  "java-mid1": [
    "Object 클래스",
    "불변 객체",
    "String 클래스",
    "래퍼, Class 클래스",
    "열거형 - ENUM",
    "날짜와 시간",
    "중첩 클래스, 내부 클래스1",
    "중첩 클래스, 내부 클래스2",
    "예외 처리1 - 이론",
    "예외 처리2 - 실습",
  ],
  "java-mid2": [
    "제네릭 - Generic1",
    "제네릭 - Generic2",
    "컬렉션 프레임워크 - ArrayList",
    "컬렉션 프레임워크 - LinkedList",
    "컬렉션 프레임워크 - List",
    "컬렉션 프레임워크 - 해시(Hash)",
    "컬렉션 프레임워크 - HashSet",
    "컬렉션 프레임워크 - Set",
    "컬렉션 프레임워크 - Map, Stack, Queue",
    "컬렉션 프레임워크 - 순회, 정렬, 전체 정리",
  ],
  systems: ["실행과 대기", "자료구조"],
  design: ["애플리케이션 설계", "분산 서비스"],
};
const guideSlugs = [
  "web",
  "database",
  "spring",
  "java",
  "java-start",
  "java-basic",
  "java-mid1",
  "java-mid2",
  "systems",
  "design",
] as const;
const meta = z.object({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: field,
  category: field,
  summary: field,
  minutes: z.number().int().positive(),
  date: z.iso.date(),
  published: z.boolean(),
  tags: z.array(field),
  cover: z.enum(covers),
  checks: z.array(field).min(1),
  sources: z.array(z.tuple([field, z.url()])).min(1),
  exercise: caseStudySchema.optional(),
  review: reviewSchema.optional(),
  widgets: z.record(z.string(), widgetSchema).optional(),
  pitfalls: z.array(pitfallSchema).optional(),
  quiz: z.array(quizSchema).optional(),
  section: z
    .tuple([z.enum(guideSlugs), field, z.number().int().positive()])
    .optional(),
});
const dir = path.join(process.cwd(), "articles");
const articles = fs
  .readdirSync(dir)
  .filter((f) => f.endsWith(".md"))
  .flatMap((file) => {
    const { data, content } = matter(
      fs.readFileSync(path.join(dir, file), "utf8"),
    );
    if (data.published === false) return [];
    const item = meta.parse(data);
    if (file !== item.slug + ".md") throw Error("파일명과 slug 불일치 " + file);
    const blocks = content.split(/^::lab\(([^)]+)\)\s*$/gm).map((value, i) => {
      if (i % 2 === 0) return { markdown: value };
      if (Object.hasOwn(mvcWidgets, value)) return { mvc: value as MvcWidget };
      if (value.startsWith("w:")) {
        const widget = item.widgets?.[value.slice(2)];
        if (!widget) throw Error("시각화 설정 누락 " + value + " " + file);
        return { widget };
      }
      if (value === "review") {
        if (!item.review) throw Error("비교 실습 설정 누락 " + file);
        return { review: item.review };
      }
      if (value !== "case") return { lab: z.enum(labs).parse(value) };
      if (!item.exercise) throw Error("실습 설정 누락 " + file);
      return { exercise: item.exercise };
    });
    return [{ ...item, blocks }];
  })
  .sort((a, b) => b.date.localeCompare(a.date));
export const cards = articles.map(
  ({ slug, title, summary, minutes, category, tags, date, cover }) => ({
    slug,
    title,
    summary,
    minutes,
    category,
    tags,
    date,
    cover,
  }),
);
export type Card = (typeof cards)[number];
export const article = (slug: string) => articles.find((a) => a.slug === slug);
const guides: {
  slug: keyof typeof guideChapters;
  title: string;
  intro: string;
  chapters: { title: string; sections: [string, string][] }[];
}[] = [
  {
    slug: "web",
    title: "웹 요청과 서버 운영",
    intro:
      "도메인을 찾는 순간부터 서버가 응답하기까지, 요청을 따라가며 장애 지점을 찾아봅니다.",
    chapters: [
      {
        title: "주소를 찾는 과정",
        sections: [
          ["dns-records", "DNS 레코드"],
          ["dns-cache", "DNS 캐시"],
        ],
      },
      {
        title: "연결을 수립하는 과정",
        sections: [
          ["tcp-handshake", "TCP 연결과 종료"],
          ["tls-handshake", "TLS 1.3 연결"],
        ],
      },
      {
        title: "HTTP 요청과 응답",
        sections: [
          ["http-messages", "HTTP 메시지와 연결 재사용"],
          ["http-status", "HTTP 상태 코드"],
        ],
      },
      {
        title: "서버로 요청 전달하기",
        sections: [
          ["nginx-502", "Nginx 502"],
          ["timeout", "응답 지연과 타임아웃을 어떻게 구분할까?"],
        ],
      },
    ],
  },
  {
    slug: "database",
    title: "데이터베이스 성능",
    intro: "인덱스 정렬 순서와 실행 계획을 함께 읽고 쿼리 비용을 판단합니다.",
    chapters: [
      {
        title: "인덱스 탐색",
        sections: [
          ["composite-index", "복합 인덱스"],
          ["covering", "커버링 인덱스는 무엇을 줄여 줄까?"],
        ],
      },
      {
        title: "실행 계획 읽기",
        sections: [["estimates", "예상 행 수가 실제와 다른 이유는 뭘까?"]],
      },
    ],
  },
  {
    slug: "spring",
    title: "Spring 애플리케이션",
    intro:
      "빈 구성에서 MVC, 트랜잭션, 인증까지 Spring의 실행 경계를 따라갑니다.",
    chapters: [],
  },
  {
    slug: "java",
    title: "Java와 런타임",
    intro: "객체 비교, 메모리, 실행 흐름과 Java 컬렉션을 확인합니다.",
    chapters: [],
  },
  {
    slug: "java-start",
    title: "김영한의 자바 입문",
    intro:
      "인프런 김영한 님의 '자바 입문' 강의 순서(Hello World부터 메서드까지)를 따라 각 섹션을 새로 풀어 쓰고, 값과 실행 흐름을 단계별 시각화로 확인합니다.",
    chapters: [
      {
        title: "Hello World",
        sections: [
          ["java-compile-run", "자바 코드의 컴파일과 실행"],
        ],
      },
      {
        title: "변수",
        sections: [
          ["java-variable-type", "변수와 타입"],
        ],
      },
      {
        title: "연산자",
        sections: [
          ["java-operators", "연산자"],
        ],
      },
      {
        title: "조건문",
        sections: [
          ["java-conditionals", "조건문"],
        ],
      },
      {
        title: "반복문",
        sections: [
          ["java-loops", "반복문"],
        ],
      },
      {
        title: "스코프와 형변환",
        sections: [
          ["java-scope", "지역 변수와 스코프"],
          ["java-casting-overflow", "형변환과 오버플로"],
        ],
      },
      {
        title: "훈련",
        sections: [
          ["java-scanner", "Scanner 입력"],
        ],
      },
      {
        title: "배열",
        sections: [
          ["java-array", "배열"],
        ],
      },
      {
        title: "메서드",
        sections: [
          ["java-method", "메서드 정의와 반환"],
          ["java-pass-by-value", "메서드 값 전달과 오버로딩"],
        ],
      },
    ],
  },
  {
    slug: "java-basic",
    title: "김영한의 실전 자바 기본",
    intro:
      "인프런 김영한 님의 '실전 자바 - 기본편' 강의 순서(클래스와 데이터부터 다형성과 설계까지)를 따라 각 섹션을 새로 풀어 쓰고, 객체와 참조가 메모리에서 움직이는 과정을 단계별 시각화로 확인합니다.",
    chapters: [
      {
        title: "클래스와 데이터",
        sections: [
          ["java-class-object", "클래스와 객체"],
        ],
      },
      {
        title: "기본형과 참조형",
        sections: [
          ["java-primitive-reference", "기본형과 참조형, null"],
          ["java-pass-by-value", "참조형과 메서드 호출"],
        ],
      },
      {
        title: "객체 지향 프로그래밍",
        sections: [
          ["java-oop-procedural", "절차 지향에서 객체 지향으로"],
        ],
      },
      {
        title: "생성자",
        sections: [
          ["java-constructor-this", "생성자와 this"],
        ],
      },
      {
        title: "패키지",
        sections: [
          ["java-package", "패키지와 import"],
        ],
      },
      {
        title: "접근 제어자",
        sections: [
          ["java-access-modifier", "접근 제어자와 캡슐화"],
        ],
      },
      {
        title: "자바 메모리 구조와 static",
        sections: [
          ["java-static-memory", "메모리 구조와 static"],
        ],
      },
      {
        title: "final",
        sections: [
          ["java-final", "final"],
        ],
      },
      {
        title: "상속",
        sections: [
          ["java-inheritance-override", "상속과 오버라이딩"],
        ],
      },
      {
        title: "다형성 1",
        sections: [
          ["java-polymorphism-casting", "다형적 참조와 캐스팅"],
        ],
      },
      {
        title: "다형성 2",
        sections: [
          ["java-abstract-interface", "추상 클래스와 인터페이스"],
        ],
      },
      {
        title: "다형성과 설계",
        sections: [
          ["java-ocp-role", "역할과 구현, OCP"],
        ],
      },
    ],
  },
  {
    slug: "java-mid1",
    title: "김영한의 실전 자바 중급 1",
    intro:
      "인프런 김영한 님의 '실전 자바 - 중급 1편' 강의 순서(Object 클래스부터 예외 처리까지)를 따라 각 섹션을 새로 풀어 쓰고, 객체 공유와 불변, 문자열·래퍼 캐시, 중첩 클래스의 참조, 예외 전파를 단계별 시각화로 확인합니다.",
    chapters: [
      {
        title: "Object 클래스",
        sections: [
          ["java-object-class", "Object 클래스"],
          ["java-equality", "equals와 동일성·동등성"],
        ],
      },
      {
        title: "불변 객체",
        sections: [
          ["java-immutable-object", "불변 객체와 사이드 이펙트"],
          ["java-final", "final과 변경 범위"],
        ],
      },
      {
        title: "String 클래스",
        sections: [
          ["java-string", "String과 StringBuilder"],
        ],
      },
      {
        title: "래퍼, Class 클래스",
        sections: [
          ["java-wrapper-class", "래퍼 클래스와 Class"],
        ],
      },
      {
        title: "열거형 - ENUM",
        sections: [
          ["java-enum", "열거형 ENUM"],
        ],
      },
      {
        title: "날짜와 시간",
        sections: [
          ["java-date-time", "날짜와 시간 API"],
        ],
      },
      {
        title: "중첩 클래스, 내부 클래스1",
        sections: [
          ["java-nested-class", "정적 중첩 클래스와 내부 클래스"],
        ],
      },
      {
        title: "중첩 클래스, 내부 클래스2",
        sections: [
          ["java-local-anonymous-class", "지역·익명 클래스와 람다"],
        ],
      },
      {
        title: "예외 처리1 - 이론",
        sections: [
          ["java-exception-flow", "예외 전파와 기본 규칙"],
          ["java-exception-contract", "체크 예외와 언체크 예외"],
        ],
      },
      {
        title: "예외 처리2 - 실습",
        sections: [
          ["java-exception-practice", "finally, try-with-resources와 실무 예외 처리"],
        ],
      },
    ],
  },
  {
    slug: "java-mid2",
    title: "김영한의 실전 자바 중급 2",
    intro:
      "인프런 김영한 님의 '실전 자바 - 중급 2편' 강의 순서(제네릭부터 컬렉션 프레임워크 전체 정리까지)를 따라 각 섹션을 새로 풀어 쓰고, 리스트·해시·트리의 내부 동작과 순회·정렬을 단계별 시각화로 확인합니다.",
    chapters: [
      {
        title: "제네릭 - Generic1",
        sections: [
          ["java-generic-basics", "제네릭이 필요한 이유와 기본 문법"],
        ],
      },
      {
        title: "제네릭 - Generic2",
        sections: [
          ["java-generic-bounds-wildcard", "타입 제한, 제네릭 메서드, 와일드카드"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - ArrayList",
        sections: [
          ["java-arraylist", "배열 리스트 직접 만들기"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - LinkedList",
        sections: [
          ["java-linkedlist", "연결 리스트 직접 만들기"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - List",
        sections: [
          ["java-list-interface", "List 추상화와 성능 비교"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - 해시(Hash)",
        sections: [
          ["java-hash-index", "해시 알고리즘"],
          ["hash-table-collision", "해시 충돌 처리와 적재율"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - HashSet",
        sections: [
          ["java-hashset-impl", "hashCode와 equals로 만드는 해시 집합"],
          ["java-equality", "equals와 동일성·동등성"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - Set",
        sections: [
          ["java-set-impl", "HashSet, LinkedHashSet, TreeSet"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - Map, Stack, Queue",
        sections: [
          ["java-map", "Map과 Deque로 쓰는 스택·큐"],
          ["stack-queue-deque", "스택·큐·덱 비교"],
          ["java-concurrent-maps", "동시에 맵을 갱신할 때"],
        ],
      },
      {
        title: "컬렉션 프레임워크 - 순회, 정렬, 전체 정리",
        sections: [
          ["java-iterator-sort", "순회, 정렬, 컬렉션 유틸"],
          ["collection-invariants", "일급 컬렉션과 불변성"],
        ],
      },
    ],
  },
  {
    slug: "systems",
    title: "운영체제와 컴퓨터과학",
    intro: "실행 단위, 자원 대기와 자료구조의 상태를 비교합니다.",
    chapters: [],
  },
  {
    slug: "design",
    title: "소프트웨어와 시스템 설계",
    intro: "도메인 객체와 분산 서비스의 변경 경계를 다룹니다.",
    chapters: [],
  },
];
export const books = guides.flatMap((g) => {
  const additions = new Map<string, [string, string][]>();
  const placements = articles
    .flatMap(({ slug, title, section }) =>
      section && section[0] === g.slug
        ? [{ slug, title, chapter: section[1], order: section[2] }]
        : [],
    )
    .sort((a, b) => a.order - b.order);
  for (const { slug, title, chapter } of placements) {
    const entries = additions.get(chapter) ?? [];
    entries.push([slug, title]);
    additions.set(chapter, entries);
  }
  const original = g.chapters.map((c) => ({
    title: c.title,
    sections: [
      ...c.sections,
      ...(additions.get(c.title) ?? []).filter(
        ([slug]) => !c.sections.some(([existing]) => existing === slug),
      ),
    ],
  }));
  const extra = [...additions]
    .filter(([title]) => !g.chapters.some((c) => c.title === title))
    .map(([title, sections]) => ({ title, sections }))
    .sort(
      (a, b) => chapterIndex(g.slug, a.title) - chapterIndex(g.slug, b.title),
    );
  const chapters = [...original, ...extra].map((c) => ({
    ...c,
    sections: c.sections.map(([slug, label]) => {
      const a = article(slug);
      return { slug, title: a?.title ?? label, live: !!a };
    }),
  }));
  const all = chapters.flatMap((c) => c.sections),
    live = all.filter((s) => s.live);
  return all.length === 0
    ? []
    : [
        {
          ...g,
          chapters,
          live,
          total: all.length,
          percent: Math.round((100 * live.length) / all.length),
        },
      ];
});
function chapterIndex(guide: keyof typeof guideChapters, title: string) {
  const order = guideChapters[guide].indexOf(title);
  return order === -1 ? Number.MAX_SAFE_INTEGER : order;
}
export const releases = [
  {
    version: "1.0.0",
    date: "2026-12-09",
    title: "StackUp 첫 공개",
    changes: [
      "서버, 네트워크, 데이터베이스 아티클 세 편을 공개했습니다. 제목과 요약, 태그로 검색할 수 있습니다.",
      "Nginx 포트, DNS 캐시, 복합 인덱스 조건을 바꾸고 한 단계씩 결과를 비교할 수 있습니다.",
      "Books 두 권에 공개 목차와 작성 진행률을 표시했습니다.",
      "각 글 아래에서 익명으로 오류나 개선 의견을 보낼 수 있습니다.",
    ],
  },
];
export const base = new URL(process.env.SITE_URL || "http://localhost:3000");
// Top-level shelves for the article index, aligned with the Books guides.
// Each article lands in the shelf that lists its category; unknown
// categories fall into "CS".
export const groups = [
  {
    id: "network-web",
    name: "네트워크·웹",
    label: "Network & Web",
    intro:
      "DNS, TCP, TLS, HTTP부터 Nginx와 배포까지, 요청이 서버에 닿는 길을 따라갑니다.",
    categories: ["네트워크", "서버"],
  },
  {
    id: "spring",
    name: "Spring",
    label: "Framework",
    intro:
      "빈과 컨테이너, AOP, MVC 요청 처리, 트랜잭션과 보안의 실행 경계를 봅니다.",
    categories: ["Spring"],
  },
  {
    id: "database",
    name: "데이터베이스",
    label: "Database",
    intro:
      "인덱스, 트랜잭션 격리와 락, 정규화를 데이터 상태 변화로 확인합니다.",
    categories: ["데이터베이스"],
  },
  {
    id: "java",
    name: "Java",
    label: "Language & JVM",
    intro: "객체 비교, 예외 계약, GC와 JVM, 동시성 컬렉션을 다룹니다.",
    categories: ["Java"],
  },
  {
    id: "cs",
    name: "CS",
    label: "Computer Science",
    intro:
      "프로세스와 스레드, 데드락, 동기와 비동기, 자료구조의 동작을 비교합니다.",
    categories: ["운영체제", "자료구조", "CS"],
  },
  {
    id: "design",
    name: "설계",
    label: "Design",
    intro: "객체 설계 패턴과 분산 시스템의 트레이드오프를 다룹니다.",
    categories: ["설계", "시스템 설계"],
  },
].map((g, _, all) => {
  const items = cards.filter((c) =>
    g.id === "cs"
      ? g.categories.includes(c.category) ||
        !all.some((o) => o.categories.includes(c.category))
      : g.categories.includes(c.category),
  );
  return { ...g, count: items.length, slugs: items.map((c) => c.slug) };
});
export const labCount = articles.reduce(
  (n, a) =>
    n + a.blocks.filter((b) => b.lab || b.exercise || b.mvc || b.review || b.widget)
      .length,
  0,
);
export const categoryCount = groups.length;
