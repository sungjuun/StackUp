---
slug: "mvc-error-handling"
title: "컨트롤러 예외가 HTTP 응답이 되는 경로는?"
category: "Spring"
summary: "컨트롤러 근처의 @ExceptionHandler 또는 @ControllerAdvice에서 예외를 HTTP 응답으로 매핑할 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring MVC 예외 처리","Spring"]
cover: "topic"
sources: [["Spring @ExceptionHandler","https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html"]]
section: ["spring","웹 요청 처리",40]
exercise:
  title: Spring MVC 예외 처리 실습
  input: 비교 조건
  labels:
    - 예외 처리 분류
    - 클라이언트 응답
  scenarios:
    - option: 알려진 업무 오류
      stages:
        - action: 상품 코드 검증 실패
          why: 정의한 업무 예외가 발생합니다.
          values:
            - InvalidProductCode
            - 대기
        - action: 예외 매핑 적용
          why: 정해 둔 오류 계약으로 변환합니다.
          values:
            - 전역 핸들러
            - 400 · 코드 형식 오류
    - option: 예상외 오류
      stages:
        - action: 저장소 오류
          why: 클라이언트 입력으로 바로 고칠 수 없는 내부 오류입니다.
          values:
            - 예상외 예외
            - 대기
        - action: 일반 오류 반환
          why: 세부사항은 서버에 남기고 공개 메시지를 제한합니다.
          values:
            - 서버 로그와 오류 응답
            - 500 · 처리 실패
review:
  title: 같은 예외가 다른 공개 응답으로 매핑될 때
  requestLabel: 요청 경계와 설정
  resultLabel: 예외 처리 주체
  examples:
    - condition: 로컬 핸들러가 있는 컨트롤러
      input: |-
        ExportController에서 InvalidExport 
        같은 타입의 로컬 핸들러 등록
      output: |-
        로컬 핸들러 
        400 ExportCannotStart
      explanation: 가까운 컨트롤러의 예외 계약을 먼저 해석합니다.
    - condition: 공통 매핑만 있는 컨트롤러
      input: |-
        다른 컨트롤러에서 InvalidExport 
        공통 Advice가 적용됨
      output: |-
        Advice 
        400 InvalidRequest
      explanation: 일치하는 공통 매핑을 사용합니다.
