---
slug: "spring-request-interception"
title: "요청 전후 검사를 어느 위치에 둘까?"
category: "Spring"
summary: "필터는 서블릿 요청과 응답 경계에, 인터셉터는 MVC 핸들러 앞뒤에, AOP는 선택한 빈 메서드 호출에 적용할 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Filter·Interceptor·AOP","Spring"]
cover: "topic"
checks: ["HTTP 요청이 프록시 대상 서비스에 도달하지 않으면 AOP가 실행될까 설명하기","통과한 경계과 측정 기준의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 필터는 서블릿 요청과 응답 경계에, 인터셉터는 MVC 핸들러 앞뒤에, AOP는 선택한 빈 메서드 호출에 적용할 수 있습니다.

## 동작 원리

필터는 필터 체인에서 요청·응답을 래핑하거나 다음 요소로 넘길 수 있습니다. 인터셉터는 매핑된 핸들러를 알기 때문에 MVC 요청 처리와 연결하기 쉽습니다. AOP는 HTTP 밖에서도 해당 빈 메서드가 프록시를 통해 호출되면 동작합니다. URL 차원의 보안 정책은 Spring Security처럼 서블릿 필터 경계에서 일관되게 다루는 쪽이 적합할 수 있습니다.

## 조건을 바꿔 비교하기

같은 보고서 서비스를 HTTP 요청과 예약 작업에서 호출합니다. 실습에서는 단일 요청 필터, MVC 인터셉터, 서비스 측정 어드바이스를 모두 등록했습니다. HTTP가 없을 때 무엇이 남는지 보세요.

::lab(case)

## 실무에서 확인하기

이미지를 받아 반환하는 HTTP 요청은 MVC 핸들러에서 일찍 종료될 수 있고, 서비스 작업은 호출 자체가 아예 없을 수 있습니다. 요청 전체 지표와 업무 메서드 지표를 같은 것으로 취급하지 마세요.

::lab(review)

### 동일한 지표를 Filter와 AOP 양쪽에서 기록해도 될까?

측정 의미를 분리해야 동일 요청을 두 번 집계하는 오류를 피할 수 있습니다. 요청과 서비스 호출은 1:N으로 대응할 수 있습니다.

## 꼬리질문과 해설

### HTTP 요청이 프록시 대상 서비스에 도달하지 않으면 AOP가 실행될까?

지정한 메서드 호출이 있어야 해당 어드바이스가 실행됩니다. 애플리케이션 진입부터 요청 전체를 측정하려면 그 경계에 도구를 둡니다.
