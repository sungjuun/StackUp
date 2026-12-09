import { z } from "zod";

const text = z.string().trim().min(1);

export const reviewSchema = z.object({
  title: text,
  requestLabel: text,
  resultLabel: text,
  examples: z
    .array(
      z.object({
        condition: text,
        input: text,
        output: text,
        explanation: text,
      }),
    )
    .min(2),
});

export type ArticleReview = z.infer<typeof reviewSchema>;
