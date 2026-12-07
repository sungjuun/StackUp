import { expect, it } from "vitest";
import { lessonQuery } from "./api";
it("preserves the selected lesson through authentication and rejects external targets", () => {
  expect(lessonQuery("learn/42", "")).toBe("?lesson=42");
  expect(lessonQuery("signup", "lesson=42&next=elsewhere")).toBe("?lesson=42");
  expect(lessonQuery("login", "lesson=//example.org")).toBe("");
});
