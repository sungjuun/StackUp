---
slug: "transaction-isolation"
title: "두 트랜잭션이 같은 행을 읽으면 무엇을 보게 될까?"
category: "데이터베이스"
summary: "한 트랜잭션에서 두 번째 읽기에 새 커밋이 보이는지는 격리 수준과 제품이 사용하는 스냅샷 규칙에 달려 있습니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["PostgreSQL 격리 수준","데이터베이스"]
cover: "index"
sources: [["PostgreSQL 격리 수준","https://www.postgresql.org/docs/current/transaction-iso.html"]]
section: ["database","트랜잭션",20]
exercise:
  title: PostgreSQL 격리 수준 실습
  input: 비교 조건
  labels:
    - 세션 A에서 보이는 값
    - 세션 B 상태
  scenarios:
    - option: Read Committed
      stages:
        - action: A 첫 읽기
          why: B가 아직 커밋하지 않았습니다.
          values:
            - '10'
            - 갱신 전
        - action: B 커밋
          why: 다음 문장에서는 새 스냅샷을 잡습니다.
          values:
            - 다음 읽기 준비
            - 8 확정
        - action: A 두 번째 읽기
          why: 같은 트랜잭션이어도 새 커밋을 볼 수 있습니다.
          values:
            - '8'
            - 8 확정
    - option: Repeatable Read
      stages:
        - action: A 첫 읽기
          why: 트랜잭션에서 사용할 스냅샷을 잡습니다.
          values:
            - '10'
            - 갱신 전
        - action: B 커밋
          why: A의 스냅샷이 이동하지 않습니다.
          values:
            - 스냅샷 유지
            - 8 확정
        - action: A 두 번째 읽기
          why: A는 기존 스냅샷의 행을 다시 읽습니다.
          values:
            - '10'
            - 8 확정
review:
  title: 당직 두 사람의 교차 갱신
  requestLabel: 격리 정책과 두 세션의 판단
  resultLabel: 업무 불변식
  examples:
    - condition: Repeatable Read 예시
      input: |-
        두 세션 모두 당직 2명 읽음 
        A와 B가 각자 자신만 해제
      output: |-
        서로 다른 행 변경이 모두 확정될 수 있음 
        당직 0명 위험
      explanation: 각 세션은 같은 초기 스냅샷을 읽었지만 업무 제약은 두 행에 걸쳐 있습니다.
    - condition: Serializable 예시
      input: |-
        같은 교차 읽기와 쓰기 
        직렬 순서가 존재하지 않음
      output: |-
        트랜잭션 하나가 실패할 수 있음 
        전체 작업 재시도
      explanation: 정상적으로 커밋한 트랜잭션의 결과가 직렬 실행과 맞도록 충돌을 처리합니다.
