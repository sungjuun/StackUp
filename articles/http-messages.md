---
slug: http-messages
title: HTTP 요청이 끝난 뒤에도 같은 연결을 다시 쓸 수 있을까?
category: 네트워크
summary: HTTP/1.1 메시지 경계를 읽고 Connection 설정에 따라 두 번째 요청이 어떤 연결을 쓰는지 비교합니다.
minutes: 13
date: "2026-12-09"
published: true
tags: [HTTP, HTTP/1.1, Host, Content-Length, 연결 재사용, Stateless]
cover: dns
sources:
  - [RFC 9112 · HTTP/1.1 메시지 형식, "https://www.rfc-editor.org/rfc/rfc9112.html#section-2"]
  - [RFC 9112 · 연결 유지와 재사용, "https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3"]
  - [RFC 9110 · HTTP 개요와 의미, "https://www.rfc-editor.org/rfc/rfc9110.html#section-3"]
review:
  title: 연결이 바뀌어도 유지되는 앱의 상태
  requestLabel: 두 번째 HTTP 요청
  resultLabel: 세션 조회
  examples:
    - condition: '같은 연결, 쿠키 없음'
      input: |-
        GET /workspace 
        연결 1 재사용 
        Cookie 없음
      output: 세션 식별자 없음
      explanation: 재사용만으로 로그인 상태를 만들 수 없습니다.
    - condition: '새 연결, 쿠키 있음'
      input: |-
        GET /workspace 
        연결 2 
        Cookie: sid=demo-session
      output: 서버의 세션 조회
      explanation: 현재 요청에 식별자가 들어 있습니다.
