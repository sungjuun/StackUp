import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
test("가입, 목표, 학습, 채점, 기록과 재로그인", async ({ page }, info) => {
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  await page.goto("/");
  await expect(page.getByText("어떤 기술부터 쌓아 볼까요?")).toBeVisible();
  await page.screenshot({ path: info.outputPath("landing.png") });
  const theme = page.getByRole("button", {
    name: "밝은 테마와 어두운 테마 전환",
  });
  const original = await page.locator("html").getAttribute("data-theme");
  await theme.click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    original === "dark" ? "light" : "dark",
  );
  await theme.click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Linux", exact: true }).click();
  await page.getByRole("link", { name: /디스크 여유 공간/ }).click();
  const credentials = async () => {
    await page.getByLabel("이메일").fill(email);
    await page.getByLabel("비밀번호").fill(password);
  };
  await credentials();
  await page.getByRole("button", { name: "가입하고 계속하기" }).click();
  await page.getByLabel("닉네임").fill("테스트 학습자");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await page.getByRole("button", { name: "확인 문제 풀기" }).click();
  await page.getByLabel("내 답").fill("df -h");
  await page.getByRole("button", { name: "제출하고 채점하기" }).click();
  await expect(page.getByText("정답입니다!")).toBeVisible();
  await expect(page.getByText("첫 제출 · +10 XP")).toBeVisible();
  await page.getByText("학습 기록 보기").click();
  await expect(page.locator("summary")).toContainText("디스크 여유");
  await page.getByRole("link", { name: "내 설정" }).click();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await credentials();
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await expect(page.getByText("테스트 학습자님, 반가워요!")).toBeVisible();
  await expect(page.getByRole("heading", { name: "레벨 1" })).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "다음 레벨 진행률" }),
  ).toHaveAttribute("aria-valuenow", "10");
  await expect(page.locator("summary")).toContainText("디스크 여유");
  await page.screenshot({ path: info.outputPath("home.png"), fullPage: true });
  await page.getByRole("link", { name: "오늘의 학습 시작" }).click();
  await expect(
    page.getByRole("button", { name: "확인 문제 풀기" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});
