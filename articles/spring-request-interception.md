---
slug: "spring-request-interception"
title: "요청 전후 검사를 어느 위치에 둘까?"
category: "Spring"
summary: "필터는 서블릿 요청과 응답 경계에, 인터셉터는 MVC 핸들러 앞뒤에, AOP는 선택한 빈 메서드 호출에 적용할 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Filter·Interceptor·AOP","Spring"]
cover: "topic"
sources: [["Spring MVC 인터셉터","https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config/interceptors.html"]]
section: ["spring","웹 요청 처리",50]
exercise:
  title: Filter·Interceptor·AOP 실습
  input: 비교 조건
  labels:
    - 통과한 경계
    - 측정 기준
  scenarios:
    - option: HTTP에서 호출
      stages:
        - action: HTTP 진입
          why: 서블릿 필터가 먼저 요청을 받습니다.
          values:
            - Filter
            - 요청 전체
        - action: MVC 핸들러 실행
          why: 인터셉터 경유 후 서비스 프록시를 호출합니다.
          values:
            - Interceptor → AOP
            - 핸들러와 서비스
    - option: 예약 작업에서 호출
      stages:
        - action: 작업 진입
          why: HTTP 필터와 MVC 매핑이 없습니다.
          values:
            - 스케줄러
            - 작업 전체
        - action: 서비스 실행
          why: 같은 서비스 프록시 진입은 유지됩니다.
          values:
            - AOP
            - 서비스 호출
review:
  title: 요청 전체와 서비스 메서드에서 기록 범위
  requestLabel: 관측 요구 사항
  resultLabel: 적합한 실행 경계
  examples:
    - condition: 요청 ID 부여
      input: 404 경로 포함 요청 전체에 상관관계 ID가 필요
      output: 서블릿 Filter 경계
      explanation: MVC 핸들러 선택 여부보다 앞에서 ID를 붙일 수 있습니다.
    - condition: 서비스 비용 측정
      input: HTTP와 배치가 같은 프록시 메서드를 호출
      output: 서비스 AOP 경계
      explanation: 두 실행 경로에서 공통된 지점을 기록합니다.
