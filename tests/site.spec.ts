import { test, expect, type Locator, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
const button = (p: Page | Locator, name: string) =>
  p.getByRole("button", { name, exact: true });
async function forward(p: Page | Locator, n: number) {
  for (let i = 0; i < n; i++) await button(p, "다음 단계").click();
}
async function fits(p: Page) {
  await p.evaluate(() => document.fonts.ready);
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    p.url(),
  ).toBeLessThanOrEqual(0);
}
test("홈 재생과 일시정지, 초기화, 조건 변경, 이동 시 타이머 정리", async ({
  page: p,
}) => {
  await p.clock.install();
  await p.goto("/");
  await button(p, "자동 재생").click();
  await p.clock.fastForward(2700);
  await expect(p.locator(".counter")).toHaveText("2 / 4");
  await button(p, "일시정지").click();
  await p.clock.fastForward(3000);
  await expect(p.locator(".counter")).toHaveText("2 / 4");
  await button(p, "자동 재생").click();
  await button(p, "초기화").click();
  await p.clock.fastForward(3000);
  await expect(p.locator(".counter")).toHaveText("1 / 4");
  await button(p, "자동 재생").click();
  await p.getByLabel("upstream 포트 설정").selectOption("1");
  await p.clock.fastForward(3000);
  await expect(p.locator(".counter")).toHaveText("1 / 4");
  await button(p, "자동 재생").click();
  await p.getByText("아티클 둘러보기").click();
  await expect(p).toHaveURL(/articles$/);
  await p.clock.fastForward(3000);
  await p.goBack();
  await expect(button(p, "자동 재생")).toBeVisible();
  await expect(p.getByLabel("upstream 포트 설정")).toHaveValue("0");
  await expect(p.locator(".counter")).toHaveText("1 / 4");
});
test("검색과 필터, 직접 주소 새로고침, 키보드로 502와 200 비교", async ({
  page: p,
}) => {
  await p.goto("/articles");
  const q = p.getByRole("searchbox");
  await button(p, "서버").click();
  await q.fill("TTL");
  await expect(p.getByText(/검색 결과가 없습니다/)).toBeVisible();
  await button(p, "전체").click();
  await expect(p.locator(".card")).toHaveCount(1);
  await q.fill("실제 포트");
  await expect(p.locator(".card")).toHaveCount(1);
  await q.fill("ngINX");
  await p.locator(".card").click();
  await p.waitForURL("**/articles/nginx-502");
  await p.reload();
  await button(p, "다음 단계").press("Enter");
  await forward(p, 2);
  await expect(p.locator(".explain")).toContainText("502 Bad Gateway");
  await button(p, "이전 단계").click();
  await expect(p.locator(".explain")).toContainText("거절");
  await p.getByRole("combobox").selectOption("1");
  await forward(p, 3);
  await expect(p.locator(".explain")).toContainText("200 OK");
  await fits(p);
});
test("Books 목차, 미발행 건너뛰기, DNS 미스와 적중", async ({ page: p }) => {
  await p.goto("/articles");
  const card = p.getByRole("link", { name: /DNS 캐시가 있으면/ });
  const articlePath = await card.getAttribute("href");
  await card.click();
  await p.waitForURL("**/articles/dns-cache");
  const body = await p.locator("article .prose").allTextContents();
  expect(body.length).toBeGreaterThan(0);
  await p.goto("/books");
  await p.getByText("웹 요청과 서버 운영").click();
  await p.waitForURL("**/books/web");
  await expect(p.getByRole("progressbar")).toHaveAttribute("value", "24");
  await expect(p.getByRole("progressbar")).toHaveAttribute("max", "25");
  await expect(p.getByText("준비 중")).toHaveCount(1);
  await p.getByRole("link", { name: /DNS 캐시/ }).click();
  await p.waitForURL("**/articles/dns-cache");
  expect(new URL(p.url()).pathname).toBe(articlePath);
  expect(await p.locator("article .prose").allTextContents()).toEqual(body);
  await forward(p, 5);
  await expect(p.getByText("외부 질의 3회", { exact: true })).toBeVisible();
  await p.getByLabel("캐시 상태").selectOption("1");
  await forward(p, 2);
  await expect(p.getByText("외부 질의 0회", { exact: true })).toBeVisible();
  await p.getByText(/다음 섹션/).click();
  await p.waitForURL("**/articles/tcp-handshake");
  await p.getByText(/이전 섹션/).click();
  await p.getByText(/목차로 돌아가기/).click();
  await expect(p).toHaveURL(/books\/web$/);
});

