---
slug: "dispatcher-servlet-flow"
title: "HTTP 요청은 어떻게 컨트롤러 메서드로 연결될까?"
category: "Spring"
summary: "DispatcherServlet은 매핑으로 핸들러를 찾고 어댑터로 실행합니다. 결과에는 뷰 렌더링이나 응답 본문 변환 전략이 사용됩니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["DispatcherServlet 요청 흐름","Spring"]
cover: "topic"
checks: ["DispatcherServlet 자체가 비즈니스 서비스를 의존해야 할까 설명하기","매핑 결과과 어댑터·응답의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> DispatcherServlet은 매핑으로 핸들러를 찾고 어댑터로 실행합니다. 결과에는 뷰 렌더링이나 응답 본문 변환 전략이 사용됩니다.

## 동작 원리

HandlerMapping은 요청에 맞는 핸들러 실행 체인을 찾습니다. HandlerAdapter는 핸들러를 어떤 방식으로 호출할지 압니다. 메서드 인수 해석기와 반환값 처리기도 이 과정에서 역할을 나눕니다. 핸들러나 적합한 리소스 경로가 없으면 구성에 따른 오류 처리 경로로 넘어갈 수 있습니다.

## 조건을 바꿔 비교하기

등록 경로 /reports와 등록되지 않은 /old-reports를 비교합니다. 정적 리소스 매핑도 없는 작은 앱입니다. 어디에서 선택이 갈리고 어댑터가 실행되는지 확인하세요.

::lab(case)

## 실무에서 확인하기

MVC 인터셉터는 핸들러 전의 preHandle과 정상 처리 뒤의 postHandle, 처리 종료 뒤의 afterCompletion을 구분합니다. 예외가 발생한 경로와 포워드나 비동기가 섞인 실행에서는 호출 위치를 정확히 기록해야 합니다.

::lab(review)

### 출력 스트림에 응답을 쓴 뒤 postHandle에서 본문을 바꿔도 될까?

응답이 이미 커밋된 경로라면 헤더나 본문을 바꾸기 어렵습니다. 응답 변경이 필요하면 적절한 변환 경계를 사용합니다.

## 꼬리질문과 해설

### DispatcherServlet 자체가 비즈니스 서비스를 의존해야 할까?

업무 서비스 호출은 컨트롤러 책임으로 둘 수 있습니다. DispatcherServlet은 핸들러와 처리 전략을 조정하므로 업무 경로마다 프런트 컨트롤러를 복제할 필요가 없습니다.