widgets:
  flow:
    type: sequence
    title: 요청이 지나는 경계
    actors:
    - 클라이언트
    - Filter
    - DispatcherServlet·Interceptor
    - 컨트롤러
    - 서비스 프록시(AOP)
    variants:
    - label: HTTP 요청
      steps:
      - from: 0
        to: 1
        label: POST /orders
        note: 필터가 요청 ID를 만들어 MDC에 넣습니다.
      - from: 1
        to: 2
        label: chain.doFilter
        note: DispatcherServlet이 핸들러를 정하고 preHandle을 실행합니다.
      - from: 2
        to: 3
        label: handler 호출
        note: 컨트롤러 메서드가 실행됩니다.
      - from: 3
        to: 4
        label: orderService.place()
        note: 프록시가 @Timed Advice를 실행합니다.
      - from: 4
        to: 3
        label: 결과
        tone: ok
        note: Advice가 실행 시간을 기록합니다.
      - from: 2
        to: 1
        label: postHandle · afterCompletion
        note: 인터셉터 후처리.
      - from: 1
        to: 0
        label: 응답 + 요청 ID 헤더
        tone: ok
        note: 필터가 마지막으로 헤더를 붙이고 MDC를 비웁니다.
    - label: '@Scheduled 작업'
      steps:
      - from: 4
        to: 4
        label: 스케줄러 → orderService.closeExpired()
        note: HTTP 요청이 아닙니다.
      - from: 4
        to: 4
        label: AOP Advice 실행
        tone: ok
        note: 빈 메서드 호출이므로 AOP는 적용됩니다.
      - from: 1
        to: 2
        label: (Filter·Interceptor 없음)
        tone: warn
        note: 요청 경계를 지나지 않았으므로 필터와 인터셉터는 실행되지 않습니다.
  compare:
    type: matrix
    title: 세 장치 비교
    rows:
    - Filter
    - Interceptor
    - AOP
    cols:
    - 적용 범위
    - 접근 가능한 정보
    - HTTP 밖에서
    cells:
    - row: 0
      col: 0
      items:
      - 모든 서블릿 요청
      tone: info
      note: 정적 리소스와 다른 서블릿 포함.
    - row: 0
      col: 1
      items:
      - Request·Response
      tone: info
      note: 래핑해 다음 필터에 넘길 수 있습니다.
    - row: 0
      col: 2
      items:
      - 실행 안 됨
      tone: bad
      note: 서블릿 요청이 있어야 합니다.
    - row: 1
      col: 0
      items:
      - MVC 핸들러 요청
      tone: ok
      note: 경로 패턴으로 포함·제외를 지정합니다.
    - row: 1
      col: 1
      items:
      - HandlerMethod
      - ModelAndView
      tone: ok
      note: 컨트롤러 어노테이션을 읽을 수 있습니다.
    - row: 1
      col: 2
      items:
      - 실행 안 됨
      tone: bad
      note: DispatcherServlet을 거쳐야 합니다.
    - row: 2
      col: 0
      items:
      - Pointcut에 맞는 빈 메서드
      tone: warn
      note: 프록시를 거치는 외부 호출만.
    - row: 2
      col: 1
      items:
      - 메서드 인자·반환값
      tone: warn
      note: HTTP 정보는 직접 알지 못합니다.
    - row: 2
      col: 2
      items:
      - 실행됨
      tone: ok
      note: 스케줄러, 메시지 리스너에서도 적용됩니다.
  cases:
    type: choice
    title: 어디에 구현할까
    options:
    - label: 요청 ID와 MDC 로깅
      badge: Filter
      tone: info
      note: 가장 바깥에서 시작해 응답이 나갈 때까지 모든 로그에 같은 ID가 찍혀야 합니다.
    - label: CORS·인코딩
      badge: Filter
      tone: info
      note: 컨트롤러와 무관하게 모든 요청에 적용합니다.
    - label: JWT 인증
      badge: Filter (Security)
      tone: info
      note: Spring Security 필터 체인이 담당합니다.
    - label: '@LoginRequired 검사'
      badge: Interceptor
      tone: ok
      note: 핸들러 메서드의 어노테이션을 확인해야 합니다.
    - label: 트랜잭션·캐시
      badge: AOP
      tone: warn
      note: HTTP와 관계없이 서비스 메서드에 적용돼야 합니다.
    - label: 서비스 실행 시간
      badge: AOP
      tone: warn
      note: 배치나 스케줄러에서 불릴 때도 측정됩니다.
  self:
    type: sequence
    title: 내부 호출과 AOP
    actors:
    - 컨트롤러
    - 서비스 프록시
    - 서비스 원본
    - AuditService 빈
    variants:
    - label: this 호출
      steps:
      - from: 0
        to: 1
        label: place()
        note: 프록시를 거칩니다.
      - from: 1
        to: 2
        label: 위임
        note: 원본 place()가 실행됩니다.
      - from: 2
        to: 2
        label: this.audit()
        tone: bad
        note: '@Audited Advice가 실행되지 않습니다.'
    - label: 별도 빈 분리
      steps:
      - from: 0
        to: 1
        label: place()
        note: 프록시를 거칩니다.
      - from: 2
        to: 3
        label: auditService.record()
        tone: ok
        note: 다른 빈의 프록시를 통해 호출하므로 Advice가 적용됩니다.
pitfalls:
- title: 인터셉터에서 요청 본문을 읽었더니 컨트롤러에서 비어 있음
  symptom: '@RequestBody가 null이거나 400이 납니다.'
  cause: 입력 스트림은 한 번만 읽을 수 있는데 인터셉터가 먼저 소비했습니다.
  fix: 필터에서 ContentCachingRequestWrapper로 감싸 넘기거나 본문 로깅을 응답 후에 합니다.
- title: 스케줄러 작업에 요청 ID가 없음
  symptom: 배치 로그에 MDC 값이 비어 추적이 안 됩니다.
  cause: 요청 ID를 필터에서만 넣어 HTTP 밖 실행에는 적용되지 않았습니다.
  fix: 작업 시작 지점(AOP나 TaskDecorator)에서 별도로 MDC를 설정합니다.
- title: 필터에서 Spring 빈을 주입받지 못함
  symptom: 필터 안의 @Autowired 필드가 null입니다.
  cause: 필터를 web.xml이나 직접 생성으로 등록해 Spring이 관리하지 않습니다.
  fix: 필터를 @Component나 FilterRegistrationBean으로 등록합니다.
quiz:
- q: '@Scheduled 메서드가 서비스 빈을 호출할 때 실행되는 것은?'
  options:
  - AOP Advice
  - Filter
  - Interceptor
  - 셋 다
  answer: 0
  why: HTTP 요청이 아니므로 필터와 인터셉터는 실행되지 않고, 빈 메서드 호출에 붙는 AOP만 적용됩니다.
- q: 컨트롤러 메서드의 어노테이션을 보고 접근을 막으려면?
  options:
  - Filter
  - ServletContextListener
  - ViewResolver
  - Interceptor
  answer: 3
  why: 인터셉터는 HandlerMethod를 받아 어노테이션을 읽을 수 있습니다.
