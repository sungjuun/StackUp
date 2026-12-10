---
slug: "spring-jwt-validation"
title: "API는 토큰을 어떤 순서로 검증할까?"
category: "Spring"
summary: "리소스 서버는 신뢰한 키로 JWT 서명을 확인하고 만료, 발급자, 대상과 같은 정책을 검사한 뒤 인증 정보로 사용할 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring JWT 검증","Spring"]
cover: "topic"
sources: [["Spring Security OAuth2 Resource Server JWT","https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html"]]
section: ["spring","인증과 인가",30]
exercise:
  title: Spring JWT 검증 실습
  input: 비교 조건
  labels:
    - 검증 결과
    - API 인증
  scenarios:
    - option: 유효한 보고서 토큰
      stages:
        - action: 서명 확인
          why: 신뢰한 발급자의 키로 확인합니다.
          values:
            - 서명 유효
            - 대기
        - action: 시간과 대상 확인
          why: 유효 기간과 report-api 대상이 일치합니다.
          values:
            - 정책 통과
            - 인증 정보 구성
    - option: 다른 API 대상
      stages:
        - action: 서명 확인
          why: 같은 발급자의 서명이 유효합니다.
          values:
            - 서명 유효
            - 대기
        - action: 대상 불일치
          why: 이 서버의 audience 정책을 만족하지 않습니다.
          values:
            - 대상 불일치
            - '401'
    - option: 기간 만료
      stages:
        - action: 서명 확인
          why: 서명은 변하지 않았습니다.
          values:
            - 서명 유효
            - 대기
        - action: 시간 정책 실패
          why: 허용되는 시간 차이를 감안해도 만료됐습니다.
          values:
            - 기간 만료
            - '401'
review:
  title: 읽을 수 있는 클레임과 믿을 수 있는 클레임
  requestLabel: 토큰 처리 정책
  resultLabel: API가 내리는 판단
  examples:
    - condition: 클레임만 디코드
      input: |-
        sub 사용자 식별자 읽음 
        서명·정책 검증 전
      output: |-
        내용은 확인 가능 
        인증 판단 재료로 사용 불가
      explanation: 디코딩은 데이터의 출처를 증명하지 않습니다.
    - condition: 검증 정책 모두 적용
      input: 신뢰 키·issuer·audience·시간 확인
      output: |-
        해당 정책에서 주체 판단 가능 
        이후 권한 검사
      explanation: 서명이 맞아도 클레임 정책과 접근 권한을 별도로 확인합니다.
