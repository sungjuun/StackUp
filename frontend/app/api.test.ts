import { expect, it } from "vitest";
import { daily, type Card } from "./api";
const cards = [1, 2, 3].map((id) => ({ id }) as Card);
it("rotates across local dates and wraps without duplicates", () => {
  const today = daily(cards, "2026-12-31", 3),
    tomorrow = daily(cards, "2027-01-01", 2);
  expect(tomorrow).toEqual(today.slice(1));
  expect(new Set(today).size).toBe(3);
});
it("handles an empty or short catalog", () => {
  expect(daily([], "2026-12-06", 2)).toEqual([]);
  expect(daily(cards.slice(0, 1), "2026-12-06", 3)).toHaveLength(1);
});
