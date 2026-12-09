"use client";

import { useState } from "react";
import { ArrowRightLeft } from "lucide-react";
import { useVisit } from "./lab";
import type { ArticleReview } from "@/lib/article-review";

export default function ReviewLab({ review }: { review: ArticleReview }) {
  const visit = useVisit();
  return <ReviewPanel key={visit} review={review} />;
}

function ReviewPanel({ review }: { review: ArticleReview }) {
  const [selected, setSelected] = useState(0);
  const [compare, setCompare] = useState(false);
  const example = review.examples[selected];
  return (
    <section className="lab review-lab" aria-label={review.title}>
      <div className="labTop">
        <strong>
          <ArrowRightLeft size={18} />
          {review.title}
        </strong>
        <button
          type="button"
          aria-pressed={compare}
          className="review-toggle"
          onClick={() => setCompare(!compare)}
        >
          조건 나란히 보기
        </button>
      </div>
      <div className="review-content">
        <div
          className="mvc-segments"
          role="group"
          aria-label={review.title + " 조건"}
        >
          {review.examples.map(({ condition }, index) => (
            <button
              type="button"
              aria-pressed={selected === index}
              key={condition}
              onClick={() => setSelected(index)}
            >
              {condition}
            </button>
          ))}
        </div>
        <div className="review-example" aria-live="polite">
          <div>
            <h3>{review.requestLabel}</h3>
            <pre tabIndex={0} aria-label={review.requestLabel}>
              <code>{example.input}</code>
            </pre>
          </div>
          <div>
            <h3>{review.resultLabel}</h3>
            <pre tabIndex={0} aria-label={review.resultLabel}>
              <code>{example.output}</code>
            </pre>
          </div>
          <p>{example.explanation}</p>
        </div>
        {compare && (
          <div className="review-comparison">
            {review.examples.map(({ condition, output }, index) => (
              <section key={condition} data-selected={selected === index}>
                <h3>{condition}</h3>
                <pre>
                  <code>{output}</code>
                </pre>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
