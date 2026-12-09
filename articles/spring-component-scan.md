---
slug: "spring-component-scan"
title: "스캔 시작 위치를 바꾸면 어떤 빈이 등록될까?"
category: "Spring"
summary: "컴포넌트 스캔은 지정한 기준 패키지와 포함·제외 조건에서 빈 후보를 발견합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 컴포넌트 스캔","Spring"]
cover: "topic"
checks: ["패키지를 넓게 잡으면 항상 편할까 설명하기","스캔 범위과 발견한 빈의 단계별 변화 비교하기"]
sources: [["Spring 컴포넌트 스캔과 필터","https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html"]]
section: ["spring","컨테이너와 빈",50]
exercise:
  title: Spring 컴포넌트 스캔 실습
  input: 비교 조건
  labels:
    - 스캔 범위
    - 발견한 빈
  scenarios:
    - option: app.orders에서 시작
      stages:
        - action: 패키지 탐색
          why: 하위에 있는 주문 서비스가 후보입니다.
          values:
            - app.orders 하위
            - OrderService
        - action: 스캔 종료
          why: 형제 패키지는 지나가지 않습니다.
          values:
            - app.shared 제외
            - Formatter 미등록
    - option: app에서 시작
      stages:
        - action: 패키지 탐색
          why: orders와 shared 모두 하위입니다.
          values:
            - app 하위
            - OrderService
        - action: 추가 후보 등록
          why: shared에서 포맷터도 발견합니다.
          values:
            - app.shared 포함
            - OrderService · Formatter
review:
  title: 클래스패스에 있어도 빈 후보에서 빠지는 경우
  requestLabel: 기준 범위와 필터
  resultLabel: 등록 결과
  examples:
    - condition: 기본 스캔
      input: |-
        app.service 하위 
        @Service Worker, @Component DemoWorker
      output: Worker와 DemoWorker 후보
      explanation: 둘 다 범위 안의 기본 스테레오타입입니다.
    - condition: 테스트 어댑터 제외
      input: |-
        같은 범위 
        DemoWorker에 적용되는 excludeFilters
      output: Worker만 후보
      explanation: 클래스가 클래스패스에 남아도 정의가 만들어지지 않습니다.
---

> **짧은 답변 가이드**  
> 컴포넌트 스캔은 지정한 기준 패키지와 포함·제외 조건에서 빈 후보를 발견합니다.

## 동작 원리

작성한 클래스가 @Component 또는 합성 스테레오타입을 사용하더라도 기준 패키지의 하위에 있어야 기본 스캔 대상이 됩니다. 스캐너는 후보 메타데이터를 읽어 정의를 등록합니다. 중복 이름이나 의존성 후보가 있다는 것은 발견 이후의 별도 문제입니다.

## 조건을 바꿔 비교하기

서비스는 app.orders, 포맷터는 app.shared에 있습니다. 기준을 app.orders에서 app으로 넓히면서 어떤 정의가 새로 등록되는지 비교하세요. 여기서는 추가 excludeFilters와 수동 등록이 없다고 가정합니다.

::lab(case)

## 실무에서 확인하기

컴포넌트 스캔은 기본 스테레오타입과 커스텀 필터를 사용해 후보를 고릅니다. 포함 필터가 있어도 패키지 범위가 바뀌지 않고, 제외 필터에 맞는 클래스는 후보에서 걸러집니다. 스캔 대상인지와 여러 후보가 주입에서 충돌하는 문제를 분리해 확인하세요.

::lab(review)

### 테스트 빈이 운영 컨텍스트에 들어오면?

스캔 패키지, 프로필과 명시적 설정 경계를 먼저 확인합니다. 단순 이름 변경만으로 등록 경계가 만들어지지는 않습니다.

## 꼬리질문과 해설

### 패키지를 넓게 잡으면 항상 편할까?

테스트용 구성이나 다른 모듈의 빈까지 끌어올 수 있습니다. 구체적인 공통 기준 패키지나 명시적 구성 가져오기로 의도를 드러냅니다.
