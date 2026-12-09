export const mvcWidgets = {
  "mvc-flow": "요청 흐름",
  "mvc-code": "Java 코드 대조",
  "mvc-conversion": "응답 변환",
  "mvc-choice": "구현 선택",
} as const;
export type MvcWidget = keyof typeof mvcWidgets;

const room = { id: "cedar", available: true, capacity: 6 };
const jsonBody = JSON.stringify(room, null, 2);
const httpJson =
  "HTTP/1.1 200 OK\nContent-Type: application/json\n\n" + jsonBody;

const variants = {
  view: {
    route: "/rooms/cedar",
    handler: "RoomPage.show",
    value: 'Model room + "rooms/detail"',
    returnHandler: "ViewNameMethodReturnValueHandler",
    sink: "ViewResolver",
    response:
      "HTTP/1.1 200 OK\nContent-Type: text/html; charset=UTF-8\n\n<main>\n  <h1>Cedar</h1>\n  <p>예약 가능 · 6인</p>\n</main>",
    output: "템플릿이 모델에서 값을 읽어 HTML을 만듭니다.",
  },
  json: {
    route: "/api/rooms/cedar",
    handler: "RoomApi.find",
    value: 'new RoomSnapshot("cedar", true, 6)',
    returnHandler: "RequestResponseBodyMethodProcessor",
    sink: "HttpMessageConverter",
    response: httpJson,
    output: "JSON 변환기가 DTO를 직렬화해 본문을 씁니다.",
  },
  plain: {
    route: "/rooms/cedar/notice",
    handler: "RoomPage.notice",
    value: '"spaces/ready"',
    returnHandler: "RequestResponseBodyMethodProcessor",
    sink: "StringHttpMessageConverter",
    response: "HTTP/1.1 200 OK\nContent-Type: text/plain\n\nspaces/ready",
    output: "문자열 변환기가 반환 문자열을 평문 본문으로 씁니다.",
  },
};

export type Frame = { label: string; detail: string; output: string };

export function mvcFlow(mode: keyof typeof variants): Frame[] {
  const item = variants[mode];
  return [
    {
      label: "요청 수신",
      detail: "DispatcherServlet이 서블릿 컨테이너에서 요청을 받습니다.",
      output: "GET " + item.route,
    },
    {
      label: "핸들러 매핑",
      detail: "메서드와 경로에 맞는 핸들러를 찾아 어댑터에 넘깁니다.",
      output: item.handler,
    },
    {
      label: "메서드 실행",
      detail: "핸들러가 회의실 상태를 조회한 뒤 반환값을 전달합니다.",
      output: item.value,
    },
    {
      label: "반환값 해석",
      detail:
        mode === "view"
          ? "뷰 이름 처리기가 문자열을 논리 이름으로 기록하고 ViewResolver가 해당 뷰를 찾습니다."
          : "Spring MVC가 응답 본문 처리 규칙을 적용하고 쓸 수 있는 변환기를 찾습니다.",
      output: item.returnHandler + "\n→ " + item.sink,
    },
    { label: "HTTP 응답", detail: item.output, output: item.response },
  ];
}

export const acceptOptions = ["application/json", "*/*", "text/html"] as const;
export function mvcConversion(accept: (typeof acceptOptions)[number]): Frame[] {
  const initial: Frame[] = [
    {
      label: "반환된 DTO",
      detail:
        "자바 코드의 레코드가 반환됩니다. 필드는 아직 HTTP 바이트가 아닙니다.",
      output: variants.json.value,
    },
    {
      label: "미디어 유형 선택",
      detail:
        accept === "text/html"
          ? "클라이언트는 HTML만 요청했습니다. 이 API의 DTO에는 JSON 변환기만 구성되어 있습니다."
          : "클라이언트가 받겠다고 한 미디어 유형과 서버가 이 객체로 쓸 수 있는 유형이 겹칩니다.",
      output:
        "Accept: " +
        accept +
        "\n" +
        (accept === "text/html"
          ? "공통 미디어 유형 없음"
          : "선택: application/json"),
    },
  ];
  if (accept === "text/html")
    return [
      ...initial,
      {
        label: "406 응답",
        detail:
          "이 예제는 요청에 맞는 표현을 만들 수 없어 406을 반환합니다. 오류 본문은 서버 설정에 따라 달라집니다.",
        output: "HTTP/1.1 406 Not Acceptable",
      },
    ];
  return [
    ...initial,
    {
      label: "JSON 쓰기",
      detail:
        "예제에서는 Jackson 기반 변환기가 각 값을 JSON 문자열, 불리언, 숫자로 표현합니다.",
      output: jsonBody,
    },
    {
      label: "HTTP 응답",
      detail: "클라이언트는 Content-Type으로 받은 본문의 형식을 확인합니다.",
      output: httpJson,
    },
  ];
}
