---
slug: "spring-transactional-proxy"
title: "같은 빈의 내부 호출에서 트랜잭션 경계는 어디일까?"
category: "Spring"
summary: "기본 프록시 모드에서 @Transactional은 프록시를 통과하는 외부 메서드 호출에 트랜잭션 경계를 적용합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring @Transactional 프록시","Spring"]
cover: "topic"
checks: ["자기 호출을 잡으려면 자기 프록시를 찾아야 할까 설명하기","호출 경로과 트랜잭션 상태의 단계별 변화 비교하기"]
sources:
  - - Spring 선언적 트랜잭션 애너테이션
    - >-
      https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html
  - - Spring 선언적 롤백 규칙
    - >-
      https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html
section: ["spring","트랜잭션 경계",20]
exercise:
  title: Spring @Transactional 프록시 실습
  input: 비교 조건
  labels:
    - 호출 경로
    - 트랜잭션 상태
  scenarios:
    - option: 같은 빈의 this 호출
      stages:
        - action: 정산 진입
          why: 외부 진입 메서드에는 트랜잭션 속성이 없습니다.
          values:
            - 타깃 정산 메서드
            - 외부 트랜잭션 없음
        - action: 기록 호출
          why: 타깃 내부에서 메서드를 직접 부릅니다.
          values:
            - this.record
            - 기록 메서드 속성 미적용
    - option: 별도 빈 프록시 호출
      stages:
        - action: 정산 진입
          why: 기록 책임이 다른 빈에 있습니다.
          values:
            - 정산 → 기록 프록시
            - 외부 트랜잭션 없음
        - action: 기록 호출
          why: 프록시가 트랜잭션을 시작한 후 타깃을 호출합니다.
          values:
            - 프록시 → record
            - 새 트랜잭션
review:
  title: 예외 타입이 바뀌면 DB 변경은?
  requestLabel: 프록시 경계와 예외
  resultLabel: 기본 트랜잭션 결과
  examples:
    - condition: RuntimeException 전파
      input: |-
        외부에서 @Transactional 호출 
        DB 쓰기 뒤 예외 전파
      output: 기본 정책에서 롤백
      explanation: 프록시가 분류 기준에 해당하는 예외를 봅니다.
    - condition: IOException 전파
      input: |-
        같은 외부 호출 
        별도 rollbackFor 없음
      output: 기본 정책에서는 커밋 시도 가능
      explanation: 체크 예외를 던졌다는 사실만으로 기본 롤백을 항상 요청하지 않습니다.
    - condition: IOException을 롤백 정책에 지정
      input: '@Transactional(rollbackFor=IOException.class)'
      output: 롤백
      explanation: 메서드 계약의 실패 분류가 실제 저장 결과로 이어집니다.
---

> **짧은 답변 가이드**  
> 기본 프록시 모드에서 @Transactional은 프록시를 통과하는 외부 메서드 호출에 트랜잭션 경계를 적용합니다.

## 동작 원리

빈 바깥에서 트랜잭션 대상 메서드를 부를 때 프록시는 트랜잭션을 열거나 합류한 뒤 타깃을 호출합니다. 타깃의 this 호출은 해당 메서드의 트랜잭션 속성을 다시 판정하지 않습니다. 이미 외부에서 열린 트랜잭션이 존재한다면 내부 코드가 그 트랜잭션에서 실행되는 경우와는 구분해야 합니다.

## 조건을 바꿔 비교하기

비트랜잭션인 정산 작업이 기록 메서드를 호출합니다. 같은 빈의 this 호출과 별도 빈 외부 호출을 바꿔 트랜잭션 활성 여부를 확인하세요. 여기서는 외부 트랜잭션이 없고 런타임 실패는 롤백 조건에 해당합니다.

::lab(case)

## 실무에서 확인하기

Spring 기본 롤백 규칙은 런타임 예외와 Error를 기준으로 합니다. 체크 예외에 롤백이 필요하면 정책을 명확하게 지정합니다. 예외를 잡아 정상 반환하면 프록시가 예외 전파를 관찰하지 못하므로 별도 롤백 여부를 생각해야 합니다.

::lab(review)

### 같은 빈 내부 호출에서 rollbackFor를 붙이면 적용될까?

해당 메서드를 프록시 경계로 진입하지 않으면 그 선언은 이번 호출에서 새로운 규칙으로 처리되지 않습니다.

## 꼬리질문과 해설

### 자기 호출을 잡으려면 자기 프록시를 찾아야 할까?

트랜잭션 단위를 별도 서비스 책임으로 분리하면 일반 생성자 의존성을 통해 경계가 드러납니다. 명시적 TransactionTemplate이 더 읽기 쉬운 작업도 있습니다.
