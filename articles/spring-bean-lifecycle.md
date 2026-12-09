---
slug: "spring-bean-lifecycle"
title: "빈이 준비되었다고 말할 수 있는 시점은 언제일까?"
category: "Spring"
summary: "빈은 생성과 의존성 주입, 초기화, 사용, 소멸 단계를 거칩니다. 컨테이너가 소멸까지 관리하는 범위는 스코프에 따라 다릅니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 빈 생명주기","Spring"]
cover: "topic"
checks: ["초기화 메서드에서 자기 빈의 AOP를 기대해도 될까 설명하기","빈의 상태과 자원 정리 책임의 단계별 변화 비교하기"]
sources: [["Spring 생명주기 콜백","https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html"]]
section: ["spring","컨테이너와 빈",70]
exercise:
  title: Spring 빈 생명주기 실습
  input: 비교 조건
  labels:
    - 빈의 상태
    - 자원 정리 책임
  scenarios:
    - option: 싱글턴
      stages:
        - action: 주입과 초기화
          why: 설정을 받고 열기 콜백이 버퍼를 준비합니다.
          values:
            - 준비 완료
            - 컨테이너
        - action: 컨텍스트 종료
          why: 등록된 소멸 콜백을 호출합니다.
          values:
            - 닫힘
            - 정리 완료
    - option: prototype
      stages:
        - action: 조회와 초기화
          why: 인스턴스를 한 번 만들고 호출자에게 전달합니다.
          values:
            - 준비 완료
            - 호출자
        - action: 컨텍스트 종료
          why: 전달 후 인스턴스의 소멸 콜백은 자동 관리되지 않습니다.
          values:
            - 호출자가 닫아야 함
            - 호출자
review:
  title: 초기화 뒤 호출자는 어떤 객체를 받을까?
  requestLabel: 빈 처리 설정
  resultLabel: 컨테이너에서 돌려준 객체
  examples:
    - condition: 후처리기 없이 등록
      input: 의존성 설정 → initMethod → 조회
      output: 초기화된 대상 객체
      explanation: 초기화 콜백이 자원을 준비합니다.
    - condition: 초기화 후 감싸는 프로세서
      input: 의존성 설정 → initMethod → 후처리
      output: 대상을 감싼 프록시
      explanation: 초기화 이후 연결된 외부 참조와 타깃 내부 호출 위치는 다릅니다.
---

> **짧은 답변 가이드**  
> 빈은 생성과 의존성 주입, 초기화, 사용, 소멸 단계를 거칩니다. 컨테이너가 소멸까지 관리하는 범위는 스코프에 따라 다릅니다.

## 동작 원리

초기화 콜백은 의존성이 연결된 이후에 필요한 검증이나 준비를 합니다. @PostConstruct 또는 initMethod 같은 방법을 사용할 수 있습니다. 종료할 때 싱글턴의 @PreDestroy나 destroyMethod가 자원 해제에 쓰입니다. prototype은 컨테이너가 생성과 초기화를 맡지만 이후 정리는 보통 소유자가 맡습니다.

## 조건을 바꿔 비교하기

버퍼를 가진 내보내기 서비스의 초기화·정리 책임을 비교합니다. 모델은 정상적인 컨텍스트 종료를 가정합니다. 강제 종료 상황에서 종료 콜백이 반드시 실행된다고 전제하지 마세요.

::lab(case)

## 실무에서 확인하기

초기화 메서드는 주입이 끝난 뒤 실행됩니다. 서로 다른 초기화 콜백을 모두 설정했다면 Spring의 라이프사이클 순서를 따릅니다. 후처리기는 초기화 전후에 빈을 관찰하거나 완성된 참조를 포장할 수 있습니다. 모든 초기화 콜백이 자신의 프록시를 사용한다고 가정하지 않습니다.

::lab(review)

### 느린 외부 접속을 초기화 콜백에 넣으면 어떤 영향을 줄까?

앱이 빈을 생성하며 기다리므로 시작과 오류 노출 시점이 달라집니다. 실패가 시작을 막아야 하는지와 타임아웃을 정합니다.

## 꼬리질문과 해설

### 초기화 메서드에서 자기 빈의 AOP를 기대해도 될까?

초기화 중 호출은 완성된 빈의 외부 프록시 경로와 다를 수 있습니다. 반드시 애플리케이션이 시작된 뒤 호출할 동작은 적절한 시작 이벤트와 외부 빈 경계를 사용합니다.
