import { z } from "zod";

const text = z.preprocess(
  (v) => (typeof v === "number" ? String(v) : v),
  z.string().trim().min(1),
);
const tone = z.enum(["ok", "warn", "bad", "info"]).optional();

// A list of options; choosing one shows its panel (code, facts, note).
const choice = z.object({
  type: z.literal("choice"),
  title: text,
  prompt: text.optional(),
  options: z
    .array(
      z.object({
        label: text,
        badge: text.optional(),
        tone,
        facts: z.array(z.tuple([text, text])).optional(),
        code: z.string().optional(),
        note: text,
      }),
    )
    .min(2),
});

// Rows × columns; each cell lists items and explains itself when clicked.
const matrix = z.object({
  type: z.literal("matrix"),
  title: text,
  rows: z.array(text).min(1),
  cols: z.array(text).min(1),
  cells: z.array(
    z.object({
      row: z.number().int().nonnegative(),
      col: z.number().int().nonnegative(),
      items: z.array(text),
      note: text,
      tone,
    }),
  ),
});

// Actors in columns and messages between them, stepped one at a time.
const sequence = z.object({
  type: z.literal("sequence"),
  title: text,
  actors: z.array(text).min(2).max(5),
  variants: z
    .array(
      z.object({
        label: text,
        steps: z
          .array(
            z.object({
              from: z.number().int().nonnegative(),
              to: z.number().int().nonnegative(),
              label: text,
              note: text,
              tone,
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export const widgetSchema = z.discriminatedUnion("type", [
  choice,
  matrix,
  sequence,
]);
export type Widget = z.infer<typeof widgetSchema>;

export const pitfallSchema = z.object({
  title: text,
  symptom: text,
  cause: text,
  fix: text,
});
export type Pitfall = z.infer<typeof pitfallSchema>;

export const quizSchema = z
  .object({
    q: text,
    options: z.array(text).min(2).max(5),
    answer: z.number().int().nonnegative(),
    why: text,
  })
  .refine((v) => v.answer < v.options.length, "정답 번호가 보기 범위를 벗어납니다.");
export type QuizItem = z.infer<typeof quizSchema>;
