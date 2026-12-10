---
slug: "distributed-transactions"
title: "서비스를 나누면 실패한 주문을 어떻게 정리할까?"
category: "시스템 설계"
summary: "2PC는 참여자의 준비와 결정으로 분산 커밋을 조정합니다. Saga는 각 로컬 커밋 뒤 실패를 보상하고, Outbox는 로컬 DB 변경과 보낼 메시지 기록을 한 트랜잭션에 둡니다."
minutes: 15
date: "2026-12-09"
published: true
tags: ["2PC·Saga·Outbox","시스템 설계"]
cover: "topic"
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
widgets:
  problem:
    type: sequence
    title: 서비스 분리 후의 불확실성
    actors:
    - 주문 서비스
    - 결제 서비스
    - 예약 서비스
    variants:
    - label: 응답 유실
      steps:
      - from: 0
        to: 1
        label: 결제 요청
        note: 주문 서비스가 결제를 요청합니다.
      - from: 1
        to: 0
        label: 결제 완료
        tone: ok
        note: 결제 DB에 커밋됐습니다.
      - from: 0
        to: 2
        label: 좌석 확정 요청
        note: 주문 서비스가 좌석을 확정하려 합니다.
      - from: 2
        to: 0
        label: 응답 타임아웃
        tone: bad
        note: 확정됐는지 실패했는지 알 수 없습니다. 결제는 이미 커밋돼 되돌릴 수 없습니다.
  twopc:
    type: sequence
    title: 2단계 커밋
    actors:
    - 조정자
    - 예약 참여자
    - 결제 참여자
    variants:
    - label: 모두 Yes
      steps:
      - from: 0
        to: 1
        label: Prepare
        note: 변경을 기록하고 잠금을 유지합니다.
      - from: 0
        to: 2
        label: Prepare
        note: 결제 참여자도 준비합니다.
      - from: 1
        to: 0
        label: 'Yes'
        note: 예약 쪽은 커밋할 수 있습니다.
      - from: 2
        to: 0
        label: 'Yes'
        note: 결제 쪽도 커밋할 수 있습니다.
      - from: 0
        to: 1
        label: Commit
        tone: ok
        note: 결정을 로그에 남기고 전달합니다.
      - from: 0
        to: 2
        label: Commit
        tone: ok
        note: 모두 같은 결과입니다.
    - label: 하나가 No
      steps:
      - from: 1
        to: 0
        label: 'Yes'
        note: 예약 쪽은 준비를 마쳤습니다.
      - from: 2
        to: 0
        label: No (한도 초과)
        tone: bad
        note: 결제 쪽이 거부합니다.
      - from: 0
        to: 1
        label: Abort
        tone: warn
        note: 준비했던 변경을 되돌립니다.
    - label: 조정자 장애
      steps:
      - from: 1
        to: 0
        label: 'Yes'
        note: 예약 쪽은 준비를 마쳤습니다.
      - from: 2
        to: 0
        label: 'Yes'
        note: 결제 쪽도 준비를 마쳤습니다.
      - from: 0
        to: 0
        label: Commit 전송 전 다운
        tone: bad
        note: 결정이 참여자에게 전달되지 않았습니다.
      - from: 1
        to: 1
        label: 결정 대기, 잠금 유지
        tone: bad
        note: 스스로 커밋도 롤백도 할 수 없어 다른 요청이 막힙니다.
  saga:
    type: sequence
    title: 주문 Saga와 보상
    actors:
    - 주문
    - 예약
    - 결제
    variants:
    - label: 성공
      steps:
      - from: 0
        to: 0
        label: T1 주문 생성 (PENDING)
        note: 주문 DB에 로컬 커밋합니다.
      - from: 0
        to: 1
        label: T2 좌석 예약
        tone: ok
        note: 예약 DB에 로컬 커밋.
      - from: 0
        to: 2
        label: T3 결제
        tone: ok
        note: 결제 DB에 로컬 커밋.
      - from: 0
        to: 0
        label: 주문 CONFIRMED
        tone: ok
        note: 최종적으로 일관된 상태입니다.
    - label: 결제 실패
      steps:
      - from: 0
        to: 1
        label: T2 좌석 예약
        tone: ok
        note: 이미 커밋됐습니다.
      - from: 0
        to: 2
        label: T3 결제
        tone: bad
        note: 카드 거절.
      - from: 0
        to: 1
        label: C2 좌석 예약 취소
        tone: warn
        note: 보상 트랜잭션을 역순으로 실행합니다.
      - from: 0
        to: 0
        label: C1 주문 CANCELLED
        tone: warn
        note: 잠시 좌석이 잡혀 보였던 중간 상태가 있었습니다.
  styles:
    type: matrix
    title: 두 조정 방식
    rows:
    - 코레오그래피
    - 오케스트레이션
    cols:
    - 흐름 정의
    - 결합도
    - 추적·디버깅
    - 적합한 경우
    cells:
    - row: 0
      col: 0
      items:
      - 각 서비스의 이벤트 구독
      tone: info
      note: OrderCreated → 예약 서비스가 반응합니다.
    - row: 0
      col: 1
      items:
      - 느슨함
      tone: ok
      note: 서비스끼리 직접 호출하지 않습니다.
    - row: 0
      col: 2
      items:
      - 어려움
      tone: bad
      note: 흐름이 여러 서비스에 흩어집니다.
    - row: 0
      col: 3
      items:
      - 단계 2~3개
      tone: ok
      note: 단순한 흐름.
    - row: 1
      col: 0
      items:
      - 조정자 상태 기계
      tone: info
      note: 현재 단계와 다음 명령을 기록합니다.
    - row: 1
      col: 1
      items:
      - 조정자에 의존
      tone: warn
      note: 조정자가 각 서비스 API를 압니다.
    - row: 1
      col: 2
      items:
      - 쉬움
      tone: ok
      note: Saga 인스턴스 상태를 한곳에서 봅니다.
    - row: 1
      col: 3
      items:
      - 단계 많고 분기 복잡
      tone: ok
      note: 보상 순서 관리가 명확합니다.
  outbox:
    type: sequence
    title: 아웃박스 발행 경로
    actors:
    - 주문 서비스
    - 주문 DB (orders + outbox)
    - 릴레이
    - 브로커
    variants:
    - label: 정상
      steps:
      - from: 0
        to: 1
        label: INSERT order + INSERT outbox
        tone: ok
        note: 같은 로컬 트랜잭션으로 함께 커밋합니다.
      - from: 2
        to: 1
        label: 미발행 outbox 조회 (또는 CDC)
        note: 주기적으로 또는 변경 로그로 읽습니다.
      - from: 2
        to: 3
        label: OrderCreated 발행
        tone: ok
        note: 브로커가 이벤트를 받습니다.
      - from: 2
        to: 1
        label: 발행 완료 표시
        note: 같은 이벤트를 다시 보내지 않도록 기록합니다.
    - label: 발행 직후 릴레이 장애
      steps:
      - from: 2
        to: 3
        label: OrderCreated 발행
        note: 브로커가 이벤트를 받았습니다.
      - from: 2
        to: 2
        label: 표시 전 다운
        tone: warn
        note: 완료 표시를 남기지 못했습니다.
      - from: 2
        to: 3
        label: 재시작 후 같은 이벤트 재발행
        tone: warn
        note: 최소 한 번 전달입니다.
      - from: 3
        to: 3
        label: 소비자가 eventId로 중복 무시
        tone: ok
        note: 멱등 소비자가 필요합니다.
