---
slug: http-status
title: HTTP 상태 코드를 받은 뒤 클라이언트는 무엇을 해야 할까?
category: 네트워크
summary: 알림 API의 201·304·404·503을 단계별로 읽으며 헤더와 요청 목적에 따라 후속 동작을 선택합니다.
minutes: 14
date: "2026-12-09"
published: true
tags: [HTTP 상태 코드, REST, ETag, "304", "404", "503", Retry-After]
cover: dns
sources:
  - [RFC 9110 · 상태 코드와 의미, "https://www.rfc-editor.org/rfc/rfc9110.html#section-15"]
  - [RFC 9110 · Retry-After, "https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3"]
  - [RFC 9111 · 검증 응답과 캐시 갱신, "https://www.rfc-editor.org/rfc/rfc9111.html#section-4.3.4"]
review:
  title: POST 뒤 303과 307 비교
  requestLabel: 리다이렉트 응답
  resultLabel: 클라이언트의 다음 요청
  examples:
    - condition: '303'
      input: |-
        POST /reserve 
        303 Location: /reservations/27
      output: GET /reservations/27
      explanation: 등록 결과를 조회하는 Post/Redirect/Get입니다.
    - condition: '307'
      input: |-
        POST /reserve 
        307 Location: /reserve-v2
      output: |-
        POST /reserve-v2 
        원래 본문
      explanation: 이동한 주소도 동일한 쓰기 계약을 제공해야 합니다.