widgets:
  anomalies:
    type: sequence
    title: 세 가지 읽기 이상
    actors:
    - 세션 A
    - 재고 테이블
    - 세션 B
    variants:
    - label: Dirty Read
      steps:
      - from: 2
        to: 1
        label: UPDATE stock=8 (미커밋)
        note: 세션 B가 아직 커밋하지 않았습니다.
      - from: 0
        to: 1
        label: SELECT → 8
        tone: bad
        note: 커밋되지 않은 값을 읽었습니다.
      - from: 2
        to: 1
        label: ROLLBACK
        tone: bad
        note: A가 읽은 8은 존재한 적 없는 값입니다.
    - label: Non-Repeatable Read
      steps:
      - from: 0
        to: 1
        label: SELECT → 10
        note: 처음 읽은 재고입니다.
      - from: 2
        to: 1
        label: UPDATE stock=8, COMMIT
        note: 세션 B가 재고를 바꾸고 커밋합니다.
      - from: 0
        to: 1
        label: SELECT → 8
        tone: warn
        note: 같은 트랜잭션에서 같은 행이 다르게 보입니다.
    - label: Phantom Read
      steps:
      - from: 0
        to: 1
        label: COUNT(*) WHERE qty<5 → 2
        note: 재고가 5 미만인 상품은 두 개입니다.
      - from: 2
        to: 1
        label: INSERT qty=3, COMMIT
        note: 새 상품이 추가됩니다.
      - from: 0
        to: 1
        label: COUNT(*) → 3
        tone: warn
        note: 조건에 맞는 행이 새로 나타났습니다.
  levels:
    type: matrix
    title: 격리 수준별 방지 범위
    rows:
    - READ UNCOMMITTED
    - READ COMMITTED
    - REPEATABLE READ
    - SERIALIZABLE
    cols:
    - Dirty Read
    - Non-Repeatable
    - Phantom
    cells:
    - row: 0
      col: 0
      items:
      - 발생
      tone: bad
      note: 거의 쓰지 않습니다.
    - row: 0
      col: 1
      items:
      - 발생
      tone: bad
      note: 반복 읽기를 보장하지 않습니다.
    - row: 0
      col: 2
      items:
      - 발생
      tone: bad
      note: 범위 조회 결과가 바뀔 수 있습니다.
    - row: 1
      col: 0
      items:
      - 방지
      tone: ok
      note: PostgreSQL·Oracle 기본값.
    - row: 1
      col: 1
      items:
      - 발생
      tone: bad
      note: 문장마다 새 스냅샷입니다.
    - row: 1
      col: 2
      items:
      - 발생
      tone: bad
      note: 범위 보호가 없습니다.
    - row: 2
      col: 0
      items:
      - 방지
      tone: ok
      note: MySQL InnoDB 기본값.
    - row: 2
      col: 1
      items:
      - 방지
      tone: ok
      note: 트랜잭션 스냅샷을 유지합니다.
    - row: 2
      col: 2
      items:
      - 표준상 발생
      tone: warn
      note: MySQL은 일반 읽기 스냅샷과 갭 락, PostgreSQL은 스냅샷으로 대부분 막습니다.
    - row: 3
      col: 0
      items:
      - 방지
      tone: ok
      note: 커밋된 값만 읽습니다.
    - row: 3
      col: 1
      items:
      - 방지
      tone: ok
      note: 같은 행은 항상 같은 값입니다.
    - row: 3
      col: 2
      items:
      - 방지
      tone: ok
      note: 대신 잠금 대기나 직렬화 실패가 늘어납니다.
  mvcc:
    type: sequence
    title: 스냅샷 읽기
    actors:
    - 세션 A
    - 행 v2 (최신)
    - 'Undo: v1'
    - 세션 B
    variants:
    - label: REPEATABLE READ
      steps:
      - from: 0
        to: 1
        label: 첫 SELECT → 10 (스냅샷 T1)
        note: 스냅샷 시점이 고정됩니다.
      - from: 3
        to: 1
        label: UPDATE 8, COMMIT
        note: v1(10)은 Undo로, v2(8)가 최신입니다.
      - from: 0
        to: 2
        label: 두 번째 SELECT → 10
        tone: ok
        note: T1 시점에 보이던 v1을 따라가 읽습니다.
    - label: READ COMMITTED
      steps:
      - from: 0
        to: 1
        label: SELECT → 10
        note: 첫 조회입니다.
      - from: 3
        to: 1
        label: UPDATE 8, COMMIT
        note: 세션 B가 커밋합니다.
      - from: 0
        to: 1
        label: SELECT → 8
        tone: warn
        note: 문장마다 새 스냅샷을 만들어 최신 커밋을 봅니다.
  vendors:
    type: choice
    title: 제품별 차이
    options:
    - label: MySQL InnoDB
      badge: 기본 REPEATABLE READ
      tone: info
      facts:
      - - 일반 SELECT
        - 트랜잭션 스냅샷
      - - FOR UPDATE
        - 최신 값 + 넥스트키 락
      - - 갱신 충돌
        - 잠금 대기 후 진행
      note: 일반 읽기와 잠금 읽기가 서로 다른 값을 볼 수 있습니다.
    - label: PostgreSQL
      badge: 기본 READ COMMITTED
      tone: info
      facts:
      - - REPEATABLE READ
        - 스냅샷 격리
      - - 갱신 충돌
        - could not serialize access로 실패
      - - SERIALIZABLE
        - SSI로 쓰기 왜곡 감지
      note: 충돌 시 대기 대신 실패를 돌려주므로 재시도가 필요합니다.
    - label: 쓰기 왜곡 예
      tone: bad
      code: '-- 당직 의사는 최소 1명. 현재 2명.

        A: SELECT count(*) WHERE on_call → 2;  UPDATE doc1 SET on_call=false;

        B: SELECT count(*) WHERE on_call → 2;  UPDATE doc2 SET on_call=false;

        → 둘 다 커밋, 당직 0명'
      note: 서로 다른 행을 바꿔 행 단위 충돌이 없습니다. SERIALIZABLE이나 명시적 잠금이 필요합니다.
  choose:
    type: choice
    title: 상황별 선택
    options:
    - label: 일반 조회·목록
      badge: READ COMMITTED
      tone: ok
      note: 커밋된 최신 값을 보면 충분합니다.
    - label: 리포트·정산 집계
      badge: REPEATABLE READ
      tone: ok
      note: 트랜잭션 내 여러 조회가 같은 시점을 봐야 합니다.
    - label: 재고 차감
      badge: FOR UPDATE / 조건부 UPDATE
      tone: warn
      note: UPDATE … SET stock = stock - 1 WHERE stock > 0 처럼 쓰는 순간 검사합니다.
    - label: 복잡한 불변식
      badge: SERIALIZABLE + 재시도
      tone: warn
      note: 직렬화 실패 시 트랜잭션 전체를 다시 실행합니다.
