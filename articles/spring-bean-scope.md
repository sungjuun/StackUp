---
slug: "spring-bean-scope"
title: "요청 두 개가 같은 빈 인스턴스를 받을까?"
category: "Spring"
summary: "싱글턴은 컨테이너의 같은 빈 정의에서 인스턴스를 공유합니다. prototype은 요청할 때마다, request 스코프는 HTTP 요청마다 인스턴스를 구분합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring 빈 스코프","Spring"]
cover: "topic"
sources: [["Spring 빈 스코프","https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html"]]
section: ["spring","컨테이너와 빈",60]
exercise:
  title: Spring 빈 스코프 실습
  input: 비교 조건
  labels:
    - 요청 A의 조회 두 번
    - 요청 B의 조회
  scenarios:
    - option: 싱글턴
      stages:
        - action: A 조회
          why: 한 빈 정의의 인스턴스를 공유합니다.
          values:
            - 'S1, S1'
            - 아직 없음
        - action: B 조회
          why: 요청이 바뀌어도 같은 컨테이너 인스턴스입니다.
          values:
            - 'S1, S1'
            - S1
    - option: request
      stages:
        - action: A 조회
          why: 같은 요청에서 요청 전용 객체를 공유합니다.
          values:
            - 'R1, R1'
            - 아직 없음
        - action: B 조회
          why: 새 HTTP 요청에서 새 인스턴스를 얻습니다.
          values:
            - 'R1, R1'
            - R2
    - option: prototype
      stages:
        - action: A 조회
          why: 컨테이너에서 직접 조회할 때마다 생성합니다.
          values:
            - 'P1, P2'
            - 아직 없음
        - action: B 조회
          why: 새 조회도 독립적인 인스턴스입니다.
          values:
            - 'P1, P2'
            - P3
review:
  title: '같은 사용자, 서로 다른 HTTP 요청'
  requestLabel: 빈 스코프와 요청 시점
  resultLabel: 인스턴스 관측
  examples:
    - condition: request
      input: |-
        세션 S, 요청 R1과 R2 
        각각 상태 객체 조회
      output: |-
        R1 → 객체 A 
        R2 → 객체 B
      explanation: 같은 세션이어도 요청 경계는 다릅니다.
    - condition: session
      input: |-
        세션 S, 요청 R1과 R2 
        같은 상태 빈 조회
      output: |-
        R1 → 객체 A 
        R2 → 객체 A
      explanation: 해당 세션이 유효한 동안 같은 범위를 사용합니다.
