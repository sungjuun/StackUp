---
slug: "spring-bean-scope"
title: "요청 두 개가 같은 빈 인스턴스를 받을까?"
category: "Spring"
summary: "싱글턴은 컨테이너의 같은 빈 정의에서 인스턴스를 공유합니다. prototype은 요청할 때마다, request 스코프는 HTTP 요청마다 인스턴스를 구분합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 빈 스코프","Spring"]
cover: "topic"
checks: ["prototype을 싱글턴 생성자에 넣으면 메서드 호출마다 새 객체일까 설명하기","요청 A의 조회 두 번과 요청 B의 조회의 단계별 변화 비교하기"]
sources: [["Spring 빈 스코프","https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html"]]
section: ["spring","컨테이너와 빈",60]
exercise:
  title: Spring 빈 스코프 실습
  input: 비교 조건
  labels:
    - 요청 A의 조회 두 번
    - 요청 B의 조회
  scenarios:
    - option: 싱글턴
      stages:
        - action: A 조회
          why: 한 빈 정의의 인스턴스를 공유합니다.
          values:
            - 'S1, S1'
            - 아직 없음
        - action: B 조회
          why: 요청이 바뀌어도 같은 컨테이너 인스턴스입니다.
          values:
            - 'S1, S1'
            - S1
    - option: request
      stages:
        - action: A 조회
          why: 같은 요청에서 요청 전용 객체를 공유합니다.
          values:
            - 'R1, R1'
            - 아직 없음
        - action: B 조회
          why: 새 HTTP 요청에서 새 인스턴스를 얻습니다.
          values:
            - 'R1, R1'
            - R2
    - option: prototype
      stages:
        - action: A 조회
          why: 컨테이너에서 직접 조회할 때마다 생성합니다.
          values:
            - 'P1, P2'
            - 아직 없음
        - action: B 조회
          why: 새 조회도 독립적인 인스턴스입니다.
          values:
            - 'P1, P2'
            - P3
review:
  title: '같은 사용자, 서로 다른 HTTP 요청'
  requestLabel: 빈 스코프와 요청 시점
  resultLabel: 인스턴스 관측
  examples:
    - condition: request
      input: |-
        세션 S, 요청 R1과 R2 
        각각 상태 객체 조회
      output: |-
        R1 → 객체 A 
        R2 → 객체 B
      explanation: 같은 세션이어도 요청 경계는 다릅니다.
    - condition: session
      input: |-
        세션 S, 요청 R1과 R2 
        같은 상태 빈 조회
      output: |-
        R1 → 객체 A 
        R2 → 객체 A
      explanation: 해당 세션이 유효한 동안 같은 범위를 사용합니다.
---

> **짧은 답변 가이드**  
> 싱글턴은 컨테이너의 같은 빈 정의에서 인스턴스를 공유합니다. prototype은 요청할 때마다, request 스코프는 HTTP 요청마다 인스턴스를 구분합니다.

## 동작 원리

싱글턴은 JVM 전체의 절대적인 하나라는 뜻이 아닙니다. 서로 다른 컨텍스트나 빈 정의는 독립입니다. 요청별 데이터를 싱글턴 필드에 두면 요청 사이에서 값이 섞일 수 있습니다. 요청 스코프 의존성을 싱글턴에 연결할 때는 현재 요청의 객체를 찾는 프록시나 공급자를 사용할 수 있습니다.

## 조건을 바꿔 비교하기

요청 ID를 담는 컨텍스트를 A와 B가 찾습니다. 모델은 요청 하나에서 두 번 조회하고 다음 요청에서 한 번 조회합니다. HTTP 요청 스코프일 때 요청 내부에서 같은 객체가 유지되는지 보세요.

::lab(case)

## 실무에서 확인하기

request는 한 HTTP 요청에서, session은 한 HTTP 세션 범위에서 객체를 사용합니다. 싱글턴에 더 짧은 수명의 빈을 의존하게 하면 현재 범위의 인스턴스를 찾는 프록시나 공급자를 활용할 수 있습니다.

::lab(review)

### 싱글턴 생성자에서 prototype을 한 번 받으면 매번 새 객체일까?

일반 직접 주입은 한 번 해결됩니다. 호출할 때 가져와야 한다면 ObjectProvider 등을 사용합니다.

## 꼬리질문과 해설

### prototype을 싱글턴 생성자에 넣으면 메서드 호출마다 새 객체일까?

직접 주입은 보통 싱글턴을 만들 때 한 번 해결됩니다. 매번 새 인스턴스가 필요하면 호출 시점에 공급자나 조회 메커니즘을 사용합니다.