widgets:
  classes:
    type: choice
    title: 상태 코드 클래스
    options:
    - label: 1xx
      badge: 정보
      tone: info
      code: '100 Continue

        101 Switching Protocols

        103 Early Hints'
      note: 최종 응답 전에 오는 중간 응답입니다. 101은 WebSocket 업그레이드에 씁니다.
    - label: 2xx
      badge: 성공
      tone: ok
      code: '200 OK

        201 Created

        204 No Content'
      note: 요청이 의도대로 처리됐습니다.
    - label: 3xx
      badge: 추가 동작
      tone: info
      code: '301 Moved Permanently

        303 See Other

        304 Not Modified'
      note: 다른 주소로 가거나 캐시를 쓰라는 안내입니다.
    - label: 4xx
      badge: 클라이언트 오류
      tone: warn
      code: '400 Bad Request

        401 Unauthorized

        404 Not Found'
      note: 요청을 고치지 않으면 다시 보내도 같은 결과입니다(429는 예외적으로 기다리면 됩니다).
    - label: 5xx
      badge: 서버 오류
      tone: bad
      code: '500 Internal Server Error

        502 Bad Gateway

        503 Service Unavailable'
      note: 요청은 유효하지만 서버가 처리하지 못했습니다. 멱등한 요청이라면 재시도를 고려합니다.
  ok:
    type: choice
    title: 상황별 2xx
    options:
    - label: 조회
      badge: 200 OK
      tone: ok
      code: "GET /notices/7\n→ 200 OK\n  {\"id\":7,\"title\":\"점검 안내\"}"
      note: 결과를 본문에 담아 돌려줍니다.
    - label: 생성
      badge: 201 Created
      tone: ok
      code: "POST /notices\n→ 201 Created\n  Location: /notices/8"
      note: 새 리소스의 주소를 Location으로 알려 줘 클라이언트가 바로 찾아갈 수 있습니다.
    - label: 비동기 작업
      badge: 202 Accepted
      tone: info
      code: "POST /reports\n→ 202 Accepted\n  Location: /jobs/42   (상태 확인용)"
      note: 아직 끝나지 않았습니다. 클라이언트는 작업 상태 주소를 조회합니다.
    - label: 삭제
      badge: 204 No Content
      tone: ok
      code: 'DELETE /notices/8

        → 204 No Content'
      note: 성공했지만 돌려줄 내용이 없습니다. 본문을 넣으면 안 됩니다.
  prg:
    type: sequence
    title: 폼 제출 뒤 새로고침
    actors:
    - 브라우저
    - 서버
    variants:
    - label: PRG (303)
      steps:
      - from: 0
        to: 1
        label: POST /orders
        note: 주문 폼을 제출합니다.
      - from: 1
        to: 0
        label: '303 Location: /orders/43'
        tone: ok
        note: 주문을 저장하고 결과 페이지로 보냅니다.
      - from: 0
        to: 1
        label: GET /orders/43
        note: 브라우저는 303을 받으면 GET으로 따라갑니다.
      - from: 1
        to: 0
        label: 200 주문 완료
        note: 결과 페이지가 표시됩니다.
      - from: 0
        to: 1
        label: 새로고침 → GET /orders/43
        tone: ok
        note: 마지막 요청이 GET이라 새로고침해도 주문이 중복되지 않습니다.
    - label: 리다이렉트 없음
      steps:
      - from: 0
        to: 1
        label: POST /orders
        note: 주문 폼을 제출합니다.
      - from: 1
        to: 0
        label: 200 주문 완료 HTML
        note: 결과를 바로 그립니다.
      - from: 0
        to: 1
        label: 새로고침 → POST /orders
        tone: bad
        note: 브라우저가 '양식 다시 제출' 경고 후 같은 POST를 보냅니다. 주문이 두 건 생길 수 있습니다.
  auth:
    type: choice
    title: 401과 403
    options:
    - label: 토큰 없음
      badge: '401'
      tone: warn
      code: "GET /admin/users\n→ 401 Unauthorized\n  WWW-Authenticate: Bearer"
      note: 누구인지 모릅니다. 로그인 화면으로 보내거나 토큰을 갱신합니다.
    - label: 토큰 만료
      badge: '401'
      tone: warn
      code: "Authorization: Bearer eyJ…(만료)\n→ 401 Unauthorized\n  WWW-Authenticate: Bearer error=\"invalid_token\""
      note: 리프레시 토큰으로 새 액세스 토큰을 받아 다시 시도할 수 있습니다.
    - label: 일반 사용자가 관리자 API
      badge: '403'
      tone: bad
      code: 'Authorization: Bearer eyJ…(user 7, role=member)

        → 403 Forbidden'
      note: 누구인지는 확인됐지만 권한이 없습니다. 다시 로그인해도 같은 결과이므로 권한 없음 안내를 보여 줍니다.
    - label: 존재를 숨길 때
      badge: '404'
      tone: info
      code: 'GET /repos/secret-project

        → 404 Not Found'
      note: 리소스가 있다는 사실 자체를 숨기고 싶으면 403 대신 404를 쓰기도 합니다.
  gateway:
    type: sequence
    title: 게이트웨이 오류 구분
    actors:
    - 브라우저
    - Nginx
    - 앱 서버
    - DB
    variants:
    - label: 502
      steps:
      - from: 0
        to: 1
        label: GET /api/list
        note: 앞단은 정상입니다.
      - from: 1
        to: 2
        label: connect :8080
        tone: bad
        note: 앱 프로세스가 죽어 연결이 거부됩니다(Connection refused).
      - from: 1
        to: 0
        label: 502 Bad Gateway
        tone: bad
        note: 뒤쪽에서 유효한 응답을 얻지 못했습니다. 앱 프로세스 상태와 upstream 주소를 확인합니다.
    - label: 504
      steps:
      - from: 0
        to: 1
        label: GET /api/report
        note: 앞단은 정상입니다.
      - from: 1
        to: 2
        label: 프록시 요청
        note: 연결은 성공했습니다.
      - from: 2
        to: 3
        label: 느린 쿼리 (75초)
        tone: warn
        note: 앱이 DB 응답을 기다립니다.
      - from: 1
        to: 0
        label: 504 Gateway Timeout
        tone: bad
        note: proxy_read_timeout(60초)이 먼저 끝났습니다. 앱은 여전히 처리 중일 수 있습니다.
pitfalls:
- title: 오류인데 200과 함께 {"success":false}를 돌려줌
  symptom: 모니터링에서 오류율이 0%인데 사용자는 실패를 겪습니다.
  cause: 모든 응답을 200으로 보내고 본문에만 실패를 담아 캐시, 재시도, 모니터링이 성공으로 판단했습니다.
  fix: 실패는 알맞은 4xx·5xx로 보내고, 본문에는 problem+json 같은 형식으로 세부 원인을 담습니다.
