import { expect, test } from "@playwright/test";
import { article, books, cards } from "../lib/catalog";

const categories = process.env.STACKUP_CONTENT_CATEGORY?.split(",");
const lessons = cards.flatMap((card) => {
  const content = article(card.slug);
  if (
    !content?.exercise ||
    !content.section ||
    (categories && !categories.includes(card.category))
  )
    return [];
  const [guide, chapter] = content.section;
  const section = books
    .find((book) => book.slug === guide)
    ?.chapters.find((item) => item.title === chapter);
  if (!section?.sections.some((item) => item.slug === card.slug && item.live)) {
    throw new Error("Books 연결 누락 " + card.slug);
  }
  return [{ ...card, guide, chapter, exercise: content.exercise }];
});

for (const category of categories ?? []) {
  if (!lessons.some((lesson) => lesson.category === category)) {
    throw new Error("검증할 실습이 없습니다. " + category);
  }
}

for (const { slug, category, title, guide, chapter, exercise } of lessons) {
  test(category + " · " + slug, async ({ page }) => {
    const route = "/articles/" + slug;
    await page.goto("/articles");
    await page.getByRole("button", { name: category, exact: true }).click();
    await page.getByRole("searchbox").fill(title);
    const link = page.locator(`.card[href="${route}"]`);
    await expect(link).toBeVisible();
    await link.click();
    await page.waitForURL("**" + route);
    expect((await page.reload())?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();

    const traces = [];
    const lab = page.getByRole("region", { name: exercise.title, exact: true });
    const choice = lab.getByRole("combobox", { name: exercise.input });
    const state = lab.locator(".case-state dd");
    for (const [index, scenario] of exercise.scenarios.entries()) {
      await choice.selectOption(String(index));
      const trace: string[][] = [];
      for (const [step, stage] of scenario.stages.entries()) {
        if (step > 0)
          await lab
            .getByRole("button", { name: "다음 단계", exact: true })
            .click();
        await expect(state).toHaveText(stage.values);
        await expect(lab.locator(".explain")).toContainText(stage.action);
        trace.push(await state.allTextContents());
      }
      traces.push(JSON.stringify(trace));
      await lab.getByRole("button", { name: "초기화", exact: true }).click();
      await expect(state).toHaveText(scenario.stages[0].values);
    }
    expect(new Set(traces).size).toBe(traces.length);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));

    await page.goto("/books/" + guide);
    const sectionLink = page.locator(`a[href="${route}"]`);
    await expect(
      sectionLink
        .locator("..")
        .getByRole("heading", { name: new RegExp(chapter) }),
    ).toBeVisible();
    await sectionLink.click();
    await page.waitForURL("**" + route);
    await expect(lab).toBeVisible();
  });
}
