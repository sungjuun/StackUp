---
slug: "http-versions"
title: "HTTP 버전이 바뀌면 동시에 받는 파일은 어떻게 달라질까?"
category: "네트워크"
summary: "HTTP 버전에 따라 요청·응답 의미는 이어지지만 연결과 스트림을 관리하는 방식은 달라집니다."
minutes: 15
date: "2026-12-09"
published: true
tags: ["HTTP 버전과 다중화","네트워크"]
cover: "dns"
sources:
  - - HTTP/1.1
    - 'https://www.rfc-editor.org/rfc/rfc9112.html'
  - - HTTP/2
    - 'https://www.rfc-editor.org/rfc/rfc9113.html'
  - - HTTP/3
    - 'https://www.rfc-editor.org/rfc/rfc9114.html'
  - - QPACK
    - 'https://www.rfc-editor.org/rfc/rfc9204.html'
section: ["web","HTTP 의미와 전송",70]
exercise:
  title: HTTP 버전과 다중화 실습
  input: 비교 조건
  labels:
    - 이미지 A
    - 이미지 B
  scenarios:
    - option: HTTP/1.1 순차 요청
      stages:
        - action: A를 먼저 요청
          why: 이 모델은 연결 하나와 순차 요청을 사용합니다.
          values:
            - 수신 중
            - 요청 대기
        - action: A의 일부 유실
          why: A 응답이 끝나기 전 B 요청을 보내지 않습니다.
          values:
            - 재전송 대기
            - 요청 대기 유지
    - option: HTTP/2 다중화
      stages:
        - action: 두 스트림 시작
          why: A와 B가 한 TCP 연결에서 별도 HTTP 스트림으로 전송됩니다.
          values:
            - 수신 중
            - 수신 중
        - action: 앞선 TCP 바이트 유실
          why: B 프레임의 바이트가 와도 TCP의 연속 범위에 구멍이 있습니다.
          values:
            - 재전송 대기
            - TCP 전달 대기
    - option: HTTP/3 다중화
      stages:
        - action: 두 스트림 시작
          why: 각 응답은 별도 QUIC 스트림을 씁니다.
          values:
            - 수신 중
            - 수신 중
        - action: A 데이터만 유실
          why: B 스트림의 데이터가 온전히 도착한 조건입니다.
          values:
            - 재전송 대기
            - 표시
review:
  title: HTTP/3 헤더가 디코딩을 기다릴 때
  requestLabel: QPACK 참조
  resultLabel: 수신 결과
  examples:
    - condition: 정적 참조
      input: |-
        이미 알고 있는 정적 항목 참조 
        동적 갱신 미도착
      output: 헤더 디코딩 가능
      explanation: 이 헤더는 미도착한 정보에 의존하지 않습니다.
    - condition: 동적 참조
      input: |-
        동적 항목 7을 참조 
        테이블에 항목 7 없음
      output: 항목 7을 받기까지 대기
      explanation: 독립된 스트림이어도 필요한 압축 정보는 기다립니다.