widgets:
  anatomy:
    type: choice
    title: 메시지 해부
    options:
    - label: 요청
      tone: info
      code: "GET /weather?city=seoul HTTP/1.1     ← 시작 줄 (메서드 대상 버전)\nHost: api.example.com                ← 헤더\nAccept: application/json\nCookie: sid=a1b2\n                                     ← 빈 줄 (헤더 끝)"
      note: GET 요청은 보통 본문이 없습니다. Host는 HTTP/1.1에서 필수입니다.
    - label: 응답
      tone: ok
      code: "HTTP/1.1 200 OK                      ← 상태 줄\nContent-Type: application/json\nContent-Length: 27\nCache-Control: max-age=60\n                                     ← 빈 줄\n{\"city\":\"seoul\",\"temp\":3}            ← 본문 27바이트"
      note: Content-Length만큼 읽으면 메시지가 끝납니다. 그 뒤 바이트는 다음 응답입니다.
    - label: 청크 전송
      tone: warn
      code: 'HTTP/1.1 200 OK

        Transfer-Encoding: chunked


        1a

        {"city":"seoul","temp":3}

        0'
      note: 길이를 미리 모를 때는 조각마다 길이(16진수)를 앞에 붙이고, 길이 0인 조각으로 끝을 알립니다.
  conn:
    type: sequence
    title: 두 리소스를 받을 때
    actors:
    - 브라우저
    - 서버
    variants:
    - label: HTTP/1.0
      steps:
      - from: 0
        to: 1
        label: 'TCP 연결 #1'
        note: 핸드셰이크 1 RTT.
      - from: 0
        to: 1
        label: GET /index.html
        note: 첫 요청.
      - from: 1
        to: 0
        label: 200 + close
        note: 응답 후 연결을 닫습니다.
      - from: 0
        to: 1
        label: 'TCP 연결 #2'
        tone: warn
        note: 다음 리소스를 위해 또 핸드셰이크.
      - from: 0
        to: 1
        label: GET /style.css
        note: 두 번째 요청.
      - from: 1
        to: 0
        label: 200 + close
        note: 연결 비용이 요청 수만큼 듭니다.
    - label: HTTP/1.1 keep-alive
      steps:
      - from: 0
        to: 1
        label: 'TCP 연결 #1'
        note: 한 번만 엽니다.
      - from: 0
        to: 1
        label: GET /index.html
        note: 첫 요청.
      - from: 1
        to: 0
        label: '200'
        note: 연결은 열어 둡니다.
      - from: 0
        to: 1
        label: GET /style.css
        tone: ok
        note: 같은 연결을 재사용합니다. 핸드셰이크가 없습니다.
      - from: 1
        to: 0
        label: '200'
        tone: ok
        note: 유휴 시간이 지나면 서버나 클라이언트가 연결을 닫습니다.
  state:
    type: sequence
    title: 연결이 아닌 요청이 상태를 실어 나른다
    actors:
    - 브라우저
    - LB
    - 서버 A
    - 서버 B
    - 세션 저장소
    variants:
    - label: 쿠키 + 공유 세션
      steps:
      - from: 0
        to: 2
        label: POST /login
        note: 로그인 요청이 서버 A로 갑니다.
      - from: 2
        to: 4
        label: sid=a1b2 저장
        note: 세션을 공유 저장소에 씁니다.
      - from: 2
        to: 0
        label: 'Set-Cookie: sid=a1b2'
        note: 브라우저가 쿠키를 저장합니다.
      - from: 0
        to: 3
        label: 'GET /me (Cookie: sid=a1b2)'
        note: 새 연결로 다음 요청이 서버 B에 갑니다.
      - from: 3
        to: 4
        label: sid 조회
        tone: ok
        note: B도 같은 저장소에서 세션을 찾습니다.
      - from: 3
        to: 0
        label: 200 내 정보
        tone: ok
        note: 연결과 서버가 바뀌어도 사용자가 이어집니다.
    - label: 서버 메모리 세션
      steps:
      - from: 0
        to: 2
        label: POST /login
        note: 서버 A가 자기 메모리에 세션을 둡니다.
      - from: 2
        to: 0
        label: 'Set-Cookie: sid=a1b2'
        note: 쿠키는 받았습니다.
      - from: 0
        to: 3
        label: 'GET /me (Cookie: sid=a1b2)'
        note: 다음 요청이 서버 B로 갑니다.
      - from: 3
        to: 0
        label: '401'
        tone: bad
        note: B는 그 세션을 모릅니다. 스티키 세션이나 공유 저장소가 필요합니다.
  versions:
    type: matrix
    title: 버전별 차이
    rows:
    - HTTP/1.0
    - HTTP/1.1
    - HTTP/2
    - HTTP/3
    cols:
    - 연결
    - 메시지 형식
    - 동시 요청
    cells:
    - row: 0
      col: 0
      items:
      - 요청마다 새 연결
      tone: bad
      note: keep-alive는 비표준 확장이었습니다.
    - row: 0
      col: 1
      items:
      - 텍스트
      note: Host 헤더가 필수가 아니었습니다.
    - row: 0
      col: 2
      items:
      - 연결 여러 개
      tone: warn
      note: 동시성은 연결 수로 해결했습니다.
    - row: 1
      col: 0
      items:
      - 지속 연결 기본
      tone: ok
      note: 'Connection: close가 없으면 유지합니다.'
    - row: 1
      col: 1
      items:
      - 텍스트
      note: Host 필수, 청크 전송 도입.
    - row: 1
      col: 2
      items:
      - 연결당 1개씩
      tone: warn
      note: 응답 순서대로 처리해야 해 앞 응답이 느리면 뒤가 밀립니다.
    - row: 2
      col: 0
      items:
      - TCP 1개
      tone: ok
      note: 출처당 연결 하나로 충분합니다.
    - row: 2
      col: 1
      items:
      - 바이너리 프레임
      tone: info
      note: 헤더는 HPACK으로 압축합니다.
    - row: 2
      col: 2
      items:
      - 스트림 다중화
      tone: ok
      note: TCP 손실 시에는 모든 스트림이 함께 멈춥니다.
    - row: 3
      col: 0
      items:
      - QUIC (UDP)
      tone: ok
      note: 연결 ID로 네트워크 전환에도 유지됩니다.
    - row: 3
      col: 1
      items:
      - 바이너리 프레임
      tone: info
      note: 헤더는 QPACK으로 압축합니다.
    - row: 3
      col: 2
      items:
      - 독립 스트림
      tone: ok
      note: 한 스트림의 손실이 다른 스트림을 막지 않습니다.
