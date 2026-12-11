---
slug: "cors-preflight"
title: "Postman에서는 되는데 브라우저는 왜 응답을 막을까?"
category: "네트워크"
summary: "CORS는 서버가 아니라 브라우저가 지키는 규칙입니다. 출처 비교, preflight, 응답 헤더 검사를 순서대로 따라갑니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["CORS", "네트워크"]
cover: "topic"
sources: [["How to win at CORS (Jake Archibald)", "https://jakearchibald.com/2021/cors/"], ["Fetch Standard: CORS protocol", "https://fetch.spec.whatwg.org/#http-cors-protocol"]]
section: ["web", "HTTP 의미와 전송", 70]
exercise:
  title: CORS 요청 왕복 실습
  input: 요청 종류
  labels:
  - 브라우저가 보낸 요청
  - 스크립트가 받은 결과
  scenarios:
  - option: JSON 본문 POST
    stages:
    - action: OPTIONS preflight 전송
      why: application/json은 단순 요청 조건을 벗어납니다.
      values:
      - OPTIONS /orders
      - 대기
    - action: 허용 확인 후 실제 요청
      why: 허용 메서드와 헤더가 맞아 본 요청을 보냅니다.
      values:
      - POST /orders
      - 201 응답 읽기 가능
  - option: 폼 POST
    stages:
    - action: 바로 실제 요청 전송
      why: x-www-form-urlencoded POST는 단순 요청입니다.
      values:
      - POST /orders
      - 대기
    - action: 응답 헤더 검사
      why: Allow-Origin이 맞으면 응답을 넘겨줍니다.
      values:
      - POST /orders
      - 201 응답 읽기 가능
review:
  title: 쿠키를 보내는 교차 출처 요청
  requestLabel: 서버 응답 헤더
  resultLabel: 브라우저 처리 결과
  examples:
  - condition: 와일드카드 허용
    input: 'Access-Control-Allow-Origin: *

      Access-Control-Allow-Credentials: true'
    output: CORS 오류로 응답 차단
    explanation: 자격 증명이 포함된 요청은 정확한 출처를 요구하므로 서버 로그가 200이어도 스크립트는 읽지 못합니다.
  - condition: 정확한 출처 허용
    input: 'Access-Control-Allow-Origin: https://shop.example.com

      Access-Control-Allow-Credentials: true'
    output: 응답 전달, 쿠키 저장 허용
    explanation: 출처가 일치하고 자격 증명 허용이 있어야 브라우저가 응답과 Set-Cookie를 받아들입니다.
