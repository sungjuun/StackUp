"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  X,
} from "lucide-react";
import { Device } from "./art";
import { dns, proxy, scan, filters } from "@/lib/models";
import type { CaseStudy } from "@/lib/case-study";
import {
  dnsRecords,
  httpCases,
  httpMessages,
  httpStatus,
  recordTypes,
  tcpHandshake,
  tlsHandshake,
} from "@/lib/network-models";
type PlaybackProps = {
  steps: string[][];
  children: (step: number, seek: (index: number) => void) => ReactNode;
};
export function Player({
  title,
  settings,
  steps,
  children,
  scenario,
}: PlaybackProps & {
  title: string;
  settings: ReactNode;
  scenario: string | number;
}) {
  return (
    <section className="lab" aria-label={title}>
      <div className="labTop">
        <strong>
          <Activity size={20} />
          {title}
        </strong>
        {settings}
      </div>
      <Playback key={scenario} steps={steps}>
        {children}
      </Playback>
    </section>
  );
}
function Playback({ steps, children }: PlaybackProps) {
  const [i, set] = useState(0),
    [playing, play] = useState(false);
  const last = steps.length - 1;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      set(i + 1);
      if (i + 1 === last) play(false);
    }, 2600);
    const stop = () => {
      clearTimeout(timer);
      play(false);
    };
    window.addEventListener("pagehide", stop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", stop);
    };
  }, [playing, i, last]);
  function move(to: number) {
    play(false);
    set(to);
  }
  return (
    <>
      {children(i, move)}
      <div className="explain" aria-live="polite" aria-atomic="true">
        <div>
          <b>STEP {String(i + 1).padStart(2, "0")}</b> {steps[i][0]}
        </div>
        <p>{steps[i][1]}</p>
      </div>
      <div className="controls">
        <button
          className="primary play"
          onClick={() => {
            if (i === last) set(0);
            play(!playing);
          }}
        >
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          {playing ? "일시정지" : "자동 재생"}
        </button>
        <button
          aria-label="이전 단계"
          title="이전 단계"
          disabled={!i}
          onClick={() => move(i - 1)}
        >
          <ChevronLeft />
        </button>
        <span className="counter">
          {i + 1} / {steps.length}
        </span>
        <button
          aria-label="다음 단계"
          title="다음 단계"
          disabled={i === last}
          onClick={() => move(i + 1)}
        >
          <ChevronRight />
        </button>
        <small>교육용 모델 · 예시 데이터</small>
        <button aria-label="초기화" title="초기화" onClick={() => move(0)}>
          <RotateCcw size={18} />
        </button>
      </div>
    </>
  );
}
function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="choice">
      <select
        aria-label={label}
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {options.map((o, i) => (
          <option key={o} value={i}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown size={15} />
    </label>
  );
}
function Nginx() {
  const [mode, set] = useState(0),
    ok = !!mode;
  const hops = [
    { link: 0, label: "GET", icon: ArrowRight, failed: false },
    { link: 1, label: ok ? ":8080" : ":8000", icon: ArrowRight, failed: false },
    ok
      ? { link: 1, label: "200", icon: ArrowLeft, failed: false }
      : { link: 1, label: "거절", icon: X, failed: true },
    { link: 0, label: ok ? "200" : "502", icon: ArrowLeft, failed: !ok },
  ];
  return (
    <Player
      scenario={mode}
      title="Nginx 요청 흐름"
      settings={
        <Choice
          label="upstream 포트 설정"
          options={["포트 불일치", "포트 일치"]}
          value={mode}
          onChange={set}
        />
      }
      steps={proxy(ok)}
    >
      {(i) => {
        const hop = hops[i];
        const Icon = hop.icon;
        return (
          <div className="diagram dotted">
            {["브라우저", "Nginx", "앱 서버"].map((name, k) => (
              <div
                key={name}
                className={
                  "device " + ([0, 1, ok ? 2 : 1, 0][i] === k ? "active" : "")
                }
              >
                <Device kind={k} />
                <strong>{name}</strong>
                <code>
                  {
                    [
                      i === 3 ? (ok ? "200 OK" : "502 오류") : "클라이언트",
                      ok ? "대상 포트 8080" : "대상 포트 8000",
                      ":8080 수신",
                    ][k]
                  }
                </code>
                {k < 2 && (
                  <span
                    aria-hidden="true"
                    className={
                      k === hop.link
                        ? "wire on" + (hop.failed ? " bad" : "")
                        : "wire"
                    }
                  >
                    {k === hop.link && (
                      <>
                        <em>{hop.label}</em>
                        <Icon
                          className={Icon === ArrowLeft ? "return" : undefined}
                        />
                      </>
                    )}
                  </span>
                )}
              </div>
            ))}
          </div>
        );
      }}
    </Player>
  );
}
function DNS() {
  const [mode, set] = useState(0),
    steps = dns(!!mode);
  return (
    <Player
      scenario={mode}
      title="DNS 질의 경로"
      steps={steps}
      settings={
        <Choice
          label="캐시 상태"
          options={["캐시 미스", "캐시 적중"]}
          value={mode}
          onChange={set}
        />
      }
    >
      {(i) => (
        <div className="dnsModel dotted">
          <div className="nodes">
            {["기기", "리졸버", "루트", ".com", "권한 서버"].map((name, k) => (
              <span
                key={name}
                className={
                  k === (i === steps.length - 1 ? 0 : Math.max(i, 1))
                    ? "selected"
                    : mode && i >= 1 && k > 1
                      ? "skip"
                      : ""
                }
              >
                {name}
                {!!mode && i >= 1 && k > 1 && <small>생략</small>}
              </span>
            ))}
          </div>
          <ol>
            {steps.slice(0, i + 1).map(([s], step) => (
              <li key={s} aria-current={step === i ? "step" : undefined}>
                {s}
              </li>
            ))}
          </ol>
          <b>외부 질의 {mode ? 0 : Math.min(3, Math.max(0, i - 1))}회</b>
        </div>
      )}
    </Player>
  );
}
function IndexLab() {
  const [order, set] = useState(0),
    [f, filter] = useState(0),
    model = scan(!!order, f);
  return (
    <Player
      scenario={order + "-" + f}
      title="복합 인덱스 탐색"
      steps={model.steps}
      settings={
        <div className="options">
          인덱스{" "}
          <Choice
            label="인덱스 순서"
            options={["(shop, amount)", "(amount, shop)"]}
            value={order}
            onChange={set}
          />{" "}
          WHERE{" "}
          <Choice
            label="WHERE 조건"
            options={filters}
            value={f}
            onChange={filter}
          />
        </div>
      }
    >
      {(i) => (
        <div className="indexModel dotted">
          <small>MySQL 8.4 InnoDB · 단일 연속 구간 · Skip Scan 제외</small>
          <div className="keys">
            {model.cells.map((c) => (
              <code
                key={c.key.join()}
                className={
                  i && c.candidate
                    ? i === 2 && c.match
                      ? "result"
                      : "candidate"
                    : ""
                }
              >
                {c.key.join(", ")}
                {i > 0 && c.candidate && (
                  <small>{i === 1 ? "후보" : c.match ? "결과" : "제외"}</small>
                )}
              </code>
            ))}
          </div>
          같은 조건의 후보 수 · 매장 우선 {scan(false, f).count}개 / 금액 우선{" "}
          {scan(true, f).count}개
        </div>
      )}
    </Player>
  );
}
const registry = { nginx: Nginx, dns: DNS, index: IndexLab };
const networkLabs = {
  "dns-records": {
    title: "DNS 레코드 조회",
    setting: "레코드 유형",
    options: recordTypes,
    peers: ["기기", "재귀 리졸버"],
    model: dnsRecords,
  },
  tcp: {
    title: "TCP 세그먼트 흐름",
    setting: "TCP 흐름",
    options: ["연결 수립", "정상 종료"],
    peers: ["클라이언트", "서버"],
    model: (mode: number) => tcpHandshake(mode === 1),
  },
  tls: {
    title: "TLS 1.3 연결",
    setting: "인증서 이름",
    options: ["이름 일치", "이름 불일치"],
    peers: ["브라우저", "TLS 서버"],
    model: (mode: number) => tlsHandshake(mode === 1),
  },
  http: {
    title: "HTTP/1.1 연결 재사용",
    setting: "서버 응답 설정",
    options: ["연결 유지", "Connection: close"],
    peers: ["클라이언트", "HTTP 서버"],
    model: (mode: number) => httpMessages(mode === 1),
  },
  "http-status": {
    title: "상태 코드 다음에 할 일",
    setting: "알림 API 상황",
    options: httpCases.map((item) => item.label),
    peers: ["알림 화면", "알림 API"],
    model: httpStatus,
  },
};

function NetworkLab({ kind }: { kind: keyof typeof networkLabs }) {
  const [mode, setMode] = useState(0);
  const { title, setting, options, peers, model } = networkLabs[kind];
  const exchanges = model(mode);
  return (
    <Player
      title={title}
      scenario={mode}
      settings={
        <Choice
          label={setting}
          value={mode}
          options={options}
          onChange={setMode}
        />
      }
      steps={exchanges.map(({ title, explanation }) => [title, explanation])}
    >
      {(step) => {
        const { message, direction } = exchanges[step];
        const Icon = direction === "request" ? ArrowRight : ArrowLeft;
        return (
          <div className="exchange dotted">
            <div className="exchange-path">
              {direction === "local" ? (
                <strong>연결 상태와 후속 동작</strong>
              ) : (
                <>
                  <strong>{peers[0]}</strong>
                  <Icon
                    role="img"
                    aria-label={direction === "request" ? "요청" : "응답"}
                  />
                  <strong>{peers[1]}</strong>
                </>
              )}
            </div>
            <pre className="exchange-message">
              <code>{message}</code>
            </pre>
          </div>
        );
      }}
    </Player>
  );
}

type LabKind = keyof typeof registry | keyof typeof networkLabs;

function LabContent({ kind }: { kind: LabKind }) {
  if (kind === "nginx" || kind === "dns" || kind === "index") {
    const Component = registry[kind];
    return <Component />;
  }
  return <NetworkLab kind={kind} />;
}

export default function Lab({ kind }: { kind: LabKind }) {
  const visit = useVisit();
  return <LabContent key={visit + "-" + kind} kind={kind} />;
}

export function useVisit() {
  const [visit, setVisit] = useState(0);
  useEffect(() => {
    // Restoring a document from the browser cache keeps its React state.
    const resetRestoredLab = (event: PageTransitionEvent) => {
      if (event.persisted) setVisit((current) => current + 1);
    };
    window.addEventListener("pageshow", resetRestoredLab);
    return () => window.removeEventListener("pageshow", resetRestoredLab);
  }, []);
  return visit;
}

export function CaseLab({ exercise }: { exercise: CaseStudy }) {
  const visit = useVisit();
  return <CasePlayer key={visit + "-" + exercise.title} exercise={exercise} />;
}

function CasePlayer({ exercise }: { exercise: CaseStudy }) {
  const [scenario, setScenario] = useState(0);
  const { stages } = exercise.scenarios[scenario];
  return (
    <Player
      title={exercise.title}
      scenario={scenario}
      settings={
        <Choice
          label={exercise.input}
          options={exercise.scenarios.map((s) => s.option)}
          value={scenario}
          onChange={setScenario}
        />
      }
      steps={stages.map(({ action, why }) => [action, why])}
    >
      {(step, seek) => (
        <div className="case-walkthrough dotted">
          <ol className="mvc-stages" aria-label="실습 단계 바로가기">
            {stages.map(({ action }, index) => (
              <li key={index}>
                <button
                  type="button"
                  aria-current={step === index ? "step" : undefined}
                  onClick={() => seek(index)}
                >
                  <span>{index + 1}</span>
                  {action}
                </button>
              </li>
            ))}
          </ol>
          <dl className="case-state" aria-label="현재 단계 상태">
            {exercise.labels.map((label, index) => {
              const value = stages[step].values[index];
              const changed =
                step > 0 && value !== stages[step - 1].values[index];
              return (
                <div key={label} data-changed={changed}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  {changed && <small>변경됨</small>}
                </div>
              );
            })}
          </dl>
        </div>
      )}
    </Player>
  );
}
