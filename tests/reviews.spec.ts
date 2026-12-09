import { expect, test } from "@playwright/test";
import { article, cards } from "../lib/catalog";

const group = process.env.STACKUP_REVIEW_CATEGORIES?.split(",");
const lessons = cards.flatMap((card) => {
  const content = article(card.slug);
  if (!content?.review || (group && !group.includes(card.category))) return [];
  return [{ ...card, review: content.review }];
});

for (const { slug, review } of lessons) {
  test("실무 비교 · " + slug, async ({ page }) => {
    const response = await page.goto("/articles/" + slug);
    expect(response?.status()).toBe(200);
    const nav = page.getByRole("navigation", { name: "실습 바로가기" });
    await nav.getByRole("link", { name: "동작 실습", exact: true }).click();
    await expect(page).toHaveURL(/#article-flow$/);
    const stages = page
      .locator("#article-flow")
      .getByRole("list", { name: "실습 단계 바로가기" });
    if (await stages.count()) {
      const last = stages.getByRole("button").last();
      await last.click();
      await expect(last).toHaveAttribute("aria-current", "step");
    }
    await nav.getByRole("link", { name: "실무 비교" }).click();
    await expect(page).toHaveURL(/#review-example$/);
    const lab = page.getByRole("region", { name: review.title, exact: true });
    for (const { condition, output, explanation } of review.examples) {
      await lab.getByRole("button", { name: condition, exact: true }).click();
      await expect(
        lab.getByLabel(review.resultLabel, { exact: true }),
      ).toHaveText(output);
      await expect(lab.locator(".review-example p")).toHaveText(explanation);
    }
    const toggle = lab.getByRole("button", { name: "조건 나란히 보기" });
    await toggle.click();
    await expect(lab.locator(".review-comparison section")).toHaveCount(
      review.examples.length,
    );
    await toggle.click();
    await expect(lab.locator(".review-comparison")).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
