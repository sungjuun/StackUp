---
slug: "spring-bean-registration"
title: "애플리케이션의 구성 요소는 어떻게 등록할까?"
category: "Spring"
summary: "스캔, Java 설정의 @Bean, XML, 프로그래밍 API 등으로 빈 정의를 등록할 수 있습니다. 만든 객체가 컨테이너의 빈이 되려면 등록 경로가 있어야 합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 빈 등록","Spring"]
cover: "topic"
checks: ["설정에 없는 외부 클래스를 주입받을 수 있을까 설명하기","등록 경로과 빈 정의의 단계별 변화 비교하기"]
sources:
  - - Spring 클래스패스 스캔과 빈 등록
    - >-
      https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html
  - - Spring Java 구성 기본 개념
    - >-
      https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html
section: ["spring","컨테이너와 빈",20]
exercise:
  title: Spring 빈 등록 실습
  input: 비교 조건
  labels:
    - 등록 경로
    - 빈 정의
  scenarios:
    - option: 컴포넌트 스캔
      stages:
        - action: 대상 발견
          why: 설정한 패키지의 컴포넌트를 후보로 읽습니다.
          values:
            - 스캔
            - 포매터 클래스
        - action: 정의 등록
          why: 발견한 클래스를 사용해 생성할 빈 정의를 내놓습니다.
          values:
            - 스캔
            - localFormatter
    - option: '@Bean 팩토리'
      stages:
        - action: 설정 해석
          why: 설정 클래스에서 팩토리 메서드를 읽습니다.
          values:
            - Java 설정
            - 외부 라이브러리 팩토리
        - action: 정의 등록
          why: 메서드 이름을 기본 빈 이름으로 사용합니다.
          values:
            - Java 설정
            - externalFormatter
review:
  title: 팩토리 메서드를 누가 부르는가
  requestLabel: 구성 설정과 호출
  resultLabel: 의존성 인스턴스
  examples:
    - condition: full 설정의 직접 호출
      input: |-
        @Configuration 
        sender()가 formatter() 호출
      output: 싱글턴 formatter 참조 재사용
      explanation: 향상된 설정 객체에서 컨테이너가 빈 조회를 중개합니다.
    - condition: 설정 프록시 없이 직접 호출
      input: |-
        @Configuration(proxyBeanMethods=false) 
        sender()가 formatter() 호출
      output: formatter()의 팩토리 본문 직접 실행
      explanation: 메서드가 새 객체를 만들어 관리된 빈과 달라질 수 있습니다.
---

> **짧은 답변 가이드**  
> 스캔, Java 설정의 @Bean, XML, 프로그래밍 API 등으로 빈 정의를 등록할 수 있습니다. 만든 객체가 컨테이너의 빈이 되려면 등록 경로가 있어야 합니다.

## 동작 원리

직접 작성한 구성요소는 @Component와 스캔을 사용할 수 있습니다. 외부 라이브러리 클래스는 @Configuration 안의 @Bean 메서드에서 구성하기 쉽습니다. XML의 bean 정의와 GenericApplicationContext의 프로그래밍 등록도 정의를 컨테이너에 넣는 통로입니다. 어떤 방식에서도 같은 타입에 후보가 여러 개면 주입 대상 선택 규칙이 필요합니다.

## 조건을 바꿔 비교하기

날짜 포매터를 직접 만든 컴포넌트에서 공급하거나 외부 빌더로 구성합니다. 두 조건에서 등록된 이름과 의존성을 얻는 시점을 비교하세요. 코드에 애너테이션이 붙었다는 이유만으로 스캔 범위 밖의 클래스가 등록되지는 않습니다.

::lab(case)

## 실무에서 확인하기

기본 full @Configuration에서는 컨테이너가 설정 클래스를 향상해 같은 구성 안의 빈 메서드 호출을 관리된 빈 조회로 바꿀 수 있습니다. proxyBeanMethods=false 또는 일반 컴포넌트의 lite 호출은 Java 메서드 호출로 처리됩니다. 메서드 매개변수로 의존성을 받으면 이 차이에 기대지 않고 등록 빈을 명시할 수 있습니다.

::lab(review)

### 설정 프록시를 끈 뒤에도 같은 빈을 쓰려면?

@Bean 메서드의 매개변수에서 필요한 의존성을 받습니다. 조립은 컨테이너에 맡깁니다.

## 꼬리질문과 해설

### 설정에 없는 외부 클래스를 주입받을 수 있을까?

해당 클래스 인스턴스를 반환하는 @Bean이나 프로그래밍 등록을 제공해 보세요. 타입이 발견될 수 있도록 반환 타입도 의도에 맞게 선언합니다.
