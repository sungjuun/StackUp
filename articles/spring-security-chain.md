---
slug: "spring-security-chain"
title: "요청마다 어느 보안 필터가 실행될까?"
category: "Spring"
summary: "FilterChainProxy는 요청과 맞는 첫 SecurityFilterChain을 고릅니다. 체인 안에서 인증과 인가 필터가 설정된 순서로 동작합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring Security 필터 체인","Spring"]
cover: "topic"
sources: [["FilterChainProxy와 SecurityFilterChain","https://docs.spring.io/spring-security/reference/servlet/architecture.html"]]
section: ["spring","인증과 인가",20]
exercise:
  title: Spring Security 필터 체인 실습
  input: 비교 조건
  labels:
    - 첫 매칭 체인
    - 인증 확인
  scenarios:
    - option: API 요청
      stages:
        - action: 매처 순서대로 비교
          why: /api 경로는 API 체인에 맞습니다.
          values:
            - API 체인
            - 대기
        - action: 체인 실행
          why: 정해진 인증 필터가 자격 증명을 확인합니다.
          values:
            - API 체인
            - Bearer 토큰 확인
    - option: 페이지 요청
      stages:
        - action: 매처 순서대로 비교
          why: API 체인은 건너뛰고 페이지 체인이 선택됩니다.
          values:
            - 페이지 체인
            - 대기
        - action: 체인 실행
          why: 페이지 구성의 인증 상태를 확인합니다.
          values:
            - 페이지 체인
            - 세션 확인
review:
  title: 토큰 상태와 권한 실패를 구분하기
  requestLabel: 첫 체인과 인증 상태
  resultLabel: 프레임워크 응답 계약
  examples:
    - condition: API에 인증이 없음
      input: |-
        /api/reports 
        API 체인 매칭 
        인증 정보 없음
      output: |-
        API 인증 진입점 
        401
      explanation: 이 체인은 로그인 페이지로 안내하지 않습니다.
    - condition: '인증은 유효, 권한 부족'
      input: |-
        /api/reports 
        API 체인 
        인증 유효, REPORT_READ 없음
      output: |-
        접근 거부 처리 
        403
      explanation: 주체 확인에 성공해도 자원 정책을 만족해야 합니다.