widgets:
  hol:
    type: sequence
    title: HTTP/1.1 연결 하나에서
    actors:
    - 브라우저
    - 서버
    variants:
    - label: 느린 첫 응답
      steps:
      - from: 0
        to: 1
        label: GET /big.js
        note: 첫 요청입니다.
      - from: 0
        to: 1
        label: GET /a.css (파이프라인)
        note: 응답을 기다리지 않고 보냈다고 해도,
      - from: 1
        to: 0
        label: big.js … 3초
        tone: warn
        note: 응답은 요청 순서대로 와야 합니다. big.js가 끝날 때까지 a.css는 준비돼 있어도 못 갑니다.
      - from: 1
        to: 0
        label: a.css
        tone: bad
        note: 가벼운 파일이 3초 늦게 도착했습니다. 이것이 HoL 블로킹입니다.
  mux:
    type: choice
    title: 전선 위의 모습
    options:
    - label: HTTP/1.1 × 연결 6
      tone: warn
      code: '연결1: [big.js ████████]

        연결2: [a.css ██]

        …

        연결6: [img5 ███]

        7번째 요청부터 대기'
      note: 연결 수만큼만 동시에 받습니다. 연결마다 TCP·TLS 핸드셰이크 비용이 듭니다.
    - label: HTTP/2 × 연결 1
      tone: ok
      code: 'TCP: [S1:HEAD][S3:HEAD][S1:DATA][S5:HEAD][S3:DATA][S1:DATA]…

        스트림 1 = big.js, 3 = a.css, 5 = img1'
      note: 프레임이 스트림 번호를 달고 섞여 갑니다. 작은 파일이 큰 파일을 기다리지 않습니다.
    - label: HTTP/2 + 패킷 손실
      tone: bad
      code: 'TCP: [S1][S3][✗ 손실][S5][S3] …

        → 재전송 도착 전까지 S1, S3, S5 모두 대기'
      note: TCP가 순서대로만 넘겨 주므로 손실과 무관한 스트림도 멈춥니다.
  hpack:
    type: choice
    title: 두 번째 요청의 헤더
    options:
    - label: HTTP/1.1
      code: 'GET /api/b HTTP/1.1

        Host: shop.example.com

        User-Agent: Mozilla/5.0 (… 120 bytes …)

        Cookie: sid=…(300 bytes)

        Accept: application/json

        → 약 500바이트를 매번 반복'
      note: 요청마다 같은 헤더를 텍스트로 다시 보냅니다.
    - label: HPACK
      tone: ok
      code: ':method GET          → 정적 테이블 #2  (1바이트)

        :path /api/b         → 허프만 부호화

        user-agent …         → 동적 테이블 #62 (1바이트)

        cookie …             → 동적 테이블 #63 (1바이트)

        → 약 15바이트'
      note: 첫 요청에서 테이블에 넣어 둔 헤더는 번호만 보냅니다.
  h3:
    type: sequence
    title: HTTP/3로 업그레이드
    actors:
    - 브라우저
    - 서버
    variants:
    - label: Alt-Svc 발견
      steps:
      - from: 0
        to: 1
        label: TCP+TLS, GET / (HTTP/2)
        note: 처음에는 HTTP/3 지원 여부를 모릅니다.
      - from: 1
        to: 0
        label: '200 Alt-Svc: h3=":443"'
        note: 같은 포트에서 HTTP/3도 된다고 알립니다.
      - from: 0
        to: 1
        label: QUIC Initial (UDP 443)
        tone: ok
        note: 다음 연결부터 QUIC을 시도합니다.
      - from: 1
        to: 0
        label: HTTP/3 응답
        tone: ok
        note: 성공하면 이후 요청은 HTTP/3로 갑니다.
    - label: UDP 차단
      steps:
      - from: 0
        to: 1
        label: QUIC Initial
        tone: bad
        note: 방화벽이 UDP 443을 막았습니다.
      - from: 0
        to: 1
        label: TCP로 폴백
        tone: warn
        note: 브라우저는 HTTP/2로 계속 씁니다. 사용자는 대개 차이를 느끼지 못합니다.
  migrate:
    type: sequence
    title: 네트워크가 바뀔 때
    actors:
    - 휴대폰
    - 서버
    variants:
    - label: TCP (HTTP/2)
      steps:
      - from: 0
        to: 1
        label: 다운로드 중 (Wi-Fi IP)
        note: 연결은 4-튜플로 식별됩니다.
      - from: 0
        to: 0
        label: LTE로 전환, IP 변경
        tone: bad
        note: 4-튜플이 달라져 기존 연결은 쓸 수 없습니다.
      - from: 0
        to: 1
        label: 새 TCP+TLS 핸드셰이크
        tone: warn
        note: 2 RTT를 다시 쓰고 요청을 처음부터 또는 Range로 이어서 보냅니다.
    - label: QUIC (HTTP/3)
      steps:
      - from: 0
        to: 1
        label: 다운로드 중 (연결 ID 9c…)
        note: 연결은 연결 ID로 식별됩니다.
      - from: 0
        to: 0
        label: LTE로 전환, IP 변경
        note: 주소만 바뀌었습니다.
      - from: 0
        to: 1
        label: 같은 연결 ID로 계속
        tone: ok
        note: 경로 검증만 거쳐 같은 연결로 이어 받습니다.
  compare:
    type: matrix
    title: 버전 비교
    rows:
    - HTTP/1.1
    - HTTP/2
    - HTTP/3
    cols:
    - 전송
    - 다중화
    - HoL 블로킹
    - 헤더
    cells:
    - row: 0
      col: 0
      items:
      - TCP
      note: TLS는 선택입니다.
    - row: 0
      col: 1
      items:
      - 없음
      tone: bad
      note: 연결 여러 개로 우회합니다.
    - row: 0
      col: 2
      items:
      - HTTP + TCP
      tone: bad
      note: 응답 순서와 TCP 순서 모두에 묶입니다.
    - row: 0
      col: 3
      items:
      - 텍스트
      tone: warn
      note: 압축 없이 반복합니다.
    - row: 1
      col: 0
      items:
      - TCP + TLS
      note: 브라우저는 TLS 위에서만 지원합니다.
    - row: 1
      col: 1
      items:
      - 스트림
      tone: ok
      note: 연결 하나에 여러 요청.
    - row: 1
      col: 2
      items:
      - TCP만
      tone: warn
      note: 패킷 손실 시 모든 스트림이 대기합니다.
    - row: 1
      col: 3
      items:
      - HPACK
      tone: ok
      note: 정적·동적 테이블로 압축.
    - row: 2
      col: 0
      items:
      - QUIC (UDP)
      tone: ok
      note: TLS 1.3 내장.
    - row: 2
      col: 1
      items:
      - 독립 스트림
      tone: ok
      note: 스트림마다 순서 관리.
    - row: 2
      col: 2
      items:
      - 해소
      tone: ok
      note: 손실된 스트림만 기다립니다.
    - row: 2
      col: 3
      items:
      - QPACK
      tone: ok
      note: 순서 없는 도착에 맞춘 압축.
