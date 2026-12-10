---
slug: "spring-authentication-authorization"
title: "누구인지 확인한 뒤 무엇을 허용할까?"
category: "Spring"
summary: "인증은 요청 주체를 확인하고, 인가는 그 주체가 특정 자원에서 할 수 있는 일을 판단합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["Spring Security 인증·인가","Spring"]
cover: "topic"
sources: [["Spring Security 서블릿 구조","https://docs.spring.io/spring-security/reference/servlet/architecture.html"]]
section: ["spring","인증과 인가",10]
exercise:
  title: Spring Security 인증·인가 실습
  input: 비교 조건
  labels:
    - 인증 상태
    - 권한 판단
  scenarios:
    - option: 자격 증명 없음
      stages:
        - action: 요청 수신
          why: 주체를 확인할 증명이 없습니다.
          values:
            - 확인되지 않음
            - 대기
        - action: 접근 판단
          why: 인증이 필요한 API입니다.
          values:
            - 인증 필요
            - '401'
    - option: 일반 업무 권한
      stages:
        - action: 인증 단계
          why: 유효한 자격 증명과 기본 권한이 확인됩니다.
          values:
            - 인증 완료
            - 권한 검사 전
        - action: 접근 판단
          why: 보고서 권한이 없습니다.
          values:
            - 인증 유지
            - '403'
    - option: 보고서 권한
      stages:
        - action: 인증 단계
          why: 주체와 권한을 확인합니다.
          values:
            - 인증 완료
            - 권한 검사 전
        - action: 접근 판단
          why: 보고서 읽기 정책을 만족합니다.
          values:
            - 인증 유지
            - 허용
review:
  title: 다음 요청에서도 인증 정보가 살아 있을까?
  requestLabel: 요청 사이 애플리케이션 정책
  resultLabel: 다음 요청의 주체
  examples:
    - condition: 세션 저장소 사용
      input: |-
        앞선 요청 로그인 성공 
        다음 요청에 해당 세션 쿠키
      output: 저장소에서 사용자 인증 복원
      explanation: 인증 저장 정책이 있는 요청입니다.
    - condition: 토큰만 확인하는 API
      input: |-
        앞선 요청 v1은 토큰 제공 
        다음 요청에 토큰 없음
      output: 이 요청에는 인증 없음
      explanation: 이 구성은 세션으로 이전 인증을 이어받지 않습니다.
