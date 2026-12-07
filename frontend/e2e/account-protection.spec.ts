import { expect, test, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

type Mail = {
  ID: string;
  Subject: string;
  To: { Address: string }[];
};

async function deliveredCode(
  request: APIRequestContext,
  email: string,
  subject: string,
) {
  const inbox = "http://127.0.0.1:8025/api/v1/";
  let match: Mail | undefined;
  await expect
    .poll(async () => {
      const response = await request.get(inbox + "messages");
      if (!response.ok()) return false;
      const { messages } = (await response.json()) as { messages: Mail[] };
      match = messages.find(
        (m) =>
          m.Subject === subject &&
          m.To.some((recipient) => recipient.Address === email),
      );
      return !!match;
    })
    .toBe(true);
  const response = await request.get(inbox + "message/" + match!.ID);
  const { Text } = (await response.json()) as { Text: string };
  const code = Text.match(/^[A-Za-z0-9_-]{43}\r?$/m)?.[0].trim();
  if (!code) throw new Error("Expected account mail code");
  return code;
}

test("SMTP 이메일 확인, 관리자 추가 인증, 복구와 계정 삭제", async ({
  page,
  browser,
  request,
  baseURL,
}, info) => {
  test.skip(
    process.env.STACKUP_TEST_PROTECTION !== "1" ||
      info.project.name !== "desktop",
    "Requires protection mode, Mailpit and the isolated stackup_e2e database",
  );
  test.setTimeout(60_000);
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  const newPassword = randomUUID();
  await page.goto("/signup");
  await page.getByLabel("이메일", { exact: true }).fill(email);
  await page.getByLabel("비밀번호", { exact: true }).fill(password);
  await page.getByRole("button", { name: "가입하고 계속하기" }).click();
  await page.getByRole("button", { name: "이메일 코드 요청" }).click();
  await page
    .getByLabel("이메일로 받은 코드")
    .fill(await deliveredCode(request, email, "StackUp 이메일 확인"));
  await page.getByRole("button", { name: "코드 확인" }).click();
  await page.getByLabel("닉네임").fill("계정 보호 검증");
  await page.getByRole("button", { name: "저장하고 학습하기" }).click();
  await expect(page.getByText("계정 보호 검증님, 반가워요!")).toBeVisible();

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
  await page.getByRole("link", { name: "내 설정" }).click();
  await page.getByRole("button", { name: "로그아웃" }).click();
  await page.getByLabel("이메일", { exact: true }).fill(email);
  await page.getByLabel("비밀번호", { exact: true }).fill(password);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  await page.getByRole("link", { name: "콘텐츠 관리" }).click();
  await page.getByRole("button", { name: "이메일 코드 요청" }).click();
  await page
    .getByLabel("이메일로 받은 코드")
    .fill(await deliveredCode(request, email, "StackUp 관리자 추가 인증"));
  await page.getByRole("button", { name: "코드 확인" }).click();
  await expect(
    page.getByRole("button", { name: "새 학습 작성" }),
  ).toBeVisible();

  const recovery = await browser.newPage({ baseURL });
  try {
    await recovery.goto("/login");
    await recovery.getByRole("link", { name: "비밀번호 재설정" }).click();
    await recovery.getByLabel("가입 이메일").fill(email);
    await recovery.getByRole("button", { name: "재설정 코드 요청" }).click();
    await recovery
      .getByLabel("이메일로 받은 코드")
      .fill(await deliveredCode(request, email, "StackUp 비밀번호 변경"));
    await recovery.getByLabel("새 비밀번호").fill(newPassword);
    await recovery.getByRole("button", { name: "비밀번호 변경" }).click();
    await recovery.getByRole("link", { name: "새 비밀번호로 로그인" }).click();
    await page.goto("/login");
    await expect(page.getByLabel("이메일", { exact: true })).toBeVisible();
    await recovery.getByLabel("이메일", { exact: true }).fill(email);
    await recovery.getByLabel("비밀번호", { exact: true }).fill(newPassword);
    await recovery.getByRole("button", { name: "로그인", exact: true }).click();
    await recovery.getByRole("link", { name: "내 설정" }).click();
    await recovery.getByRole("link", { name: "계정 보안" }).click();
    await expect(
      recovery.getByText("현재 세션", { exact: true }),
    ).toBeVisible();
    await recovery.getByText("계정 삭제", { exact: true }).click();
    await recovery.getByLabel("현재 비밀번호").fill(newPassword);
    await recovery
      .getByRole("checkbox", {
        name: "계정과 학습 기록의 삭제를 확인했습니다.",
      })
      .check();
    await recovery.getByRole("button", { name: "계정 삭제하기" }).click();
    await expect(recovery.getByLabel("이메일", { exact: true })).toBeVisible();
  } finally {
    await recovery.close();
  }
});