pitfalls:
- title: HTTP/2로 바꿨는데 오히려 느려짐
  symptom: 업그레이드 후 첫 화면 로딩 시간이 늘었습니다.
  cause: HTTP/1.1용 도메인 샤딩이 남아 있어 연결이 여러 개로 쪼개져 다중화 이점을 못 받았습니다.
  fix: 샤딩을 걷어내고 한 출처로 모아 연결 하나에서 다중화되게 합니다.
- title: 손실이 많은 모바일에서 HTTP/2가 끊기듯 멈춤
  symptom: 지하철 구간에서 이미지 여러 개가 동시에 멈췄다가 한꺼번에 뜹니다.
  cause: TCP 수준 HoL 블로킹으로 패킷 하나의 손실이 모든 스트림을 막았습니다.
  fix: 서버·CDN에서 HTTP/3를 켜고 Alt-Svc로 광고합니다.
- title: HTTP/3가 켜지지 않음
  symptom: 서버 설정을 했는데 브라우저가 계속 h2로 접속합니다.
  cause: Alt-Svc 헤더가 없거나, 서버 앞 방화벽·LB가 UDP 443을 통과시키지 않습니다.
  fix: 응답 헤더에 Alt-Svc를 확인하고 인프라에서 UDP 443을 엽니다.
quiz:
- q: HTTP/2가 해결하지 못한 HoL 블로킹은?
  options:
  - TCP 패킷 손실에 의한 블로킹
  - HTTP 응답 순서에 의한 블로킹
  - DNS 조회 지연
  - TLS 핸드셰이크
  answer: 0
  why: HTTP/2도 TCP 위에서 동작하므로 패킷 손실 시 모든 스트림이 기다립니다.
- q: HPACK이 헤더 크기를 줄이는 방법은?
  options:
  - 정적·동적 테이블 인덱스와 허프만 부호화
  - gzip으로 본문 압축
  - 헤더 생략
  - UDP 사용
  answer: 0
  why: 이미 테이블에 있는 헤더는 번호로 보내고 새 값은 허프만으로 줄입니다.
- q: 브라우저가 서버의 HTTP/3 지원을 알게 되는 일반적인 방법은?
  options:
  - Upgrade 헤더
  - DNS MX 레코드
  - Alt-Svc 응답 헤더
  - Content-Type
  answer: 2
  why: 서버가 Alt-Svc로 h3 엔드포인트를 광고합니다.
- q: HTTP/3 연결이 네트워크 전환 후에도 유지되는 이유는?
  options:
  - TCP keep-alive
  - 고정 IP
  - HPACK
  - 연결 ID 기반 식별
  answer: 3
  why: QUIC 연결은 IP·포트가 아닌 연결 ID로 식별됩니다.
checks:
- 'HoL 블로킹: HTTP/1.1은 응답 순서 때문에 앞 응답이 느리면 뒤 응답이 대기'
- 'HTTP/2: 바이너리 프레임과 스트림 번호로 한 TCP 연결에서 다중화'
- '남은 한계: HTTP/2도 TCP 패킷 손실 시 모든 스트림이 멈춤'
- 'HPACK/QPACK: 정적·동적 테이블 인덱스와 허프만으로 반복 헤더 압축'
- 'HTTP/3: QUIC(UDP) 위 독립 스트림, TLS 1.3 내장, `Alt-Svc`로 발견'
- 'QUIC 이점: 1 RTT·0-RTT 연결, 연결 ID로 네트워크 전환에도 연결 유지'
---

> **짧은 답변 가이드**  
> HTTP 버전에 따라 요청·응답 의미는 이어지지만 연결과 스트림을 관리하는 방식은 달라집니다.

## HTTP/1.1의 한계 — HoL Blocking이란 무엇인가?

HTTP/1.1은 연결 하나에서 요청을 보내면 그 응답이 끝나야 다음 응답을 받을 수 있습니다. 파이프라이닝으로 요청을 연달아 보낼 수는 있었지만 응답은 보낸 순서대로 와야 해서, 앞의 응답이 느리면 뒤의 응답이 모두 줄을 서서 기다립니다. 이것이 Head-of-Line(HoL) 블로킹입니다.