pitfalls:
- title: 같은 트랜잭션에서 읽은 값과 잠금 읽기 값이 다름
  symptom: MySQL에서 SELECT는 10인데 SELECT … FOR UPDATE는 8입니다.
  cause: 일반 읽기는 스냅샷, 잠금 읽기는 최신 커밋 값을 봅니다.
  fix: 판단에 쓰는 값은 처음부터 잠금 읽기로 가져옵니다.
- title: PostgreSQL에서 간헐적인 직렬화 실패
  symptom: could not serialize access due to concurrent update가 납니다.
  cause: REPEATABLE READ 이상에서 동시 갱신 충돌은 실패로 처리됩니다.
  fix: 실패한 SQL 한 줄이 아니라 트랜잭션 전체를 처음부터 재시도합니다.
- title: 격리 수준을 올렸는데 재고가 음수가 됨
  symptom: REPEATABLE READ에서도 초과 판매가 발생합니다.
  cause: 스냅샷으로 읽고 판단해 다른 트랜잭션의 차감을 보지 못했습니다.
  fix: 조건부 UPDATE나 FOR UPDATE로 쓰는 시점에 검사합니다.
checks:
- '세 가지 문제: Dirty Read, Non-Repeatable Read, Phantom Read'
- '네 수준: RU → RC(Dirty 방지) → RR(반복 읽기 보장) → SERIALIZABLE(Phantom까지)'
- 'MVCC: 이전 버전을 Undo에 남기고 스냅샷 시점 버전을 읽어 읽기·쓰기 비차단'
- 'RC vs RR: 문장마다 새 스냅샷 vs 트랜잭션 첫 읽기 스냅샷 유지'
- '제품 차이: MySQL 기본 RR + 갭 락, PostgreSQL 기본 RC + 충돌 시 직렬화 실패'
- '선택 기준: 기본 RC·RR + 핵심 구간은 잠금 읽기·조건부 UPDATE, SERIALIZABLE은 재시도 필수'
---

> **짧은 답변 가이드**  
> 한 트랜잭션에서 두 번째 읽기에 새 커밋이 보이는지는 격리 수준과 제품이 사용하는 스냅샷 규칙에 달려 있습니다.

## 왜 격리 수준이 필요한가 — 세 가지 동시성 문제

