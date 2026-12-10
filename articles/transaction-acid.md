---
slug: "transaction-acid"
title: "송금 도중 실패하면 저장 상태는 어떻게 될까?"
category: "데이터베이스"
summary: "한 트랜잭션의 변경을 함께 확정하면 여러 행에 걸친 불변식을 지킬 수 있습니다. 오류가 나면 같은 트랜잭션의 변경 전체를 되돌릴 수 있습니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["트랜잭션과 ACID","데이터베이스"]
cover: "index"
sources:
  - - PostgreSQL 트랜잭션
    - 'https://www.postgresql.org/docs/current/tutorial-transactions.html'
  - - InnoDB의 ACID
    - 'https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html'
  - - PostgreSQL Write-Ahead Logging
    - 'https://www.postgresql.org/docs/current/wal-intro.html'
section: ["database","트랜잭션",10]
exercise:
  title: 트랜잭션과 ACID 실습
  input: 비교 조건
  labels:
    - 세션 안의 A / B
    - 외부에서 확정 잔액
  scenarios:
    - option: 정상 처리
      stages:
        - action: A 출금
          why: 현재 트랜잭션에서만 첫 변경이 보입니다.
          values:
            - 70 / 0
            - 100 / 0
        - action: B 입금
          why: 두 계좌의 합이 복구됐지만 아직 커밋하지 않았습니다.
          values:
            - 70 / 30
            - 100 / 0
        - action: 커밋
          why: 외부 조회에서 변경 전체를 볼 수 있습니다.
          values:
            - 70 / 30
            - 70 / 30
    - option: 입금 전에 실패
      stages:
        - action: A 출금
          why: 첫 변경을 적용했지만 아직 외부로 공개하지 않습니다.
          values:
            - 70 / 0
            - 100 / 0
        - action: 롤백
          why: 두 번째 변경이 실패해 이미 적용한 출금도 취소합니다.
          values:
            - 100 / 0
            - 100 / 0
review:
  title: 커밋 직전과 직후의 장애
  requestLabel: WAL과 응답 상태
  resultLabel: 장애 복구 결과
  examples:
    - condition: 커밋 전 중단
      input: |-
        잔액 수정 완료 
        유효한 커밋 레코드 없음
      output: |-
        업무 결과 미확정 
        정상 조회에서 트랜잭션 변경 보이지 않음
      explanation: 중간 상태가 커밋된 것으로 인정되지 않습니다.
    - condition: 내구 커밋 응답 뒤 중단
      input: |-
        커밋 로그 내구 기록 
        데이터 페이지는 아직 쓰기 전
      output: |-
        재시작 때 WAL 재현 
        확정 잔액 유지
      explanation: 로그가 내려간 시점과 데이터 페이지 쓰기 시점은 다릅니다.
