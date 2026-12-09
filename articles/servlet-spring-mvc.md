---
slug: "servlet-spring-mvc"
title: "서블릿 컨테이너와 Spring은 어디서 만날까?"
category: "Spring"
summary: "서블릿 컨테이너가 요청과 응답 객체를 준비하고 매핑된 서블릿을 호출합니다. Spring MVC의 DispatcherServlet은 이 서블릿 경계에서 동작합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["서블릿과 Spring MVC","Spring"]
cover: "topic"
checks: ["서블릿 필드에 현재 요청 객체를 저장해도 될까 설명하기","컨테이너 선택과 응답 작성 주체의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 서블릿 컨테이너가 요청과 응답 객체를 준비하고 매핑된 서블릿을 호출합니다. Spring MVC의 DispatcherServlet은 이 서블릿 경계에서 동작합니다.

## 동작 원리

컨테이너는 서블릿을 인스턴스화하고 초기화하며 요청을 service 메서드에 넘깁니다. HttpServlet은 HTTP 메서드에 따른 처리 진입점을 제공합니다. DispatcherServlet은 외부 요청 하나를 받아 Spring MVC의 핸들러와 처리 전략으로 위임합니다. 컨트롤러 객체가 컨테이너의 서블릿으로 하나씩 등록되는 구조와 구분합니다.

## 조건을 바꿔 비교하기

같은 서버에 /ping 직접 서블릿과 /reports 아래를 맡은 DispatcherServlet이 등록돼 있습니다. 서블릿 매핑이 어떤 호출 경로를 만드는지 비교하세요. 예시는 서블릿 수명과 요청 처리를 단순화합니다.

::lab(case)

## 실무에서 확인하기

Servlet은 컨테이너가 초기화하고 서비스 범위에서 여러 요청을 위임할 수 있습니다. init은 인스턴스마다 초기화할 때 불리며 service는 개별 요청마다 호출됩니다. 공유 가변 필드에 현재 요청 ID를 보관하면 동시 실행에서 다른 요청에 값이 섞일 수 있습니다.

::lab(review)

### 등록 방법을 바꾸면 service가 호출되는 방식도 달라질까?

web.xml, 애너테이션 또는 프로그램 등록은 매핑과 설정을 기술하는 통로입니다. 컨테이너가 매칭된 서블릿에 요청을 위임하는 역할은 이어집니다.

## 꼬리질문과 해설

### 서블릿 필드에 현재 요청 객체를 저장해도 될까?

컨테이너가 같은 서블릿 인스턴스로 여러 요청을 동시에 처리할 수 있습니다. 요청별 값은 지역 변수나 요청 스코프에 두고, 공유 가변 상태는 스레드 안전성을 고려합니다.
