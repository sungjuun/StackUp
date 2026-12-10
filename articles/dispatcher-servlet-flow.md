---
slug: "dispatcher-servlet-flow"
title: "HTTP 요청은 어떻게 컨트롤러 메서드로 연결될까?"
category: "Spring"
summary: "DispatcherServlet은 매핑으로 핸들러를 찾고 어댑터로 실행합니다. 결과에는 뷰 렌더링이나 응답 본문 변환 전략이 사용됩니다."
minutes: 16
date: "2026-12-09"
published: true
tags: ["DispatcherServlet 요청 흐름","Spring"]
cover: "topic"
sources: [["Spring MVC 요청 처리","https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html"]]
section: ["spring","웹 요청 처리",20]
exercise:
  title: DispatcherServlet 요청 흐름 실습
  input: 비교 조건
  labels:
    - 매핑 결과
    - 어댑터·응답
  scenarios:
    - option: 등록된 경로
      stages:
        - action: 매핑 찾기
          why: HTTP 메서드와 경로가 등록된 메서드에 맞습니다.
          values:
            - ReportController.list
            - 호출 대기
        - action: 핸들러 어댑터 실행
          why: 매개변수를 해석해 컨트롤러를 호출합니다.
          values:
            - 매핑 유지
            - 정상 응답
    - option: 등록되지 않은 경로
      stages:
        - action: 매핑 찾기
          why: 등록된 핸들러나 리소스 매핑이 없습니다.
          values:
            - 없음
            - 호출 대기
        - action: 오류 응답 처리
          why: 실행할 컨트롤러가 없어 이 모델에서는 404가 반환됩니다.
          values:
            - 없음
            - '404'
review:
  title: 핸들러가 정상 반환하거나 예외를 던질 때
  requestLabel: MVC 실행 결과
  resultLabel: 인터셉터에서 볼 호출
  examples:
    - condition: 동기 MVC 뷰 성공
      input: |-
        preHandle=true 
        핸들러 정상 
        뷰 렌더링
      output: preHandle → handler → postHandle → render → afterCompletion
      explanation: 정상 반환 뒤 postHandle이 동작한 예입니다.
    - condition: 동기 핸들러 오류
      input: |-
        preHandle=true 
        핸들러에서 예외
      output: preHandle → handler 오류 → 오류 처리 → afterCompletion
      explanation: 정상 호출에 의존한 postHandle 단계와 종료 정리를 구분합니다.
