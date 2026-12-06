"use client";
// StackUp adaptation of shadcn/ui Progress, using the individual Radix primitive.
import * as Bar from "@radix-ui/react-progress";
export function Progress({
  value,
  max,
  ...props
}: React.ComponentProps<typeof Bar.Root> & { value: number; max: number }) {
  return (
    <Bar.Root
      {...props}
      value={value}
      max={max}
      data-slot="progress"
      className="relative overflow-hidden rounded-full bg-blue-500/20"
    >
      <Bar.Indicator
        data-slot="progress-indicator"
        className="h-full rounded-full bg-blue-600"
        style={{ width: (100 * value) / max + "%" }}
      />
    </Bar.Root>
  );
}