widgets:
  acid:
    type: choice
    title: 네 가지 속성
    options:
    - label: Atomicity
      badge: 원자성
      tone: ok
      facts:
      - - 보장
        - 전부 또는 전무
      - - 구현
        - Undo 로그, 롤백
      note: 중간에 실패하면 이미 바꾼 값도 되돌립니다.
    - label: Consistency
      badge: 일관성
      tone: info
      facts:
      - - 보장
        - 제약 조건 유지
      - - 구현
        - PK·FK·CHECK + 애플리케이션 규칙
      note: 잔액이 음수가 되면 안 된다 같은 규칙을 지킵니다.
    - label: Isolation
      badge: 격리성
      tone: warn
      facts:
      - - 보장
        - 동시 실행 간섭 차단
      - - 구현
        - 잠금, MVCC, 격리 수준
      note: 다른 트랜잭션의 중간 상태를 보지 않습니다.
    - label: Durability
      badge: 지속성
      tone: ok
      facts:
      - - 보장
        - 커밋 후 영구 보존
      - - 구현
        - Redo 로그·WAL + fsync
      note: 커밋 응답 후 전원이 꺼져도 남습니다.
  atomic:
    type: sequence
    title: 송금 트랜잭션 처리
    actors:
    - 애플리케이션
    - DB 엔진
    - Undo 로그
    - 계좌 테이블
    variants:
    - label: 정상 커밋
      steps:
      - from: 0
        to: 1
        label: BEGIN
        note: 트랜잭션을 시작합니다.
      - from: 1
        to: 2
        label: A=100 기록
        note: 되돌릴 이전 값을 남깁니다.
      - from: 1
        to: 3
        label: 'A: 100 → 70'
        note: A 계좌에서 30을 뺍니다.
      - from: 1
        to: 3
        label: 'B: 50 → 80'
        note: B 계좌에 30을 더합니다.
      - from: 0
        to: 1
        label: COMMIT
        tone: ok
        note: 두 변경이 함께 보입니다. 합계 150 유지.
    - label: 중간 실패
      steps:
      - from: 1
        to: 2
        label: A=100 기록
        note: 실패해도 되돌릴 수 있게 이전 값을 남깁니다.
      - from: 1
        to: 3
        label: 'A: 100 → 70'
        note: 아직 커밋 전입니다.
      - from: 1
        to: 3
        label: B 갱신 중 오류
        tone: bad
        note: B 계좌가 잠겨 있거나 제약 위반입니다.
      - from: 2
        to: 3
        label: 'ROLLBACK: A ← 100'
        tone: warn
        note: Undo 로그로 A를 되돌립니다. 합계 150 유지.
  isolation:
    type: sequence
    title: 송금 중 합계 조회
    actors:
    - 송금 트랜잭션
    - 계좌 테이블
    - 합계 조회 세션
    variants:
    - label: 격리 없음
      steps:
      - from: 0
        to: 1
        label: 'A: 100 → 70'
        note: B는 아직 50입니다.
      - from: 2
        to: 1
        label: SELECT SUM
        tone: bad
        note: 70 + 50 = 120. 30이 사라진 것처럼 보입니다.
      - from: 0
        to: 1
        label: 'B: 50 → 80, COMMIT'
        note: 두 변경이 함께 보이기 시작합니다.
    - label: 스냅샷 격리
      steps:
      - from: 0
        to: 1
        label: 'A: 100 → 70 (미커밋)'
        note: B는 아직 바뀌기 전입니다.
      - from: 2
        to: 1
        label: SELECT SUM
        tone: ok
        note: 커밋된 버전만 읽어 100 + 50 = 150.
      - from: 0
        to: 1
        label: COMMIT 후 재조회
        tone: ok
        note: 70 + 80 = 150.
  durable:
    type: sequence
    title: 커밋과 장애 복구
    actors:
    - 트랜잭션
    - 버퍼 풀
    - Redo 로그(디스크)
    - 데이터 파일
    variants:
    - label: 커밋
      steps:
      - from: 0
        to: 1
        label: 페이지 수정 (메모리)
        note: 더티 페이지가 됩니다.
      - from: 0
        to: 2
        label: 로그 기록 + fsync
        tone: ok
        note: 순차 쓰기라 빠릅니다.
      - from: 2
        to: 0
        label: 커밋 완료 응답
        tone: ok
        note: 데이터 파일은 아직 옛 값입니다.
      - from: 1
        to: 3
        label: 체크포인트 때 기록
        note: 나중에 모아서 씁니다.
    - label: 장애 후 재시작
      steps:
      - from: 1
        to: 1
        label: 전원 꺼짐
        tone: bad
        note: 메모리의 더티 페이지가 사라집니다.
      - from: 2
        to: 3
        label: Redo 재생
        tone: ok
        note: 커밋된 변경을 데이터 파일에 다시 적용합니다.
      - from: 2
        to: 3
        label: 미커밋 변경 Undo
        tone: warn
        note: 끝나지 않은 트랜잭션은 되돌립니다.
