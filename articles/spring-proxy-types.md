---
slug: "spring-proxy-types"
title: "프록시가 구현을 감싸는 방법은 어떻게 다를까?"
category: "Spring"
summary: "JDK 동적 프록시는 인터페이스를 구현하고, 클래스 프록시는 대상 클래스를 상속합니다. 호출 가능한 메서드와 주입 타입이 달라질 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["JDK·클래스 프록시","Spring"]
cover: "topic"
checks: ["클래스 프록시로 바꾸면 같은 객체 내부 호출도 가로챌까 설명하기","프록시가 제공하는 타입과 구체 클래스 타입 확인의 단계별 변화 비교하기"]
sources: [["Spring 프록시 선택 메커니즘","https://docs.spring.io/spring-framework/reference/core/aop/proxying.html"]]
section: ["spring","AOP와 프록시",20]
exercise:
  title: JDK·클래스 프록시 실습
  input: 비교 조건
  labels:
    - 프록시가 제공하는 타입
    - 구체 클래스 타입 확인
  scenarios:
    - option: JDK 프록시
      stages:
        - action: 프록시 생성
          why: ExportPort를 구현하는 프록시를 만듭니다.
          values:
            - ExportPort
            - 아직 확인 전
        - action: 호출과 타입 검사
          why: 인터페이스 호출은 되지만 구현 객체 자체는 아닙니다.
          values:
            - ExportPort 호출 성공
            - ReportExporter 타입 아님
    - option: 클래스 프록시
      stages:
        - action: 프록시 생성
          why: 구체 클래스의 하위 클래스를 만듭니다.
          values:
            - ReportExporter 하위 타입
            - 아직 확인 전
        - action: 호출과 타입 검사
          why: 재정의 가능한 메서드를 가로챌 수 있습니다.
          values:
            - 프록시 메서드 경유
            - ReportExporter 타입에 할당 가능
review:
  title: 프록시 타입과 가로챌 수 있는 호출
  requestLabel: 대상 메서드와 구성
  resultLabel: 어드바이스 적용
  examples:
    - condition: 인터페이스를 통한 호출
      input: |-
        Port.run()에 final 구현 
        JDK 프록시로 외부 호출
      output: 인터페이스 경계에서 advice 적용 가능
      explanation: 구현 메서드를 재정의하지 않고 호출을 중개합니다.
    - condition: 클래스의 final 메서드
      input: |-
        PortImpl.run() final 
        클래스 기반 프록시
      output: 해당 메서드에는 advice 적용 불가
      explanation: 하위 타입에서 메서드를 바꿀 수 없습니다.
---

> **짧은 답변 가이드**  
> JDK 동적 프록시는 인터페이스를 구현하고, 클래스 프록시는 대상 클래스를 상속합니다. 호출 가능한 메서드와 주입 타입이 달라질 수 있습니다.

## 동작 원리

JDK 프록시는 인터페이스 계약을 통해 호출합니다. 클래스 기반 프록시는 하위 클래스가 메서드를 재정의하는 방식이라 final 클래스나 final·private 메서드에는 제약이 있습니다. 실제 선택은 설정과 환경에 따라 달라지므로 프록시 유형을 추측해 구체 클래스 형변환을 가정하지 않습니다.

## 조건을 바꿔 비교하기

ExportPort를 구현하는 ReportExporter가 있습니다. 인터페이스 호출과 구체 클래스 타입 확인을 비교합니다. 이 모델의 클래스와 일반 메서드는 상속과 재정의가 가능하다고 가정합니다.

::lab(case)

## 실무에서 확인하기

JDK 프록시는 인터페이스 호출을 받고, 하위 클래스 프록시는 재정의 가능한 메서드를 사용합니다. 대상 구현이 final인 경우 클래스 방식으로 재정의할 수는 없지만 인터페이스를 구현하는 프록시에서 그 계약의 호출을 중개할 수 있습니다.

::lab(review)

### 클래스 방식으로 바꾸면 private 메서드도 가로챌까?

하위 타입이 private 메서드를 재정의할 수 없으므로 이 방식의 프록시로는 해당 호출을 가로채지 못합니다.

## 꼬리질문과 해설

### 클래스 프록시로 바꾸면 같은 객체 내부 호출도 가로챌까?

타깃 내부의 자기 호출은 Spring 프록시의 외부 진입점을 다시 통과하지 않습니다. 어드바이스를 적용할 경계에 맞게 다른 빈으로 책임을 나누는 방법을 검토합니다.
