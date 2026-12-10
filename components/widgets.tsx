"use client";
import { useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
} from "lucide-react";
import type { Pitfall, QuizItem, Widget } from "@/lib/widgets";

function Frame({
  title,
  tools,
  children,
}: {
  title: string;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="lab viz" aria-label={title}>
      <div className="labTop">
        <strong>
          <Activity size={20} />
          {title}
        </strong>
        {tools}
      </div>
      {children}
    </section>
  );
}

function ChoiceViz({ w }: { w: Extract<Widget, { type: "choice" }> }) {
  const [i, set] = useState(0);
  const o = w.options[i];
  return (
    <Frame title={w.title}>
      <div className="vizBody">
        {w.prompt && <p className="vizPrompt">{w.prompt}</p>}
        <div className="vizTabs" role="tablist" aria-label={w.title}>
          {w.options.map((opt, j) => (
            <button
              key={opt.label}
              role="tab"
              aria-selected={i === j}
              data-tone={opt.tone}
              onClick={() => set(j)}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="vizPanel" role="tabpanel" data-tone={o.tone}>
          {o.badge && <span className="vizBadge mono">{o.badge}</span>}
          {o.facts && (
            <dl className="vizFacts">
              {o.facts.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {o.code && <pre className="vizCode">{o.code}</pre>}
          <p className="vizNote">{o.note}</p>
        </div>
      </div>
    </Frame>
  );
}

function MatrixViz({ w }: { w: Extract<Widget, { type: "matrix" }> }) {
  const [pick, set] = useState(0);
  const cell = (r: number, c: number) =>
    w.cells.findIndex((x) => x.row === r && x.col === c);
  const active = w.cells[pick];
  return (
    <Frame title={w.title}>
      <div className="vizBody">
        <div
          className="vizMatrix"
          style={{ gridTemplateColumns: `auto repeat(${w.cols.length}, 1fr)` }}
        >
          <span />
          {w.cols.map((c) => (
            <b key={c} className="mono">
              {c}
            </b>
          ))}
          {w.rows.map((r, ri) => (
            <div key={r} style={{ display: "contents" }}>
              <b className="mono">{r}</b>
              {w.cols.map((_, ci) => {
                const k = cell(ri, ci);
                const x = w.cells[k];
                return x ? (
                  <button
                    key={ci}
                    aria-pressed={pick === k}
                    data-tone={x.tone}
                    onClick={() => set(k)}
                  >
                    {x.items.length ? x.items.join(" · ") : "—"}
                  </button>
                ) : (
                  <span key={ci} className="vizEmpty">
                    —
                  </span>
                );
              })}
            </div>
          ))}
        </div>
        {active && (
          <p className="vizNote" role="status">
            <b>
              {w.rows[active.row]} × {w.cols[active.col]}
            </b>{" "}
            {active.note}
          </p>
        )}
      </div>
    </Frame>
  );
}

function SequenceViz({ w }: { w: Extract<Widget, { type: "sequence" }> }) {
  const [v, setV] = useState(0),
    [i, set] = useState(0);
  const steps = w.variants[v].steps;
  const step = steps[i];
  return (
    <Frame
      title={w.title}
      tools={
        w.variants.length > 1 ? (
          <div className="vizTabs small">
            {w.variants.map((x, j) => (
              <button
                key={x.label}
                aria-pressed={v === j}
                onClick={() => {
                  setV(j);
                  set(0);
                }}
              >
                {x.label}
              </button>
            ))}
          </div>
        ) : undefined
      }
    >
      <div className="vizBody">
        <div
          className="vizSeq"
          style={{ gridTemplateColumns: `repeat(${w.actors.length}, 1fr)` }}
        >
          {w.actors.map((a, k) => (
            <b
              key={a}
              className={
                k === step.from || k === step.to ? "on mono" : "mono"
              }
            >
              {a}
            </b>
          ))}
        </div>
        <ol className="vizMsgs">
          {steps.map((s, k) => {
            const right = s.to >= s.from;
            const lo = Math.min(s.from, s.to),
              hi = Math.max(s.from, s.to);
            const n = w.actors.length;
            return (
              <li
                key={k}
                data-state={k < i ? "done" : k === i ? "now" : "next"}
                data-tone={s.tone}
              >
                <button onClick={() => set(k)} aria-label={s.label}>
                  <span
                    className="vizArrow"
                    style={{
                      marginLeft: `${((lo + 0.5) / n) * 100}%`,
                      width: `${(Math.max(hi - lo, 0.35) / n) * 100}%`,
                    }}
                  >
                    {!right && <ArrowLeft size={14} />}
                    <em>{s.label}</em>
                    {right && <ArrowRight size={14} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="vizNote" role="status">
          <span className="vizStep mono">
            STEP {String(i + 1).padStart(2, "0")}
          </span>{" "}
          {step.note}
        </p>
        <div className="vizControls">
          <button
            aria-label={`${w.title} 이전 단계`}
            disabled={i === 0}
            onClick={() => set(i - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="mono">
            {i + 1} / {steps.length}
          </span>
          <button
            aria-label={`${w.title} 다음 단계`}
            disabled={i === steps.length - 1}
            onClick={() => set(i + 1)}
          >
            <ChevronRight size={18} />
          </button>
          <button aria-label={`${w.title} 처음으로`} onClick={() => set(0)}>
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
    </Frame>
  );
}

export default function Viz({ widget }: { widget: Widget }) {
  if (widget.type === "choice") return <ChoiceViz w={widget} />;
  if (widget.type === "matrix") return <MatrixViz w={widget} />;
  return <SequenceViz w={widget} />;
}

export function Pitfalls({ items }: { items: Pitfall[] }) {
  return (
    <div className="pitfalls">
      {items.map((p, i) => (
        <details key={p.title} open={i === 0}>
          <summary>
            <span className="mono">{String(i + 1).padStart(2, "0")}</span>
            {p.title}
          </summary>
          <dl>
            <dt>증상</dt>
            <dd>{p.symptom}</dd>
            <dt>원인</dt>
            <dd>{p.cause}</dd>
            <dt>해결</dt>
            <dd>{p.fix}</dd>
          </dl>
        </details>
      ))}
    </div>
  );
}

export function Quiz({ items }: { items: QuizItem[] }) {
  const [picked, pick] = useState<(number | null)[]>(items.map(() => null));
  const score = picked.filter((p, i) => p === items[i].answer).length;
  const done = picked.every((p) => p !== null);
  return (
    <div className="quiz">
      {items.map((q, i) => (
        <fieldset key={q.q} className="quizItem">
          <legend>
            <span className="mono">Q{i + 1}.</span> {q.q}
          </legend>
          <div className="quizOptions">
            {q.options.map((o, j) => {
              const chosen = picked[i] === j;
              const state =
                picked[i] === null
                  ? undefined
                  : j === q.answer
                    ? "right"
                    : chosen
                      ? "wrong"
                      : undefined;
              return (
                <button
                  key={o}
                  data-state={state}
                  aria-pressed={chosen}
                  disabled={picked[i] !== null}
                  onClick={() =>
                    pick(picked.map((p, k) => (k === i ? j : p)))
                  }
                >
                  {state === "right" ? (
                    <Check size={15} />
                  ) : state === "wrong" ? (
                    <X size={15} />
                  ) : (
                    <span className="mono">{j + 1}</span>
                  )}
                  {o}
                </button>
              );
            })}
          </div>
          {picked[i] !== null && (
            <p className="quizWhy" role="status">
              <b>{picked[i] === q.answer ? "정답" : "오답"}</b> {q.why}
            </p>
          )}
        </fieldset>
      ))}
      <div className="quizFoot">
        <span className="mono">
          {done ? `${score} / ${items.length} 정답` : `${items.length}문항`}
        </span>
        {done && (
          <button onClick={() => pick(items.map(() => null))}>
            <RotateCcw size={14} /> 다시 풀기
          </button>
        )}
      </div>
    </div>
  );
}
