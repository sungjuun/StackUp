---
slug: "mvc-error-handling"
title: "컨트롤러 예외가 HTTP 응답이 되는 경로는?"
category: "Spring"
summary: "컨트롤러 근처의 @ExceptionHandler 또는 @ControllerAdvice에서 예외를 HTTP 응답으로 매핑할 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring MVC 예외 처리","Spring"]
cover: "topic"
checks: ["비즈니스 예외를 모두 200과 오류 문자열로 보내도 될까 설명하기","예외 처리 분류과 클라이언트 응답의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 컨트롤러 근처의 @ExceptionHandler 또는 @ControllerAdvice에서 예외를 HTTP 응답으로 매핑할 수 있습니다.

## 동작 원리

예외를 표현하는 타입과 외부 API 계약을 분리합니다. 업무 오류는 정해 둔 4xx와 안정된 오류 코드를 반환할 수 있습니다. 예상하지 못한 예외의 자세한 정보는 서버 기록에 남기고 사용자에게는 일반적인 오류만 보냅니다. HandlerExceptionResolver가 이 처리 경로를 돕지만 서블릿 필터 단계에서 발생한 오류는 같은 경로에 항상 들어오지 않습니다.

## 조건을 바꿔 비교하기

상품 코드 누락과 내부 저장소 오류를 선택합니다. 두 경우 핸들러 응답의 상태와 사용자 메시지가 언제 결정되는지 확인하세요. 실제 StackUp 피드백 API와는 별개인 모델입니다.

::lab(case)

## 실무에서 확인하기

컨트롤러의 로컬 예외 처리와 전역 Advice의 역할을 분리할 수 있습니다. 여러 Advice에는 적용 대상과 순서를 명시해야 합니다. 실제 응답 계약은 예외 이름이 아니라 상태 코드와 지원하는 오류 표현을 기준으로 테스트하세요.

::lab(review)

### 필터에서 터진 예외도 같은 Advice로 처리될까?

DispatcherServlet의 핸들러 경계 밖에서 발생하면 자신의 필터나 컨테이너 오류 처리 경로를 사용할 수 있습니다.

## 꼬리질문과 해설

### 비즈니스 예외를 모두 200과 오류 문자열로 보내도 될까?

클라이언트, 캐시, 모니터링은 상태 코드를 사용합니다. 계약에 맞는 HTTP 상태와 기계가 읽을 오류 필드를 함께 제공하면 처리 경로가 분명합니다.
