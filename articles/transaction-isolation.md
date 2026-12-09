---
slug: "transaction-isolation"
title: "두 트랜잭션이 같은 행을 읽으면 무엇을 보게 될까?"
category: "데이터베이스"
summary: "한 트랜잭션에서 두 번째 읽기에 새 커밋이 보이는지는 격리 수준과 제품이 사용하는 스냅샷 규칙에 달려 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["PostgreSQL 격리 수준","데이터베이스"]
cover: "index"
checks: ["직렬화 실패가 나면 실패한 SQL 한 줄만 재실행하면 될까 설명하기","세션 A에서 보이는 값과 세션 B 상태의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 한 트랜잭션에서 두 번째 읽기에 새 커밋이 보이는지는 격리 수준과 제품이 사용하는 스냅샷 규칙에 달려 있습니다.

## 동작 원리

미커밋 변경 읽기는 더티 리드, 같은 행의 값이 달라지면 반복 불가능 읽기, 조건으로 조회한 행 집합이 달라지면 팬텀입니다. PostgreSQL의 Read Committed는 문장마다 스냅샷을 잡습니다. Repeatable Read는 트랜잭션 내 일관된 뷰를 유지하며 PostgreSQL에서는 팬텀도 볼 수 없습니다. 여러 트랜잭션의 결과가 어떤 직렬 순서로도 설명되지 않는 사례는 별개입니다. Serializable은 이런 충돌에서 트랜잭션을 중단시킬 수 있습니다.

## 조건을 바꿔 비교하기

창고 재고를 읽는 세션 A는 두 번 SELECT를 합니다. 그 사이 세션 B가 재고를 10에서 8로 낮추고 커밋합니다. A 자신의 쓰기는 없다고 가정해 읽기 두 번의 결과만 비교합니다.

::lab(case)

## 실무에서 확인하기

두 세션이 상대가 남는다고 보고 서로 다른 행을 바꾸는 쓰기 왜곡은 한 행의 변경 경쟁과 다릅니다. PostgreSQL Repeatable Read는 안정된 스냅샷을 주지만 모든 직렬 실행 불변식을 보장하지는 않습니다. PostgreSQL Serializable은 이렇게 충돌하는 의존성에서 트랜잭션을 중단시킬 수 있습니다.

::lab(review)

### MySQL의 같은 격리 수준에서도 결과가 반드시 같을까?

잠금 읽기, 일반 읽기와 갭 잠금의 규칙이 다릅니다. 제품과 SQL 구문을 함께 지정해서 기대 결과를 검증합니다.

## 꼬리질문과 해설

### 직렬화 실패가 나면 실패한 SQL 한 줄만 재실행하면 될까?

같은 스냅샷에 의존한 앞선 판단을 다시 해야 합니다. 보통 트랜잭션 경계 밖에서 전체 작업을 다시 시작하고, 반복 시 외부 요청이 중복되지 않도록 설계합니다.