widgets:
  front:
    type: choice
    title: 서블릿 구조 비교
    options:
    - label: URL마다 서블릿
      tone: bad
      code: '/orders   → OrderServlet

        /members  → MemberServlet

        /payments → PaymentServlet

        각 서블릿마다 인코딩, 예외 처리, JSON 변환 반복'
      note: 공통 처리가 흩어지고 서블릿 등록도 많아집니다.
    - label: 프런트 컨트롤러
      tone: ok
      code: "/*  → DispatcherServlet\n       ├─ HandlerMapping → OrderController.list()\n       ├─ HandlerAdapter\n       ├─ ViewResolver / MessageConverter\n       └─ HandlerExceptionResolver"
      note: 진입점 하나가 공통 처리를 맡고 컨트롤러는 업무 로직에 집중합니다.
  nine:
    type: sequence
    title: GET /orders/7 처리
    actors:
    - 클라이언트
    - DispatcherServlet
    - HandlerMapping
    - HandlerAdapter
    - 컨트롤러
    variants:
    - label: '@RestController'
      steps:
      - from: 0
        to: 1
        label: 1. 요청 수신
        note: 필터 체인을 통과해 도착합니다.
      - from: 1
        to: 2
        label: 2. getHandler()
        note: URL·메서드로 OrderController.get(id)를 찾습니다.
      - from: 2
        to: 1
        label: 3. HandlerExecutionChain
        note: 핸들러 + 인터셉터 목록.
      - from: 1
        to: 3
        label: 4. 어댑터 선택
        note: RequestMappingHandlerAdapter.
      - from: 1
        to: 1
        label: 5. preHandle
        note: 인터셉터 전처리.
      - from: 3
        to: 4
        label: 6. 인자 해석 + 호출
        note: '@PathVariable 7을 long으로 변환해 넘깁니다.'
      - from: 4
        to: 3
        label: 7. OrderDto 반환
        note: 컨트롤러가 객체를 돌려줍니다.
      - from: 3
        to: 1
        label: 8. 메시지 컨버터로 JSON 작성
        tone: ok
        note: '@ResponseBody라 뷰 없이 본문을 씁니다.'
      - from: 1
        to: 0
        label: 9. postHandle·afterCompletion → 200
        tone: ok
        note: 후처리 후 응답이 나갑니다.
    - label: 매핑 없음
      steps:
      - from: 0
        to: 1
        label: GET /unknown
        note: 등록되지 않은 경로입니다.
      - from: 1
        to: 2
        label: getHandler()
        note: 매칭되는 핸들러가 없습니다.
      - from: 1
        to: 0
        label: '404'
        tone: bad
        note: 정적 리소스 핸들러도 못 찾으면 NoResourceFoundException → 404.
  ma:
    type: matrix
    title: 핸들러 형태와 어댑터
    rows:
    - '@RequestMapping 메서드'
    - Controller 인터페이스
    - HttpRequestHandler
    - RouterFunction
    cols:
    - 찾는 쪽 (Mapping)
    - 호출하는 쪽 (Adapter)
    cells:
    - row: 0
      col: 0
      items:
      - RequestMappingHandlerMapping
      tone: ok
      note: 어노테이션 정보를 읽어 URL과 메서드를 연결합니다.
    - row: 0
      col: 1
      items:
      - RequestMappingHandlerAdapter
      tone: ok
      note: 인자 해석과 반환값 처리를 담당합니다. 가장 많이 쓰입니다.
    - row: 1
      col: 0
      items:
      - BeanNameUrlHandlerMapping
      note: 빈 이름이 URL인 오래된 방식입니다.
    - row: 1
      col: 1
      items:
      - SimpleControllerHandlerAdapter
      note: handleRequest(req, res)를 호출합니다.
    - row: 2
      col: 0
      items:
      - SimpleUrlHandlerMapping
      note: 정적 리소스 처리에 쓰입니다.
    - row: 2
      col: 1
      items:
      - HttpRequestHandlerAdapter
      note: handleRequest(req, res), 반환값 없음.
    - row: 3
      col: 0
      items:
      - RouterFunctionMapping
      tone: info
      note: 함수형 라우팅 정의를 사용합니다.
    - row: 3
      col: 1
      items:
      - HandlerFunctionAdapter
      tone: info
      note: HandlerFunction을 호출합니다.
  interceptor:
    type: sequence
    title: 인터셉터 두 개 (A, B)
    actors:
    - DispatcherServlet
    - 인터셉터 A
    - 인터셉터 B
    - 핸들러
    variants:
    - label: 정상
      steps:
      - from: 0
        to: 1
        label: A.preHandle → true
        note: 등록 순서대로 실행합니다.
      - from: 0
        to: 2
        label: B.preHandle → true
        note: 모두 true여야 진행합니다.
      - from: 0
        to: 3
        label: handle()
        tone: ok
        note: 컨트롤러 실행.
      - from: 0
        to: 2
        label: B.postHandle
        note: 역순으로 실행합니다. 뷰 렌더링 전입니다.
      - from: 0
        to: 1
        label: A.postHandle
        note: 역순.
      - from: 0
        to: 2
        label: B → A afterCompletion
        tone: ok
        note: 렌더링 후 역순으로 정리합니다.
    - label: preHandle false
      steps:
      - from: 0
        to: 1
        label: A.preHandle → true
        note: 통과.
      - from: 0
        to: 2
        label: B.preHandle → false
        tone: bad
        note: 로그인 안 됨. B가 직접 401을 쓰고 false를 반환합니다.
      - from: 0
        to: 1
        label: A.afterCompletion만
        tone: warn
        note: 핸들러와 postHandle은 건너뛰고, preHandle이 true였던 A만 정리합니다.
    - label: 핸들러 예외
      steps:
      - from: 0
        to: 3
        label: handle()
        tone: bad
        note: 예외가 납니다.
      - from: 0
        to: 0
        label: postHandle 건너뜀
        tone: warn
        note: 예외 시 postHandle은 호출되지 않습니다.
      - from: 0
        to: 1
        label: afterCompletion(ex)
        note: 예외 객체를 인자로 받아 정리합니다.
  fi:
    type: matrix
    title: Filter vs Interceptor
    rows:
    - Filter
    - Interceptor
    cols:
    - 관리 주체
    - 실행 위치
    - 핸들러 정보
    - 주 용도
    cells:
    - row: 0
      col: 0
      items:
      - 서블릿 컨테이너
      note: Spring 빈으로 등록할 수도 있지만 실행은 컨테이너가 합니다.
    - row: 0
      col: 1
      items:
      - DispatcherServlet 앞
      tone: info
      note: 모든 요청에 적용됩니다.
    - row: 0
      col: 2
      items:
      - 모름
      tone: warn
      note: 어떤 컨트롤러로 갈지 아직 정해지지 않았습니다.
    - row: 0
      col: 3
      items:
      - 인코딩
      - 보안
      - 로깅
      tone: info
      note: 요청·응답 래핑이 필요한 일.
    - row: 1
      col: 0
      items:
      - Spring MVC
      note: WebMvcConfigurer.addInterceptors로 등록합니다.
    - row: 1
      col: 1
      items:
      - 핸들러 전후
      tone: ok
      note: DispatcherServlet 안입니다.
    - row: 1
      col: 2
      items:
      - HandlerMethod
      tone: ok
      note: 메서드 어노테이션을 읽을 수 있습니다.
    - row: 1
      col: 3
      items:
      - 로그인 확인
      - 권한 어노테이션
      tone: ok
      note: 핸들러별 처리가 필요한 일.
  branch:
    type: choice
    title: 반환값에 따른 응답 경로
    options:
    - label: 뷰 이름
      tone: info
      code: '@Controller

        @GetMapping("/orders")

        String list(Model m) { m.addAttribute("orders", …); return "orders/list"; }

        → ViewResolver → templates/orders/list.html → HTML'
      note: 모델 데이터를 템플릿에 채워 HTML을 만듭니다.
    - label: '@ResponseBody'
      tone: ok
      code: '@RestController

        @GetMapping("/api/orders")

        List<OrderDto> list() { … }

        → MappingJackson2HttpMessageConverter → JSON'
      note: 뷰 단계 없이 객체를 직렬화합니다.
    - label: ResponseEntity
      tone: ok
      code: "ResponseEntity<OrderDto> get() {\n  return ResponseEntity.status(201).header(\"Location\", \"/orders/8\").body(dto);\n}"
      note: 상태 코드와 헤더까지 직접 지정합니다.
    - label: Accept 불일치
      tone: bad
      code: 'Accept: application/xml

        (XML 컨버터 없음) → 406 Not Acceptable'
      note: 요청한 형식을 쓸 컨버터가 없습니다.