widgets:
  kinds:
    type: matrix
    title: 스코프 종류
    rows:
    - singleton
    - prototype
    - request
    - session
    - application
    cols:
    - 인스턴스 수
    - 소멸 관리
    cells:
    - row: 0
      col: 0
      items:
      - 컨테이너당 1
      tone: ok
      note: 기본값입니다.
    - row: 0
      col: 1
      items:
      - 컨테이너 종료 시
      tone: ok
      note: '@PreDestroy가 호출됩니다.'
    - row: 1
      col: 0
      items:
      - 요청마다 1
      tone: info
      note: getBean/주입마다 새로 만듭니다.
    - row: 1
      col: 1
      items:
      - 관리 안 함
      tone: warn
      note: 받은 쪽이 정리해야 합니다.
    - row: 2
      col: 0
      items:
      - HTTP 요청당 1
      tone: info
      note: 요청 처리 중 같은 인스턴스를 공유합니다.
    - row: 2
      col: 1
      items:
      - 요청 종료 시
      tone: ok
      note: 응답 후 소멸 콜백.
    - row: 3
      col: 0
      items:
      - HTTP 세션당 1
      tone: info
      note: 장바구니 같은 사용자별 상태.
    - row: 3
      col: 1
      items:
      - 세션 만료 시
      tone: ok
      note: 세션이 끝나면 정리됩니다.
    - row: 4
      col: 0
      items:
      - ServletContext당 1
      note: 웹 앱 전체 공유. 싱글턴과 거의 같습니다.
    - row: 4
      col: 1
      items:
      - 앱 종료 시
      tone: ok
      note: 웹 앱 종료 시.
  sp:
    type: choice
    title: 두 번 꺼내 보기
    options:
    - label: singleton
      tone: ok
      code: 'a = ctx.getBean(Counter.class);

        b = ctx.getBean(Counter.class);

        a == b   // true'
      note: 같은 객체입니다. 상태를 두면 모두가 공유합니다.
    - label: prototype
      tone: info
      code: '@Scope("prototype") class Counter {}

        a == b   // false

        ctx.close() → Counter의 @PreDestroy 호출 안 됨'
      note: 매번 새 객체이고, 컨테이너는 만든 뒤 잊어버립니다.
  rs:
    type: sequence
    title: request 스코프 빈 찾기
    actors:
    - 요청 스레드
    - RequestContextHolder
    - 컨테이너
    - LoginInfo 빈
    variants:
    - label: HTTP 요청 안
      steps:
      - from: 0
        to: 1
        label: '요청 시작: 속성 바인딩'
        note: DispatcherServlet이 현재 요청을 ThreadLocal에 묶습니다.
      - from: 0
        to: 2
        label: loginInfo 사용
        note: 빈을 찾습니다.
      - from: 2
        to: 1
        label: 현재 요청의 속성 조회
        note: request 속성에 이미 있으면 그것을, 없으면 새로 만들어 저장합니다.
      - from: 2
        to: 3
        label: 이 요청 전용 인스턴스
        tone: ok
        note: 같은 요청의 다른 빈도 이 인스턴스를 봅니다.
      - from: 0
        to: 1
        label: '요청 종료: 정리'
        tone: ok
        note: 인스턴스를 소멸시키고 ThreadLocal을 비웁니다.
    - label: '@Async 스레드'
      steps:
      - from: 0
        to: 2
        label: loginInfo 사용
        note: 요청과 무관한 스레드입니다.
      - from: 2
        to: 1
        label: 현재 요청 조회
        note: ThreadLocal이 비어 있습니다.
      - from: 2
        to: 0
        label: IllegalStateException
        tone: bad
        note: No thread-bound request found.
  fix:
    type: choice
    title: 싱글턴에서 짧은 스코프 빈 쓰기
    options:
    - label: 문제
      tone: bad
      code: "@Service class ReportService {        // singleton\n  private final Builder b;           // prototype\n  ReportService(Builder b) { this.b = b; }\n  Report make() { return b.reset().build(); }  // 항상 같은 Builder\n}"
      note: 동시 요청이 같은 Builder를 공유해 결과가 섞입니다.
    - label: ObjectProvider
      tone: ok
      code: 'ReportService(ObjectProvider<Builder> p) { this.p = p; }

        Report make() { return p.getObject().build(); }  // 매번 새 Builder'
      note: 필요할 때마다 컨테이너에서 꺼냅니다. 가장 많이 씁니다.
    - label: '@Lookup'
      tone: info
      code: '@Lookup protected abstract Builder newBuilder();'
      note: 컨테이너가 메서드를 오버라이드해 getBean 결과를 돌려주게 합니다.
    - label: 스코프 프록시
      tone: ok
      code: '@Component

        @Scope(value = "request", proxyMode = ScopedProxyMode.TARGET_CLASS)

        class LoginInfo { … }

        // 싱글턴에는 프록시가 주입되고, 호출 시 현재 요청의 인스턴스로 위임'
      note: 웹 스코프 빈을 싱글턴에 주입할 때 표준적인 방법입니다.
pitfalls:
- title: 싱글턴에 주입한 prototype이 계속 같은 객체
  symptom: 매번 새 객체를 기대했는데 상태가 누적됩니다.
  cause: 주입은 싱글턴 생성 시 한 번만 일어납니다.
  fix: ObjectProvider나 @Lookup으로 사용할 때마다 꺼냅니다.
- title: 시작 시 "Scope 'request' is not active"
  symptom: 애플리케이션이 시작하다가 실패합니다.
  cause: 싱글턴 생성 중 request 스코프 빈을 주입하려 했지만 요청이 없습니다.
  fix: request 스코프 빈에 proxyMode = TARGET_CLASS를 지정합니다.
- title: prototype 빈의 자원이 해제되지 않음
  symptom: 파일 핸들이나 커넥션이 쌓입니다.
  cause: 컨테이너가 prototype의 @PreDestroy를 호출하지 않습니다.
  fix: 사용한 쪽에서 직접 close하거나 try-with-resources를 씁니다.