widgets:
  authnz:
    type: sequence
    title: 인증 다음에 인가
    actors:
    - 클라이언트
    - 인증 단계
    - 인가 단계
    - 컨트롤러
    variants:
    - label: 토큰 없음
      steps:
      - from: 0
        to: 1
        label: GET /admin/users
        note: Authorization 헤더가 없습니다.
      - from: 1
        to: 0
        label: '401'
        tone: bad
        note: 누구인지 모르므로 인가 단계까지 가지 않습니다.
    - label: 일반 회원
      steps:
      - from: 0
        to: 1
        label: GET /admin/users + 토큰
        note: 유효한 토큰입니다.
      - from: 1
        to: 2
        label: user7, ROLE_USER
        tone: ok
        note: 인증 성공.
      - from: 2
        to: 0
        label: '403'
        tone: bad
        note: ROLE_ADMIN이 필요해 거부합니다.
    - label: 관리자
      steps:
      - from: 0
        to: 1
        label: GET /admin/users + 토큰
        note: 관리자 토큰입니다.
      - from: 1
        to: 2
        label: admin1, ROLE_ADMIN
        tone: ok
        note: 인증 성공.
      - from: 2
        to: 3
        label: 허용
        tone: ok
        note: 권한 확인 후 컨트롤러가 호출됩니다.
  chain:
    type: choice
    title: 주요 보안 필터
    options:
    - label: SecurityContextHolderFilter
      badge: 복원
      note: 세션 등 저장소에서 SecurityContext를 꺼내 현재 스레드에 둡니다.
    - label: CsrfFilter
      badge: CSRF
      tone: warn
      note: 상태를 바꾸는 요청에 CSRF 토큰이 있는지 확인합니다. 세션·쿠키 인증에서 중요합니다.
    - label: UsernamePasswordAuthenticationFilter
      badge: 폼 로그인
      tone: info
      note: POST /login 요청에서 아이디와 비밀번호를 꺼내 인증을 시도합니다.
    - label: BearerTokenAuthenticationFilter
      badge: 토큰
      tone: info
      note: 'Authorization: Bearer 헤더의 토큰을 검증해 인증 정보를 만듭니다.'
    - label: ExceptionTranslationFilter
      badge: 예외 변환
      tone: warn
      note: 뒤에서 난 인증·인가 예외를 401(로그인 유도)이나 403으로 바꿉니다.
    - label: AuthorizationFilter
      badge: 인가
      tone: ok
      note: 마지막 관문입니다. URL 규칙에 따라 접근을 허용하거나 거부합니다.
  login:
    type: sequence
    title: 폼 로그인 처리
    actors:
    - 인증 필터
    - AuthenticationManager
    - Provider
    - UserDetailsService
    - SecurityContext
    variants:
    - label: 성공
      steps:
      - from: 0
        to: 0
        label: 1. 아이디·비밀번호 추출
        note: POST /login 요청 본문에서 꺼냅니다.
      - from: 0
        to: 1
        label: 2. 미인증 토큰 전달
        note: UsernamePasswordAuthenticationToken(authenticated=false).
      - from: 1
        to: 2
        label: 3. 지원하는 Provider 선택
        note: DaoAuthenticationProvider가 처리합니다.
      - from: 2
        to: 3
        label: 4. loadUserByUsername
        note: DB에서 사용자와 권한을 조회합니다.
      - from: 3
        to: 2
        label: 5. UserDetails
        note: 해시된 비밀번호와 ROLE 목록.
      - from: 2
        to: 2
        label: 6. PasswordEncoder.matches
        tone: ok
        note: 입력값을 해시와 비교합니다.
      - from: 2
        to: 0
        label: 7. 인증 완료 토큰
        tone: ok
        note: 권한이 채워진 Authentication.
      - from: 0
        to: 4
        label: 8. 저장 + 성공 핸들러
        tone: ok
        note: SecurityContext와 세션에 저장하고 리다이렉트합니다.
    - label: 비밀번호 틀림
      steps:
      - from: 2
        to: 2
        label: matches = false
        tone: bad
        note: BadCredentialsException.
      - from: 0
        to: 0
        label: 실패 핸들러
        tone: bad
        note: /login?error로 보냅니다. 아이디 존재 여부를 구분해 알려 주지 않습니다.
  context:
    type: choice
    title: 다음 요청에서 인증 정보 얻기
    options:
    - label: 세션 기반
      tone: info
      code: "요청 1: 로그인 → SecurityContext → HttpSession 저장\n        Set-Cookie: JSESSIONID=ab12\n요청 2: Cookie: JSESSIONID=ab12\n        → 세션에서 SecurityContext 복원"
      note: 서버가 상태를 보관합니다. 서버를 여러 대 두면 세션 공유가 필요합니다.
    - label: 토큰 기반 (stateless)
      tone: ok
      code: "요청 1: Authorization: Bearer eyJ…\n        → 검증 → SecurityContext 생성 → 요청 끝나면 폐기\n요청 2: Authorization: Bearer eyJ…\n        → 다시 검증해 새로 생성"
      note: 서버에 저장하지 않습니다. 매 요청 검증 비용이 들지만 수평 확장이 쉽습니다.
    - label: 코드에서 꺼내기
      code: 'Authentication a = SecurityContextHolder.getContext().getAuthentication();

        // 또는 컨트롤러 인자

        @GetMapping("/me") Me me(@AuthenticationPrincipal UserDetails u) { … }'
      note: ThreadLocal 기반이라 @Async 같은 다른 스레드에서는 기본적으로 비어 있습니다.
pitfalls:
- title: 로그인했는데 POST만 403
  symptom: GET은 되는데 폼 제출이나 API POST가 모두 403입니다.
  cause: CSRF 보호가 켜져 있는데 요청에 CSRF 토큰이 없습니다.
  fix: 서버 렌더링 폼은 CSRF 토큰을 포함하고, 쿠키를 쓰지 않는 토큰 기반 API만 CSRF를 끕니다.
- title: 비동기 작업에서 현재 사용자가 null
  symptom: '@Async 메서드 안에서 getAuthentication()이 null입니다.'
  cause: SecurityContext가 ThreadLocal에 있어 새 스레드로 전달되지 않았습니다.
  fix: DelegatingSecurityContextExecutor를 쓰거나 필요한 사용자 ID를 인자로 넘깁니다.