pitfalls:
- title: DB 커밋 후 이벤트 발행 실패로 데이터 불일치
  symptom: 주문은 있는데 예약 서비스가 아무것도 모릅니다.
  cause: DB 저장과 브로커 발행을 별개로 처리했습니다.
  fix: Transactional Outbox로 이벤트를 같은 트랜잭션에 저장하고 릴레이로 발행합니다.
- title: 보상 트랜잭션이 두 번 실행돼 환불이 중복됨
  symptom: 재시도 후 고객에게 두 번 환불됐습니다.
  cause: 보상 요청이 재전송됐는데 멱등하지 않았습니다.
  fix: Saga ID·단계 ID를 멱등 키로 저장해 이미 처리한 보상은 무시합니다.
- title: 타임아웃을 실패로 단정해 보상 실행
  symptom: 결제는 성공했는데 주문이 취소됐습니다.
  cause: 응답이 늦었을 뿐인데 실패로 처리했습니다.
  fix: 상태 조회 API로 결과를 확인한 뒤 보상하고, 결과를 모르면 보류 상태로 둡니다.
checks:
- '어려움: 서비스마다 DB가 달라 단일 커밋이 없고, 네트워크·부분 장애로 결과가 불확실'
- '2PC: Prepare → Commit/Abort, 강한 일관성이지만 조정자 장애 시 블로킹'
- 'Saga: 로컬 트랜잭션 연쇄 + 실패 시 역순 보상, 최종적 일관성'
- '코레오그래피 vs 오케스트레이션: 이벤트 구독 분산 vs 조정자 상태 기계'
- 'Outbox: 데이터와 이벤트를 한 트랜잭션에 저장 후 릴레이 발행, 소비자는 멱등'
---