checks:
- '스코프 종류: singleton(기본), prototype, request, session, application'
- 'singleton vs prototype: 하나를 공유하고 소멸까지 관리 vs 매번 생성하고 소멸은 관리 안 함'
- 'request·session: RequestContextHolder(ThreadLocal)로 현재 요청·세션에 묶인 인스턴스 제공'
- '주입 함정: 싱글턴에 짧은 스코프 빈을 주입하면 한 번만 주입됨'
- '해결: ObjectProvider, Provider, @Lookup, 스코프 프록시(proxyMode)'
---

> **짧은 답변 가이드**  
> 싱글턴은 컨테이너의 같은 빈 정의에서 인스턴스를 공유합니다. prototype은 요청할 때마다, request 스코프는 HTTP 요청마다 인스턴스를 구분합니다.

## Bean Scope의 개념과 5가지 종류

스코프는 빈 인스턴스가 언제 만들어지고 누구와 공유되는지를 정합니다. 기본인 singleton은 컨테이너당 하나, prototype은 요청할 때마다 새 인스턴스입니다. 웹 환경에서는 request(HTTP 요청마다), session(HTTP 세션마다), application(ServletContext당 하나)과 WebSocket 세션 스코프가 추가됩니다.

::lab(w:kinds)

## Singleton vs Prototype — 같은 인스턴스 vs 매번 새로운 인스턴스

싱글턴은 컨테이너가 시작할 때 만들어 캐시해 두고, 주입받는 모든 곳에 같은 객체를 줍니다. 생명주기 전체를 컨테이너가 관리합니다. prototype은 `getBean()`이나 주입이 일어날 때마다 새로 만들어 넘기고 그 뒤로는 관여하지 않으므로 `@PreDestroy`가 호출되지 않습니다.

::lab(w:sp)

싱글턴, request, prototype 스코프에서 요청 A와 요청 B가 받는 인스턴스를 비교해 보세요.

::lab(case)

## Request/Session Scope와 ThreadLocal 기반 동작

request 스코프 빈은 HTTP 요청이 들어올 때 만들어지고 응답이 끝나면 버려집니다. 컨테이너는 현재 요청 정보를 `RequestContextHolder`의 ThreadLocal에 두고, 그 스레드에서 빈을 찾을 때 이 요청에 묶인 인스턴스를 꺼내 줍니다. session 스코프는 같은 방식으로 HttpSession 속성에 저장해 같은 사용자의 여러 요청이 공유합니다.

그래서 요청 스레드 바깥(스케줄러, `@Async` 스레드)에서 request 스코프 빈을 쓰면 현재 요청이 없어 예외가 납니다.

::lab(w:rs)

같은 사용자의 서로 다른 HTTP 요청에서 request 스코프와 session 스코프 빈이 어떻게 달라지는지 보세요.

::lab(review)

### 싱글턴 생성자에서 prototype을 한 번 받으면 매번 새 객체일까?

일반 직접 주입은 한 번 해결됩니다. 호출할 때 가져와야 한다면 ObjectProvider 등을 사용합니다.

## Singleton에 Prototype 주입 시 문제와 4가지 해결 방법

싱글턴 빈에 prototype 빈을 생성자로 주입하면, 주입은 싱글턴이 만들어질 때 한 번만 일어납니다. 이후 싱글턴의 메서드를 몇 번 불러도 처음 받은 prototype 객체 하나를 계속 씁니다. 같은 일이 싱글턴에 request 스코프 빈을 주입할 때도 생깁니다(이때는 시작 시 요청이 없어 아예 실패합니다).

해결책은 "필요할 때마다 컨테이너에서 꺼내 오는" 것입니다. `ObjectProvider<T>.getObject()`, JSR-330 `Provider<T>`, `@Lookup` 메서드, 그리고 스코프 프록시(`proxyMode = TARGET_CLASS`)가 있습니다. 웹 스코프에는 스코프 프록시가 가장 흔하게 쓰입니다.

::lab(w:fix)

## 꼬리질문과 해설

### prototype을 싱글턴 생성자에 넣으면 메서드 호출마다 새 객체일까?

직접 주입은 보통 싱글턴을 만들 때 한 번 해결됩니다. 매번 새 인스턴스가 필요하면 호출 시점에 공급자나 조회 메커니즘을 사용합니다.