widgets:
  what:
    type: choice
    title: 예외를 응답으로 바꾸는 위치
    options:
    - label: 컨트롤러마다 try-catch
      tone: bad
      code: "@GetMapping(\"/orders/{id}\")\nResponseEntity<?> get(@PathVariable long id) {\n  try { return ok(service.find(id)); }\n  catch (OrderNotFound e) { return status(404).body(e.getMessage()); }\n}"
      note: 모든 핸들러에 비슷한 분기가 생기고 응답 형식도 조금씩 달라집니다.
    - label: '@RestControllerAdvice'
      tone: ok
      code: "@RestControllerAdvice\nclass ApiErrors {\n  @ExceptionHandler(OrderNotFound.class)\n  ProblemDetail notFound(OrderNotFound e) {\n    return ProblemDetail.forStatusAndDetail(NOT_FOUND, e.getMessage());\n  }\n}\n// 컨트롤러는 service.find(id)만 호출"
      note: 예외와 응답의 매핑이 한곳에 모입니다.
  flow:
    type: sequence
    title: 예외가 응답이 되기까지
    actors:
    - 컨트롤러
    - DispatcherServlet
    - ExceptionResolver
    - Advice
    variants:
    - label: 업무 예외
      steps:
      - from: 0
        to: 1
        label: throw OrderNotFound
        tone: bad
        note: 핸들러 실행 중 예외가 납니다.
      - from: 1
        to: 2
        label: resolveException
        note: ExceptionHandlerExceptionResolver가 처리기를 찾습니다.
      - from: 2
        to: 3
        label: '@ExceptionHandler(OrderNotFound)'
        note: 컨트롤러에 없으므로 Advice에서 찾습니다.
      - from: 3
        to: 1
        label: 404 ProblemDetail
        tone: ok
        note: 정해진 형식의 응답이 나갑니다.
    - label: 예상 못한 예외
      steps:
      - from: 0
        to: 1
        label: throw NullPointerException
        tone: bad
        note: 버그입니다.
      - from: 2
        to: 3
        label: '@ExceptionHandler(Exception)'
        note: 가장 가까운 타입인 Exception 처리기가 선택됩니다.
      - from: 3
        to: 3
        label: log.error(e)
        note: 스택 트레이스는 로그에만 남깁니다.
      - from: 3
        to: 1
        label: 500 일반 메시지
        tone: warn
        note: 내부 정보 없이 '일시적인 오류'만 응답합니다.
  problem:
    type: choice
    title: 오류 응답 형식
    options:
    - label: 제각각
      tone: bad
      code: '{"error":"not found"}

        {"msg":"invalid","code":4001}

        "Internal Server Error"'
      note: 클라이언트가 엔드포인트마다 다른 파싱 코드를 써야 합니다.
    - label: ProblemDetail
      tone: ok
      code: "HTTP/1.1 404\nContent-Type: application/problem+json\n{\n  \"type\": \"https://api.shop.com/errors/order-not-found\",\n  \"title\": \"주문을 찾을 수 없습니다\",\n  \"status\": 404,\n  \"detail\": \"주문 42가 없습니다\",\n  \"instance\": \"/orders/42\",\n  \"code\": \"ORDER_NOT_FOUND\"\n}"
      note: 표준 필드에 서비스 고유 code를 확장으로 덧붙였습니다.
  order:
    type: matrix
    title: 어떤 처리기가 선택될까
    rows:
    - 컨트롤러 내부 핸들러
    - '@Order(1) API Advice'
    - '@Order(2) 공통 Advice'
    - 처리기 없음
    cols:
    - 우선순위
    - 결과
    cells:
    - row: 0
      col: 0
      items:
      - 1순위
      tone: ok
      note: 같은 컨트롤러 안의 @ExceptionHandler를 먼저 봅니다.
    - row: 0
      col: 1
      items:
      - 로컬 응답
      tone: ok
      note: Advice는 확인하지 않습니다.
    - row: 1
      col: 0
      items:
      - 2순위
      tone: info
      note: 적용 범위(basePackages)에 포함된 컨트롤러일 때만 후보입니다.
    - row: 1
      col: 1
      items:
      - API 형식
      tone: info
      note: ProblemDetail JSON.
    - row: 2
      col: 0
      items:
      - 3순위
      tone: info
      note: 앞에서 매칭되지 않았을 때입니다.
    - row: 2
      col: 1
      items:
      - 공통 형식
      tone: info
      note: 화면용 오류 페이지 등.
    - row: 3
      col: 0
      items:
      - 마지막
      tone: bad
      note: 서블릿 컨테이너로 넘어갑니다.
    - row: 3
      col: 1
      items:
      - /error 기본 응답
      tone: bad
      note: BasicErrorController의 기본 JSON이나 화이트라벨 페이지.
  test:
    type: choice
    title: 테스트와 함정
    options:
    - label: MockMvc 검증
      tone: ok
      code: "mvc.perform(get(\"/orders/999\"))\n   .andExpect(status().isNotFound())\n   .andExpect(jsonPath(\"$.code\").value(\"ORDER_NOT_FOUND\"));"
      note: 상태 코드와 응답 필드를 함께 검증합니다.
    - label: 필터에서 난 예외
      tone: bad
      code: 'JwtFilter → throw InvalidToken

        → @ControllerAdvice 미적용 → /error 기본 응답'
      note: 필터는 DispatcherServlet 밖이라 Advice가 처리하지 못합니다. 필터 안에서 직접 응답을 쓰거나 entry point를 둡니다.
    - label: 처리기 안의 예외
      tone: warn
      code: '@ExceptionHandler … { messageSource.get(key) → NoSuchMessage }

        → 기본 오류 응답'
      note: 처리기는 단순하게 유지하고 실패하지 않게 만듭니다.
checks:
- '@ExceptionHandler: 컨트롤러 안에서 특정 예외를 응답으로 변환'
- '@ControllerAdvice: 여러 컨트롤러의 예외 처리를 한곳에 모으고 basePackages 등으로 범위 지정'
- '처리 흐름: DispatcherServlet → ExceptionHandlerExceptionResolver → 로컬 핸들러 → Advice → /error'
- '응답 표준화: `ProblemDetail`(RFC 9457) 형식, 내부 메시지는 로그에만'
- '한계: 필터에서 난 예외는 DispatcherServlet 밖이라 Advice가 처리하지 못함'
---