widgets:
  layers:
    type: sequence
    title: 보안 필터 위임 경로
    actors:
    - 서블릿 컨테이너
    - DelegatingFilterProxy
    - FilterChainProxy
    - API 체인
    - 페이지 체인
    variants:
    - label: /api/report
      steps:
      - from: 0
        to: 1
        label: doFilter
        note: 컨테이너가 아는 것은 서블릿 필터뿐입니다.
      - from: 1
        to: 2
        label: springSecurityFilterChain 빈에 위임
        note: 애플리케이션 컨텍스트에서 빈을 찾아 호출합니다.
      - from: 2
        to: 3
        label: securityMatcher /api/** 일치
        tone: ok
        note: 첫 번째로 맞는 체인 하나만 실행합니다.
      - from: 3
        to: 3
        label: Bearer 토큰 인증 → 인가
        tone: ok
        note: API 체인의 필터들이 순서대로 실행됩니다.
    - label: /workspace
      steps:
      - from: 1
        to: 2
        label: 위임
        note: 같은 경로로 들어옵니다.
      - from: 2
        to: 3
        label: /api/** 불일치
        tone: warn
        note: 건너뜁니다.
      - from: 2
        to: 4
        label: anyRequest 체인 선택
        tone: ok
        note: 세션 기반 폼 로그인 체인입니다.
  order:
    type: choice
    title: 체인 안의 필터 순서
    options:
    - label: ① SecurityContextHolderFilter
      badge: 맥락 로드
      tone: info
      note: 세션 등에서 SecurityContext를 불러옵니다.
    - label: ② HeaderWriter·Csrf
      badge: 공통 보호
      tone: info
      note: 보안 헤더를 쓰고 상태 변경 요청의 CSRF 토큰을 검사합니다.
    - label: ③ 인증 필터들
      badge: 인증
      tone: ok
      note: UsernamePassword, BearerToken, OAuth2Login 등이 자격 증명을 확인합니다.
    - label: ④ AnonymousAuthenticationFilter
      badge: 익명
      tone: warn
      note: 인증이 없으면 익명 사용자를 넣습니다.
    - label: ⑤ ExceptionTranslationFilter
      badge: 예외 변환
      tone: warn
      note: 이후 단계의 보안 예외를 401·403으로 바꿉니다.
    - label: ⑥ AuthorizationFilter
      badge: 인가
      tone: bad
      note: authorizeHttpRequests 규칙으로 접근을 결정합니다.
  form:
    type: sequence
    title: 폼 로그인 인증 흐름
    actors:
    - 브라우저
    - UsernamePassword 필터
    - AuthenticationManager
    - UserDetailsService
    - SecurityContext
    variants:
    - label: 로그인 성공
      steps:
      - from: 0
        to: 1
        label: POST /login (username, password)
        note: 필터가 로그인 요청을 가로챕니다.
      - from: 1
        to: 2
        label: authenticate(미인증 토큰)
        note: ProviderManager가 맞는 Provider를 찾습니다.
      - from: 2
        to: 3
        label: loadUserByUsername
        note: DB에서 사용자와 해시를 조회합니다.
      - from: 3
        to: 2
        label: UserDetails
        note: PasswordEncoder.matches로 비밀번호를 비교합니다.
      - from: 2
        to: 1
        label: 인증된 토큰(권한 포함)
        tone: ok
        note: 비밀번호는 지워집니다.
      - from: 1
        to: 4
        label: 저장 + 세션 보관
        tone: ok
        note: 다음 요청은 세션에서 복원됩니다.
      - from: 1
        to: 0
        label: 302 → 성공 URL
        tone: ok
        note: 성공 핸들러가 응답합니다.
    - label: 비밀번호 불일치
      steps:
      - from: 0
        to: 1
        label: POST /login
        note: 같은 로그인 요청입니다.
      - from: 1
        to: 2
        label: authenticate
        note: 저장된 해시와 비교합니다.
      - from: 2
        to: 1
        label: BadCredentialsException
        tone: bad
        note: SecurityContext는 비어 있습니다.
      - from: 1
        to: 0
        label: 302 → /login?error
        tone: bad
        note: 실패 핸들러가 응답합니다.
  errors:
    type: choice
    title: 보안 예외 처리 분기
    options:
    - label: 토큰 없음
      badge: '401'
      tone: warn
      facts:
      - - 예외
        - AuthenticationException (익명)
      - - 처리자
        - AuthenticationEntryPoint
      note: 인증을 시작하라는 뜻입니다. 브라우저용 체인이면 로그인 페이지로 302를 보낼 수 있습니다.
    - label: 토큰 만료
      badge: '401'
      tone: warn
      facts:
      - - 예외
        - InvalidBearerTokenException
      - - 처리자
        - AuthenticationEntryPoint
      note: WWW-Authenticate 헤더에 error="invalid_token"을 담습니다.
    - label: 권한 부족
      badge: '403'
      tone: bad
      facts:
      - - 예외
        - AccessDeniedException (인증됨)
      - - 처리자
        - AccessDeniedHandler
      note: 누구인지는 알지만 허용되지 않은 요청입니다.
  config:
    type: choice
    title: 체인 설정 비교
    options:
    - label: 세션 방식
      code: "http.securityMatcher(\"/**\")\n    .formLogin(Customizer.withDefaults())\n    .csrf(Customizer.withDefaults())\n    .sessionManagement(s -> s.sessionCreationPolicy(IF_REQUIRED))\n    .authorizeHttpRequests(a -> a.anyRequest().authenticated());"
      note: 쿠키로 사용자를 찾으므로 CSRF 보호가 필요합니다.
    - label: JWT 방식
      tone: ok
      code: "http.securityMatcher(\"/api/**\")\n    .csrf(c -> c.disable())\n    .sessionManagement(s -> s.sessionCreationPolicy(STATELESS))\n    .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))\n    .exceptionHandling(e -> e\n        .authenticationEntryPoint(new HttpStatusEntryPoint(UNAUTHORIZED)))\n    .authorizeHttpRequests(a -> a.anyRequest().authenticated());"
      note: 헤더 토큰만 쓰면 CSRF를 끄고 세션을 만들지 않습니다.
pitfalls:
- title: 새 체인을 추가했더니 기존 경로가 열림
  symptom: 특정 경로가 인증 없이 응답합니다.
  cause: 넓은 매처의 체인이 앞에 와서 먼저 선택되거나, 경로를 담당하는 체인이 없습니다.
  fix: '@Order로 좁은 체인을 먼저 두고 경로별 보호 범위를 통합 테스트로 확인합니다.'
- title: API가 401 대신 로그인 HTML을 반환
  symptom: 프런트엔드가 JSON 대신 302나 HTML을 받습니다.
  cause: API 체인에도 폼 로그인 진입점이 적용됐습니다.
  fix: API 체인의 authenticationEntryPoint를 HttpStatusEntryPoint로 설정합니다.
- title: 커스텀 필터가 두 번 실행됨
  symptom: 로그가 요청마다 두 번 찍힙니다.
  cause: '@Component로 서블릿 필터에도 자동 등록되고 체인에도 추가됐습니다.'
  fix: FilterRegistrationBean으로 서블릿 등록을 끄거나 빈으로 등록하지 않습니다.
quiz:
- q: 서블릿 컨테이너와 Spring Security 빈을 연결하는 필터는?
  options:
  - OncePerRequestFilter
  - CorsFilter
  - DispatcherServlet
  - DelegatingFilterProxy
  answer: 3
  why: 컨테이너에 등록된 DelegatingFilterProxy가 FilterChainProxy 빈에 위임합니다.
- q: 요청과 맞는 SecurityFilterChain이 여러 개면?
  options:
  - 모두 실행
  - 마지막 체인 실행
  - 첫 번째로 맞는 체인 하나만 실행
  - 오류
  answer: 2
  why: FilterChainProxy는 순서대로 비교해 첫 일치 체인만 실행합니다.
- q: 인증된 사용자가 권한 없는 URL에 접근하면?
  options:
  - '403'
  - '401'
  - '302'
  - '500'
  answer: 0
  why: AccessDeniedHandler가 403을 보냅니다.
checks:
- 'DelegatingFilterProxy: 서블릿 필터를 Spring 빈 FilterChainProxy로 연결'
- '체인 선택: securityMatcher가 맞는 첫 번째 SecurityFilterChain만 실행'
- '필터 순서: 컨텍스트 로드 → CSRF → 인증 필터 → ExceptionTranslation → Authorization'
- '폼 로그인: UsernamePassword 필터 → AuthenticationManager → UserDetailsService·PasswordEncoder'
- '401 vs 403: 미인증은 AuthenticationEntryPoint, 권한 부족은 AccessDeniedHandler'
- 'JWT 설정: STATELESS 세션, CSRF 비활성화, 토큰 필터 등록'
---

> **짧은 답변 가이드**  
> FilterChainProxy는 요청과 맞는 첫 SecurityFilterChain을 고릅니다. 체인 안에서 인증과 인가 필터가 설정된 순서로 동작합니다.

## DelegatingFilterProxy에서 SecurityFilterChain까지

서블릿 컨테이너는 Spring 빈을 모릅니다. 그래서 컨테이너에는 `DelegatingFilterProxy`라는 평범한 서블릿 필터를 등록하고, 이 필터가 요청을 Spring 빈인 `FilterChainProxy`(이름 `springSecurityFilterChain`)에 넘깁니다. `FilterChainProxy`는 등록된 여러 `SecurityFilterChain` 중 요청과 맞는 첫 번째 체인을 골라 그 안의 보안 필터들을 순서대로 실행합니다.

::lab(w:layers)

/api/report와 /workspace 요청이 각각 어떤 체인을 선택하는지 확인해 보세요.

::lab(case)

## 주요 보안 필터의 실행 순서

체인 안의 필터 순서는 Spring Security가 정해 둡니다. 앞쪽에서 보안 헤더·CSRF 같은 공통 처리를 하고, 중간의 인증 필터들이 자격 증명을 읽어 `SecurityContext`를 채웁니다. 뒤쪽의 `ExceptionTranslationFilter`가 이후 단계의 보안 예외를 잡고, 마지막 `AuthorizationFilter`가 접근 권한을 결정합니다. 직접 만든 필터는 `addFilterBefore`로 기준 필터 앞에 끼워 넣습니다.

::lab(w:order)

## UsernamePasswordAuthenticationFilter 동작

폼 로그인을 켜면 이 필터가 `POST /login` 요청을 가로챕니다. 아이디와 비밀번호로 인증 전 토큰을 만들어 `AuthenticationManager`에 넘기고, `DaoAuthenticationProvider`가 `UserDetailsService`로 사용자를 조회해 `PasswordEncoder`로 비밀번호를 비교합니다. 성공하면 인증된 토큰을 SecurityContext에 저장하고 세션에 보관한 뒤 성공 핸들러로 이동합니다.

::lab(w:form)

## ExceptionTranslationFilter — 401과 403의 분기

인가 단계에서 예외가 나면 `ExceptionTranslationFilter`가 받아 종류에 따라 처리합니다. 인증 자체가 없거나 익명이면 `AuthenticationEntryPoint`가 호출돼 401(또는 로그인 페이지로 302)을 보냅니다. 인증은 됐지만 권한이 부족하면 `AccessDeniedHandler`가 403을 보냅니다.

::lab(w:errors)

API 체인에서 인증 실패와 권한 부족을 HTTP 상태로 구분해 응답하는 구성을 확인해 보세요.

::lab(review)

### 브라우저에서는 인증이 없을 때 302가 올 수도 있을까?

로그인 페이지를 안내하는 진입점이면 리다이렉트가 가능합니다. 응답 방식은 체인 구성을 봐야 합니다.

## JWT와 세션 방식의 체인 설정 차이

세션 방식은 로그인 후 `JSESSIONID` 쿠키로 사용자를 찾으므로 CSRF 보호와 폼 로그인을 켭니다. JWT 방식은 매 요청의 `Authorization` 헤더로 인증하므로 세션을 만들지 않고(`STATELESS`), 쿠키를 쓰지 않으면 CSRF를 끄며, 직접 만든 JWT 필터나 `oauth2ResourceServer().jwt()`를 등록합니다.

::lab(w:config)

## 꼬리질문과 해설

### 특정 체인 하나를 선언하면 나머지 경로도 자동 보호될까?

어떤 체인이 실제로 각 경로를 담당하는지 확인해야 합니다. 의도한 전체 범위에 매처가 있는지 통합 테스트로 검증합니다.
