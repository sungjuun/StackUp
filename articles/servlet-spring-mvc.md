---
slug: "servlet-spring-mvc"
title: "서블릿 컨테이너와 Spring은 어디서 만날까?"
category: "Spring"
summary: "서블릿 컨테이너가 요청과 응답 객체를 준비하고 매핑된 서블릿을 호출합니다. Spring MVC의 DispatcherServlet은 이 서블릿 경계에서 동작합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["서블릿과 Spring MVC","Spring"]
cover: "topic"
sources: [["Jakarta Servlet 6.1","https://jakarta.ee/specifications/servlet/6.1/"],["DispatcherServlet","https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html"]]
section: ["spring","웹 요청 처리",10]
exercise:
  title: 서블릿과 Spring MVC 실습
  input: 비교 조건
  labels:
    - 컨테이너 선택
    - 응답 작성 주체
  scenarios:
    - option: 직접 서블릿
      stages:
        - action: /ping 매핑
          why: 컨테이너의 직접 매핑이 선택됩니다.
          values:
            - PingServlet
            - 대기
        - action: GET 처리
          why: 직접 서블릿의 HTTP 메서드가 응답을 작성합니다.
          values:
            - PingServlet
            - doGet
    - option: Spring MVC
      stages:
        - action: /reports 매핑
          why: 컨테이너가 프런트 컨트롤러에 넘깁니다.
          values:
            - DispatcherServlet
            - 대기
        - action: 컨트롤러 선택
          why: Spring이 해당 경로의 핸들러를 호출합니다.
          values:
            - DispatcherServlet
            - ReportController와 변환기
review:
  title: 서블릿의 공유 필드와 요청 스코프
  requestLabel: 호출 시점과 상태 보관 위치
  resultLabel: 요청 간 가시성
  examples:
    - condition: 인스턴스 필드를 공유
      input: |-
        A 요청이 필드에 A 기록 
        B가 B로 덮은 뒤 A가 읽음
      output: A가 B 값을 읽을 수 있음
      explanation: 두 요청이 동일한 인스턴스 필드에 접근하는 순서입니다.
    - condition: 요청별 지역 변수
      input: A와 B가 각각 service의 지역 변수 사용
      output: |-
        A → A 
        B → B
      explanation: 기록한 데이터가 요청별 실행 범위에 남습니다.