widgets:
  origin:
    type: matrix
    title: 같은 출처인가
    rows:
    - https://shop.example.com/cart
    - http://shop.example.com
    - https://api.example.com
    - https://shop.example.com:8443
    cols:
    - 기준 https://shop.example.com 과 비교
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 같음
      tone: ok
      note: 경로는 출처에 포함되지 않습니다.
    - row: 0
      col: 1
      items:
      - 스킴·호스트·포트 일치
      tone: ok
      note: 응답을 그대로 읽을 수 있습니다.
    - row: 1
      col: 0
      items:
      - 다름
      tone: bad
      note: http와 https는 다른 스킴입니다.
    - row: 1
      col: 1
      items:
      - 스킴 불일치
      tone: bad
      note: 기본 포트도 80과 443으로 다릅니다.
    - row: 2
      col: 0
      items:
      - 다름
      tone: bad
      note: 서브도메인도 다른 호스트입니다.
    - row: 2
      col: 1
      items:
      - 호스트 불일치
      tone: bad
      note: 같은 회사 도메인이어도 CORS 허용이 필요합니다.
    - row: 3
      col: 0
      items:
      - 다름
      tone: bad
      note: 명시한 포트가 443과 다릅니다.
    - row: 3
      col: 1
      items:
      - 포트 불일치
      tone: bad
      note: 개발 서버 포트 차이가 흔한 원인입니다.
  preflight:
    type: sequence
    title: 브라우저와 API 서버의 왕복
    actors:
    - 페이지 스크립트
    - 브라우저
    - API 서버
    variants:
    - label: JSON POST (preflight)
      steps:
      - from: 0
        to: 1
        label: 'fetch(api, {method: POST, JSON})'
        note: Content-Type이 application/json이라 단순 요청이 아닙니다.
      - from: 1
        to: 2
        label: OPTIONS /orders
        note: Origin, Access-Control-Request-Method, Request-Headers를 보냅니다.
      - from: 2
        to: 1
        label: 204 + Allow-Origin·Methods·Headers
        tone: ok
        note: 허용 목록이 요청과 맞습니다.
      - from: 1
        to: 2
        label: POST /orders (실제 요청)
        tone: ok
        note: 허락을 받은 뒤에야 본문을 보냅니다.
      - from: 2
        to: 1
        label: 201 + Allow-Origin
        note: 실제 응답에도 허용 출처 헤더가 필요합니다.
      - from: 1
        to: 0
        label: 응답 전달
        tone: ok
        note: 스크립트가 본문을 읽을 수 있습니다.
    - label: 허용 헤더 누락
      steps:
      - from: 1
        to: 2
        label: 'OPTIONS (Request-Headers: authorization)'
        note: 토큰 헤더를 보내겠다고 묻습니다.
      - from: 2
        to: 1
        label: '204, Allow-Headers: content-type'
        tone: warn
        note: authorization이 목록에 없습니다.
      - from: 1
        to: 0
        label: 'TypeError: Failed to fetch'
        tone: bad
        note: 실제 요청은 아예 보내지 않습니다.
  headers:
    type: choice
    title: 응답 헤더 점검
    options:
    - label: 기본 허용
      tone: ok
      code: 'Access-Control-Allow-Origin: https://shop.example.com

        Access-Control-Allow-Methods: GET, POST, PUT

        Access-Control-Allow-Headers: content-type, authorization

        Access-Control-Max-Age: 600'
      note: preflight 결과를 10분 동안 캐시해 왕복을 줄입니다.
    - label: 쿠키 포함
      tone: warn
      code: '// 요청

        fetch(url, { credentials: "include" })

        // 응답

        Access-Control-Allow-Origin: https://shop.example.com

        Access-Control-Allow-Credentials: true

        Vary: Origin'
      note: 자격 증명을 보낼 때는 정확한 출처를 돌려주고 캐시가 출처별로 나뉘도록 Vary를 붙입니다.
    - label: 와일드카드 + 쿠키
      tone: bad
      code: 'Access-Control-Allow-Origin: *

        Access-Control-Allow-Credentials: true'
      note: 브라우저가 거부합니다. 자격 증명 요청에는 *를 쓸 수 없습니다.
  spring:
    type: choice
    title: Spring 설정 위치
    options:
    - label: MVC 전역 설정
      tone: ok
      code: "@Configuration\nclass WebConfig implements WebMvcConfigurer {\n  public void addCorsMappings(CorsRegistry r) {\n    r.addMapping(\"/api/**\")\n     .allowedOrigins(\"https://shop.example.com\")\n     .allowedMethods(\"GET\", \"POST\", \"PUT\", \"DELETE\")\n     .allowCredentials(true).maxAge(600);\n  }\n}"
      note: DispatcherServlet 단계에서 처리합니다.
    - label: Security 사용 시
      tone: ok
      code: "http.cors(Customizer.withDefaults())   // CorsConfigurationSource 빈 사용\n    .authorizeHttpRequests(a -> a.anyRequest().authenticated());"
      note: CorsFilter가 인증 필터보다 앞에서 preflight에 응답합니다.
    - label: Security에 cors 미설정
      tone: bad
      code: OPTIONS /api/orders  → 401 Unauthorized
      note: preflight에는 토큰이 없어 인증 필터가 막습니다. 브라우저에는 CORS 오류로 보입니다.
pitfalls:
- title: 서버 로그는 200인데 프런트에서 CORS 오류
  symptom: 네트워크 탭에 응답이 보이지만 fetch가 실패합니다.
  cause: 실제 응답에 Access-Control-Allow-Origin이 없어서 브라우저가 응답을 버렸습니다.
  fix: 오류 응답(4xx·5xx)을 포함한 모든 응답에 CORS 헤더가 붙는지 확인합니다.
- title: 로그인 후 API 호출만 CORS 오류
  symptom: 토큰을 붙이자 갑자기 막힙니다.
  cause: Authorization 헤더 때문에 preflight가 생겼는데 Allow-Headers에 없거나 인증 필터가 OPTIONS를 막았습니다.
  fix: Allow-Headers에 authorization을 넣고 Spring Security에서 http.cors()를 켭니다.
- title: 개발 환경에서 allowedOrigins("*")를 그대로 배포
  symptom: 어떤 사이트든 API 응답을 읽을 수 있습니다.
  cause: 개발 편의 설정이 운영 프로필에도 적용됐습니다.
  fix: 허용 출처를 환경별 설정으로 분리하고 운영 도메인만 정확히 나열합니다.
quiz:
- q: 다음 중 https://shop.example.com 과 같은 출처는?
  options:
  - http://shop.example.com
  - https://api.example.com
  - https://shop.example.com/api
  - https://shop.example.com:8443
  answer: 2
  why: 경로는 출처에 포함되지 않고 스킴, 호스트, 포트가 모두 같습니다.
- q: preflight 요청에 쓰이는 HTTP 메서드는?
  options:
  - OPTIONS
  - HEAD
  - GET
  - CONNECT
  answer: 0
  why: 브라우저가 OPTIONS로 허용 메서드와 헤더를 먼저 묻습니다.
- q: CORS 검사를 하는 주체는?
  options:
  - API 서버
  - DNS 서버
  - 로드 밸런서
  - 브라우저
  answer: 3
  why: 서버는 헤더로 허용 정책을 알릴 뿐이고 차단은 브라우저가 합니다.
