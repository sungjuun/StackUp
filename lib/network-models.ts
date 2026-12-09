export type Exchange = {
  title: string;
  explanation: string;
  message: string;
  direction: "request" | "reply" | "local";
};

function request(
  title: string,
  explanation: string,
  message: string,
): Exchange {
  return { title, explanation, message, direction: "request" };
}

function reply(title: string, explanation: string, message: string): Exchange {
  return { title, explanation, message, direction: "reply" };
}

function local(title: string, explanation: string, message: string): Exchange {
  return { title, explanation, message, direction: "local" };
}

export const recordTypes = ["A", "AAAA", "CNAME", "MX"];
const records = [
  "192.0.2.42",
  "2001:db8::42",
  "edge.example.net.",
  "10 mail.example.net.",
];
export function dnsRecords(index: number): Exchange[] {
  const type = recordTypes[index];
  const owner =
    type === "MX"
      ? "example.net."
      : type === "CNAME"
        ? "www.example.net."
        : "edge.example.net.";
  const explanation = {
    A: "IPv4 주소입니다. 연결할 주소의 후보가 하나 생겼습니다.",
    AAAA: "IPv6 주소입니다. 클라이언트에 IPv6 연결 경로가 있어야 실제 연결에 사용할 수 있습니다.",
    CNAME: "별칭의 대상 이름을 반환했습니다. 아직 IP 주소는 얻지 않았습니다.",
    MX: "우선순위 10인 메일 서버 이름입니다. 발신 서버는 대상 이름의 주소를 별도로 조회합니다.",
  }[type];
  return [
    request(
      "이름과 레코드 유형을 지정합니다",
      "DNS 질문에는 이름과 유형이 함께 들어갑니다. 이 실습의 재귀 리졸버는 바로 답할 수 있다고 가정합니다.",
      owner + " IN " + type,
    ),
    reply(
      "같은 유형의 레코드를 받습니다",
      explanation ?? "",
      owner + " 300 IN " + type + " " + records[index],
    ),
    ...(type === "CNAME"
      ? [
          request(
            "대상 이름의 주소를 묻습니다",
            "별칭에서 찾은 대상 이름에 이번에는 A 질의를 보냅니다.",
            "edge.example.net. IN A",
          ),
          reply(
            "대상의 IPv4 주소를 받습니다",
            "이제 주소 후보를 TCP 연결에 사용할 수 있습니다. 실제 A 조회에서는 리졸버가 별칭을 따라 최종 주소를 함께 돌려줄 수도 있습니다.",
            "edge.example.net. 300 IN A 192.0.2.42",
          ),
        ]
      : []),
  ];
}

export function tcpHandshake(closing: boolean): Exchange[] {
  if (closing)
    return [
      request(
        "클라이언트가 송신을 닫습니다",
        "FIN 다음 시퀀스 번호는 1002입니다. 서버는 아직 데이터를 보낼 수 있습니다.",
        "FIN, ACK · seq=1001 · ack=7001",
      ),
      reply(
        "서버가 FIN을 확인합니다",
        "서버는 클라이언트의 FIN을 확인합니다. 이 예에서는 서버 애플리케이션이 조금 뒤에 자기 송신을 닫습니다.",
        "ACK · seq=7001 · ack=1002",
      ),
      reply(
        "서버도 송신을 닫습니다",
        "서버의 FIN도 시퀀스 번호 하나를 사용합니다.",
        "FIN, ACK · seq=7001 · ack=1002",
      ),
      request(
        "클라이언트가 마지막 ACK를 보냅니다",
        "클라이언트는 TIME-WAIT에 들어가 최종 ACK를 다시 보내야 하거나 지연 세그먼트가 남아 있는 경우에 대비합니다.",
        "ACK · seq=1002 · ack=7002",
      ),
    ];
  return [
    request(
      "클라이언트가 SYN을 보냅니다",
      "클라이언트는 초기 시퀀스 번호 1000을 제안하고 서버의 응답을 기다립니다.",
      "SYN · seq=1000",
    ),
    reply(
      "서버가 SYN과 ACK를 보냅니다",
      "서버는 자기 초기 번호 7000을 알리면서 클라이언트의 SYN 다음 번호 1001을 확인합니다.",
      "SYN, ACK · seq=7000 · ack=1001",
    ),
    request(
      "클라이언트가 ACK를 보냅니다",
      "서버가 ACK를 받으면 양쪽에서 연결이 성립합니다. 다음 애플리케이션 데이터는 각 SYN 다음 번호부터 시작할 수 있습니다.",
      "ACK · seq=1001 · ack=7001",
    ),
  ];
}