- q: 요청·응답 객체를 다른 래퍼로 바꿔 넘길 수 있는 것은?
  options:
  - Interceptor
  - AOP
  - HandlerAdapter
  - Filter
  answer: 3
  why: 필터는 chain.doFilter에 래핑한 객체를 넘길 수 있습니다.
checks:
- '실행 순서: Filter → DispatcherServlet → Interceptor → 컨트롤러 → AOP 프록시 → 서비스'
- 'Filter: 서블릿 수준, 모든 요청, 요청·응답 래핑 가능, 핸들러 정보 없음'
- 'Interceptor: MVC 수준, HandlerMethod로 컨트롤러 어노테이션 확인 가능'
- 'AOP: 빈 메서드 수준, HTTP 밖(스케줄러 등)에서도 적용, 자기 호출에는 미적용'
- '선택 기준: 요청 전체는 Filter, 컨트롤러별은 Interceptor, 업무 메서드는 AOP'
---

> **짧은 답변 가이드**  
> 필터는 서블릿 요청과 응답 경계에, 인터셉터는 MVC 핸들러 앞뒤에, AOP는 선택한 빈 메서드 호출에 적용할 수 있습니다.

## 세 메커니즘의 실행 흐름

HTTP 요청은 서블릿 컨테이너의 필터 체인을 먼저 지나 DispatcherServlet에 도착합니다. DispatcherServlet이 핸들러를 정한 뒤 인터셉터의 preHandle이 실행되고, 컨트롤러가 호출됩니다. 컨트롤러가 서비스 빈을 부를 때 그 빈이 프록시라면 AOP Advice가 실행됩니다. 응답은 이 순서를 거꾸로 지나 나갑니다.

세 장치는 감싸는 범위가 다릅니다. 필터는 요청 전체를, 인터셉터는 MVC 핸들러 실행을, AOP는 특정 빈의 메서드 호출을 감쌉니다.

::lab(w:flow)

같은 서비스 메서드를 HTTP 요청에서 부를 때와 예약 작업에서 부를 때, 어떤 장치가 실행되는지 비교해 보세요.

::lab(case)

## 세 메커니즘 핵심 비교

필터는 서블릿 API(`ServletRequest`)를 다루고 요청·응답 객체 자체를 바꿀 수 있지만 어떤 컨트롤러로 갈지는 모릅니다. 인터셉터는 `HandlerMethod`를 받아 컨트롤러 메서드의 어노테이션을 읽을 수 있습니다. AOP는 HTTP와 무관하게 메서드 인자와 반환값을 다루며, 스케줄러나 메시지 리스너에서 호출돼도 똑같이 적용됩니다.

::lab(w:compare)

## 사용 사례 — 무엇을 어디에 구현할까

요청 전체에 걸친 일(문자 인코딩, CORS, 인증 토큰 해석, 요청 ID 부여와 MDC 로깅)은 필터에 둡니다. 컨트롤러 단위로 달라지는 일(로그인 필요 여부, `@AdminOnly` 같은 어노테이션 검사, 공통 모델 속성)은 인터셉터가 적합합니다. HTTP와 관계없이 업무 메서드에 붙는 일(트랜잭션, 캐시, 재시도, 메서드 실행 시간)은 AOP로 구현합니다.

::lab(w:cases)

요청 전체에 ID를 부여하는 일과 서비스 메서드 비용을 측정하는 일이 각각 어떤 범위를 기록하는지 보세요.

::lab(review)

### 동일한 지표를 Filter와 AOP 양쪽에서 기록해도 될까?

측정 의미를 분리해야 동일 요청을 두 번 집계하는 오류를 피할 수 있습니다. 요청과 서비스 호출은 1:N으로 대응할 수 있습니다.

## Self-Invocation — AOP의 가장 흔한 함정

필터와 인터셉터는 요청 경계에서 동작하므로 이 문제가 없지만, AOP는 프록시를 거치는 호출에만 적용됩니다. 서비스 안에서 `this.audit()`처럼 자기 메서드를 부르면 Advice가 실행되지 않습니다. 같은 클래스 안에서 AOP가 필요한 메서드는 별도 빈으로 빼서 주입받아 호출해야 합니다.

::lab(w:self)

## 꼬리질문과 해설

### HTTP 요청이 프록시 대상 서비스에 도달하지 않으면 AOP가 실행될까?

지정한 메서드 호출이 있어야 해당 어드바이스가 실행됩니다. 애플리케이션 진입부터 요청 전체를 측정하려면 그 경계에 도구를 둡니다.
