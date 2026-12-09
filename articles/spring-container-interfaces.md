---
slug: "spring-container-interfaces"
title: "컨테이너 인터페이스에 따라 쓸 수 있는 기능은?"
category: "Spring"
summary: "BeanFactory는 빈 검색과 생성을 위한 기반입니다. ApplicationContext는 그 기반에 이벤트, 메시지, 리소스와 애플리케이션 초기화 관례를 더합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["BeanFactory와 ApplicationContext","Spring"]
cover: "topic"
checks: ["ApplicationContext의 모든 빈은 앱 시작과 함께 만들어질까 설명하기","초기화 시점과 오류가 드러나는 위치의 단계별 변화 비교하기"]
sources: [["Spring BeanFactory API","https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html"]]
section: ["spring","컨테이너와 빈",30]
exercise:
  title: BeanFactory와 ApplicationContext 실습
  input: 비교 조건
  labels:
    - 초기화 시점
    - 오류가 드러나는 위치
  scenarios:
    - option: 단순 BeanFactory
      stages:
        - action: 정의 등록
          why: 정의가 있어도 아직 getBean을 호출하지 않았습니다.
          values:
            - 등록만 완료
            - 미확인
        - action: 첫 빈 조회
          why: 생성을 시도하면서 누락된 의존성이 드러납니다.
          values:
            - getBean
            - 호출자에게 오류
    - option: ApplicationContext
      stages:
        - action: 컨텍스트 갱신
          why: 즉시 초기화 대상 싱글턴을 준비합니다.
          values:
            - refresh
            - 의존성 확인
        - action: 빈 생성 실패
          why: 서비스를 사용하기 전에 초기화가 실패합니다.
          values:
            - refresh 중단
            - 기동 단계 오류
review:
  title: 후처리 준비 전후의 빈 생성
  requestLabel: 같은 BeanPostProcessor 설정
  resultLabel: 실행 관측
  examples:
    - condition: ApplicationContext
      input: |-
        후처리기 빈 정의 
        컨텍스트 refresh 후 서비스 조회
      output: 서비스 생성 때 후처리 적용
      explanation: 컨텍스트가 후처리기를 감지해 연결합니다.
    - condition: 직접 조립한 BeanFactory
      input: |-
        후처리기 정의만 있음 
        명시적 등록 전 서비스 조회
      output: 이 사례의 서비스에서 후처리 미적용
      explanation: 직접 관리 시 등록 책임과 초기화 순서를 확인합니다.
---

> **짧은 답변 가이드**  
> BeanFactory는 빈 검색과 생성을 위한 기반입니다. ApplicationContext는 그 기반에 이벤트, 메시지, 리소스와 애플리케이션 초기화 관례를 더합니다.

## 동작 원리

BeanFactory 계열 구현은 빈 정의를 보관하고 의존성을 해결합니다. ApplicationContext는 이 기능을 포함하고, 갱신 과정에서 등록된 후처리기를 적용하고 일반적인 즉시 초기화 싱글턴을 준비합니다. 단순 BeanFactory 사례에서는 필요한 구성 요소를 직접 등록하고 빈을 요구할 때 인스턴스 생성을 시작할 수 있습니다.

## 조건을 바꿔 비교하기

설정 오류가 있는 보고서 서비스를 예로 들고 두 컨테이너의 오류 관찰 시점을 비교하세요. 이 예의 컨텍스트 빈은 lazy가 아니며 컨텍스트 초기화를 완료하기 전에 의존성 해결을 시도합니다.

::lab(case)

## 실무에서 확인하기

ApplicationContext는 BeanPostProcessor 빈을 감지해 관리 생명주기에서 적용합니다. 저수준 BeanFactory를 직접 구성할 때는 필요한 후처리기를 적절한 생성 시점 이전에 등록합니다. 후처리기 빈 정의가 있다는 사실과 실제 처리기에 추가됐다는 사실이 다릅니다.

::lab(review)

### 이미 생성한 빈에 나중에 후처리기를 추가하면?

앞서 생성한 객체가 자동으로 다시 구성된다고 가정하기 어렵습니다. 필요한 처리기를 빈 생성 전에 준비합니다.

## 꼬리질문과 해설

### ApplicationContext의 모든 빈은 앱 시작과 함께 만들어질까?

일반적인 즉시 초기화 싱글턴은 시작할 때 준비합니다. 지연 초기화나 prototype, 요청 스코프 빈의 생성 시점은 다릅니다.
