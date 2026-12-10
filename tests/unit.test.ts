import test from "node:test";
import assert from "node:assert/strict";
import { article, books, cards } from "../lib/catalog";
import { proxy, dns, scan } from "../lib/models";
import {
  dnsRecords,
  httpMessages,
  httpStatus,
  tcpHandshake,
  tlsHandshake,
} from "../lib/network-models";
test("공개 목록과 목차는 초안을 제외하고 준비 중 섹션을 건너뛴다", () => {
  assert.equal(article("tls"), undefined);
  assert.ok(!cards.some((a) => a.slug === "tls"));
  assert.deepEqual(books[0].live.map((s) => s.slug).slice(0, 7), [
    "dns-records",
    "dns-cache",
    "tcp-handshake",
    "tls-handshake",
    "http-messages",
    "http-status",
    "nginx-502",
  ]);
  assert.deepEqual(
    books.map((b) => b.percent),
    books.map((b) => Math.round((100 * b.live.length) / b.total)),
  );
});
test("네트워크 모델의 조건에 따라 메시지와 후속 동작이 달라진다", () => {
  assert.match(dnsRecords(1).at(-1)!.message, /AAAA.*2001:db8::42/);
  assert.match(dnsRecords(2).at(-1)!.message, /A 192\.0\.2\.42/);
  assert.match(dnsRecords(3).at(-1)!.message, /MX 10 mail/);
  assert.match(tcpHandshake(false).at(-1)!.message, /ack=7001/);
  assert.match(tcpHandshake(true).at(-1)!.message, /ack=7002/);
  assert.match(tlsHandshake(true).at(-1)!.message, /중단/);
  assert.match(tlsHandshake(false).at(-1)!.message, /GET/);
  assert.match(httpMessages(false).at(-1)!.message, /연결 1/);
  assert.match(httpMessages(true).at(-1)!.message, /연결 2/);
  assert.deepEqual(
    [0, 1, 2, 3].map((mode) => httpStatus(mode)[1].message.slice(0, 3)),
    ["201", "304", "404", "503"],
  );
});
test("포트 일치 여부에 따른 응답", () => {
  assert.match(proxy(false).at(-1)![0], /502/);
  assert.match(proxy(true).at(-1)![0], /200/);
});
test("리졸버 적중 시 외부 질의 세 번 생략", () => {
  assert.equal(dns(false).length - dns(true).length, 3);
  assert.ok(!dns(true).flat().join().includes("루트"));
});
test("여섯 가지 인덱스와 조건 조합에서 모든 결과가 후보 안에 있다", () => {
  for (const reverse of [false, true])
    for (const f of [0, 1, 2]) {
      const m = scan(reverse, f);
      assert.equal(m.count, (reverse ? [6, 6, 12] : [2, 12, 4])[f]);
      assert.equal(m.found, [2, 6, 4][f]);
      assert.ok(m.cells.every((c) => !c.match || c.candidate));
      const first = m.cells.findIndex((c) => c.candidate);
      assert.ok(
        m.cells.slice(first, first + m.count).every((c) => c.candidate),
      );
    }
});

test("면접 질문 박스는 답변 가이드와 꼬리질문을 본문에서 뽑는다", async () => {
  const { interview, withoutGuide, anchor } = await import("../lib/interview");
  const md = [
    "> **짧은 답변 가이드**  \n> 첫 줄\n> 둘째 줄\n\n## 동작 원리\n\n본문\n",
    "\n### 본문 소제목\n\n## 꼬리질문과 해설\n\n### POST를 재시도해도 될까?\n\n답\n\n### 왜 그럴까?\n",
  ];
  const r = interview(md);
  assert.equal(r.guide, "첫 줄 둘째 줄");
  assert.deepEqual(
    r.followUps.map((f) => f.text),
    ["POST를 재시도해도 될까?", "왜 그럴까?"],
  );
  assert.equal(r.followUps[0].id, anchor("POST를 재시도해도 될까?"));
  assert.ok(!withoutGuide(md[0]).includes("짧은 답변 가이드"));
});

test("아티클 분야 6개가 모든 공개 글을 한 번씩 나눠 담는다", async () => {
  const { groups } = await import("../lib/catalog");
  assert.deepEqual(
    groups.map((g) => g.name),
    ["네트워크·웹", "Spring", "데이터베이스", "Java", "CS", "설계"],
  );
  const all = groups.flatMap((g) => g.slugs);
  assert.equal(new Set(all).size, all.length);
  assert.equal(all.length, cards.length);
  assert.ok(groups.every((g) => g.count > 0));
});

test("섹션 시각화·퀴즈·자주 발생하는 문제를 front matter에서 읽는다", async () => {
  const { quizSchema } = await import("../lib/widgets");
  const a = article("http-methods")!;
  const viz = a.blocks.filter((b) => b.widget).map((b) => b.widget!.type);
  assert.deepEqual(viz, ["choice", "choice", "sequence", "matrix"]);
  assert.ok((a.quiz?.length ?? 0) >= 3);
  assert.ok((a.pitfalls?.length ?? 0) >= 2);
  for (const q of a.quiz!) assert.ok(q.answer < q.options.length);
  assert.equal(
    quizSchema.safeParse({ q: "x", options: ["a", "b"], answer: 2, why: "y" })
      .success,
    false,
  );
});