- title: 권한 규칙 순서 때문에 관리자 페이지가 열림
  symptom: /admin/** 제한을 걸었는데 일반 사용자도 접근됩니다.
  cause: 앞쪽에 anyRequest().permitAll()이나 더 넓은 규칙이 먼저 매칭됐습니다.
  fix: requestMatchers는 구체적인 규칙을 먼저, anyRequest는 마지막에 둡니다.
quiz:
- q: 토큰은 유효하지만 권한이 부족할 때 응답 코드는?
  options:
  - '400'
  - '401'
  - '403'
  - '404'
  answer: 2
  why: 인증은 성공했고 인가에 실패했으므로 403입니다.
- q: 사용자 정보를 DB에서 조회하는 역할을 하는 인터페이스는?
  options:
  - UserDetailsService
  - AuthenticationManager
  - SecurityContext
  - PasswordEncoder
  answer: 0
  why: UserDetailsService.loadUserByUsername이 사용자와 권한을 조회합니다.
- q: SecurityContextHolder의 기본 저장 전략은?
  options:
  - HttpSession
  - ThreadLocal
  - Redis
  - 쿠키
  answer: 1
  why: 기본 전략은 ThreadLocal이며, 세션 저장은 별도 리포지토리가 담당합니다.
- q: 인증·인가 예외를 401/403 응답으로 바꾸는 필터는?
  options:
  - CsrfFilter
  - UsernamePasswordAuthenticationFilter
  - ExceptionTranslationFilter
  - DispatcherServlet
  answer: 2
  why: ExceptionTranslationFilter가 뒤에서 난 보안 예외를 응답으로 변환합니다.
checks:
- '인증 vs 인가: 인증은 누구인지 확인(실패 401), 인가는 무엇을 할 수 있는지 판단(실패 403)'
- '필터 체인: 요청이 DispatcherServlet 전에 보안 필터들을 순서대로 통과'
- '인증 흐름: 필터 → AuthenticationManager → Provider → UserDetailsService → PasswordEncoder'
- 'SecurityContext: ThreadLocal에 인증 정보 보관, 세션 기반은 세션에서 복원, 토큰 기반은 매번 검증'
- 'CSRF: 쿠키·세션 인증에서 상태 변경 요청 보호, 토큰 기반 API는 보통 비활성화'
---

> **짧은 답변 가이드**  
> 인증은 요청 주체를 확인하고, 인가는 그 주체가 특정 자원에서 할 수 있는 일을 판단합니다.

## 인증 vs 인가 — 보안의 두 기둥

인증(Authentication)은 "당신은 누구인가"를 확인하는 일입니다. 아이디·비밀번호, 토큰, 소셜 로그인으로 요청한 주체를 식별합니다. 인가(Authorization)는 "그 사람이 이 일을 해도 되는가"를 판단하는 일입니다. 같은 로그인 사용자라도 일반 회원은 주문 조회만, 관리자는 전체 회원 조회까지 할 수 있습니다.

순서는 항상 인증이 먼저입니다. 누구인지 모르면 권한을 판단할 수 없기 때문입니다. HTTP 응답도 이를 반영해 인증 실패는 401, 인가 실패는 403으로 구분합니다.

::lab(w:authnz)

자격 증명이 없을 때, 일반 업무 권한일 때, 보고서 권한일 때 같은 요청이 어떻게 처리되는지 비교해 보세요.

::lab(case)

## Security Filter Chain — 요청의 관문

Spring Security는 서블릿 필터로 동작합니다. 요청이 DispatcherServlet에 닿기 전에 보안 필터 체인을 통과하며, 각 필터가 하나의 역할을 맡습니다. CSRF 검사, 로그인 처리, 토큰 해석, 세션에서 인증 정보 복원, 인증 실패 처리, 최종 권한 검사가 순서대로 이어집니다. 어느 필터에서든 요청을 막으면 컨트롤러는 호출되지 않습니다.

::lab(w:chain)

## 인증 흐름 — 로그인이 처리되는 8단계

폼 로그인을 예로 들면, 인증 필터가 아이디와 비밀번호를 꺼내 미인증 `Authentication` 토큰을 만들고 `AuthenticationManager`에 넘깁니다. 매니저는 이를 처리할 수 있는 `AuthenticationProvider`를 찾고, 프로바이더는 `UserDetailsService`로 사용자를 조회해 `PasswordEncoder`로 비밀번호를 비교합니다. 성공하면 권한 목록이 채워진 인증 완료 토큰이 돌아오고, 이를 `SecurityContext`에 저장한 뒤 성공 핸들러가 응답을 정합니다.

::lab(w:login)

## SecurityContext — 인증 정보의 저장소

인증 결과는 `SecurityContextHolder`가 관리하는 `SecurityContext`에 들어갑니다. 기본 전략은 ThreadLocal이라 같은 요청을 처리하는 스레드 어디서든 `SecurityContextHolder.getContext().getAuthentication()`으로 현재 사용자를 꺼낼 수 있습니다. 요청이 끝나면 비웁니다.

다음 요청에서 다시 로그인하지 않으려면 어딘가에 보관해야 합니다. 세션 기반이면 HttpSession에 저장했다가 다음 요청에서 복원하고, 토큰 기반(stateless)이면 저장하지 않고 매 요청의 토큰을 검증해 새로 만듭니다.

::lab(w:context)

세션 저장소를 쓸 때와 토큰만 확인하는 API에서 다음 요청의 인증 정보가 어떻게 만들어지는지 비교해 보세요.

::lab(review)

### 비동기 작업에서 현재 요청의 스레드 정보를 그대로 사용할 수 있을까?

새 실행 경계에서 필요한 인증 정보를 어떻게 전달하는지 설정과 프레임워크 계약을 확인해야 합니다.

## 꼬리질문과 해설

### 로그인에 성공했다는 이유로 보이는 메뉴를 전부 열어도 될까?

보이는 메뉴와 데이터 접근 권한은 별개입니다. 서버에서 요청마다 필요한 권한과 자원 소유권을 검사하고 UI는 이를 표현합니다.