> **짧은 답변 가이드**  
> 2PC는 참여자의 준비와 결정으로 분산 커밋을 조정합니다. Saga는 각 로컬 커밋 뒤 실패를 보상하고, Outbox는 로컬 DB 변경과 보낼 메시지 기록을 한 트랜잭션에 둡니다.

## 왜 분산 트랜잭션이 어려운가

하나의 데이터베이스 안에서는 트랜잭션 매니저 하나가 커밋과 롤백을 결정합니다. 서비스를 나누면 주문은 주문 DB에, 결제는 결제 DB에, 좌석은 예약 서비스에 저장됩니다. 네트워크는 메시지를 잃거나 늦게 전달하고, 각 서비스는 따로 죽을 수 있습니다. 결제는 성공했는데 좌석 확정 응답이 오지 않으면, 실패인지 아직 처리 중인지조차 알 수 없습니다. 모든 서비스를 한 번에 커밋하는 단일 트랜잭션은 존재하지 않습니다.

::lab(w:problem)

## 2PC(2단계 커밋) — 강한 일관성의 대가

2PC는 조정자가 모든 참여자에게 먼저 "커밋할 수 있는가"를 묻습니다(Prepare). 참여자는 변경을 기록하고 잠금을 쥔 채 Yes를 보냅니다. 모두 Yes면 조정자가 Commit을, 하나라도 No면 Abort를 보냅니다. 모든 곳이 같은 결과를 갖지만, 조정자가 Prepare 이후 죽으면 참여자는 결정을 모른 채 잠금을 쥐고 기다려야 합니다(블로킹). 참여자가 모두 XA를 지원해야 하고 지연도 커서 마이크로서비스에서는 잘 쓰지 않습니다.

::lab(w:twopc)

열차 좌석 예약과 결제를 맡은 두 참여자로 2PC와 Saga를 바꿔 가며, 결제 단계가 실패할 때 각 단계의 상태를 비교해 보세요.

::lab(case)

## Saga 패턴 — 최종적 일관성

Saga는 큰 작업을 각 서비스의 로컬 트랜잭션 여러 개로 나누고 차례로 커밋합니다. 중간 단계가 실패하면 이미 커밋한 앞 단계들을 되돌리는 보상 트랜잭션(좌석 예약 취소, 결제 환불)을 역순으로 실행합니다. 잠금을 길게 쥐지 않아 가용성이 높지만, 중간 상태(좌석은 잡혔는데 결제 전)가 잠시 외부에 보입니다. 보상은 롤백이 아니라 새로운 업무 동작이므로 멱등하게 설계해야 합니다.

::lab(w:saga)

## 코레오그래피 vs 오케스트레이션

코레오그래피는 중앙 조정자 없이 각 서비스가 이벤트를 발행하고 구독해 다음 단계를 진행합니다. 결합이 느슨하지만 전체 흐름이 코드 여러 곳에 흩어져 추적하기 어렵습니다. 오케스트레이션은 Saga 조정자(오케스트레이터)가 상태를 기록하며 각 서비스에 명령을 보내고 실패 시 보상을 지시합니다. 흐름이 한곳에 모여 이해하기 쉽지만 조정자에 로직이 집중됩니다.

::lab(w:styles)

조정자가 상태를 기록하며 명령과 보상을 보내는 방식과, 구독자가 이벤트에 반응하는 방식을 비교해 보세요.

::lab(review)

### 코레오그래피 방식이면 순서가 자동으로 보장될까?

다른 구독자와 재전송은 각기 진행될 수 있습니다. 상태 전이에서 허용할 순서와 중복 규칙을 계약으로 정의합니다.

## Transactional Outbox — 이벤트 유실 막기

주문을 DB에 저장하고 메시지 브로커에 "주문 생성" 이벤트를 보내는 두 동작은 하나의 트랜잭션으로 묶을 수 없습니다. DB 커밋 후 발행 전에 죽으면 이벤트가 사라지고, 발행 후 커밋이 실패하면 없는 주문의 이벤트가 나갑니다. Outbox 패턴은 이벤트를 같은 DB의 outbox 테이블에 주문과 함께 한 트랜잭션으로 저장하고, 별도 릴레이(폴링 또는 CDC)가 이를 읽어 브로커로 발행합니다. 발행은 최소 한 번이 되므로 소비자는 이벤트 ID로 중복을 걸러야 합니다.

::lab(w:outbox)

## 꼬리질문과 해설

### Outbox를 쓰면 예약과 결제가 분산 원자성을 얻을까?

Outbox로 원자성을 얻는 범위는 한 로컬 DB에서 상태와 메시지 행을 함께 기록하는 곳까지입니다. 다른 서비스에서 처리가 어떻게 완료되거나 취소될지는 별도 흐름이 필요합니다.
