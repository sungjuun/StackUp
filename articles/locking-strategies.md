---
slug: "locking-strategies"
title: "동시에 예약을 수정하면 누가 기다릴까?"
category: "데이터베이스"
summary: "비관적 락은 갱신 전에 충돌 대상을 잠그고, 낙관적 락은 쓰는 순간 버전이 달라졌는지 확인합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["비관적 락과 낙관적 락","데이터베이스"]
cover: "index"
checks: ["충돌이 적어도 버전 검사 후 무한 재시도를 해도 될까 설명하기","요청 A과 요청 B의 단계별 변화 비교하기"]
sources: [["PostgreSQL 행 잠금","https://www.postgresql.org/docs/current/explicit-locking.html"],["Jakarta Persistence 잠금과 버전","https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2"]]
section: ["database","트랜잭션",30]
exercise:
  title: 비관적 락과 낙관적 락 실습
  input: 비교 조건
  labels:
    - 요청 A
    - 요청 B
  scenarios:
    - option: 행 잠금
      stages:
        - action: A가 행 잠금 획득
          why: B가 같은 행에 쓰려면 트랜잭션 종료까지 대기합니다.
          values:
            - 갱신 중
            - 락 대기
        - action: A가 커밋
          why: B는 새 행 상태를 읽고 이미 예약된 좌석을 확인합니다.
          values:
            - 예약 확정
            - 다른 좌석 안내
    - option: 버전 확인
      stages:
        - action: 둘 다 버전 3을 읽음
          why: 읽기 시점에는 아직 충돌을 막지 않습니다.
          values:
            - 버전 3 보유
            - 버전 3 보유
        - action: A가 버전 4로 갱신
          why: B의 같은 버전 조건은 더 이상 맞지 않습니다.
          values:
            - 예약 확정 · v4
            - UPDATE 0행 · 재조회
review:
  title: 예약 충돌에서 두 요청의 대기 비용
  requestLabel: 충돌 처리 정책
  resultLabel: 두 번째 호출의 관찰
  examples:
    - condition: 짧은 행 잠금
      input: |-
        SELECT ... FOR UPDATE 
        상태 읽기·변경만 트랜잭션에서
      output: 대기 후 최신 예약 상태를 재검사
      explanation: 잠금이 풀렸다는 사실이 좌석이 비었다는 뜻은 아닙니다.
    - condition: 버전 조건과 제한된 재시도
      input: |-
        UPDATE ... WHERE version=3 
        갱신 0행이면 최신 값 조회
      output: 충돌 즉시 반환 또는 정책에 맞춰 재시도
      explanation: 잠금을 기다리지 않는 모델이어도 충돌을 판단하는 후속 비용이 생깁니다.
---

> **짧은 답변 가이드**  
> 비관적 락은 갱신 전에 충돌 대상을 잠그고, 낙관적 락은 쓰는 순간 버전이 달라졌는지 확인합니다.

## 동작 원리

같은 좌석의 상태를 두 사람이 바꾼다면 SELECT FOR UPDATE는 선점한 트랜잭션이 끝날 때까지 다른 갱신을 기다리게 합니다. 버전 방식에서는 둘 다 읽을 수 있지만 WHERE version = 이전값과 버전 증가를 한 UPDATE에 넣어 기존 읽기가 낡았는지 확인합니다. 성공하면 한 행, 버전이 달라졌으면 갱신 행 0개가 될 수 있습니다.

## 조건을 바꿔 비교하기

좌석 버전 3을 두 요청이 동시에 편집합니다. 두 번째 요청이 어느 단계에서 기다리거나 실패하는지 비교하세요. 잠금 모드의 대기 후에는 새 상태가 예약 가능한지 다시 확인합니다.

::lab(case)

## 실무에서 확인하기

충돌이 잦으면 낙관적 재시도가 연쇄 부하를 만들 수 있습니다. 비관적 방식은 실패를 줄일 수 있지만 긴 외부 호출을 같은 잠금 안에 두면 대기열이 생깁니다. 소요 시간, 충돌률, 재시도 횟수를 함께 기록해야 합니다.

::lab(review)

### 충돌장애 때 무조건 방식을 바꾸어야 할까?

락 점유 시간과 대상의 범위를 줄이거나 예약 작업의 멱등 키로 반복 요청을 합치는 조정도 있습니다.

## 꼬리질문과 해설

### 충돌이 적어도 버전 검사 후 무한 재시도를 해도 될까?

재시도 한도와 시간 제한을 둡니다. 최신 데이터에 기존 의도를 적용해도 되는지 검토하고, 중복되면 안 되는 외부 작업은 별도 키로 관리합니다.
