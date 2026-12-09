---
slug: "transaction-acid"
title: "송금 도중 실패하면 저장 상태는 어떻게 될까?"
category: "데이터베이스"
summary: "한 트랜잭션의 변경을 함께 확정하면 여러 행에 걸친 불변식을 지킬 수 있습니다. 오류가 나면 같은 트랜잭션의 변경 전체를 되돌릴 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["트랜잭션과 ACID","데이터베이스"]
cover: "index"
checks: ["커밋 응답을 못 받으면 실패라고 단정해도 될까 설명하기","세션 안의 A / B과 외부에서 확정 잔액의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 한 트랜잭션의 변경을 함께 확정하면 여러 행에 걸친 불변식을 지킬 수 있습니다. 오류가 나면 같은 트랜잭션의 변경 전체를 되돌릴 수 있습니다.

## 동작 원리

원자성은 전부 적용하거나 전부 취소하는 성질입니다. 일관성은 제약과 애플리케이션이 지키는 불변식과 관련됩니다. 격리성은 동시 실행에서 어떤 중간 상태를 볼 수 있는지 정하고, 지속성은 커밋된 변경을 DB가 약속한 장애 범위에서 보존하는 성질입니다. 외부 메일 발송이나 다른 서비스 결제까지 한 DB 롤백이 되돌리지는 않습니다.

## 조건을 바꿔 비교하기

A 계좌의 100 중 30을 B로 옮깁니다. 잔액 변경 두 개를 같은 트랜잭션에 넣고, B 갱신 전에 실패하는 조건과 정상 커밋을 비교하세요. 격리된 다른 연결은 커밋 전 변경을 보지 못한다고 가정합니다.

::lab(case)

## 실무에서 확인하기

PostgreSQL의 WAL은 변경을 재구성할 기록을 데이터 페이지보다 먼저 내구 저장소에 쓰는 방식입니다. 보통 내구 커밋은 관련 로그가 안전하게 기록된 상태를 기다립니다. 이 예제는 기본 fsync 및 동기 커밋 정책과 동일 저장소에서의 프로세스 장애만 논의합니다.

::lab(review)

### 데이터 페이지를 디스크에 안 썼다면 커밋이 사라질까?

복구에 필요한 로그가 안전하게 남아 있으면 재시작 때 변경을 재현할 수 있습니다. 저장 장치 손실까지 견디는 정책은 복제나 백업의 별도 조건입니다.

## 꼬리질문과 해설

### 커밋 응답을 못 받으면 실패라고 단정해도 될까?

서버가 먼저 커밋한 뒤 네트워크가 끊길 수 있습니다. 같은 업무 식별자로 처리 결과를 확인하고, 중복 송금을 막는 고유 제약이나 요청 결과 기록을 이용합니다.
