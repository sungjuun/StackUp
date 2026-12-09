---
slug: "spring-aop"
title: "메서드 주변 동작은 언제 실행될까?"
category: "Spring"
summary: "Spring AOP는 호출 지점에 맞는 어드바이스를 프록시에서 적용합니다. 호출 앞뒤에 공통 동작을 둘 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring AOP","Spring"]
cover: "topic"
checks: ["예외가 나도 호출을 성공으로 바꾸면 편하지 않을까 설명하기","어드바이스 상태과 호출자 결과의 단계별 변화 비교하기"]
sources:
  - - Spring AOP 프록시
    - 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html'
  - - Spring Advice 유형
    - >-
      https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html
section: ["spring","AOP와 프록시",10]
exercise:
  title: Spring AOP 실습
  input: 비교 조건
  labels:
    - 어드바이스 상태
    - 호출자 결과
  scenarios:
    - option: 정상 반환
      stages:
        - action: 프록시 진입
          why: 호출을 감싸는 측정 시점을 기록합니다.
          values:
            - 시작 시간 기록
            - 대기
        - action: 타깃 종료
          why: finally에서 시간을 기록하고 결과를 반환합니다.
          values:
            - 시간 기록 완료
            - 파일 ID
    - option: 예외 전달
      stages:
        - action: 프록시 진입
          why: 동일한 어드바이스가 대상 메서드를 호출합니다.
          values:
            - 시작 시간 기록
            - 대기
        - action: 타깃에서 예외
          why: finally의 시간 기록은 실행되고 원래 예외가 올라갑니다.
          values:
            - 시간 기록 완료
            - 내보내기 오류
review:
  title: 정상 반환과 예외에서 동작하는 advice
  requestLabel: 선택한 advice와 타깃 결과
  resultLabel: 호출 기록
  examples:
    - condition: 정상 반환
      input: |-
        측정 타깃이 "done" 반환 
        before·afterReturning·after 등록
      output: before → target → afterReturning·after
      explanation: 정상 반환 때만 관측하는 작업이 실행됩니다. 뒤쪽 두 advice의 상세 순서는 구성에 의존합니다.
    - condition: 예외 전파
      input: |-
        타깃이 예제 런타임 예외 발생 
        before·afterThrowing·after 등록
      output: before → target 오류 → afterThrowing·after
      explanation: 반환값 관측 대신 예외 경로가 열립니다.
---

> **짧은 답변 가이드**  
> Spring AOP는 호출 지점에 맞는 어드바이스를 프록시에서 적용합니다. 호출 앞뒤에 공통 동작을 둘 수 있습니다.

## 동작 원리

애스펙트는 관점을, 포인트컷은 적용할 메서드를 고르는 조건을, 어드바이스는 실행할 작업을 나타냅니다. around 어드바이스가 proceed를 호출하면 다음 어드바이스나 실제 메서드로 넘어갑니다. 성공 반환만 감싸고 싶을 때와 예외에도 정리해야 할 때는 어드바이스 형태와 예외 처리를 구분합니다.

## 조건을 바꿔 비교하기

내보내기 메서드의 시간을 기록하는 around를 모델링했습니다. 정상값과 예외를 번갈아 선택해 공통 정리 구간이 언제 실행되는지 봅니다. 예시는 finally에서 기록하고 예외는 호출자에게 다시 전달하는 어드바이스입니다.

::lab(case)

## 실무에서 확인하기

Before는 메서드에 들어가기 전, AfterReturning은 정상 반환 뒤, AfterThrowing은 지정한 예외가 전파될 때 동작합니다. After는 finally와 비슷하게 작동하고 Around는 proceed를 감싸는 방식입니다. 여러 advice의 실행 순서에 의존한다면 순서를 명시하고 테스트하세요.

::lab(review)

### 측정을 항상 실행해야 한다면 어느 경계를 고를까?

around에서 proceed의 양쪽을 감싸고 finally에 기록하거나, 목적에 따라 after advice를 사용할 수 있습니다.

## 꼬리질문과 해설

### 예외가 나도 호출을 성공으로 바꾸면 편하지 않을까?

예외를 숨기면 호출자의 오류 처리와 트랜잭션 판단이 바뀝니다. 관찰용 어드바이스는 기록 책임만 맡고 원래 결과나 예외를 유지하는 편이 명확합니다.