checks:
- 'ACID: 원자성·일관성·격리성·지속성, 여러 SQL을 하나의 작업으로 보장'
- '원자성: Undo 로그로 실패 시 이미 바꾼 값까지 롤백'
- '격리성: 잠금이나 MVCC로 중간 상태를 숨기고, 격리 수준으로 강도 조절'
- '지속성: 로그 선기록(WAL·Redo) + fsync 후 커밋 응답, 장애 시 로그 재생'
- '일관성: 제약 조건과 업무 규칙을 지키는 상태 전이, 애플리케이션 책임도 포함'
---

> **짧은 답변 가이드**  
> 한 트랜잭션의 변경을 함께 확정하면 여러 행에 걸친 불변식을 지킬 수 있습니다. 오류가 나면 같은 트랜잭션의 변경 전체를 되돌릴 수 있습니다.

## ACID — 트랜잭션이 지키는 네 가지 약속

트랜잭션은 여러 SQL을 하나의 논리적 작업으로 묶습니다. 데이터베이스는 이 작업에 네 가지를 약속합니다. 원자성(Atomicity)은 전부 반영되거나 전혀 반영되지 않음을, 일관성(Consistency)은 제약 조건을 지킨 상태에서 다른 유효한 상태로만 바뀜을, 격리성(Isolation)은 동시에 실행돼도 서로의 중간 상태를 보지 않음을, 지속성(Durability)은 커밋된 결과가 장애 후에도 남음을 뜻합니다.

::lab(w:acid)

## 원자성 — 절반만 반영된 송금은 없다

A 계좌에서 30을 빼고 B 계좌에 30을 더하는 두 UPDATE가 있습니다. 첫 UPDATE 뒤 서버가 죽거나 제약 조건 위반이 나면, 데이터베이스는 Undo 로그에 남긴 이전 값으로 A를 되돌립니다. 애플리케이션 입장에서는 두 변경이 모두 보이거나 하나도 보이지 않습니다.

::lab(w:atomic)

B 갱신 전에 실패하는 경우와 정상 커밋을 비교해 두 계좌의 잔액을 확인해 보세요.

::lab(case)

## 격리성 — 동시에 실행되는 트랜잭션이 부딪히지 않으려면

송금 트랜잭션이 A에서 30을 뺀 순간 다른 세션이 A와 B의 합계를 읽으면 30이 사라진 것처럼 보일 수 있습니다. 격리성은 이런 중간 상태를 막습니다. 데이터베이스는 잠금이나 MVCC 스냅샷으로 격리를 구현하며, 얼마나 엄격하게 막을지는 격리 수준으로 조절합니다. 엄격할수록 정합성은 높아지고 동시 처리량은 떨어집니다.

::lab(w:isolation)

## 지속성 — 커밋된 데이터는 사라지지 않는다

변경된 데이터 페이지를 커밋마다 디스크에 쓰면 무작위 쓰기가 많아 느립니다. 그래서 데이터베이스는 변경 내용을 먼저 로그(MySQL의 Redo 로그, PostgreSQL의 WAL)에 순차로 기록하고 fsync한 뒤 커밋 완료를 응답합니다. 데이터 페이지는 나중에 천천히 씁니다. 장애가 나면 재시작 시 로그를 재생해 커밋된 변경을 복구합니다.

::lab(w:durable)

데이터 페이지를 디스크에 쓰기 전에 장애가 나도 커밋이 남는 이유를 로그 순서로 확인해 보세요.

::lab(review)

### 데이터 페이지를 디스크에 안 썼다면 커밋이 사라질까?

복구에 필요한 로그가 안전하게 남아 있으면 재시작 때 변경을 재현할 수 있습니다. 저장 장치 손실까지 견디는 정책은 복제나 백업의 별도 조건입니다.

## 꼬리질문과 해설

### 커밋 응답을 못 받으면 실패라고 단정해도 될까?

서버가 먼저 커밋한 뒤 네트워크가 끊길 수 있습니다. 같은 업무 식별자로 처리 결과를 확인하고, 중복 송금을 막는 고유 제약이나 요청 결과 기록을 이용합니다.
