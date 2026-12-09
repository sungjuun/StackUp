---
slug: "spring-injection-styles"
title: "필수 의존성을 어떤 시점에 전달할까?"
category: "Spring"
summary: "생성자 주입은 필수 의존성을 생성 시점에 드러냅니다. 세터와 필드 주입은 인스턴스가 만들어진 뒤 의존성을 채웁니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 의존성 주입","Spring"]
cover: "topic"
checks: ["생성자 순환 참조를 세터로 바꾸면 설계가 해결될까 설명하기","객체 상태과 요율 공급원의 단계별 변화 비교하기"]
sources: [["Spring 의존성 주입","https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html"]]
section: ["spring","컨테이너와 빈",40]
exercise:
  title: Spring 의존성 주입 실습
  input: 비교 조건
  labels:
    - 객체 상태
    - 요율 공급원
  scenarios:
    - option: 생성자 주입
      stages:
        - action: 생성자 호출
          why: 인수를 준비해야 객체 생성이 시작됩니다.
          values:
            - 생성 중
            - 생성자 인수
        - action: 생성 완료
          why: 필수 값이 생성 과정에서 연결됩니다.
          values:
            - 즉시 사용 가능
            - 연결됨
    - option: 세터 주입
      stages:
        - action: 기본 객체 생성
          why: 필드가 기본값을 가지거나 주입 전입니다.
          values:
            - 생성됨
            - 기본값
        - action: 세터 호출
          why: 컨테이너가 설정 값을 전달합니다.
          values:
            - 설정 완료
            - 연결됨
    - option: 필드 주입
      stages:
        - action: 기본 객체 생성
          why: new만 호출하면 컨테이너 처리가 없습니다.
          values:
            - 생성됨
            - 비어 있음
        - action: 컨테이너 주입
          why: 관리되는 빈에서 필드를 채운 뒤 초기화로 넘어갑니다.
          values:
            - 주입 완료
            - 연결됨
review:
  title: 객체 두 개의 생성 순서 비교
  requestLabel: 생성자 의존성
  resultLabel: 컨테이너 조립
  examples:
    - condition: 서로 필요
      input: |-
        A(B) 
        B(A)
      output: 일반 생성자 조립에서 순환 참조 오류
      explanation: 양쪽에 필요한 값이 먼저 완성되어야 합니다.
    - condition: 공통 책임으로 분리
      input: |-
        A(Reader) 
        B(Reader) 
        Reader는 독립
      output: 'Reader → A, B 순으로 생성'
      explanation: 대상을 새 책임으로 추출해 순환이 없어집니다.
---

> **짧은 답변 가이드**  
> 생성자 주입은 필수 의존성을 생성 시점에 드러냅니다. 세터와 필드 주입은 인스턴스가 만들어진 뒤 의존성을 채웁니다.

## 동작 원리

생성자 인수는 일반 Java 코드에서도 전달해야 하므로 컨테이너 없이 단위 테스트하기 쉽습니다. 세터 주입은 기본값이 있는 선택적 설정에도 사용할 수 있습니다. 필드 주입은 선언은 짧지만 외부에서 객체를 만들 때 해당 필드가 채워진다는 보장이 없고 의존성이 생성자 시그니처에 드러나지 않습니다.

## 조건을 바꿔 비교하기

가격 계산기가 요율 공급원을 요구하는 상황입니다. 생성자, 세터, 필드 세 조건에서 객체 생성 직후 어떤 상태인지 확인하세요. 컨테이너가 관리하는 세터와 필드 주입은 정상적인 빈 사용 전에 적용됩니다.

::lab(case)

## 실무에서 확인하기

두 생성자가 상대 인스턴스 완성을 동시에 요구하면 누가 먼저 만들어질지 정할 수 없습니다. 지연 참조로 당장 생성을 넘길 수 있어도 업무 책임의 순환은 남습니다. 공유 조회를 별도 포트나 객체로 분리할 수 있는지 살펴보세요.

::lab(review)

### 필드 주입으로 바꾸면 순환 참조가 항상 해결될까?

컨테이너와 프록시 설정에 따라 가능 여부가 다르고, 호출의 상호 의존은 여전히 남습니다.

## 꼬리질문과 해설

### 생성자 순환 참조를 세터로 바꾸면 설계가 해결될까?

생성 시점의 제약은 달라질 수 있지만 상호 의존은 남습니다. 공통 책임을 꺼내거나 호출 방향을 단순화할 수 있는지 확인합니다.
