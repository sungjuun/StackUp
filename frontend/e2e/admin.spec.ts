import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";

// This fixture can only promote the newly generated test identity in stackup_e2e.
test("관리자 수정본 검토와 발행", async ({ page }, info) => {
  test.skip(
    process.env.STACKUP_TEST_ADMIN !== "1" || info.project.name !== "desktop",
    "Requires the isolated stackup_e2e database",
  );
  test.setTimeout(60000);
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
  const tag = "검증 태그 " + randomUUID().slice(0, 8);
  await page.getByRole("button", { name: "태그 관리" }).click();
  await page.getByLabel("새 태그 이름").fill(tag);
  await page.getByRole("button", { name: "태그 추가" }).click();
  await expect(page.getByLabel(tag + " 태그 이름")).toBeVisible();
  await page.getByRole("button", { name: "학습 버전" }).click();
  const source = page
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: /DNS.*공개/ }) })
    .first();
  await expect(page.getByText("새 학습 작성")).toBeVisible();
  while (
    !(await source.count()) &&
    (await page.getByText("이전 버전 더 보기").isVisible())
  ) {
    const count = await page.locator("summary").count();
    await page.getByText("이전 버전 더 보기").click();
    await expect(page.locator("summary").nth(count)).toBeVisible();
  }
  await source.locator("summary").click();
  await source.getByText("수정본 작성").click();
  const title = "DNS 검토 " + randomUUID();
  await page.getByLabel("제목").fill(title);
  await page.getByRole("checkbox", { name: tag }).check();
  await page.getByText("미리보기").click();
  await page.getByRole("button", { name: "초안 저장" }).click();
  const summary = page.locator("summary").filter({ hasText: title });
  await summary.click();
  await page.getByRole("button", { name: "검토 요청" }).click();
  await expect(summary).toContainText("검토 중");
  await page.getByRole("button", { name: "검토 완료 기록" }).click();
  await expect(
    page
      .locator("details")
      .filter({ has: summary })
      .getByText(/검토 관리자 #/),
  ).toBeVisible();
  await page.getByRole("button", { name: "공개하기" }).click();
  await expect(summary).toContainText("공개");
  await page.getByRole("link", { name: "학습 목록" }).click();
  await page
    .getByRole("combobox", { name: "태그", exact: true })
    .selectOption({ label: tag });
  await expect(page.getByText(title)).toBeVisible();
  await expect(page.locator("a.card")).toHaveCount(1);
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("button", { name: "콘텐츠 오류 신고" }).click();
  const reason = "출처 설명 검토 " + randomUUID().slice(0, 8);
  await page.getByLabel("오류 내용").fill(reason);
  await page.getByRole("button", { name: "신고 보내기" }).click();
  await expect(page.getByRole("status")).toHaveText("신고를 접수했습니다.");
  await page.getByRole("link", { name: "콘텐츠 관리" }).click();
  await page.getByRole("button", { name: "신고 검토" }).click();
  const reported = page.locator("article").filter({ hasText: reason });
  await reported.getByRole("button", { name: "처리 완료로 표시" }).click();
  await expect(reported).toHaveCount(0);
  await page.getByRole("button", { name: "처리 완료", exact: true }).click();
  await expect(reported).toBeVisible();
  await page.getByRole("button", { name: "감사 로그" }).click();
  await expect(page.getByRole("listitem").first()).toContainText("신고 처리");
  await page.getByRole("button", { name: "학습 버전" }).click();
  await page.setViewportSize({ width: 320, height: 844 });
  const category = "QA-" + randomUUID().slice(0, 8),
    renamed = category + "-2";
  await page.getByText("카테고리 관리").click();
  await page.getByLabel("새 카테고리 이름").fill(category);
  await page.getByRole("button", { name: "추가", exact: true }).click();
  const row = page
    .locator("form.category")
    .filter({ has: page.getByLabel(category + " 이름") });
  await row.locator("input[name=name]").fill(renamed);
  await row.getByText("저장").click();
  await expect(page.getByLabel(renamed + " 이름")).toBeVisible();
  await page.getByText("새 학습 작성").click();
  await page.getByText("취소").click();
  await page.getByText("새 학습 작성").click();
  await page
    .getByRole("combobox", { name: "카테고리", exact: true })
    .selectOption({ label: renamed });
  const newTitle = "검증 " + randomUUID();
  for (const [name, value] of Object.entries({
    제목: newTitle,
    "한 줄 소개": "소개",
    "핵심 개념": "개념",
    "실무 사례": "사례",
    주의점: "주의",
    "HTTPS 출처": "https://git-scm.com/docs/git-status",
    "확인 문제": "확인",
    "정답 해설": "해설",
  })) {
    await page.getByLabel(name, { exact: true }).fill(value);
  }
  await page.getByText("보기 추가").click();
  await expect(page.getByLabel("보기 3")).toBeVisible();
  await page.getByText("마지막 보기 삭제").click();
  await page.getByLabel("보기 1").fill("A");
  await page.getByLabel("보기 2").fill("B");
  for (const input of await page.getByLabel("보기 해설").all())
    await input.fill("근거");
  await page
    .getByRole("combobox", { name: "정답", exact: true })
    .selectOption("A");
  await page.getByText("미리보기").click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: info.outputPath("admin-320.png"),
    fullPage: true,
  });
  await page.getByText("초안 저장").click();
  const draft = page
    .locator("details")
    .filter({ has: page.locator("summary", { hasText: newTitle }) });
  await draft.locator("summary").click();
  await draft.getByText("검토 요청").click();
  await draft.getByText("공개하기").click();
  await expect(draft.locator("summary")).toContainText("공개");
  await page.getByRole("link", { name: "학습 목록" }).click();
  await page.getByRole("button", { name: renamed }).click();
  await expect(page.getByText(newTitle)).toBeVisible();
  await page.getByRole("link", { name: "콘텐츠 관리" }).click();
  await page.getByText("카테고리 관리").click();
  const updated = page
    .locator("form.category")
    .filter({ has: page.getByLabel(renamed + " 이름") });
  await updated.getByRole("checkbox").uncheck();
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/admin/categories") &&
      r.request().method() === "POST",
  );
  await updated.getByText("저장").click();
  expect((await saved).ok()).toBeTruthy();
  await draft.locator("summary").click();
  page.once("dialog", (dialog) => dialog.accept());
  await draft.getByRole("button", { name: "보관" }).click();
  await expect(draft.locator("summary")).toContainText("보관");
  await page.getByRole("link", { name: "학습 목록" }).click();
  await expect(page.getByText("디스크 여유 공간 확인하기")).toBeVisible();
  await expect(page.getByText(newTitle)).toHaveCount(0);
  // Exercise real cursor boundaries using only this run's isolated test account.
  const fixture = (sql: string) =>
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
        "-v",
        "category=" + renamed,
      ],
      { input: sql },
    );
  fixture(`begin;
    update categories set active=true where name=:'category';
    with lessons_added as (
      insert into lessons(category_id) select id from categories cross join generate_series(1,25) where name=:'category' returning id
    ), versions as (
      insert into revisions(lesson_id,version,status,body,published_at)
      select id,1,'PUBLISHED',(select body from revisions where id=1)||jsonb_build_object('title','페이지 검증 '||id),now() from lessons_added returning id
    )
    insert into attempts(user_id,revision_id,day,answer,correct)
    select u.id,v.id,current_date,'df -h',true from users u cross join versions v where u.email=:'email';
    commit;`);
  try {
    await page.reload();
    await page.getByRole("button", { name: renamed }).click();
    await expect(page.locator("a.card")).toHaveCount(24);
    await page.getByText("학습 더 보기").click();
    await expect(page.locator("a.card")).toHaveCount(25);
    await page.getByRole("link", { name: "학습 기록", exact: true }).click();
    await expect(page.locator("summary")).toHaveCount(20);
    await page.getByRole("button", { name: "더 보기", exact: true }).click();
    await expect(page.locator("summary")).toHaveCount(25);
    await page.getByRole("link", { name: "콘텐츠 관리" }).click();
    await expect(page.locator("summary")).toHaveCount(21);
    await page.getByText("이전 버전 더 보기").click();
    await expect(page.locator("summary").nth(21)).toBeVisible();
    await expect(
      page.locator("summary").filter({ hasText: newTitle }),
    ).toBeVisible();
  } finally {
    fixture("update categories set active=false where name=:'category';");
  }
  await page
    .getByRole("button", { name: "JSON 일괄 등록", exact: true })
    .click();
  const importTitle = "가져오기 " + randomUUID();
  const json = page.getByLabel("등록할 JSON");
  const item = {
    categoryId: 1,
    body: {
      title: importTitle,
      summary: "테스트용 요약",
      minutes: 3,
      level: "입문",
      concept: "개념",
      example: "예제",
      caution: "주의",
      source: "https://git-scm.com/docs/git-status",
      kind: "OUTPUT",
      question: "출력 결과?",
      options: [],
      answer: "1",
      explanation: "결과 설명",
      reasons: [],
    },
  };
  await json.fill(JSON.stringify({ items: [item, item] }));
  await page.getByRole("button", { name: "중복 및 입력 미리보기" }).click();
  await expect(
    page.getByText(/묶음에 같은 카테고리와 제목이 있습니다/),
  ).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "초안 일괄 등록" }),
  ).toHaveCount(0);
  await json.fill(JSON.stringify({ items: [item] }));
  await page.getByRole("button", { name: "중복 및 입력 미리보기" }).click();
  await page.getByRole("button", { name: "초안 일괄 등록" }).click();
  await expect(page.getByText("초안 1개를 등록했습니다.")).toBeVisible();
  await page.getByRole("button", { name: "학습 버전" }).click();
  await expect(
    page.locator("summary").filter({ hasText: importTitle }),
  ).toContainText("초안");
});
