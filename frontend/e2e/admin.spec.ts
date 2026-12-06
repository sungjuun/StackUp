import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

// This fixture can only promote the newly generated test identity in stackup_e2e.
test("관리자 수정본 검토와 발행", async ({ page }, info) => {
  test.skip(
    process.env.STACKUP_TEST_ADMIN !== "1" || info.project.name !== "desktop",
    "Requires the isolated stackup_e2e database",
  );
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  await page.goto("/signup");
  const fill = async () => {
    await page.getByLabel("이메일").fill(email);
    await page.getByLabel("비밀번호").fill(password);
  };
  await fill();
  await page.getByRole("button", { name: "가입하고 계속하기" }).click();
  await page.getByLabel("닉네임").fill("편집 테스트");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await expect(page.getByText("편집 테스트님, 반가워요!")).toBeVisible();
  await page.getByRole("link", { name: "내 설정" }).click();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await expect(page.getByLabel("이메일")).toBeVisible();
  execFileSync(
    "docker",
    [
      "compose",
      "exec",
      "-T",
      "db",
      "psql",
      "-U",
      "stackup",
      "-d",
      "stackup_e2e",
      "-v",
      "ON_ERROR_STOP=1",
      "-v",
      "email=" + email,
    ],
    { input: "update users set role='ADMIN' where email=:'email';" },
  );
  await fill();
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.getByRole("link", { name: "콘텐츠 관리" }).click();
  const source = page
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: /DNS.*공개/ }) })
    .first();
  await source.locator("summary").click();
  await source.getByText("수정본 작성").click();
  const title = "DNS 검토 " + randomUUID();
  await page.getByLabel("제목").fill(title);
  await page.getByText("미리보기").click();
  await page.getByRole("button", { name: "초안 저장" }).click();
  const summary = page.locator("summary").filter({ hasText: title });
  await summary.click();
  await page.getByRole("button", { name: "검토 요청" }).click();
  await expect(summary).toContainText("검토 중");
  await page.getByRole("button", { name: "공개하기" }).click();
  await expect(summary).toContainText("공개");
  await page.getByRole("link", { name: "학습 목록" }).click();
  await expect(page.getByText(title)).toBeVisible();
});