pitfalls:
- title: 인터셉터가 정적 리소스에도 적용돼 로그인 페이지 CSS가 막힘
  symptom: 로그인 화면의 CSS와 JS가 로드되지 않습니다.
  cause: 인터셉터 경로 패턴을 /**로 잡아 정적 리소스 핸들러에도 적용됐습니다.
  fix: excludePathPatterns("/css/**", "/js/**", "/login")으로 제외합니다.
- title: '@Controller에서 객체를 반환했더니 템플릿을 찾음'
  symptom: TemplateInputException이나 404가 납니다.
  cause: '@ResponseBody가 없어 반환값을 뷰 이름으로 해석했습니다.'
  fix: '@RestController를 쓰거나 메서드에 @ResponseBody를 붙입니다.'
- title: 필터에서 난 예외가 공통 예외 처리에 잡히지 않음
  symptom: '@ControllerAdvice 형식이 아닌 기본 오류 응답이 나갑니다.'
  cause: 필터는 DispatcherServlet 밖이라 HandlerExceptionResolver를 거치지 않습니다.
  fix: 필터 안에서 직접 응답을 쓰거나, 검사를 인터셉터로 옮깁니다.
quiz:
- q: 요청 URL에 맞는 컨트롤러 메서드를 찾는 컴포넌트는?
  options:
  - HandlerAdapter
  - ViewResolver
  - HttpMessageConverter
  - HandlerMapping
  answer: 3
  why: HandlerMapping이 요청에 맞는 핸들러와 인터셉터 체인을 찾습니다.
- q: preHandle이 false를 반환하면?
  options:
  - 핸들러가 그래도 실행된다
  - 요청 처리가 멈추고 핸들러가 호출되지 않는다
  - postHandle만 실행된다
  - 필터가 다시 실행된다
  answer: 1
  why: false면 이후 인터셉터와 핸들러를 실행하지 않습니다.
- q: 핸들러에서 예외가 났을 때 호출되지 않는 것은?
  options:
  - afterCompletion
  - HandlerExceptionResolver
  - preHandle (이미 실행됨)
  - postHandle
  answer: 3
  why: postHandle은 핸들러가 정상 반환한 경우에만 호출됩니다.
- q: '@ResponseBody 반환값을 JSON으로 바꾸는 것은?'
  options:
  - HttpMessageConverter
  - ViewResolver
  - HandlerMapping
  - Filter
  answer: 0
  why: Jackson 기반 메시지 컨버터가 객체를 JSON으로 직렬화합니다.
checks:
- '프런트 컨트롤러: DispatcherServlet 하나가 모든 요청을 받아 전략 객체들에 위임'
- '처리 흐름: HandlerMapping → HandlerAdapter → preHandle → 핸들러 → 응답 처리 → postHandle → afterCompletion'
- 'Mapping vs Adapter: 누가 처리할지 찾기 vs 다양한 핸들러 형태를 같은 방식으로 호출'
- '인터셉터: pre는 순서대로, post·after는 역순, 예외 시 postHandle 생략'
- 'Filter vs Interceptor: 서블릿 앞단·핸들러 모름 vs MVC 안·핸들러 정보 사용'
- '응답 분기: 뷰 이름은 ViewResolver, @ResponseBody는 HttpMessageConverter'
---

> **짧은 답변 가이드**  
> DispatcherServlet은 매핑으로 핸들러를 찾고 어댑터로 실행합니다. 결과에는 뷰 렌더링이나 응답 본문 변환 전략이 사용됩니다.

## DispatcherServlet — 모든 요청의 단일 진입점

Spring MVC에서는 서블릿을 URL마다 따로 만들지 않습니다. `DispatcherServlet` 하나가 `/` 경로의 모든 요청을 받고, 어떤 컨트롤러 메서드가 처리할지 찾아 위임합니다. 이런 구조를 프런트 컨트롤러 패턴이라 합니다. 공통 처리(인코딩, 예외 변환, 응답 변환)를 한곳에 두고, 개발자는 컨트롤러 메서드만 작성합니다.

DispatcherServlet은 일을 직접 하지 않고 전략 객체들에 나눠 맡깁니다. 핸들러 찾기, 실행, 뷰 결정, 예외 처리가 모두 교체 가능한 인터페이스입니다.

::lab(w:front)

## 요청 처리 전체 흐름 — 9단계

요청이 오면 DispatcherServlet은 HandlerMapping으로 핸들러와 인터셉터 목록(HandlerExecutionChain)을 얻고, 그 핸들러를 실행할 수 있는 HandlerAdapter를 고릅니다. 인터셉터의 preHandle을 실행한 뒤 어댑터가 인자를 해석해 컨트롤러 메서드를 호출합니다. 반환값이 뷰 이름이면 ViewResolver로 뷰를 찾아 렌더링하고, `@ResponseBody`면 메시지 컨버터가 본문을 씁니다. 마지막으로 postHandle과 afterCompletion이 실행됩니다.

::lab(w:nine)

등록된 경로와 등록되지 않은 경로로 요청했을 때 매핑 결과와 어댑터·응답이 어떻게 달라지는지 비교해 보세요.

::lab(case)

## HandlerMapping vs HandlerAdapter — 역할 분리의 이유

HandlerMapping은 "누가 처리할까"를, HandlerAdapter는 "어떻게 호출할까"를 맡습니다. 핸들러의 형태는 다양합니다. `@RequestMapping` 메서드, `Controller` 인터페이스 구현, `HttpRequestHandler`, 함수형 `RouterFunction`까지 호출 방법이 모두 다릅니다. 어댑터가 이 차이를 감춰 주므로 DispatcherServlet은 "adapter.handle()"만 부르면 됩니다. 새로운 핸들러 형태를 추가할 때 DispatcherServlet을 고칠 필요가 없습니다.

::lab(w:ma)

## 인터셉터 체인 — preHandle, postHandle, afterCompletion

`HandlerInterceptor`는 핸들러가 정해진 뒤 실행되므로 어떤 컨트롤러 메서드가 호출될지 알 수 있습니다. preHandle은 핸들러 실행 전에 불리며 false를 반환하면 요청이 거기서 멈춥니다. postHandle은 핸들러가 정상 반환한 뒤 뷰 렌더링 전에, afterCompletion은 렌더링까지 끝난 뒤 예외 여부와 상관없이 불립니다. 여러 인터셉터가 있으면 pre는 등록 순서대로, post와 after는 역순으로 실행됩니다.

::lab(w:interceptor)

핸들러가 정상 반환할 때와 예외를 던질 때 어떤 단계가 실행되고 어떤 단계가 건너뛰어지는지 확인해 보세요.

::lab(review)

### 출력 스트림에 응답을 쓴 뒤 postHandle에서 본문을 바꿔도 될까?

응답이 이미 커밋된 경로라면 헤더나 본문을 바꾸기 어렵습니다. 응답 변경이 필요하면 적절한 변환 경계를 사용합니다.

## Filter vs Interceptor — 무엇이 다른가

필터는 서블릿 컨테이너가 관리하며 DispatcherServlet 바깥에서 모든 요청에 적용됩니다. 요청·응답 객체를 다른 것으로 바꿔 넘길 수 있어 인코딩, 압축, 보안(Spring Security)에 씁니다. 인터셉터는 Spring MVC 안에서 핸들러를 알고 동작하므로 로그인 확인, 핸들러별 권한 어노테이션 검사, 공통 모델 추가에 어울립니다. 정적 리소스나 다른 서블릿으로 가는 요청에는 인터셉터가 적용되지 않을 수 있습니다.

::lab(w:fi)

## ViewResolver와 @ResponseBody — 두 갈래 응답 처리

어댑터는 반환값을 `HandlerMethodReturnValueHandler`로 처리합니다. 반환값이 문자열 뷰 이름이나 `ModelAndView`면 ViewResolver가 템플릿을 찾아 모델과 함께 HTML로 렌더링합니다. 메서드나 클래스에 `@ResponseBody`(또는 `@RestController`)가 있으면 뷰 단계 없이 `HttpMessageConverter`가 객체를 JSON 등으로 직렬화해 응답 본문에 씁니다. 어떤 컨버터를 쓸지는 반환 타입과 요청의 Accept 헤더로 결정합니다.

::lab(w:branch)

## 꼬리질문과 해설

### DispatcherServlet 자체가 비즈니스 서비스를 의존해야 할까?

업무 서비스 호출은 컨트롤러 책임으로 둘 수 있습니다. DispatcherServlet은 핸들러와 처리 전략을 조정하므로 업무 경로마다 프런트 컨트롤러를 복제할 필요가 없습니다.