checks:
- '출처: 스킴·호스트·포트 조합, 하나라도 다르면 다른 출처'
- 'CORS: 서버가 허용한 출처에만 브라우저가 응답을 넘겨주는 규칙, 검사 주체는 브라우저'
- 'preflight: 단순 요청이 아니면 OPTIONS로 메서드·헤더 허용을 먼저 확인'
- '자격 증명: credentials 요청에는 Allow-Origin에 * 대신 정확한 출처와 Allow-Credentials'
- 'Spring: addCorsMappings, Security 사용 시 http.cors()로 preflight를 인증 앞에서 처리'
---

> **짧은 답변 가이드**  
> 브라우저는 다른 출처로 보낸 요청의 응답을 페이지 스크립트에 넘기기 전에 서버가 그 출처를 허용했는지 확인합니다. 단순하지 않은 요청은 먼저 OPTIONS preflight로 허락을 받습니다.

## 출처(Origin)와 동일 출처 정책

출처는 스킴, 호스트, 포트 세 가지의 조합입니다. `https://shop.example.com`과 `https://api.example.com`은 호스트가 다르고, `http://localhost:3000`과 `http://localhost:8080`은 포트가 달라 서로 다른 출처입니다. 브라우저는 기본적으로 한 출처의 스크립트가 다른 출처의 응답을 읽지 못하게 막습니다(동일 출처 정책). 로그인 쿠키가 자동으로 붙는 브라우저에서 다른 사이트가 내 은행 응답을 몰래 읽는 일을 막기 위해서입니다.

CORS는 이 제한을 서버가 명시적으로 풀어 주는 방법입니다. 서버가 `Access-Control-Allow-Origin` 헤더로 허용한 출처에만 브라우저가 응답을 넘겨줍니다. Postman이나 curl은 브라우저가 아니므로 이 검사를 하지 않습니다.

::lab(w:origin)

## 단순 요청과 preflight 요청

GET, HEAD, POST 중 하나이면서 헤더가 기본 허용 목록에 있고 Content-Type이 폼이나 평문인 요청은 단순 요청입니다. 브라우저는 바로 보내고 응답 헤더만 검사합니다. `Content-Type: application/json`, `Authorization` 헤더, PUT·DELETE 같은 요청은 서버에 부작용을 줄 수 있으므로, 브라우저가 먼저 `OPTIONS` 메서드로 "이 메서드와 헤더로 보내도 되는지" 묻습니다. 이것이 preflight이며, 허락을 받아야 실제 요청을 보냅니다.

::lab(w:preflight)

JSON 본문을 보내는 요청과 폼 요청을 바꿔 가며 브라우저가 몇 번 서버와 통신하는지 비교해 보세요.

::lab(case)

## 응답 헤더 검사 — 무엇이 맞아야 통과할까

preflight 응답에는 허용 출처, 허용 메서드(`Access-Control-Allow-Methods`), 허용 헤더(`Access-Control-Allow-Headers`)가 있어야 하고, `Access-Control-Max-Age`로 결과를 캐시할 시간을 정할 수 있습니다. 쿠키를 함께 보내려면 요청에 `credentials: "include"`를, 응답에 `Access-Control-Allow-Credentials: true`를 넣어야 하며 이때 허용 출처로 `*`를 쓸 수 없습니다. 서버가 403을 돌려준 것이 아니라 브라우저가 응답을 버린 것이므로, 서버 로그에는 200이 찍혀 있는 경우가 많습니다.

::lab(w:headers)

## Spring에서 CORS 설정하기

Spring MVC에서는 `WebMvcConfigurer.addCorsMappings`나 `@CrossOrigin`으로 설정합니다. Spring Security를 쓰면 preflight `OPTIONS` 요청이 인증 필터에서 401로 막히기 쉬우므로 `http.cors()`를 켜서 보안 필터 체인 앞단에서 CORS를 처리해야 합니다. 허용 출처는 운영 도메인을 정확히 나열하고, 개발용 `localhost`는 프로필로 분리합니다.

::lab(w:spring)

쿠키를 함께 보내는 요청에서 허용 출처를 와일드카드로 둔 경우와 정확한 출처로 둔 경우를 비교해 보세요.

::lab(review)

## 꼬리질문과 해설

### CORS를 설정하면 CSRF 공격도 막을 수 있을까?

아닙니다. CORS는 응답을 읽을 수 있는지만 제어합니다. 폼 전송 같은 단순 요청은 응답을 못 읽어도 서버에 도달하므로 CSRF는 SameSite 쿠키와 CSRF 토큰으로 따로 막아야 합니다.

### 프록시로 같은 출처를 만들면 CORS 설정이 필요 없을까?

프런트와 API를 같은 출처 뒤(예를 들어 /api 경로를 Nginx가 전달)로 두면 브라우저 입장에서는 동일 출처이므로 CORS가 필요 없습니다. 대신 프록시 경로와 쿠키 경로 설정을 맞춰야 합니다.
