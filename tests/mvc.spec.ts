import { expect, test } from "@playwright/test";

const route = "/articles/mvc-controller-returns";

test("Spring MVC 상세에서 네 실습이 각각 결과를 바꾼다", async ({ page }) => {
  await page.goto("/articles");
  await page.getByRole("button", { name: "Spring", exact: true }).click();
  await page.getByRole("searchbox").fill("@RestController");
  await page.locator(`.card[href="${route}"]`).click();
  await page.waitForURL("**" + route);
  expect((await page.reload())?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "@RestController",
  );

  await page
    .getByRole("navigation", { name: "실습 바로가기" })
    .getByRole("link", { name: "요청 흐름", exact: true })
    .click();
  await expect(page).toHaveURL(/#mvc-flow$/);
  const flow = page.getByRole("region", { name: "Spring MVC 요청 경로" });
  await flow.getByRole("button", { name: /반환값 해석/ }).click();
  await expect(flow.locator(".mvc-output")).toContainText("ViewResolver");
  await flow.getByRole("button", { name: /HTTP 응답/ }).click();
  await expect(flow.locator(".mvc-output")).toContainText("text/html");

  await flow.getByRole("button", { name: "JSON API", exact: true }).click();
  await expect(flow.locator(".counter")).toHaveText("1 / 5");
  await flow.getByRole("button", { name: /HTTP 응답/ }).click();
  await expect(flow.locator(".mvc-output")).toContainText('"available": true');
  await flow.getByRole("button", { name: "평문 응답", exact: true }).click();
  await flow.getByRole("button", { name: /HTTP 응답/ }).click();
  await expect(flow.locator(".mvc-output")).toContainText("text/plain");
  await expect(flow.locator(".mvc-output")).toContainText("spaces/ready");

  const comparison = page.getByRole("region", { name: "컨트롤러 코드 대조" });
  await comparison.getByRole("button", { name: "전송할 값" }).click();
  await expect(comparison.locator('[data-active="true"]')).toHaveCount(2);
  await expect(
    comparison.locator('[data-active="true"]').first(),
  ).toContainText('return "rooms/detail"');
  await comparison.getByRole("checkbox", { name: "줄 강조" }).uncheck();
  await expect(comparison.locator('[data-active="true"]')).toHaveCount(0);

  const conversion = page.getByRole("region", { name: "콘텐츠 협상과 직렬화" });
  await conversion.getByRole("button", { name: /JSON 쓰기/ }).click();
  await expect(conversion.locator(".mvc-output")).toContainText(
    '"capacity": 6',
  );
  await conversion
    .getByRole("button", { name: "text/html", exact: true })
    .click();
  await expect(conversion.locator(".counter")).toHaveText("1 / 3");
  await conversion.getByRole("button", { name: /406 응답/ }).click();
  await expect(conversion.locator(".mvc-output")).toHaveText(
    "HTTP/1.1 406 Not Acceptable",
  );
  await conversion.getByRole("button", { name: "초기화", exact: true }).click();
  await expect(conversion.locator(".counter")).toHaveText("1 / 3");

  const decision = page.getByRole("region", { name: "구현 선택 실습" });
  await decision
    .getByRole("button", { name: "모바일 앱", exact: true })
    .click();
  await expect(decision).toContainText("@RestController + DTO");
  await decision
    .getByRole("button", { name: "페이지와 API 함께", exact: true })
    .click();
  await expect(decision).toContainText("경로별 HTML / JSON");

  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
  await page.goto("/books/spring");
  await page.locator(`a[href="${route}"]`).click();
  await page.waitForURL("**" + route);
  await expect(flow).toBeVisible();
});

test("실습 도중 조건을 바꾸면 재생을 멈추고 첫 단계로 돌아온다", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto(route);
  const flow = page.getByRole("region", { name: "Spring MVC 요청 경로" });
  await flow.getByRole("button", { name: "자동 재생" }).click();
  await page.clock.fastForward(2700);
  await expect(flow.locator(".counter")).toHaveText("2 / 5");
  await flow.getByRole("button", { name: "JSON API", exact: true }).click();
  await page.clock.fastForward(3000);
  await expect(flow.locator(".counter")).toHaveText("1 / 5");
  await expect(flow.locator(".mvc-output")).toHaveText("GET /api/rooms/cedar");
});
