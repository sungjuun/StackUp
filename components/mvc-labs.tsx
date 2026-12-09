"use client";

import { useState } from "react";
import {
  ArrowRight,
  Code2,
  FileText,
  PanelTop,
  SlidersHorizontal,
} from "lucide-react";
import { Player, useVisit } from "./lab";
import {
  acceptOptions,
  mvcConversion,
  mvcFlow,
  type Frame,
  type MvcWidget,
} from "@/lib/mvc-lesson";

const flowModes = [
  ["view", "서버 HTML"],
  ["json", "JSON API"],
  ["plain", "평문 응답"],
] as const;

function Segments({
  label,
  options,
  current,
  onChange,
}: {
  label: string;
  options: readonly string[];
  current: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="mvc-segments" role="group" aria-label={label}>
      {options.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={index === current}
          onClick={() => onChange(index)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Trace({
  title,
  settings,
  scenario,
  frames,
}: {
  title: string;
  settings: React.ReactNode;
  scenario: number;
  frames: Frame[];
}) {
  return (
    <Player
      title={title}
      settings={settings}
      scenario={scenario}
      steps={frames.map(({ label, detail }) => [label, detail])}
    >
      {(step, seek) => (
        <div className="mvc-trace dotted">
          <ol className="mvc-stages" aria-label={title + " 단계"}>
            {frames.map((frame, index) => (
              <li key={frame.label}>
                <button
                  type="button"
                  aria-current={step === index ? "step" : undefined}
                  onClick={() => seek(index)}
                >
                  <span>{index + 1}</span>
                  {frame.label}
                </button>
              </li>
            ))}
          </ol>
          <pre className="mvc-output" tabIndex={0} aria-label="현재 단계 출력">
            <code>{frames[step].output}</code>
          </pre>
        </div>
      )}
    </Player>
  );
}

function RequestFlow() {
  const [scenario, setScenario] = useState(0);
  return (
    <Trace
      title="Spring MVC 요청 경로"
      scenario={scenario}
      frames={mvcFlow(flowModes[scenario][0])}
      settings={
        <Segments
          label="응답 방식"
          options={flowModes.map((mode) => mode[1])}
          current={scenario}
          onChange={setScenario}
        />
      }
    />
  );
}

function Conversion() {
  const [scenario, setScenario] = useState(0);
  return (
    <Trace
      title="콘텐츠 협상과 직렬화"
      scenario={scenario}
      frames={mvcConversion(acceptOptions[scenario])}
      settings={
        <Segments
          label="Accept 헤더"
          options={acceptOptions}
          current={scenario}
          onChange={setScenario}
        />
      }
    />
  );
}

const codePairs = [
  {
    label: "클래스 선언",
    explanation:
      "두 클래스 모두 요청 핸들러가 될 수 있습니다. @RestController에는 @ResponseBody의 의미가 클래스 단위로 포함됩니다.",
    view: [1],
    api: [1],
  },
  {
    label: "메서드 계약",
    explanation:
      "페이지는 모델에 값을 넣고 템플릿 이름을 반환합니다. API는 클라이언트 계약인 RoomSnapshot을 반환합니다.",
    view: [4, 5, 6, 7],
    api: [4, 5],
  },
  {
    label: "전송할 값",
    explanation:
      "페이지의 문자열은 템플릿 조회에 쓰입니다. API의 레코드는 합의된 미디어 유형의 응답 본문에 쓰입니다.",
    view: [7],
    api: [5],
  },
];
const pageCode = [
  "@Controller",
  "class RoomPage {",
  '  @GetMapping("/rooms/cedar")',
  "  String show(Model model) {",
  '    model.addAttribute("room",',
  '        new RoomSnapshot("cedar", true, 6));',
  '    return "rooms/detail";',
  "  }",
  "}",
];
const apiCode = [
  "@RestController",
  "class RoomApi {",
  '  @GetMapping("/api/rooms/cedar")',
  "  RoomSnapshot find() {",
  '    return new RoomSnapshot("cedar", true, 6);',
  "  }",
  "}",
  "",
  "record RoomSnapshot(",
  "    String id, boolean available, int capacity) {}",
];

function CodePane({
  title,
  code,
  active,
}: {
  title: string;
  code: string[];
  active: number[];
}) {
  return (
    <div className="mvc-code-pane">
      <h3>{title}</h3>
      <pre aria-label={title + " Java 코드"} tabIndex={0}>
        <code>
          {code.map((line, i) => (
            <span
              key={i}
              className="mvc-line"
              data-active={active.includes(i + 1)}
            >
              <span aria-hidden="true">{i + 1}</span>
              {line || " "}
              {i < code.length - 1 && "\n"}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

function CodeComparison() {
  const [point, setPoint] = useState(0);
  const [highlight, setHighlight] = useState(true);
  const comparison = codePairs[point];
  return (
    <section className="lab mvc-comparison" aria-label="컨트롤러 코드 대조">
      <div className="labTop">
        <strong>
          <Code2 size={19} /> 두 메서드 비교
        </strong>
        <label>
          <input
            type="checkbox"
            checked={highlight}
            onChange={(e) => setHighlight(e.target.checked)}
          />{" "}
          줄 강조
        </label>
      </div>
      <div className="mvc-panel">
        <Segments
          label="코드에서 볼 부분"
          options={codePairs.map((item) => item.label)}
          current={point}
          onChange={setPoint}
        />
        <p className="mvc-guidance" aria-live="polite">
          {comparison.explanation}
        </p>
        <div className="mvc-code-grid">
          <CodePane
            title="페이지 핸들러"
            code={pageCode}
            active={highlight ? comparison.view : []}
          />
          <CodePane
            title="API 핸들러"
            code={apiCode}
            active={highlight ? comparison.api : []}
          />
        </div>
      </div>
    </section>
  );
}

const decisions = [
  {
    option: "사내 예약 페이지",
    type: "@Controller + View",
    output: "text/html",
    reason:
      "서버가 회의실 정보를 모델에 넣고 페이지를 렌더링합니다. 링크를 여는 즉시 사용자가 문서로 볼 수 있습니다.",
    test: "뷰 이름 rooms/detail과 room 모델 속성을 검사합니다.",
  },
  {
    option: "모바일 앱",
    type: "@RestController + DTO",
    output: "application/json",
    reason:
      "같은 예약 상태를 앱이 읽어 자체 화면을 구성합니다. DTO에 필요한 필드만 두고 데이터 계약을 관리합니다.",
    test: "Content-Type과 JSON의 available, capacity 값을 확인합니다.",
  },
  {
    option: "페이지와 API 함께",
    type: "@Controller + @ResponseBody 또는 별도 API 컨트롤러",
    output: "경로별 HTML / JSON",
    reason:
      "두 엔드포인트를 분리해 페이지는 뷰, API는 DTO를 반환하게 합니다. API가 여러 개라면 별도 컨트롤러로 묶기 쉽습니다.",
    test: "페이지는 모델과 뷰를, API는 응답 형식과 본문 스키마를 따로 확인합니다.",
  },
];

function Decision() {
  const [current, setCurrent] = useState(0);
  const item = decisions[current];
  return (
    <section className="lab" aria-label="구현 선택 실습">
      <div className="labTop">
        <strong>
          <SlidersHorizontal size={19} /> 소비자에 맞는 응답
        </strong>
      </div>
      <div className="mvc-panel">
        <Segments
          label="누가 응답을 받나요"
          options={decisions.map(({ option }) => option)}
          current={current}
          onChange={setCurrent}
        />
        <div className="mvc-decision" aria-live="polite">
          <div className="mvc-contract">
            <span>
              <PanelTop size={16} />
              {item.option}
            </span>
            <ArrowRight size={16} aria-hidden="true" />
            <span>
              <FileText size={16} />
              <code>{item.output}</code>
            </span>
          </div>
          <p>
            <strong>{item.type}</strong>
          </p>
          <p>{item.reason}</p>
          <p className="mvc-test">
            <b>테스트에서 확인할 것</b> {item.test}
          </p>
        </div>
      </div>
    </section>
  );
}

const components = {
  "mvc-flow": RequestFlow,
  "mvc-code": CodeComparison,
  "mvc-conversion": Conversion,
  "mvc-choice": Decision,
};

export default function MvcLab({ kind }: { kind: MvcWidget }) {
  const visit = useVisit();
  const Component = components[kind];
  return (
    <div className="mvc-widget" id={kind}>
      <Component key={visit + "-" + kind} />
    </div>
  );
}
