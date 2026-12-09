---
slug: "spring-transaction-propagation"
title: "트랜잭션 안에서 다른 서비스를 부르면 무슨 일이 생길까?"
category: "Spring"
summary: "REQUIRED는 기존 물리 트랜잭션에 참여합니다. REQUIRES_NEW는 별도 물리 트랜잭션을 열고, NESTED는 지원되는 경우 같은 트랜잭션의 저장점을 이용합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring 트랜잭션 전파","Spring"]
cover: "topic"
checks: ["REQUIRES_NEW가 언제나 더 안전할까 설명하기","내부 변경과 외부 커밋 결과의 단계별 변화 비교하기"]
sources: [["Spring 전파 의미","https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html"]]
section: ["spring","트랜잭션 경계",10]
exercise:
  title: Spring 트랜잭션 전파 실습
  input: 비교 조건
  labels:
    - 내부 변경
    - 외부 커밋 결과
  scenarios:
    - option: REQUIRED
      stages:
        - action: 내부 실패
          why: 같은 물리 트랜잭션을 롤백 전용으로 표시합니다.
          values:
            - 롤백 전용
            - 커밋 시도 전
        - action: 외부 커밋 시도
          why: 공유 트랜잭션은 확정할 수 없습니다.
          values:
            - 취소
            - UnexpectedRollbackException
    - option: REQUIRES_NEW
      stages:
        - action: 내부 실패
          why: 별도 트랜잭션에서 쿠폰 변경을 되돌립니다.
          values:
            - 내부만 롤백
            - 외부 재개
        - action: 외부 커밋
          why: 외부가 예외를 처리했다는 조건에서 주문을 확정합니다.
          values:
            - 쿠폰 없음
            - 주문 저장
    - option: NESTED
      stages:
        - action: 내부 실패
          why: 같은 트랜잭션의 저장점으로 되돌립니다.
          values:
            - 저장점 이후 취소
            - 외부 변경 유지
        - action: 외부 커밋
          why: 남아 있는 주문 변경만 확정합니다.
          values:
            - 쿠폰 없음
            - 주문 저장
review:
  title: 기존 트랜잭션 유무에 따라 실행 가능 여부
  requestLabel: 호출 조건과 전파 속성
  resultLabel: 작업 안의 트랜잭션
  examples:
    - condition: 외부 경계 없음 + MANDATORY
      input: |-
        worker() → audit() 
        현재 트랜잭션 없음
      output: |-
        진입 거부 
        기존 트랜잭션 필요
      explanation: 내부에서 자동으로 새 트랜잭션을 여는 규칙이 아닙니다.
    - condition: 외부 경계 있음 + NOT_SUPPORTED
      input: T1 활성 상태에서 조회 호출
      output: |-
        T1 일시 중단 
        내부 작업은 트랜잭션 밖
      explanation: 내부 작업이 끝나면 원래 경계를 재개합니다.
    - condition: 외부 경계 있음 + NEVER
      input: T1 활성 상태에서 진입
      output: |-
        진입 거부 
        활성 트랜잭션과 계약 충돌
      explanation: 트랜잭션 없이 동작해야 하는 메서드 정책을 명시합니다.
---

> **짧은 답변 가이드**  
> REQUIRED는 기존 물리 트랜잭션에 참여합니다. REQUIRES_NEW는 별도 물리 트랜잭션을 열고, NESTED는 지원되는 경우 같은 트랜잭션의 저장점을 이용합니다.

## 동작 원리

논리적인 메서드 경계와 JDBC 트랜잭션 경계를 구분해야 합니다. REQUIRED 내부 작업이 롤백 전용을 지시하면 외부가 최종 커밋할 수 없습니다. REQUIRES_NEW는 기존 자원을 보유한 채 별도 자원이 필요할 수 있어 풀이 작으면 대기합니다. NESTED의 내부 롤백은 저장점까지만 되돌릴 수 있으나 외부가 롤백하면 내부 변경도 사라집니다.

## 조건을 바꿔 비교하기

주문 작업이 선택적 쿠폰 적용을 다른 빈으로 위임합니다. 내부에서 실패하고 외부가 계속 커밋을 시도하는 상황입니다. 실제 예외 분류와 매니저 지원 여부는 설정에 따라 다르므로 이 모델은 내부 예외가 롤백 조건을 충족한다고 가정합니다.

::lab(case)

## 실무에서 확인하기

전파 속성은 시작 방법 외에 트랜잭션 사용을 강제하거나 금지할 수 있습니다. MANDATORY는 기존 트랜잭션이 필요하고 NEVER는 있으면 실행을 거부합니다. SUPPORTS는 있으면 참여하고, NOT_SUPPORTED는 기존 것을 중단시킨 뒤 트랜잭션 없이 수행합니다.

::lab(review)

### NOT_SUPPORTED와 REQUIRES_NEW의 차이는?

둘 다 기존 트랜잭션을 잠시 중단할 수 있지만, 새 범위에서 전자는 트랜잭션 없이 실행하고 후자는 새 트랜잭션을 시도합니다.

## 꼬리질문과 해설

### REQUIRES_NEW가 언제나 더 안전할까?

내부 성공 결과가 외부 실패 뒤에도 남을 수 있습니다. 주문과 선택 부가 작업이 함께 취소되어야 하는지 먼저 결정합니다.