- title: 로그인 만료 시 403을 보내 재로그인이 안 됨
  symptom: 토큰이 만료되면 프런트엔드가 권한 없음 화면만 보여 줍니다.
  cause: 인증 실패에 403을 써서 클라이언트가 토큰 갱신 흐름을 타지 않았습니다.
  fix: 인증 없음·만료는 401, 권한 부족은 403으로 구분하고 클라이언트도 그에 맞게 분기합니다.
- title: 301로 잘못 리다이렉트한 뒤 되돌려도 계속 이동
  symptom: 리다이렉트 설정을 지웠는데 일부 사용자가 여전히 옛 주소로 이동합니다.
  cause: 301은 영구 이동이라 브라우저가 오래 캐시합니다.
  fix: 확정되기 전까지는 302·307을 쓰고, 301에는 Cache-Control로 수명을 제한합니다.
quiz:
- q: 토큰 없이 보호된 API를 호출했을 때 알맞은 코드는?
  options:
  - '400'
  - '401'
  - '403'
  - '404'
  answer: 1
  why: 인증 정보가 없거나 잘못됐으면 401입니다.
- q: POST 처리 후 결과 페이지를 GET으로 보게 하는 코드는?
  options:
  - '301'
  - '303'
  - '307'
  - '304'
  answer: 1
  why: 303 See Other는 다음 요청을 GET으로 보내게 합니다.
- q: Nginx가 앱 서버에 연결은 했지만 응답을 제때 받지 못했다면?
  options:
  - '500'
  - '504'
  - '502'
  - '503'
  answer: 1
  why: 뒤쪽 응답 시간 초과는 504 Gateway Timeout입니다.
- q: 클라이언트가 모르는 코드 299를 받으면 어떻게 다뤄야 하나?
  options:
  - 200처럼 처리
  - 오류로 처리
  - 재시도
  - 무시
  answer: 0
  why: 모르는 코드는 같은 클래스의 x00 코드로 취급합니다.
- q: 이미 존재하는 이메일로 가입을 요청했을 때 흔히 쓰는 코드는?
  options:
  - 404 Not Found
  - 409 Conflict
  - 500 Internal Server Error
  - 204 No Content
  answer: 1
  why: 현재 리소스 상태와 충돌하므로 409를 씁니다.
checks:
- '클래스: 1xx 정보, 2xx 성공, 3xx 추가 동작, 4xx 클라이언트 오류, 5xx 서버 오류'
- '2xx 선택: 200 결과, 201 생성 + `Location`, 202 비동기 접수, 204 본문 없음'
- '3xx: 301·308 영구, 302·307 임시, 303은 GET으로 이동(PRG), 304는 캐시 사용'
- '401 vs 403: 401은 인증 없음·만료, 403은 인증됐지만 권한 없음'
- '502 vs 504: 502는 upstream 연결 실패·잘못된 응답, 504는 upstream 응답 시간 초과'
---

> **짧은 답변 가이드**  
> 상태 코드는 요청의 처리 결과를 알려 줍니다. 클라이언트는 상태 코드에 더해 요청 메서드, 응답 헤더, 저장된 응답 여부를 보고 다음 동작을 정합니다.

## 5가지 클래스 한눈에 보기

상태 코드의 첫 자리 숫자가 응답의 큰 의미를 정합니다. 1xx는 처리 중간의 정보, 2xx는 성공, 3xx는 추가 동작(이동이나 캐시 사용)이 필요함, 4xx는 요청 쪽의 문제, 5xx는 서버 쪽의 문제입니다. 클라이언트가 모르는 코드를 받아도 첫 자리만 보고 같은 클래스의 x00 코드처럼 처리하면 됩니다. 599를 받으면 500처럼 다룹니다.

이 구분은 재시도 판단에 직결됩니다. 4xx는 같은 요청을 그대로 다시 보내도 대개 결과가 같고, 5xx는 잠시 뒤 다시 시도하면 성공할 수 있습니다.

::lab(w:classes)

## 2xx 성공 코드 — 상황에 맞는 선택