pitfalls:
- title: 로드 밸런서 뒤에서 로그인이 자꾸 풀림
  symptom: 새로고침할 때마다 로그인 상태가 랜덤하게 사라집니다.
  cause: 세션을 각 서버 메모리에 두어 다른 서버로 간 요청이 세션을 찾지 못했습니다.
  fix: Redis 같은 공유 세션 저장소를 쓰거나 서명된 토큰으로 상태를 요청에 담습니다.
- title: 응답 본문이 잘리거나 다음 응답과 섞임
  symptom: 프록시 뒤에서 JSON 파싱 오류가 간헐적으로 납니다.
  cause: 실제 본문 길이와 Content-Length가 달라 메시지 경계가 어긋났습니다.
  fix: 프레임워크가 길이를 계산하게 두고, 본문을 바꾸는 미들웨어(압축 등)는 길이 헤더도 함께 갱신합니다.
- title: 서버 연결 수가 계속 늘어남
  symptom: 클라이언트 수는 그대로인데 서버의 열린 연결이 쌓여 자원이 고갈됩니다.
  cause: keep-alive 유휴 타임아웃이 너무 길거나, 클라이언트가 응답 본문을 끝까지 읽지 않아 연결을 재사용하지 못했습니다.
  fix: 서버의 keep-alive 타임아웃과 최대 요청 수를 설정하고, 클라이언트는 응답 본문을 항상 소비하거나 닫습니다.
quiz:
- q: HTTP 메시지에서 헤더와 본문을 나누는 것은?
  options:
  - Content-Type 헤더
  - 세미콜론
  - 빈 줄(CRLF CRLF)
  - 시작 줄
  answer: 2
  why: 헤더 뒤의 빈 줄이 경계이고, 그 뒤가 본문입니다.
- q: HTTP가 무상태라는 말의 의미는?
  options:
  - 서버가 이전 요청을 기억하지 않아도 각 요청을 처리할 수 있다
  - 쿠키를 쓸 수 없다
  - 연결을 재사용할 수 없다
  - 응답에 상태 코드가 없다
  answer: 0
  why: 필요한 정보는 매 요청에 담겨 오며, 상태 유지는 쿠키·토큰 같은 상위 메커니즘으로 구현합니다.
- q: HTTP/1.1 keep-alive의 효과는?
  options:
  - 요청을 동시에 섞어 보낸다
  - 헤더를 압축한다
  - UDP를 쓴다
  - 같은 TCP 연결로 여러 요청을 순서대로 보낸다
  answer: 3
  why: 연결 수립 비용을 줄이지만 동시 다중화는 HTTP/2부터입니다.
- q: 같은 IP에서 여러 웹사이트를 운영할 때 서버가 사이트를 구분하는 헤더는?
  options:
  - Host
  - Accept
  - Referer
  - Server
  answer: 0
  why: Host 헤더에 요청한 도메인 이름이 담깁니다.
checks:
- '메시지 구조: 시작 줄 + 헤더 + 빈 줄 + 본문, 경계는 `Content-Length`나 청크'
- '비연결성: 요청 하나에 응답 하나로 독립, 연결 재사용은 성능을 위한 것'
- 'keep-alive: HTTP/1.1부터 기본으로 TCP 연결을 여러 요청에 재사용'
- '무상태성: 상태는 쿠키·토큰으로 매 요청에 담고, 세션은 공유 저장소에 둠'
- '버전 변화: 의미는 같고 전송 방식만 텍스트 → 바이너리 프레임 → QUIC으로 발전'
---

> **짧은 답변 가이드**  
> HTTP/1.1은 응답의 끝을 알 수 있고 양쪽이 연결을 닫지 않으면 같은 연결에 다음 요청을 보낼 수 있습니다. 연결을 재사용하더라도 각 요청은 그 요청을 해석할 정보를 전달합니다.

## HTTP 요청/응답 구조

