---
slug: "distributed-transactions"
title: "서비스를 나누면 실패한 주문을 어떻게 정리할까?"
category: "시스템 설계"
summary: "2PC는 참여자의 준비와 결정으로 분산 커밋을 조정합니다. Saga는 각 로컬 커밋 뒤 실패를 보상하고, Outbox는 로컬 DB 변경과 보낼 메시지 기록을 한 트랜잭션에 둡니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["2PC·Saga·Outbox","시스템 설계"]
cover: "topic"
checks: ["Outbox를 쓰면 예약과 결제가 분산 원자성을 얻을까 설명하기","예약 상태과 결제·메시지 상태의 단계별 변화 비교하기"]
sources: [["PostgreSQL 2단계 커밋","https://www.postgresql.org/docs/current/two-phase.html"],["AWS Saga 오케스트레이션","https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/saga-orchestration.html"],["AWS Transactional Outbox","https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html"]]
section: ["design","분산 서비스",10]
exercise:
  title: 2PC·Saga·Outbox 실습
  input: 비교 조건
  labels:
    - 예약 상태
    - 결제·메시지 상태
  scenarios:
    - option: 2PC · 준비 뒤 결제 거부
      stages:
        - action: 예약 참여자 준비
          why: 예약은 아직 확정하지 않고 조정자의 결정을 기다립니다.
          values:
            - Prepared
            - 결제 검사 중
        - action: 중단 결정
          why: 다른 참여자가 준비할 수 없어 전체에 롤백을 지시합니다.
          values:
            - 예약 변경 취소
            - 결제 없음
    - option: Saga · 로컬 예약 확정 뒤 실패
      stages:
        - action: 좌석 서비스 커밋
          why: 첫 로컬 트랜잭션은 이미 완료됐습니다.
          values:
            - 예약 확정
            - 결제 예정
        - action: 결제 실패
          why: 단계를 되감는 대신 취소 동작을 요청합니다.
          values:
            - 보상 대기
            - 결제 거부
        - action: 예약 취소 커밋
          why: 새 로컬 트랜잭션으로 자리를 다시 비웁니다.
          values:
            - 보상 완료
            - 결제 없음
    - option: Outbox · 전송 재시도
      stages:
        - action: 상태와 이벤트 커밋
          why: 예약과 같은 트랜잭션에 발행 기록을 남깁니다.
          values:
            - 예약 확정
            - 미발행 E17
        - action: 릴레이 전송
          why: 메시지는 도달했으나 발행 표시 전에 장애가 발생합니다.
          values:
            - 예약 확정
            - E17 도달 · 발행 기록 미갱신
        - action: 다시 전송
          why: 소비자는 처리한 이벤트 ID라면 결과를 중복 적용하지 않습니다.
          values:
            - 예약 확정
            - E17 중복 무시
review:
  title: 보상 단계의 다음 실행 주체
  requestLabel: 서비스 간 Saga 흐름
  resultLabel: 어디에서 진행 상태를 확인할까
  examples:
    - condition: 오케스트레이션
      input: |-
        주문 시작 → 조정자 → 예약·결제 명령 
        결제 실패
      output: 조정자에서 CancelReservation 명령 기록 확인
      explanation: 다음 단계와 보상을 조정자가 선택합니다.
    - condition: 코레오그래피
      input: |-
        Reserved → PaymentFailed 
        예약 서비스가 구독
      output: 예약 서비스의 소비 기록과 보상 이벤트 추적
      explanation: 연결은 이벤트 계약으로 드러납니다.
---

> **짧은 답변 가이드**  
> 2PC는 참여자의 준비와 결정으로 분산 커밋을 조정합니다. Saga는 각 로컬 커밋 뒤 실패를 보상하고, Outbox는 로컬 DB 변경과 보낼 메시지 기록을 한 트랜잭션에 둡니다.

## 동작 원리

2PC의 참여자는 준비 후 조정자의 결정을 기다릴 수 있어 장애 때 자원을 오래 잡을 수 있습니다. Saga는 이미 확정된 외부 변경을 되감는 대신 예약 취소처럼 별도 업무 동작으로 보상합니다. Outbox는 주문 상태 변경과 이벤트 행을 함께 기록하고, 별도 릴레이가 전송합니다. 전송과 발행 표시 사이의 실패로 중복 메시지가 생길 수 있으므로 소비자는 이벤트 ID를 기준으로 중복 처리를 막습니다.

## 조건을 바꿔 비교하기

열차 좌석 예약과 결제를 다른 서비스가 맡습니다. 2PC에는 분산 트랜잭션을 지원하는 두 참여자가 있다고 가정합니다. 단계의 대기, 보상, 재전송이 각각 해결하는 문제가 무엇인지 비교하세요.

::lab(case)

## 실무에서 확인하기

오케스트레이션은 상태를 기록하는 조정자가 다음 명령이나 보상을 요청합니다. 코레오그래피에서는 구독자가 발생한 이벤트를 보고 자기 작업을 수행합니다. 두 경우 모두 업무 식별자와 중복 처리 정책을 잡아야 늦거나 반복된 이벤트를 안전하게 다룰 수 있습니다.

::lab(review)

### 코레오그래피 방식이면 순서가 자동으로 보장될까?

다른 구독자와 재전송은 각기 진행될 수 있습니다. 상태 전이에서 허용할 순서와 중복 규칙을 계약으로 정의합니다.

## 꼬리질문과 해설

### Outbox를 쓰면 예약과 결제가 분산 원자성을 얻을까?

Outbox로 원자성을 얻는 범위는 한 로컬 DB에서 상태와 메시지 행을 함께 기록하는 곳까지입니다. 다른 서비스에서 처리가 어떻게 완료되거나 취소될지는 별도 흐름이 필요합니다.