test("네트워크 글 다섯 편을 검색하고 Books에서 이어 읽으며 실습을 바꾼다", async ({
  page: p,
}) => {
  const lessons = [
    {
      slug: "dns-records",
      query: "CNAME",
      label: "레코드 유형",
      value: "2",
      moves: 3,
      output: "A 192.0.2.42",
    },
    {
      slug: "tcp-handshake",
      query: "TIME-WAIT",
      label: "TCP 흐름",
      value: "1",
      moves: 3,
      output: "ack=7002",
    },
    {
      slug: "tls-handshake",
      query: "SNI",
      label: "인증서 이름",
      value: "1",
      moves: 3,
      output: "HTTPS 연결 중단",
    },
    {
      slug: "http-messages",
      query: "Content-Length",
      label: "서버 응답 설정",
      value: "1",
      moves: 3,
      output: "연결 2",
    },
    {
      slug: "http-status",
      query: "Retry-After",
      label: "알림 API 상황",
      value: "3",
      moves: 2,
      output: "503 Service Unavailable",
    },
  ];
  for (const lesson of lessons) {
    const path = "/articles/" + lesson.slug;
    await p.goto("/articles");
    await button(p, "네트워크").click();
    await p.getByRole("searchbox").fill(lesson.query);
    const result = p.locator('.card[href="' + path + '"]');
    await expect(result).toBeVisible();
    await result.click();
    await p.waitForURL("**" + path);
    await p.reload();
    const condition = p.getByLabel(lesson.label);
    await condition.selectOption(lesson.value);
    await forward(p, lesson.moves);
    await expect(p.locator(".exchange-message")).toContainText(lesson.output);
    await button(p, "초기화").click();
    await expect(p.locator(".counter")).toHaveText(/^1 \/ /);
    await expect(condition).toHaveValue(lesson.value);
    await fits(p);
  }
  await p.goto("/books/web");
  await p.locator('a[href="/articles/dns-records"]').click();
  for (const slug of [
    "dns-records",
    "dns-cache",
    "tcp-handshake",
    "tls-handshake",
    "http-messages",
    "http-status",
    "nginx-502",
  ]) {
    await p.waitForURL("**/articles/" + slug);
    await expect(p.locator("article .prose").first()).toBeVisible();
    if (slug !== "nginx-502") await p.getByText(/다음 섹션/).click();
  }
});
test("DB 가이드에서 두 설정을 각각 바꾸면 후보와 결과가 달라진다", async ({
  page: p,
}) => {
  await p.goto("/books/database");
  await expect(p.getByRole("progressbar")).toHaveAttribute("value", "8");
  await expect(p.getByRole("progressbar")).toHaveAttribute("max", "10");
  await expect(p.getByText("준비 중")).toHaveCount(2);
  await p.getByRole("link", { name: /복합 인덱스/ }).click();
  const index = p.getByRole("region", {
    name: "복합 인덱스 탐색",
    exact: true,
  });
  await forward(index, 1);
  await expect(p.locator(".candidate")).toHaveCount(2);
  await p.getByLabel("인덱스 순서").selectOption("1");
  await forward(index, 1);
  await expect(p.locator(".candidate")).toHaveCount(6);
  await p.getByLabel("WHERE 조건").selectOption("2");
  await forward(index, 2);
  await expect(p.locator(".result")).toHaveCount(4);
  await expect(index.locator(".explain")).toContainText("후보 12개");
});
test("피드백 실패 시 보존, 성공 시 별도 프로세스로 조회, 공개 읽기 차단", async ({
  page: p,
  request: r,
}) => {
  await p.goto("/articles/dns-cache");
  const message = "테스트 " + randomUUID() + " ' <script>",
    field = p.getByLabel("익명 피드백");
  const submit = button(p, "피드백 보내기");
  for (const empty of ["", "  "]) {
    await field.fill(empty);
    await submit.click();
    await expect(p.getByRole("status")).toHaveText(
      "피드백 내용을 입력해 주세요.",
    );
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute("aria-invalid", "true");
  }
  await field.fill(message);
  await p.route("**/api/feedback", (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await button(p, "피드백 보내기").click();
  await expect(p.getByRole("status")).toContainText("저장하지 못했습니다");
  await expect(field).toHaveValue(message);
  await button(p, "피드백 보내기").click();
  await expect(p.getByRole("status")).toContainText("저장했습니다");
  const read = (slug: string) =>
    execFileSync(process.execPath, ["scripts/feedback.mjs", slug], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  expect(JSON.parse(read("dns-cache"))).toContainEqual({
    slug: "dns-cache",
    message,
    received: expect.stringMatching(/Z$/),
  });
  expect(read("nginx-502")).not.toContain(message);
  expect((await r.get("/api/feedback")).status()).toBe(405);
  expect(await (await r.get("/articles/dns-cache")).text()).not.toContain(
    message,
  );
  for (const [slug, message, code] of [
    ["tls", "x", 404],
    ["dns-cache", " ", 400],
    ["dns-cache", "x".repeat(1001), 400],
    ["dns-cache", "x".repeat(8200), 413],
  ] as const)
    expect(
      (await r.post("/api/feedback", { data: { slug, message } })).status(),
    ).toBe(code);
});
test("초안 404, 사이트맵, 대표 주소와 공유 정보", async ({
  page: p,
  request: r,
}) => {
  const draft = await r.get("/articles/tls");
  expect(draft.status()).toBe(404);
  expect(await draft.text()).not.toContain("비공개 TLS 편집 메모");
  const xml = await (await r.get("/sitemap.xml")).text();
  const routes = Array.from(
    xml.matchAll(/<loc>([^<]+)<\/loc>/g),
    ([, url]) => new URL(url).pathname,
  );
  expect(routes).not.toContain("/articles/tls");
  for (const slug of [
    "nginx-502",
    "dns-cache",
    "composite-index",
    "dns-records",
    "tcp-handshake",
    "tls-handshake",
    "http-messages",
    "http-status",
  ]) {
    const path = "/articles/" + slug;
    expect(routes).toContain(path);
    await p.goto(path);
    const url = await p.locator("link[rel=canonical]").getAttribute("href");
    expect(url).toContain(path);
    await expect(p.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      url!,
    );
    await expect(p.locator("meta[name=description]")).toHaveAttribute(
      "content",
      /.+/,
    );
    expect(await p.title()).toContain(await p.locator("h1").innerText());
  }
});
test("패치노트 이동과 좁은 화면 가로 넘침", async ({ page: p }) => {
  await p.goto("/");
  await p.locator("header").getByText("패치노트").click();
  await p.getByText(/첫 공개/).click();
  await expect(p).toHaveURL(/patch-notes\/1.0.0$/);
  const urls = [
    "/",
    "/articles",
    "/articles/nginx-502",
    "/articles/dns-cache",
    "/articles/composite-index",
    "/books",
    "/books/web",
    "/books/database",
    "/patch-notes",
    "/patch-notes/1.0.0",
  ];
  for (const width of [390, 320]) {
    await p.setViewportSize({ width, height: 844 });
    for (const url of urls) {
      await p.goto(url);
      await fits(p);
      const { clippedControls, blockedCodeScroll } = await p.evaluate(() => {
        const clippedControls = Array.from(
          document.querySelectorAll(".lab"),
        ).some((lab) => {
          const bounds = lab.getBoundingClientRect();
          return Array.from(lab.querySelectorAll(".controls button")).some(
            (button) => {
              const rect = button.getBoundingClientRect();
              return rect.left < bounds.left || rect.right > bounds.right;
            },
          );
        });
        const blockedCodeScroll = Array.from(
          document.querySelectorAll("pre"),
        ).some((block) => {
          if (block.scrollWidth <= block.clientWidth) return false;
          block.scrollLeft = block.scrollWidth - block.clientWidth;
          const blocked = block.scrollLeft === 0;
          block.scrollLeft = 0;
          return blocked;
        });
        return { clippedControls, blockedCodeScroll };
      });
      expect(clippedControls, url).toBe(false);
      expect(blockedCodeScroll, url).toBe(false);
    }
  }
});
test("마지막 단계에서 자동 정지하고 다시 시작할 수 있다", async ({
  page: p,
}, info) => {
  await p.clock.install();
  await p.goto("/articles/dns-cache");
  await p.getByLabel("캐시 상태").selectOption("1");
  const start = button(p, "자동 재생");
  if (info.project.name === "mobile") await start.tap();
  else await start.press("Space");
  await p.clock.fastForward(2700);
  await expect(p.locator(".counter")).toHaveText("2 / 3");
  await p.clock.fastForward(2700);
  await expect(start).toBeVisible();
  await expect(p.locator(".counter")).toHaveText("3 / 3");
  await start.click();
  await expect(p.locator(".counter")).toHaveText("1 / 3");
});

test("각 아티클의 재생 중 조건 변경과 방문 복원", async ({ page: p }) => {
  await p.clock.install();
  const labs = [
    { slug: "nginx-502", label: "upstream 포트 설정", steps: 4 },
    { slug: "dns-cache", label: "캐시 상태", steps: 6 },
    { slug: "composite-index", label: "인덱스 순서", steps: 3 },
  ];
  for (const { slug, label, steps } of labs) {
    const firstLab = p
      .locator(".lab:not(.viz)")
      .filter({ has: p.getByLabel(label) })
      .first();
    const play = button(firstLab, "자동 재생");
    const counter = firstLab.locator(".counter");
    const path = "/articles/" + slug;
    await p.goto(path);
    await play.click();
    await p.clock.fastForward(2700);
    await expect(counter).toHaveText("2 / " + steps);
    const condition = p.getByLabel(label);
    await condition.focus();
    await condition.selectOption("1");
    await expect(condition).toBeFocused();
    const changedSteps = slug === "dns-cache" ? 3 : steps;
    await p.clock.fastForward(3000);
    await expect(counter).toHaveText("1 / " + changedSteps);

    await play.click();
    await p.clock.fastForward(2700);
    await expect(counter).toHaveText("2 / " + changedSteps);
    await button(firstLab, "일시정지").click();
    await p.clock.fastForward(3000);
    await expect(counter).toHaveText("2 / " + changedSteps);
    await play.click();
    await button(firstLab, "초기화").click();
    await p.clock.fastForward(3000);
    await expect(counter).toHaveText("1 / " + changedSteps);
    await expect(condition).toHaveValue("1");

    await play.click();
    await p.clock.fastForward(2700);
    await p.getByRole("link", { name: "← 아티클 목록" }).click();
    await expect(p).toHaveURL(/\/articles$/);
    await p.goBack();
    await expect(condition).toHaveValue("0");
    await expect(counter).toHaveText("1 / " + steps);
    await p.clock.fastForward(3000);
    await expect(play).toBeVisible();
    await expect(counter).toHaveText("1 / " + steps);
  }

  const lastLab = p
    .locator(".lab:not(.viz)")
    .filter({ has: p.getByLabel("인덱스 순서") })
    .first();
  const play = button(lastLab, "자동 재생");
  const counter = lastLab.locator(".counter");
  // Browser automation can disable the back-forward cache. Exercise its
  // restoration event with the document and React state still in place.
  await p.getByLabel("WHERE 조건").selectOption("2");
  await play.click();
  await p.clock.fastForward(2700);
  await p.evaluate(() => {
    window.dispatchEvent(
      new PageTransitionEvent("pagehide", { persisted: true }),
    );
    window.dispatchEvent(
      new PageTransitionEvent("pageshow", { persisted: true }),
    );
  });
  await expect(p.getByLabel("WHERE 조건")).toHaveValue("0");
  await p.clock.fastForward(3000);
  await expect(counter).toHaveText("1 / 3");
  await expect(play).toBeVisible();

  // Browsers may also restore form values on a full history navigation
  // when the previous document was rebuilt from scratch.
  await p.getByLabel("인덱스 순서").selectOption("1");
  await p.getByLabel("WHERE 조건").selectOption("2");
  await play.click();
  await p.clock.fastForward(2700);
  await p.goto("/books");
  await p.goBack();
  await expect(p.getByLabel("인덱스 순서")).toHaveValue("0");
  await expect(p.getByLabel("WHERE 조건")).toHaveValue("0");
  await p.clock.fastForward(3000);
  await expect(counter).toHaveText("1 / 3");
  await expect(play).toBeVisible();
});
