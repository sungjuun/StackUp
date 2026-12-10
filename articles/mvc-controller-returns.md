---
slug: mvc-controller-returns
title: "@Controller와 @RestController는 같은 값을 어떻게 응답으로 만들까?"
category: Spring
summary: 회의실 예약 화면과 모바일 API를 나란히 놓고 요청 경로, Java 반환값, 브라우저가 받는 HTTP 응답을 비교합니다.
minutes: 9
date: "2026-12-09"
published: true
tags: [Spring, Spring MVC, "@Controller", "@RestController", "@ResponseBody", ViewResolver, HttpMessageConverter, Jackson]
cover: topic
checks:
- '핵심 차이: @Controller는 뷰(HTML) 반환, @RestController는 데이터(JSON) 반환'
- '합성 관계: @RestController = @Controller + @ResponseBody, 모든 메서드에 적용'
- '처리 흐름: @Controller → ViewResolver → HTML, @RestController → HttpMessageConverter → JSON'
- '직렬화: Jackson이 Java 객체를 JSON으로 변환'
- '콘텐츠 협상: Accept에 맞는 변환기가 없으면 406'
sources:
  - [Spring MVC 컨트롤러 반환 타입, "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/return-types.html"]
  - [Spring MVC @ResponseBody, "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html"]
  - [Spring MVC ViewResolver, "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/viewresolver.html"]
  - [Spring MVC 메시지 변환기 설정, "https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config/message-converters.html"]
section: [spring, 웹 요청 처리, 30]
---

> **먼저 이렇게 설명해 보세요**  
> 두 컨트롤러 모두 매핑된 요청을 처리합니다. 차이는 메서드가 반환한 값을 Spring MVC가 어떻게 해석하느냐입니다. 뷰를 선택하면 모델을 템플릿에 넣어 HTML을 만들고, 응답 본문으로 처리하면 지원하는 메시지 변환기가 반환값을 전송 형식으로 씁니다. `@RestController`는 `@Controller`와 `@ResponseBody`의 의미를 합친 애너테이션입니다.

## 반환값의 경로를 따라가기

사내 회의실 서비스에 **Cedar**라는 6인 회의실이 있습니다. 직원은 브라우저에서 예약 현황을 보고, 모바일 앱은 같은 현황을 데이터로 받아 표시합니다. 운영 배너에 들어갈 짧은 상태 메시지도 제공합니다.

세 요청 모두 **DispatcherServlet → 핸들러 매핑 → 메서드 호출**을 거칩니다. 반환값을 읽을 때 경로가 갈립니다. 서버 페이지의 `"rooms/detail"`은 논리적인 뷰 이름입니다. `ViewResolver`가 이 이름에 맞는 뷰를 찾고, 뷰가 모델의 `room` 값을 읽어 HTML을 렌더링합니다. JSON API가 반환한 `RoomSnapshot`은 `HttpMessageConverter` 선택을 거쳐 응답 본문으로 쓰입니다.

아래에서 **반환값 해석**과 **HTTP 응답**을 번갈아 선택해 보세요. 평문 응답에서는 메서드에 붙은 `@ResponseBody`가 어떤 역할을 하는지도 확인할 수 있습니다.

::lab(mvc-flow)

## 같은 업무를 두 가지 Java 계약으로 표현하기

읽을 데이터는 두 메서드에서 같은 값으로 고정했습니다. 실제 앱에서는 한 조회 서비스를 두 핸들러가 공유할 수 있습니다. 페이지 쪽 예제는 `rooms/detail` 템플릿이 설정되어 있다고 가정하고, import는 생략합니다.

**클래스 선언**과 **전송할 값**을 차례로 선택하면 각각의 코드에서 해석에 영향을 주는 줄이 표시됩니다. 한 페이지가 뷰와 평문 엔드포인트를 함께 갖는 경우에는 아래처럼 특정 메서드에 응답 본문 규칙을 적용할 수 있습니다.

::lab(mvc-code)