widgets:
  lifecycle:
    type: sequence
    title: 서블릿 인스턴스와 요청 스레드
    actors:
    - 컨테이너
    - 스레드 A
    - 스레드 B
    - 서블릿 인스턴스
    variants:
    - label: 생명주기
      steps:
      - from: 0
        to: 3
        label: new + init(config)
        note: 첫 요청 또는 시작 시(load-on-startup) 한 번.
      - from: 1
        to: 3
        label: service(req1, res1)
        note: 요청마다 호출됩니다.
      - from: 2
        to: 3
        label: service(req2, res2)
        tone: warn
        note: 같은 인스턴스를 동시에 실행합니다.
      - from: 0
        to: 3
        label: destroy()
        note: 종료 시 한 번 자원을 정리합니다.
    - label: 필드에 요청 상태 저장
      steps:
      - from: 1
        to: 3
        label: this.requestId = "A"
        note: 공유 필드에 씁니다.
      - from: 2
        to: 3
        label: this.requestId = "B"
        tone: bad
        note: A가 쓰기 전에 덮어씁니다.
      - from: 3
        to: 1
        label: 응답에 requestId=B
        tone: bad
        note: 다른 요청의 값이 섞였습니다. 지역 변수나 요청 속성을 써야 합니다.
  request:
    type: sequence
    title: 바이트에서 요청 객체까지
    actors:
    - 클라이언트
    - 커넥터(NIO)
    - 프로세서
    - 서블릿
    variants:
    - label: 요청 처리
      steps:
      - from: 0
        to: 1
        label: TCP 바이트
        note: Acceptor가 연결을 받고 Poller가 읽기 준비를 감지합니다.
      - from: 1
        to: 2
        label: 워커 스레드 배정
        note: 스레드 풀에서 스레드 하나를 꺼냅니다.
      - from: 2
        to: 2
        label: HTTP 파싱
        note: 요청 줄과 헤더를 읽어 Request·Response 객체를 채웁니다.
      - from: 2
        to: 3
        label: 필터 체인 → service()
        tone: ok
        note: 본문은 getInputStream()으로 필요할 때 읽습니다.
      - from: 3
        to: 0
        label: 응답 커밋
        tone: ok
        note: 끝나면 객체를 정리하고 스레드를 반납합니다.
  mapping:
    type: matrix
    title: 경로별 호출 경로
    rows:
    - /ping
    - /reports/42
    - /static/app.js
    cols:
    - 필터
    - 서블릿
    - Spring MVC
    cells:
    - row: 0
      col: 0
      items:
      - /* 필터 실행
      tone: info
      note: 매핑된 필터는 서블릿과 관계없이 실행됩니다.
    - row: 0
      col: 1
      items:
      - PingServlet
      tone: ok
      note: 정확히 일치하는 매핑이 우선합니다.
    - row: 0
      col: 2
      items:
      - 거치지 않음
      tone: warn
      note: 인터셉터·컨트롤러 어드바이스가 적용되지 않습니다.
    - row: 1
      col: 0
      items:
      - /* 필터 실행
      tone: info
      note: 모든 경로에 적용되는 필터입니다.
    - row: 1
      col: 1
      items:
      - DispatcherServlet
      tone: ok
      note: /reports/* 매핑에 맞습니다.
    - row: 1
      col: 2
      items:
      - 컨트롤러로 위임
      tone: ok
      note: HandlerMapping이 @GetMapping 메서드를 찾습니다.
    - row: 2
      col: 0
      items:
      - /* 필터 실행
      tone: info
      note: 정적 파일 요청에도 필터는 실행됩니다.
    - row: 2
      col: 1
      items:
      - DispatcherServlet (/)
      tone: info
      note: 기본 매핑이 받습니다.
    - row: 2
      col: 2
      items:
      - ResourceHttpRequestHandler
      tone: info
      note: 정적 리소스 핸들러가 파일을 응답합니다.
  register:
    type: choice
    title: 서블릿 등록 방법
    options:
    - label: web.xml
      code: "<servlet>\n  <servlet-name>ping</servlet-name>\n  <servlet-class>app.PingServlet</servlet-class>\n</servlet>\n<servlet-mapping>\n  <servlet-name>ping</servlet-name><url-pattern>/ping</url-pattern>\n</servlet-mapping>"
      note: 배포 서술자에 선언합니다.
    - label: '@WebServlet'
      code: '@WebServlet(urlPatterns = "/ping", loadOnStartup = 1)

        public class PingServlet extends HttpServlet { … }'
      note: Boot에서는 @ServletComponentScan이 있어야 등록됩니다.
    - label: ServletRegistrationBean
      tone: ok
      code: "@Bean\nServletRegistrationBean<PingServlet> ping() {\n  return new ServletRegistrationBean<>(new PingServlet(), \"/ping\");\n}"
      note: Spring Boot에서 권장하는 방법이며 DispatcherServlet도 이렇게 등록됩니다.
  embedded:
    type: choice
    title: 배포 방식 비교
    options:
    - label: 외부 Tomcat + WAR
      tone: info
      facts:
      - - 실행
        - Tomcat 설치 후 webapps에 WAR 배치
      - - 진입점
        - 컨테이너가 앱을 로딩
      - - 버전 관리
        - 서버와 앱 따로
      note: 서버 안에 애플리케이션이 들어갑니다.
    - label: 내장 Tomcat + JAR
      tone: ok
      code: "SpringApplication.run(App.class, args)\n  → ServletWebServerApplicationContext.refresh()\n  → TomcatServletWebServerFactory.getWebServer()\n  → DispatcherServlet·Filter 빈 등록\n  → Tomcat.start()  (:8080)"
      note: 애플리케이션 안에 서버가 들어가 java -jar 하나로 실행됩니다.
pitfalls:
- title: 동시 요청에서 다른 사용자의 값이 섞임
  symptom: 간헐적으로 응답에 다른 요청의 ID나 사용자 정보가 나옵니다.
  cause: 서블릿(또는 싱글톤 컨트롤러) 필드에 요청별 상태를 저장했습니다.
  fix: 요청별 값은 지역 변수, 요청 속성, 요청 스코프에 둡니다.
- title: 직접 등록한 서블릿 경로에 인터셉터가 적용되지 않음
  symptom: /ping에서 인증 인터셉터가 동작하지 않습니다.
  cause: 해당 경로는 DispatcherServlet을 거치지 않습니다.
  fix: 공통 처리는 필터로 옮기거나 컨트롤러로 구현합니다.
- title: '@WebServlet이 Boot에서 무시됨'
  symptom: 404가 납니다.
  cause: 내장 컨테이너는 서블릿 어노테이션을 자동으로 스캔하지 않습니다.
  fix: '@ServletComponentScan을 추가하거나 ServletRegistrationBean으로 등록합니다.'
quiz:
- q: 서블릿 인스턴스는 기본적으로 몇 개 만들어지는가?
  options:
  - 요청마다 1개
  - 스레드마다 1개
  - 서블릿 선언당 1개
  - 세션마다 1개
  answer: 2
  why: 인스턴스 하나를 여러 요청 스레드가 공유합니다.
- q: HttpServletRequest 객체를 만드는 주체는?
  options:
  - 서블릿 컨테이너(커넥터)
  - DispatcherServlet
  - 컨트롤러
  - Spring 컨텍스트
  answer: 0
  why: 컨테이너가 HTTP 메시지를 파싱해 만들어 넘깁니다.
- q: Spring Boot가 DispatcherServlet을 등록하는 방식은?
  options:
  - ServletRegistrationBean (자동 설정)
  - web.xml
  - '@WebServlet'
  - 수동 new
  answer: 0
  why: DispatcherServletAutoConfiguration이 등록 빈을 만듭니다.
checks:
- '생명주기: init 한 번, 요청마다 service(doGet·doPost), 종료 시 destroy'
- '스레드 모델: 인스턴스 하나를 여러 스레드가 공유하므로 필드에 요청 상태 저장 금지'
- '요청 객체: 컨테이너 커넥터가 HTTP를 파싱해 Request·Response 생성'
- 'Filter Chain: 서블릿 앞에서 실행, DispatcherServlet 하나가 Spring MVC 진입점'
- '등록 방법: web.xml, @WebServlet, ServletRegistrationBean(Boot)'
- '내장 톰캣: main에서 서버를 띄워 실행 가능한 JAR로 배포'
---

> **짧은 답변 가이드**  
> 서블릿 컨테이너가 요청과 응답 객체를 준비하고 매핑된 서블릿을 호출합니다. Spring MVC의 DispatcherServlet은 이 서블릿 경계에서 동작합니다.

## Servlet 생명주기 — init, service, destroy

서블릿 컨테이너(Tomcat)는 서블릿 클래스의 인스턴스를 하나만 만들고 `init()`을 한 번 호출합니다. 이후 요청이 올 때마다 스레드 풀의 스레드가 같은 인스턴스의 `service()`를 호출하며, `HttpServlet`은 이를 HTTP 메서드에 따라 `doGet`, `doPost` 등으로 나눕니다. 애플리케이션이 내려갈 때 `destroy()`가 한 번 호출됩니다. 인스턴스 하나를 여러 스레드가 동시에 쓰므로 필드에 요청별 상태를 저장하면 안 됩니다.

::lab(w:lifecycle)

공유 필드에 요청 ID를 저장할 때와 지역 변수로 다룰 때 동시 요청 결과를 비교해 보세요.

::lab(review)

### 등록 방법을 바꾸면 service가 호출되는 방식도 달라질까?

web.xml, 애너테이션 또는 프로그램 등록은 매핑과 설정을 기술하는 통로입니다. 컨테이너가 매칭된 서블릿에 요청을 위임하는 역할은 이어집니다.

## 요청 객체는 누가 만드는가

소켓에서 바이트가 도착하면 Tomcat의 커넥터가 HTTP 메시지를 파싱해 `HttpServletRequest`와 `HttpServletResponse` 객체를 만듭니다. 요청 줄, 헤더, 쿼리 파라미터가 채워지고 본문은 스트림으로 남습니다. 이 두 객체는 요청 하나 동안만 쓰이고 끝나면 재사용을 위해 정리됩니다.

::lab(w:request)

## Filter Chain과 서블릿 매핑

컨테이너는 URL 패턴으로 호출할 서블릿을 고르고, 그 앞에 매핑된 필터들을 체인으로 묶어 순서대로 실행합니다. Spring MVC 애플리케이션에서는 보통 `DispatcherServlet` 하나가 `/`에 매핑돼 모든 요청을 받고, 내부에서 컨트롤러로 다시 분배합니다. 다른 서블릿을 더 등록하면 그 경로는 Spring MVC를 거치지 않습니다.

::lab(w:mapping)

/ping 직접 서블릿과 /reports를 맡은 DispatcherServlet이 함께 있을 때 호출 경로를 비교해 보세요.

::lab(case)

## 서블릿 등록 세 가지 방법

과거에는 `web.xml`에 서블릿과 매핑을 적었습니다. Servlet 3.0부터는 `@WebServlet` 어노테이션이나 `ServletContainerInitializer`(Spring의 `WebApplicationInitializer`)로 코드에서 등록할 수 있습니다. Spring Boot는 `ServletRegistrationBean`과 자동 설정으로 `DispatcherServlet`을 등록합니다. 방법은 달라도 컨테이너가 매핑된 서블릿을 호출하는 방식은 같습니다.

::lab(w:register)

## 내장 톰캣 — 서버 안의 앱에서 앱 안의 서버로

전통적인 방식은 Tomcat을 따로 설치하고 WAR 파일을 배포했습니다. Spring Boot는 Tomcat을 라이브러리로 포함해 `main()`에서 서버를 직접 띄웁니다. `SpringApplication.run()`이 애플리케이션 컨텍스트를 만들면서 `TomcatServletWebServerFactory`로 Tomcat을 생성하고, `DispatcherServlet`과 필터 빈을 등록한 뒤 포트를 엽니다. 실행 가능한 JAR 하나로 배포할 수 있게 된 이유입니다.

::lab(w:embedded)

## 꼬리질문과 해설

### 서블릿 필드에 현재 요청 객체를 저장해도 될까?

컨테이너가 같은 서블릿 인스턴스로 여러 요청을 동시에 처리할 수 있습니다. 요청별 값은 지역 변수나 요청 스코프에 두고, 공유 가변 상태는 스레드 안전성을 고려합니다.