브라우저는 이를 피하려고 출처당 연결을 6개 정도 열었고, 개발자는 파일을 합치거나(번들링) 도메인을 나누는(샤딩) 우회 기법을 썼습니다. 연결마다 핸드셰이크와 혼잡 제어를 따로 해야 하는 비용이 따랐습니다.

::lab(w:hol)

## HTTP/2 — 멀티플렉싱과 바이너리 프레이밍

HTTP/2는 메시지를 텍스트 대신 바이너리 프레임으로 나눕니다. 각 프레임에는 스트림 번호가 붙어 있어 여러 요청과 응답의 프레임을 하나의 TCP 연결 위에서 섞어 보내고, 받는 쪽은 번호로 다시 조립합니다. 응답 순서에 묶이지 않으니 HTTP 수준의 HoL 블로킹이 사라지고 연결 하나로 충분해집니다.

다만 아래의 TCP는 여전히 하나의 바이트 순서만 압니다. 패킷 하나가 유실되면 모든 스트림이 재전송을 기다리는 TCP 수준의 HoL 블로킹은 남아 있습니다.

::lab(w:mux)

같은 파일 여러 개를 HTTP/1.1 순차 요청, HTTP/2 다중화, HTTP/3 다중화로 받을 때 도착 순서와 대기를 비교해 보세요.

::lab(case)

## HTTP/2 헤더 압축 — HPACK

한 페이지의 요청 수십 개는 `user-agent`, `cookie`, `accept` 같은 헤더를 거의 똑같이 반복합니다. HPACK은 자주 쓰는 헤더를 미리 정한 정적 테이블과, 연결 중에 본 헤더를 기억하는 동적 테이블을 양쪽이 함께 유지합니다. 이미 테이블에 있는 헤더는 번호 하나로 보내고, 새 값은 허프만 부호화로 줄여 보냅니다.

HTTP/3의 QPACK도 같은 생각이지만 스트림이 순서 없이 도착하는 QUIC에 맞게, 동적 테이블 갱신을 별도 스트림으로 보내고 디코더가 필요한 갱신을 기다리도록 설계했습니다.

::lab(w:hpack)

HTTP/3에서 헤더가 정적 테이블을 참조할 때와 아직 도착하지 않은 동적 테이블 항목을 참조할 때 디코딩이 어떻게 달라지는지 보세요.

::lab(review)

### HTTP/3의 모든 스트림은 항상 독립적으로 진행할까?

TCP 레벨의 순서 대기는 없지만 헤더 압축 상태와 같은 프로토콜 의존성, 공유 혼잡 윈도우가 영향을 줍니다.

## HTTP/3와 QUIC — UDP 위에서 신뢰성 구현

HTTP/3는 TCP 대신 QUIC을 전송 계층으로 씁니다. QUIC은 UDP 위에서 스트림별로 순서와 재전송을 관리하므로 한 스트림의 손실이 다른 스트림을 막지 않습니다. 암호화(TLS 1.3)도 프로토콜에 내장돼 있어 헤더 대부분까지 암호화됩니다.

서버는 처음에는 TCP로 응답하면서 `Alt-Svc: h3=":443"` 헤더로 HTTP/3를 지원한다고 알리고, 브라우저는 다음 연결부터 QUIC을 시도합니다. UDP가 막힌 네트워크에서는 TCP로 돌아갑니다.

::lab(w:h3)

## HTTP/3 — 0-RTT 연결과 연결 마이그레이션

QUIC은 전송과 암호화 핸드셰이크를 합쳐 첫 연결에 1 RTT, 다시 방문한 서버에는 0-RTT로 첫 패킷에 요청을 실을 수 있습니다. 0-RTT 데이터는 재전송 공격에 취약해 멱등한 요청에만 씁니다.

연결이 IP·포트가 아닌 연결 ID로 식별되므로, 지하철에서 와이파이가 끊겨 LTE로 바뀌어도 새 핸드셰이크 없이 같은 연결로 다운로드를 이어 갑니다.

::lab(w:migrate)

## 버전별 비교 및 실무 선택 가이드

요즘 웹 서버와 CDN은 세 버전을 모두 지원하고 클라이언트가 가능한 최선을 고릅니다. 서비스 쪽에서 할 일은 HTTP/2와 HTTP/3를 켜고, HTTP/1.1 시절의 우회 기법(도메인 샤딩, 과도한 이미지 스프라이트)을 걷어내는 것입니다. 손실이 많은 모바일 환경일수록 HTTP/3의 이점이 큽니다.

::lab(w:compare)

## 꼬리질문과 해설

### HTTP/3면 어떤 네트워크에서도 항상 빠를까?

UDP 경로 지원, 연결 재사용 여부, 손실 분포, 서버 자원에 따라 달라집니다. 비교할 때 같은 페이지와 가능한 한 같은 네트워크 조건의 실측을 사용합니다.