다음 메서드를 페이지 컨트롤러에 추가하면 `spaces/ready`가 `text/plain` 본문으로 응답됩니다. 실습의 **평문 응답** 조건에 해당합니다.

~~~java
@GetMapping(value = "/rooms/cedar/notice", produces = "text/plain")
@ResponseBody
String notice() {
    return "spaces/ready";
}
~~~

## Java 객체가 HTTP 바이트로 바뀌는 지점

브라우저나 앱의 `Accept`는 **받을 수 있는 표현을 제안하는 요청 헤더**입니다. 서버는 그 요청과 현재 반환 타입에서 쓸 수 있는 미디어 유형을 함께 고려합니다. JSON을 쓰기로 하면 예제의 Jackson 변환기가 `id`를 문자열로, `available`을 불리언으로, `capacity`를 숫자로 직렬화합니다. 응답의 `Content-Type`은 실제로 보낸 본문의 해석 방법을 알려 줍니다.

이 예제의 DTO는 JSON 변환기만 지원한다고 가정하고 `produces`를 강제하지 않습니다. 먼저 `application/json`을 끝까지 재생한 뒤 `text/html`로 바꿔 보세요. HTML을 그리는 뷰가 API 요청에 자동으로 연결되지는 않으므로 이 조건에서 **406 Not Acceptable**이 발생합니다.

::lab(mvc-conversion)

## 응답을 누구에게 제공할지 정하기

직원이 직접 열 예약 현황은 서버에서 페이지를 렌더링하는 방식이 자연스럽습니다. 모바일 앱과 다른 서비스에서 사용할 예약 정보는 JSON 스키마로 필드의 의미를 전달하는 편이 편합니다. 한 애플리케이션에도 두 소비자가 함께 있을 수 있습니다. 공통 조회 서비스 위에 각각의 HTTP 계약을 얹으면 조회 규칙은 공유하면서 응답 형식은 분리할 수 있습니다.

아래에서 소비자를 바꾸고 달라지는 응답 형식과 테스트 관점을 확인하세요. HTML과 JSON 중 무엇이 더 빠른지는 렌더링 위치, 전송 크기, 캐시 및 실제 클라이언트에 따라 달라집니다.

::lab(mvc-choice)

## 꼬리질문과 해설

### @Controller의 반환값이 항상 뷰 이름으로 처리될까?

반환 타입과 애너테이션에 따라 역할이 달라집니다. `@ResponseBody`가 붙은 메서드의 일반 반환값은 메시지 변환기로 넘겨지고, `ResponseEntity<T>`를 쓰면 뷰 대신 상태 코드, 헤더, 본문을 명시할 수 있습니다. `ModelAndView`처럼 뷰를 표현하는 반환 타입도 따로 있습니다.

### @RestController에서 String을 반환하면 JSON 필드가 생길까?

본문의 형식은 해당 타입과 미디어 유형을 처리하는 변환기가 결정합니다. 일반 문자열에 DTO의 필드 구조가 생기지는 않습니다. JSON 객체가 계약이라면 `RoomSnapshot`처럼 필요한 필드가 있는 반환 타입을 정의하세요.

### Content-Type과 Accept를 서로 바꿔 써도 될까?

`Content-Type`은 현재 메시지 본문의 유형입니다. `Accept`는 클라이언트가 받을 수 있는 응답의 유형입니다. JSON 요청 본문을 받아 처리하지 못할 때의 **415 Unsupported Media Type**과, 요청한 응답 표현을 제공할 수 없을 때의 **406 Not Acceptable**은 서로 다른 상황입니다.

### 운영에서 이 차이는 어떻게 확인할까?

브라우저 네트워크 탭에서 요청의 `Accept`, 응답의 상태와 `Content-Type`, 본문의 첫 부분을 함께 확인합니다. Spring MVC 테스트에서는 페이지의 뷰 이름과 모델을 검증하고, API에서는 `contentTypeCompatibleWith(application/json)`와 `jsonPath("$.available")`를 확인합니다. 값 하나가 맞더라도 응답 형식이 달라지면 다른 클라이언트에는 호환성 문제가 될 수 있습니다.