HTTP 메시지는 사람이 읽을 수 있는 텍스트 구조입니다. 요청은 시작 줄(`GET /weather HTTP/1.1`), 헤더 여러 줄, 빈 줄, 본문 순서로 이뤄집니다. 응답은 시작 줄이 상태 줄(`HTTP/1.1 200 OK`)로 바뀔 뿐 구조가 같습니다. 각 줄은 CRLF로 끝나고, 빈 줄 하나가 헤더와 본문의 경계입니다.

헤더는 메시지에 대한 메타데이터입니다. `Host`는 같은 IP의 여러 사이트 중 어느 것인지, `Content-Type`은 본문의 형식을, `Content-Length`는 본문의 길이를 알려 줍니다. 길이를 알아야 같은 연결에서 다음 메시지가 어디서 시작하는지 알 수 있습니다.

::lab(w:anatomy)

요청과 응답 메시지를 한 줄씩 넘기며 시작 줄, 헤더, 빈 줄, 본문이 어디서 나뉘는지 확인해 보세요.

::lab(http)

## 비연결성 (Connectionless)과 HTTP 버전 진화

HTTP는 요청 하나에 응답 하나로 대화가 끝나고, 다음 요청은 이전 연결에 의존하지 않는다는 설계입니다. 초기 HTTP/1.0은 실제로 요청마다 TCP 연결을 새로 열고 닫았습니다. 페이지에 이미지가 30개면 핸드셰이크도 30번이었습니다.

HTTP/1.1부터는 연결을 기본으로 유지(persistent connection, keep-alive)해 여러 요청이 같은 TCP 연결을 다시 씁니다. 그래도 각 요청은 독립적인 메시지라는 성질은 그대로입니다. 연결은 성능을 위한 재사용일 뿐, 요청의 의미를 연결에 기대지 않습니다.

::lab(w:conn)

## 무상태성 (Stateless)과 상태 유지 메커니즘

서버는 이전 요청을 기억하지 않아도 각 요청을 처리할 수 있어야 합니다. 그래서 필요한 정보는 매 요청에 담겨 와야 합니다. 로그인 상태처럼 이어져야 하는 정보는 쿠키, 토큰 같은 헤더로 매번 함께 보냅니다.

무상태 덕분에 어느 서버가 요청을 받아도 처리할 수 있어 서버를 쉽게 늘릴 수 있습니다. 세션을 쓰더라도 세션 데이터는 공유 저장소(Redis 등)에 두고 요청의 세션 ID로 찾아가게 하면, 연결이나 서버가 바뀌어도 상태가 이어집니다.

::lab(w:state)

같은 연결에 쿠키가 없을 때와 새 연결에 쿠키가 있을 때, 서버가 사용자를 알아보는지 비교해 보세요.

::lab(review)

### 다른 서버에서도 같은 세션을 읽을까?

세션을 공유 저장소에서 조회하는 구조라면 가능합니다. 연결 풀과 세션 저장 방식은 따로 확인합니다.

## HTTP 버전 비교

메시지의 의미(메서드, 상태 코드, 헤더)는 버전이 바뀌어도 거의 같습니다. 바뀐 것은 그 메시지를 전선에 싣는 방식입니다. 텍스트에서 바이너리 프레임으로, 연결 하나당 요청 하나에서 다중화로, TCP에서 QUIC으로 발전했습니다.

::lab(w:versions)

## 꼬리질문과 해설

### 이전 요청을 저장하지 않는다는 뜻이라면 쿠키와 모순될까?

서버는 다음 요청이 어느 연결에 왔는지만 보고 사용자 상태를 알아낼 필요가 없습니다. 서버가 요청의 쿠키나 토큰을 읽고 서버에 저장한 상태를 찾아가는 방식은 HTTP 요청 위에서 구현한 애플리케이션 기능입니다.

### 연결을 계속 열어 놓으면 무조건 다음 요청이 그 연결을 쓸까?

클라이언트와 서버는 유휴 시간이 길어지면 연결을 닫을 수 있습니다. 연결 풀 상황이나 목적지 변경에 따라 다른 연결을 고를 수도 있습니다. 연결 유지가 재사용을 가능하게 하더라도 실제로 재사용했는지는 따로 확인해야 합니다.
