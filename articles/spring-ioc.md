---
slug: "spring-ioc"
title: "누가 객체를 만들고 의존성을 연결할까?"
category: "Spring"
summary: "IoC 컨테이너는 어떤 객체를 생성하고 연결할지 설정에서 읽습니다. 비즈니스 객체는 필요한 의존성을 받습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring IoC","Spring"]
cover: "topic"
checks: ["모든 객체를 빈으로 등록해야 할까 설명하기","객체를 조립하는 곳과 서비스의 의존성의 단계별 변화 비교하기"]
sources: [["Spring IoC 컨테이너","https://docs.spring.io/spring-framework/reference/core/beans.html"]]
section: ["spring","컨테이너와 빈",10]
exercise:
  title: Spring IoC 실습
  input: 비교 조건
  labels:
    - 객체를 조립하는 곳
    - 서비스의 의존성
  scenarios:
    - option: 수동 팩토리
      stages:
        - action: 설정 읽기
          why: 팩토리가 발송기를 고릅니다.
          values:
            - 애플리케이션 팩토리
            - 결정 전
        - action: 직접 생성자 호출
          why: 팩토리가 발송기를 생성해 서비스에 전달합니다.
          values:
            - 애플리케이션 팩토리
            - MailSender
    - option: Spring 컨테이너
      stages:
        - action: 정의 등록
          why: 테스트 프로필의 BeanDefinition이 후보로 등록됩니다.
          values:
            - ApplicationContext
            - 결정 전
        - action: 의존성 연결
          why: 컨테이너가 같은 서비스 생성자에 테스트 빈을 전달합니다.
          values:
            - ApplicationContext
            - RecordingSender
review:
  title: 같은 인터페이스에 공급자가 두 개라면?
  requestLabel: 등록 빈과 생성자 계약
  resultLabel: 컨테이너 조립 결과
  examples:
    - condition: 후보 지정 없음
      input: |-
        Sender: mailSender, archiveSender 
        단건 Sender 주입, 우선 후보 등 없음
      output: |-
        조립 실패 
        고유한 후보 없음
      explanation: 같은 계약을 구현했다는 이유로 임의 객체를 고르면 조립 결과가 불명확합니다.
    - condition: 한정자 지정
      input: |-
        같은 후보 2개 
        @Qualifier("archiveSender") 조건
      output: archiveSender를 주입
      explanation: 선택 규칙을 생성자 계약에서 드러냅니다.
---

> **짧은 답변 가이드**  
> IoC 컨테이너는 어떤 객체를 생성하고 연결할지 설정에서 읽습니다. 비즈니스 객체는 필요한 의존성을 받습니다.

## 동작 원리

조립 코드가 직접 new로 의존성 트리를 만들 수 있습니다. Spring을 쓰면 BeanDefinition으로 등록된 설정을 보고 컨테이너가 인스턴스를 준비하고 생성자 인수를 연결합니다. BeanDefinition은 객체 자체와 구분되며, 생성 시점은 스코프와 지연 설정의 영향을 받습니다. 이 예에서는 즉시 생성되는 싱글턴만 다룹니다.

## 조건을 바꿔 비교하기

메시지 서비스를 메일 발송기 또는 테스트 기록기로 조립합니다. 서비스 클래스가 같은 상태에서 조립 위치의 차이에 주목하세요.

::lab(case)

## 실무에서 확인하기

IoC 컨테이너는 정의를 등록하고 인스턴스를 생성한 뒤 협력 객체를 연결합니다. 여러 빈이 같은 의존성 타입을 만족한다면 이름·한정자·우선 후보 같은 설정으로 의도를 표현해야 합니다.

::lab(review)

### 어떤 구현체가 들어올지 주입 순서에 맡겨도 될까?

후보를 명확히 선택하거나 컬렉션으로 여러 구현을 받으며 순서가 필요한 경우 정책을 지정합니다.

## 꼬리질문과 해설

### 모든 객체를 빈으로 등록해야 할까?

아닙니다. 요청에서 임시로 만드는 값 객체나 단순 계산 객체는 직접 만들 수 있습니다. 앱의 구성요소로 공유하거나 수명·의존성을 관리할 대상부터 컨테이너에 맡깁니다.