export function tlsHandshake(mismatch: boolean): Exchange[] {
  return [
    request(
      "ClientHello를 보냅니다",
      "새 TCP 연결에서 TLS 1.3을 제안합니다. 서버 이름과 지원 옵션, 키 공유 값을 보냅니다.",
      "ClientHello · SNI=api.example.net",
    ),
    reply(
      "서버가 버전과 키 공유를 선택합니다",
      "ServerHello 이후 양쪽은 핸드셰이크 보호에 쓸 키를 계산할 수 있습니다.",
      "ServerHello · TLS 1.3 · key_share",
    ),
    reply(
      "서버의 인증 정보를 받습니다",
      "암호화된 핸드셰이크에서 인증서와 서명을 받습니다. 실습은 이름 이외의 검증은 성공한다고 가정합니다.",
      "Certificate · DNS-ID=" +
        (mismatch ? "status.example.net" : "api.example.net"),
    ),
    ...(mismatch
      ? [
          local(
            "서버 이름 검증에 실패했습니다",
            "접속하려던 api.example.net과 인증서의 이름이 다릅니다. 브라우저는 이 연결로 HTTP 요청을 보내지 않습니다.",
            "HTTPS 연결 중단",
          ),
        ]
      : [
          request(
            "클라이언트가 Finished를 보냅니다",
            "서버의 서명, 인증서, Finished를 검증했습니다. 클라이언트도 Finished를 보내 핸드셰이크를 마칩니다.",
            "Finished",
          ),
          request(
            "보호된 HTTP 요청을 보냅니다",
            "애플리케이션 데이터용 키로 HTTP 메시지가 보호됩니다. 여기서는 HTTP/1.1을 사용합니다.",
            "보호된 GET /health",
          ),
        ]),
  ];
}

export function httpMessages(close: boolean): Exchange[] {
  return [
    request(
      "요청 줄과 헤더를 보냅니다",
      "서버는 메서드, 경로와 Host를 읽어 응답할 리소스를 결정합니다.",
      "GET /weather HTTP/1.1\nHost: api.example.net",
    ),
    reply(
      "상태 줄과 헤더, 본문을 받습니다",
      "Content-Length는 이 예시에서 본문의 길이 2바이트를 나타냅니다. 빈 줄이 헤더와 본문을 구분합니다.",
      "HTTP/1.1 200 OK\nContent-Length: 2\n" +
        (close ? "Connection: close\n" : "") +
        "\nOK",
    ),
    local(
      close ? "응답을 마친 뒤 연결을 닫습니다" : "연결을 유지합니다",
      close
        ? "서버가 Connection: close를 보냈으므로 클라이언트는 이 응답을 읽은 후 같은 연결을 재사용하지 않습니다."
        : "응답 경계를 확인했고 양쪽 모두 연결을 닫지 않았습니다. 다음 요청에 같은 연결을 쓸 수 있습니다.",
      close ? "연결 1 종료" : "연결 1 유지",
    ),
    request(
      "다른 리소스를 요청합니다",
      close
        ? "새 연결을 연 뒤 /forecast를 요청합니다."
        : "기존 연결에서 /forecast를 요청합니다. 두 번째 요청에도 필요한 Host를 보냅니다.",
      "연결 " +
        (close ? "2" : "1") +
        " · GET /forecast HTTP/1.1\nHost: api.example.net",
    ),
  ];
}

export const httpCases = [
  {
    label: "새 알림 등록",
    request: "POST /alerts",
    response: "201 Created\nLocation: /alerts/27",
    action: "새 리소스 열기",
    explanation:
      "서버가 만든 알림의 주소를 Location으로 받았습니다. 화면에서 새 항목으로 연결할 수 있습니다.",
  },
  {
    label: "변경 없는 목록 다시 조회",
    request: 'GET /alerts\nIf-None-Match: "alerts-v3"',
    response: '304 Not Modified\nETag: "alerts-v3"',
    action: "저장된 응답 본문 사용",
    explanation:
      "검증자가 일치해 본문을 다시 받지 않습니다. 캐시는 304의 메타데이터로 저장 응답을 갱신할 수 있습니다.",
  },
  {
    label: "없는 알림 열기",
    request: "GET /alerts/99",
    response: "404 Not Found",
    action: "찾을 수 없다는 안내 표시",
    explanation:
      "이 예에서는 99번 알림을 찾지 못했습니다. 같은 주소를 즉시 반복 조회해도 해결되지 않습니다.",
  },
  {
    label: "점검 중 목록 조회",
    request: "GET /alerts",
    response: "503 Service Unavailable\nRetry-After: 30",
    action: "30초 뒤 재시도 가능",
    explanation:
      "서버가 일시적으로 요청을 처리할 수 없습니다. 이 GET은 안전한 조회이므로 대기 후 제한된 횟수로 재시도할 수 있습니다.",
  },
];

export function httpStatus(index: number): Exchange[] {
  const example = httpCases[index];
  return [
    request(
      "알림 API를 호출합니다",
      "각 요청의 메서드와 경로를 비교해 보세요. 조건부 조회는 캐시에 저장된 응답의 ETag를 함께 보냅니다.",
      example.request,
    ),
    reply(
      "상태 코드와 헤더를 읽습니다",
      "상태 코드는 서버의 처리 결과를 분류합니다. 이어지는 헤더는 후속 동작을 결정하는 단서입니다.",
      example.response,
    ),
    local(example.action, example.explanation, example.response.split("\n")[0]),
  ];
}