widgets:
  parts:
    type: choice
    title: JWT 세 구간
    options:
    - label: Header
      tone: info
      code: '{ "alg": "RS256", "typ": "JWT", "kid": "2026-11" }'
      facts:
      - - 인코딩
        - Base64URL
      - - 역할
        - 서명 알고리즘·키 선택
      note: kid로 JWKS에서 검증할 공개키를 고릅니다.
    - label: Payload
      tone: warn
      code: "{ \"iss\": \"https://auth.example.com\",\n  \"sub\": \"user-42\", \"aud\": \"report-api\",\n  \"exp\": 1765350000, \"scope\": \"report:read\" }"
      facts:
      - - 인코딩
        - Base64URL (암호화 아님)
      - - 주의
        - 누구나 디코딩 가능
      note: 비밀번호나 개인정보를 넣으면 안 됩니다.
    - label: Signature
      tone: ok
      code: RSASHA256( base64url(header) + "." + base64url(payload), 개인키 )
      facts:
      - - 보장
        - 위·변조 방지, 발급자 확인
      - - 보장 안 함
        - 내용 비밀 유지
      note: 공개키로 검증해 발급 이후 바뀌지 않았음을 확인합니다.
  compare:
    type: matrix
    title: 세션 vs JWT
    rows:
    - 세션
    - JWT
    cols:
    - 상태 저장
    - 확장
    - 즉시 무효화
    - 요청 크기
    cells:
    - row: 0
      col: 0
      items:
      - 서버(메모리·Redis)
      tone: info
      note: 세션 ID로 서버 저장소를 조회합니다.
    - row: 0
      col: 1
      items:
      - 저장소 공유 필요
      tone: warn
      note: 서버가 늘면 Redis 같은 공유 저장소가 필요합니다.
    - row: 0
      col: 2
      items:
      - 쉬움
      tone: ok
      note: 세션을 지우면 끝입니다.
    - row: 0
      col: 3
      items:
      - 작음
      tone: ok
      note: 쿠키에 ID만 담습니다.
    - row: 1
      col: 0
      items:
      - 토큰 자체
      tone: info
      note: 서버는 서명만 확인합니다.
    - row: 1
      col: 1
      items:
      - 쉬움
      tone: ok
      note: 어느 서버든 공개키만 있으면 검증합니다.
    - row: 1
      col: 2
      items:
      - 어려움
      tone: bad
      note: 만료 전까지 유효하므로 짧은 수명이나 차단 목록이 필요합니다.
    - row: 1
      col: 3
      items:
      - 큼
      tone: warn
      note: 클레임이 늘수록 매 요청 헤더가 커집니다.
  validate:
    type: sequence
    title: 리소스 서버의 토큰 검증
    actors:
    - 클라이언트
    - BearerToken 필터
    - JwtDecoder
    - 인가 서버 JWKS
    - SecurityContext
    variants:
    - label: 유효한 토큰
      steps:
      - from: 0
        to: 1
        label: 'Authorization: Bearer eyJ…'
        note: 헤더에서 토큰을 꺼냅니다.
      - from: 1
        to: 2
        label: decode(token)
        note: Header의 kid를 읽습니다.
      - from: 2
        to: 3
        label: 공개키 조회 (캐시)
        note: kid에 맞는 키로 서명을 검증합니다.
      - from: 2
        to: 2
        label: exp · iss · aud 검사
        tone: ok
        note: 만료 전, 신뢰하는 발급자, report-api 대상.
      - from: 1
        to: 4
        label: JwtAuthenticationToken 저장
        tone: ok
        note: scope를 권한(SCOPE_report:read)으로 매핑합니다.
    - label: 다른 서비스용 토큰
      steps:
      - from: 0
        to: 1
        label: Bearer (aud=billing-api)
        note: 같은 발급자가 서명한 정상 토큰입니다.
      - from: 2
        to: 2
        label: 서명 OK · exp OK
        note: kid에 맞는 공개키로 서명은 통과합니다.
      - from: 2
        to: 2
        label: aud 불일치
        tone: bad
        note: audience 검증을 켜지 않으면 통과돼 버립니다.
      - from: 1
        to: 0
        label: 401 invalid_token
        tone: bad
        note: 리소스 서버가 거부합니다.
    - label: 만료 토큰
      steps:
      - from: 0
        to: 1
        label: Bearer (exp 지남)
        note: 토큰의 만료 시각이 지났습니다.
      - from: 2
        to: 2
        label: 서명 OK · exp 실패
        tone: bad
        note: 허용 시계 오차(기본 60초)를 넘었습니다.
      - from: 1
        to: 0
        label: 401 → 재발급 요청
        tone: warn
        note: 클라이언트는 Refresh Token으로 새 토큰을 받습니다.
  refresh:
    type: sequence
    title: 토큰 재발급과 회전
    actors:
    - 클라이언트
    - API 서버
    - 인증 서버
    - Refresh 저장소
    variants:
    - label: 정상 재발급
      steps:
      - from: 0
        to: 1
        label: API 호출 (만료된 Access)
        note: Access Token이 만료됐습니다.
      - from: 1
        to: 0
        label: '401'
        tone: warn
        note: 재발급 경로로 안내합니다.
      - from: 0
        to: 2
        label: POST /token/refresh (R1)
        note: Refresh Token을 보냅니다.
      - from: 2
        to: 3
        label: R1 확인 후 폐기, R2 저장
        tone: ok
        note: 사용할 때마다 새 토큰으로 교체합니다.
      - from: 2
        to: 0
        label: 새 Access + R2
        tone: ok
        note: 새 토큰 쌍을 돌려줍니다.
    - label: 탈취 토큰 재사용
      steps:
      - from: 0
        to: 2
        label: POST /token/refresh (R1 재사용)
        tone: bad
        note: 이미 교체된 토큰입니다.
      - from: 2
        to: 3
        label: R1 사용 이력 확인
        tone: bad
        note: 재사용을 탈취 신호로 봅니다.
      - from: 2
        to: 3
        label: 토큰 계열 전체 폐기
        tone: warn
        note: 정상 사용자도 다시 로그인해야 하지만 공격은 차단됩니다.
  storage:
    type: choice
    title: 브라우저 토큰 저장 위치
    options:
    - label: localStorage
      tone: bad
      facts:
      - - XSS
        - 스크립트로 읽혀 유출
      - - CSRF
        - 자동 전송 없음
      note: 구현이 쉽지만 XSS 한 번이면 토큰이 외부로 나갑니다.
    - label: HttpOnly 쿠키
      tone: warn
      facts:
      - - XSS
        - 스크립트로 읽을 수 없음
      - - CSRF
        - SameSite·CSRF 토큰 필요
      note: Secure, SameSite=Lax 이상을 함께 설정합니다.
    - label: 메모리 + HttpOnly 쿠키
      badge: 흔한 조합
      tone: ok
      facts:
      - - Access
        - JS 메모리 (새로고침 시 사라짐)
      - - Refresh
        - HttpOnly 쿠키, /token 경로 한정
      note: 새로고침하면 쿠키의 Refresh Token으로 Access를 다시 받습니다.
pitfalls:
- title: 다른 서비스용 토큰이 통과함
  symptom: billing-api용 토큰으로 report-api를 호출할 수 있습니다.
  cause: 서명·만료만 확인하고 audience를 검증하지 않았습니다.
  fix: JwtDecoder에 aud 검증기(JwtClaimValidator)를 추가합니다.
- title: 키 교체 후 모든 요청이 401
  symptom: 인가 서버가 서명 키를 바꾼 직후 검증이 실패합니다.
  cause: 공개키를 설정 파일에 고정해 새 kid를 찾지 못했습니다.
  fix: jwk-set-uri로 JWKS를 조회하고 캐시가 새 kid를 받으면 갱신되게 합니다.
