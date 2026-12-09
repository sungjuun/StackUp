import { z } from "zod";

const text = z.string().trim().min(1);
const stage = z.object({
  action: text,
  why: text,
  values: z.array(text).min(2).max(4),
});
const scenario = z.object({
  option: text,
  stages: z.array(stage).min(2),
});

export const caseStudySchema = z
  .object({
    title: text,
    input: text,
    labels: z.array(text).min(2).max(4),
    scenarios: z.array(scenario).min(2),
  })
  .superRefine((data, context) => {
    data.scenarios.forEach(({ stages }, i) =>
      stages.forEach(({ values }, j) => {
        if (values.length !== data.labels.length) {
          context.addIssue({
            code: "custom",
            path: ["scenarios", i, "stages", j, "values"],
            message: "단계 값의 개수를 상태 이름과 맞춰 주세요.",
          });
        }
      }),
    );
    if (
      new Set(data.scenarios.map((item) => item.option)).size !==
      data.scenarios.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["scenarios"],
        message: "조건 이름은 고유해야 합니다.",
      });
    }
  });
export type CaseStudy = z.infer<typeof caseStudySchema>;