200 OK는 가장 일반적인 성공으로 본문에 결과를 담습니다. 201 Created는 새 리소스를 만들었다는 뜻이고 `Location` 헤더로 새 주소를 알려 줍니다. 202 Accepted는 요청을 받았지만 처리는 나중에 한다는 뜻으로, 비동기 작업에 씁니다. 204 No Content는 성공했지만 돌려줄 본문이 없을 때 씁니다.

코드만 보고도 클라이언트가 다음 동작을 정할 수 있게 고르는 것이 핵심입니다.

::lab(w:ok)

알림을 생성한 직후의 응답과, 캐시된 목록을 다시 조회할 때의 응답을 비교해 보세요.

::lab(http-status)

## 3xx 리다이렉션 — PRG 패턴까지

301과 308은 영구 이동, 302와 307은 임시 이동입니다. 301·302는 역사적으로 브라우저가 POST를 GET으로 바꿔 따라가는 경우가 있어서, 메서드와 본문을 반드시 유지해야 하면 307·308을 씁니다. 303 See Other는 "결과는 다른 주소에서 GET으로 보라"는 뜻입니다. 304 Not Modified는 이동이 아니라 "캐시해 둔 것을 그대로 쓰라"는 응답입니다.

폼을 POST로 제출한 뒤 결과 페이지를 그대로 보여 주면 새로고침할 때 같은 POST가 다시 전송됩니다. 그래서 POST 처리 후 303으로 결과 페이지로 보내고, 브라우저가 그 페이지를 GET으로 여는 Post/Redirect/Get(PRG) 패턴을 씁니다.

::lab(w:prg)

POST 뒤에 303과 307을 받았을 때 브라우저가 다음 요청을 어떤 메서드로 보내는지 비교해 보세요.

::lab(review)

### 303으로 중복 등록을 모두 막을까?

결과 페이지 새로고침은 조회가 되지만 최초 POST의 재시도는 별도 처리해야 합니다.

## 4xx 클라이언트 오류 — 401 vs 403 완전 정복

400은 요청 형식 자체가 잘못됐을 때, 404는 대상이 없을 때, 409는 현재 상태와 충돌할 때(이미 있는 아이디로 가입), 422는 형식은 맞지만 내용이 규칙에 어긋날 때, 429는 요청이 너무 많을 때 씁니다.

가장 헷갈리는 쌍이 401과 403입니다. 401 Unauthorized는 이름과 달리 "누구인지 모르겠다", 즉 인증이 없거나 잘못됐다는 뜻이라 로그인하면 해결될 수 있습니다. 403 Forbidden은 "누구인지는 알지만 권한이 없다"는 뜻이라 다시 로그인해도 해결되지 않습니다.

::lab(w:auth)

## 5xx 서버 오류 — 502 vs 504 구분

500은 서버 코드에서 예상하지 못한 오류가 났을 때, 503은 점검이나 과부하로 잠시 처리할 수 없을 때(`Retry-After`와 함께) 씁니다. 프록시나 게이트웨이 뒤의 서비스라면 502와 504를 구분해야 합니다.

502 Bad Gateway는 앞단이 뒤쪽 서버에서 잘못된 응답을 받았거나 연결 자체가 거부됐다는 뜻입니다. 뒤쪽 프로세스가 죽었거나 포트가 틀린 경우입니다. 504 Gateway Timeout은 뒤쪽 서버가 연결은 됐는데 정해진 시간 안에 응답하지 않았다는 뜻입니다. 느린 쿼리나 외부 API 지연을 의심합니다.

::lab(w:gateway)

## 꼬리질문과 해설

### 모든 3xx 응답에서 새 URL을 열어야 할까?

301이나 307에서는 `Location`을 보지만, 304는 조건부 요청에서 캐시를 재사용하기 위한 응답입니다. 새 주소로의 이동은 없습니다.

### 서버가 응답을 보냈다는 사실로 데이터 형식을 알아낼 수 있을까?

상태 코드와 본문의 미디어 유형은 서로 다른 정보입니다. JSON을 기대하는 클라이언트라면 `Content-Type`도 읽으세요. 예를 들어 204의 본문을 JSON으로 파싱하려고 하면 응답 의미와 맞지 않습니다.
