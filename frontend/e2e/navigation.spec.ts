import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";

async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function register(page: Page) {
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  await page.goto("/signup");
  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill(password);
  await page.getByRole("button", { name: "가입하고 계속하기" }).click();
  await page.getByLabel("닉네임").fill("학습 검증");
  await page.getByLabel("하루 학습 목표").selectOption("3");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await expect(page.getByText("학습 검증님, 반가워요!")).toBeVisible();
  return { email, password };
}
test("메뉴, 오답 해설, 원문 기록, 로그인 후 선택한 학습 복귀", async ({
  page,
}) => {
  const { email, password } = await register(page);
  const nav = page.getByRole("navigation");
  await expect(nav.getByText("콘텐츠 관리")).toHaveCount(0);
  await nav.getByText("학습 기록").click();
  await expect(page.getByText(/아직 학습 기록/)).toBeVisible();
  await nav.getByText("학습 목록").click();
  await page.getByRole("button", { name: "Git", exact: true }).click();
  await page.getByRole("link", { name: /커밋 전에/ }).click();
  await expect(page.getByRole("link", { name: "참고 문서" })).toHaveAttribute(
    "href",
    "https://git-scm.com/docs/git-status",
  );
  await page.getByText("확인 문제 풀기").click();
  await page.getByText("개념 다시 보기").click();
  await page.getByText("확인 문제 풀기").click();
  await page.getByRole("radio", { name: "O", exact: true }).check();
  await fits(page);
  await page.getByText("제출하고 채점하기").click();
  await expect(page.getByText("정답과 이유를 확인해 보세요")).toBeVisible();
  await page.locator("summary").click();
  await expect(page.getByRole("link", { name: "참고 문서" })).toBeVisible();
  await page.getByText("학습 기록 보기").click();
  await page.locator("summary").click();
  await expect(page.getByText(/충돌이 없는 상태에서 MM/)).toBeVisible();
  await nav.getByText("홈", { exact: true }).click();
  await nav.getByText("설정", { exact: true }).click();
  await page.getByLabel("닉네임").fill("수정된 이름");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await expect(page.getByText("수정된 이름님, 반가워요!")).toBeVisible();
  await nav.getByText("설정", { exact: true }).click();
  await page.getByText("로그아웃").click();
  await expect(page.getByLabel("이메일")).toBeVisible();
  await page.goto("/learn/3");
  await page.getByText("처음이신가요? 회원가입").click();
  await page.getByText("이미 계정이 있나요? 로그인").click();
  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByText("정답과 이유를 확인해 보세요")).toBeVisible();
  await expect(page.getByText("제출하고 채점하기")).toHaveCount(0);
});

test("좁은 화면, 태블릿, 빈 목록과 요청 실패 후 재시도", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.getByRole("link", { name: "학습 둘러보기" }).last().click();
  await expect(page).toHaveURL(/#explore$/);
  await page.getByText("전체 보기").click();
  await expect(page).toHaveURL(/\/library$/);
  await expect(
    page.getByRole("button", { name: "전체", exact: true }),
  ).toBeVisible();
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.getByText("디스크 여유 공간 확인하기")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await fits(page);
    if (width === 320 || width === 768)
      await page.screenshot({
        path: info.outputPath("library-" + width + ".png"),
      });
  }
  await page.route("**/api/catalog?**", (r) => r.fulfill({ json: [] }));
  await page.reload();
  await expect(page.getByText("공개된 학습이 없습니다.")).toBeVisible();
  await page.unroute("**/api/catalog?**");
  await page.route("**/api/catalog?**", (r) => r.fulfill({ status: 503 }));
  await page.reload();
  await expect(page.getByText("다시 시도", { exact: true })).toBeVisible();
  await page.unroute("**/api/catalog?**");
  await page.getByText("다시 시도", { exact: true }).click();
  await expect(page.getByText("디스크 여유 공간 확인하기")).toBeVisible();
  await page.locator("a.logo").click();
  await expect(page.getByText("무료로 학습 시작")).toBeVisible();
});

test("다른 탭에서 계정을 바꿔도 이전 화면의 답은 새 계정에 저장되지 않는다", async ({
  page,
  context,
}) => {
  await register(page);
  await page.goto("/learn/1");
  await page.getByText("확인 문제 풀기").click();
  await page.getByLabel("내 답").fill("df -h");
  const other = await context.newPage();
  await other.goto("/settings");
  await other.getByText("로그아웃").click();
  await expect(other.getByLabel("이메일")).toBeVisible();
  await register(other);
  await page.getByText("제출하고 채점하기").click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "로그인 상태",
  );
  await other.goto("/history");
  await expect(other.getByText(/아직 학습 기록/)).toBeVisible();
});
test("오늘의 추천을 끝까지 풀고 새로고침 후 완료 상태 확인", async ({
  page,
}) => {
  await register(page);
  const cards = page.locator("a.card");
  await expect(cards).toHaveCount(3);
  const urls = await cards.evaluateAll((links) =>
    links.map((link) => link.getAttribute("href")),
  );
  await page.getByRole("link", { name: "오늘의 학습 시작" }).click();
  for (let n = 0; n < 3; n++) {
    expect(new URL(page.url()).pathname).toBe(urls[n]);
    await page.getByText("확인 문제 풀기").click();
    const choices = page.getByRole("radio");
    if (await choices.count()) await choices.first().check();
    else await page.getByLabel("내 답").fill("확인용 오답");
    await page.getByText("제출하고 채점하기").click();
    await page
      .getByRole("link", {
        name: n === 2 ? "홈으로" : "다음 학습",
        exact: true,
      })
      .click();
  }
  await expect(page.getByText("오늘의 목표를 달성했어요!")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("progressbar", { name: "오늘의 학습 진행률" }),
  ).toHaveAttribute("aria-valuenow", "3");
  await page.getByRole("link", { name: "내 설정" }).click();
  await page.getByLabel("하루 학습 목표").selectOption("1");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await expect(
    page.getByRole("progressbar", { name: "오늘의 학습 진행률" }),
  ).toHaveAttribute("aria-valuemax", "3");
  await expect(page.getByText(/누적 30 XP/)).toBeVisible();
  const activity = page.getByRole("region", { name: "연속 학습과 잔디" });
  await expect(activity.getByText(/현재 연속/)).toContainText("1일");
  expect(
    await activity.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  const calendar = activity.getByRole("grid", { name: "최근 365일 학습 기록" });
  await expect(calendar.getByRole("button")).toHaveCount(365);
  const today = calendar.getByRole("button", { name: /학습 3개$/ });
  await expect(today).toHaveAttribute("aria-pressed", "true");
  await today.press("ArrowLeft");
  await expect(calendar.locator('[aria-pressed="true"]')).toHaveAccessibleName(
    /학습 0개$/,
  );
  await expect(activity.getByRole("status")).toContainText("학습 0개");
  expect(
    await cards.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    ),
  ).toEqual(urls);
  await page.getByRole("link", { name: "학습 목록 보기" }).click();
  await expect(page.getByText("디스크 여유 공간 확인하기")).toBeVisible();
});