> **짧은 답변 가이드**  
> 컨트롤러 근처의 @ExceptionHandler 또는 @ControllerAdvice에서 예외를 HTTP 응답으로 매핑할 수 있습니다.

## ControllerAdvice란 무엇인가

컨트롤러마다 try-catch로 예외를 응답으로 바꾸면 같은 코드가 곳곳에 퍼집니다. `@ExceptionHandler`는 컨트롤러 안에서 특정 예외를 처리하는 메서드를 지정하고, `@ControllerAdvice`(또는 `@RestControllerAdvice`)는 그 처리 메서드를 여러 컨트롤러에 공통으로 적용합니다. 컨트롤러는 예외를 던지기만 하고, 응답 형식은 한곳에서 결정합니다.

::lab(w:what)

## 예외 처리 흐름 — 어떻게 동작하는가

컨트롤러에서 예외가 나면 DispatcherServlet이 등록된 HandlerExceptionResolver들에 차례로 처리를 맡깁니다. 첫 번째인 ExceptionHandlerExceptionResolver가 먼저 그 컨트롤러 안의 `@ExceptionHandler`를, 없으면 `@ControllerAdvice`의 처리기를 찾습니다. 여러 처리기 중에는 던져진 예외와 가장 가까운 타입이 선택됩니다. 아무도 처리하지 못하면 서블릿 컨테이너로 넘어가 `/error` 경로의 기본 응답이 나갑니다.

::lab(w:flow)

알려진 업무 오류와 예상하지 못한 오류가 각각 어떤 처리기를 거쳐 어떤 응답이 되는지 확인해 보세요.

::lab(case)

## 에러 응답 표준화 — 실무 패턴

클라이언트가 오류를 일관되게 처리하려면 응답 구조가 같아야 합니다. Spring 6부터는 RFC 9457의 Problem Details 형식을 `ProblemDetail` 클래스로 지원합니다. `type`, `title`, `status`, `detail`, `instance` 필드를 기본으로 하고, 오류 코드 같은 필드를 확장으로 덧붙입니다. 예상하지 못한 예외에는 내부 메시지나 스택 트레이스를 그대로 노출하지 않고, 로그에만 남깁니다.

::lab(w:problem)

## 다중 Advice 우선순위와 적용 범위

Advice가 여러 개면 `@Order`나 `Ordered`로 순서를 정하고, 먼저 매칭된 Advice의 처리기가 쓰입니다. 컨트롤러 안의 `@ExceptionHandler`는 언제나 Advice보다 먼저 확인됩니다. `basePackages`, `assignableTypes`, `annotations` 속성으로 적용할 컨트롤러 범위를 좁힐 수 있습니다. API 컨트롤러와 화면 컨트롤러의 오류 응답 형식이 다를 때 유용합니다.

::lab(w:order)

같은 예외라도 로컬 처리기가 있는 컨트롤러와 공통 처리기만 있는 컨트롤러에서 응답이 어떻게 달라지는지 보세요.

::lab(review)

### 필터에서 터진 예외도 같은 Advice로 처리될까?

DispatcherServlet의 핸들러 경계 밖에서 발생하면 자신의 필터나 컨테이너 오류 처리 경로를 사용할 수 있습니다.

## 테스트와 주의사항

MockMvc로 예외를 일으키는 요청을 보내고 상태 코드와 본문 필드를 검증합니다. 필터나 인터셉터에서 난 예외는 컨트롤러 밖이라 `@ControllerAdvice`가 처리하지 못한다는 점, 처리기 안에서 다시 예외가 나면 기본 오류 응답으로 넘어간다는 점을 함께 확인합니다.

::lab(w:test)

## 꼬리질문과 해설

### 비즈니스 예외를 모두 200과 오류 문자열로 보내도 될까?

클라이언트, 캐시, 모니터링은 상태 코드를 사용합니다. 계약에 맞는 HTTP 상태와 기계가 읽을 오류 필드를 함께 제공하면 처리 경로가 분명합니다.