트랜잭션을 완전히 순서대로 실행하면 안전하지만 느립니다. 그래서 데이터베이스는 동시에 실행하되 어느 정도까지 서로를 보이게 할지 고르게 합니다. 이때 생길 수 있는 문제가 세 가지입니다. Dirty Read는 커밋되지 않은 값을 읽는 것, Non-Repeatable Read는 같은 행을 두 번 읽었는데 값이 바뀐 것, Phantom Read는 같은 조건으로 두 번 조회했는데 행이 늘거나 준 것입니다.

::lab(w:anomalies)

세션 A가 재고를 두 번 읽는 사이 세션 B가 10에서 8로 낮추고 커밋할 때, 격리 수준별로 A가 보는 값을 비교해 보세요.

::lab(case)

## 네 가지 격리 수준 — 무엇을 막는가

SQL 표준은 네 단계를 정의합니다. READ UNCOMMITTED는 아무것도 막지 않고, READ COMMITTED는 Dirty Read를, REPEATABLE READ는 Non-Repeatable Read까지, SERIALIZABLE은 Phantom까지 모두 막습니다. 단계가 높을수록 정합성은 좋아지지만 잠금이나 충돌 실패가 늘어 동시 처리량이 줄어듭니다.

::lab(w:levels)

## MVCC — 잠그지 않고 일관된 읽기

대부분의 데이터베이스는 읽기 때문에 쓰기를 막지 않으려고 MVCC(다중 버전 동시성 제어)를 씁니다. 행을 수정하면 이전 버전을 Undo 로그(PostgreSQL은 테이블 안의 이전 튜플)에 남기고, 각 트랜잭션은 자신의 스냅샷 시점에 커밋돼 있던 버전을 읽습니다. READ COMMITTED는 SQL 문마다 새 스냅샷을, REPEATABLE READ는 트랜잭션의 첫 읽기 시점 스냅샷을 끝까지 씁니다.

::lab(w:mvcc)

## MySQL vs PostgreSQL — 같은 이름, 다른 구현

MySQL InnoDB의 기본값은 REPEATABLE READ이고, 일반 SELECT는 스냅샷을 읽지만 `SELECT … FOR UPDATE` 같은 잠금 읽기는 최신 값을 읽으며 갭 락으로 범위 삽입을 막습니다. PostgreSQL의 기본값은 READ COMMITTED이고, REPEATABLE READ에서 다른 트랜잭션이 먼저 바꾼 행을 수정하려 하면 기다리지 않고 직렬화 실패로 중단시킵니다. 두 행을 서로 다르게 바꾸는 쓰기 왜곡(Write Skew)은 PostgreSQL SERIALIZABLE에서만 감지됩니다.

::lab(w:vendors)

두 세션이 서로 다른 행을 바꾸는 쓰기 왜곡이 격리 수준과 제품에 따라 어떻게 처리되는지 확인해 보세요.

::lab(review)

### MySQL의 같은 격리 수준에서도 결과가 반드시 같을까?

잠금 읽기, 일반 읽기와 갭 잠금의 규칙이 다릅니다. 제품과 SQL 구문을 함께 지정해서 기대 결과를 검증합니다.

## 격리 수준 선택 기준

대부분의 OLTP 서비스는 READ COMMITTED(또는 MySQL 기본 REPEATABLE READ)로 충분하고, 정합성이 중요한 구간만 잠금 읽기나 낙관적 락으로 보강합니다. 재고 차감처럼 "읽고 판단하고 쓰는" 로직은 격리 수준만 올리기보다 `FOR UPDATE`나 조건부 UPDATE로 보호하는 편이 명확합니다. SERIALIZABLE을 쓰면 직렬화 실패가 정상 동작이므로 트랜잭션 전체를 재시도하는 코드가 필요합니다.

::lab(w:choose)

## 꼬리질문과 해설

### 직렬화 실패가 나면 실패한 SQL 한 줄만 재실행하면 될까?

같은 스냅샷에 의존한 앞선 판단을 다시 해야 합니다. 보통 트랜잭션 경계 밖에서 전체 작업을 다시 시작하고, 반복 시 외부 요청이 중복되지 않도록 설계합니다.