- title: 로그에 토큰 전체가 남음
  symptom: 접근 로그나 예외 로그에 Bearer 토큰 원문이 기록됩니다.
  cause: 요청 헤더를 그대로 로깅했습니다.
  fix: Authorization 헤더를 마스킹하고 sub, jti, 실패 사유만 남깁니다.
checks:
- 'JWT 구조: Header.Payload.Signature, Base64URL 인코딩일 뿐 암호화가 아님'
- '세션 vs JWT: 세션은 즉시 무효화 쉬움, JWT는 무상태로 확장 쉽지만 회수 어려움'
- '검증 순서: 서명(kid·JWKS) → exp → iss → aud, 통과 후 SecurityContext에 저장'
- 'Access·Refresh: Access는 짧게, Refresh는 서버 저장 + 회전으로 재사용 탐지'
- '저장 위치: localStorage는 XSS에 취약, HttpOnly 쿠키는 CSRF 대책 필요'
---

> **짧은 답변 가이드**  
> 리소스 서버는 신뢰한 키로 JWT 서명을 확인하고 만료, 발급자, 대상과 같은 정책을 검사한 뒤 인증 정보로 사용할 수 있습니다.

## JWT 구조 — Header.Payload.Signature

JWT는 점(`.`)으로 나뉜 세 부분입니다. Header에는 서명 알고리즘(`alg`)과 키 식별자(`kid`), Payload에는 발급자(`iss`), 주체(`sub`), 대상(`aud`), 만료(`exp`) 같은 클레임이 들어갑니다. 두 부분은 Base64URL로 인코딩됐을 뿐 암호화되지 않았으므로 누구나 읽을 수 있습니다. Signature는 앞 두 부분을 비밀 키로 서명한 값이라, 내용이 한 글자라도 바뀌면 검증에 실패합니다.

::lab(w:parts)

세 구간을 나눠 보고, 서명이 무엇을 보장하고 무엇을 보장하지 않는지 확인해 보세요.

::lab(review)

### 토큰을 로그에 전부 남겨도 될까?

유효한 자격 증명을 노출할 수 있으므로 필요한 식별 정보와 검증 실패 분류만 선별해 기록합니다.

## 세션 방식과 JWT 방식 비교

세션 방식은 서버가 로그인 상태를 저장하고 브라우저는 세션 ID만 들고 다닙니다. 로그아웃이나 권한 변경이 즉시 반영되지만, 서버가 여러 대면 세션 저장소를 공유해야 합니다. JWT 방식은 필요한 정보를 토큰에 담아 서버는 서명만 확인하므로 저장소가 필요 없지만, 발급된 토큰을 만료 전에 무효화하기 어렵습니다.

::lab(w:compare)

## 필터 체인에서 JWT 검증이 일어나는 위치

JWT 인증 필터는 `Authorization: Bearer` 헤더에서 토큰을 꺼내 서명 → 만료 → 발급자 → 대상 순으로 검증합니다. 통과하면 클레임을 권한으로 매핑해 `SecurityContext`에 인증 정보를 넣고, 이후 `AuthorizationFilter`가 이를 보고 접근을 결정합니다. Spring에서는 `oauth2ResourceServer().jwt()`가 이 과정을 제공하며, 공개키는 발급자의 JWKS 엔드포인트에서 `kid`로 골라 씁니다.

::lab(w:validate)

report-api 대상 토큰, 같은 발급자의 다른 서비스용 토큰, 만료 토큰이 각각 어느 단계에서 걸리는지 확인해 보세요.

::lab(case)

## Access Token과 Refresh Token

JWT는 서버가 강제로 회수하기 어려우므로 Access Token의 수명을 5~30분 정도로 짧게 둡니다. 대신 수명이 긴 Refresh Token을 함께 발급해, Access Token이 만료되면 재발급 엔드포인트에서 새 토큰을 받습니다. Refresh Token은 서버에 저장해 두고 사용할 때마다 새것으로 교체(rotation)하면, 탈취된 토큰의 재사용을 감지해 해당 세션 전체를 끊을 수 있습니다.

::lab(w:refresh)

## 토큰 저장 위치 — localStorage vs 쿠키

브라우저에서 토큰을 `localStorage`에 두면 구현은 쉽지만 XSS로 스크립트가 실행되면 그대로 읽혀 유출됩니다. `HttpOnly; Secure; SameSite` 쿠키는 스크립트가 읽을 수 없어 XSS 유출을 막지만 쿠키가 자동 전송되므로 CSRF 대책이 필요합니다. 흔한 조합은 Access Token은 메모리에, Refresh Token은 HttpOnly 쿠키에 두는 방식입니다.

::lab(w:storage)

## 꼬리질문과 해설

### 브라우저에 보이는 JWT는 내용을 감춰 줄까?

서명된 일반 JWT의 payload는 읽을 수 있습니다. 비밀 정보는 넣지 않고, 토큰 전송과 보관을 정책에 맞게 보호해야 합니다.
