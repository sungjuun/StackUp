---
slug: "kafka-consumer-offset"
title: "Kafka 컨슈머가 같은 메시지를 또 처리하는 이유는?"
category: "설계"
summary: "컨슈머는 오프셋을 커밋해 어디까지 읽었는지 기록합니다. 커밋 시점과 리밸런스에 따라 메시지가 중복되거나 유실되는 과정을 봅니다."
minutes: 14
date: "2026-12-10"
published: true
tags: ["Kafka 오프셋과 리밸런스", "설계"]
cover: "topic"
sources: [["Guide to Kafka Consumer Offsets (Confluent)", "https://www.confluent.io/blog/guide-to-consumer-offsets/"], ["Apache Kafka Documentation - Consumer Configs", "https://kafka.apache.org/documentation/#consumerconfigs"]]
section: ["design", "분산 서비스", 70]
exercise:
  title: 배치 처리 중 장애 실습
  input: 커밋 시점
  labels:
  - 커밋된 오프셋
  - 재시작 후 결과
  scenarios:
  - option: 처리 후 커밋
    stages:
    - action: 100~109 poll 후 105 처리 중 장애
      why: 커밋 전이라 위치가 100으로 남아 있습니다.
      values:
      - '100'
      - 대기
    - action: 재시작 후 다시 읽기
      why: 100~104를 다시 처리합니다.
      values:
      - '100'
      - 100~104 중복
  - option: 처리 전 커밋
    stages:
    - action: 100~109 poll 후 즉시 커밋
      why: 처리 전에 110을 커밋했습니다.
      values:
      - '110'
      - 대기
    - action: 105 처리 중 장애 후 재시작
      why: 110부터 읽어 105~109를 건너뜁니다.
      values:
      - '110'
      - 105~109 유실
review:
  title: 처리 시간이 긴 배치 컨슈머
  requestLabel: 컨슈머 설정
  resultLabel: 그룹 동작
  examples:
  - condition: max.poll.records 500, 건당 1초
    input: 'max.poll.interval.ms=300000 (5분)

      poll 한 번에 500건 × 1초'
    output: 리밸런스 반복, 같은 메시지 재처리
    explanation: 8분 넘게 poll()을 못 불러 그룹에서 제외되고 커밋도 실패합니다.
  - condition: max.poll.records 50
    input: 'max.poll.interval.ms=300000 (5분)

      poll 한 번에 50건 × 1초'
    output: 안정적으로 처리 후 커밋
    explanation: 50초마다 poll()과 커밋이 이뤄져 제한 시간 안에 들어옵니다.
widgets:
  model:
    type: sequence
    title: 컨슈머 그룹 할당
    actors:
    - 파티션 0
    - 파티션 1
    - 파티션 2
    - 컨슈머 그룹
    variants:
    - label: 컨슈머 2개
      steps:
      - from: 3
        to: 0
        label: 컨슈머 A ← P0, P1
        note: 한 컨슈머가 여러 파티션을 맡을 수 있습니다.
      - from: 3
        to: 2
        label: 컨슈머 B ← P2
        tone: info
        note: 파티션은 그룹 안에서 한 컨슈머만 읽습니다.
      - from: 3
        to: 3
        label: '커밋: P0=120, P1=87, P2=301'
        tone: ok
        note: 다음에 읽을 오프셋을 기록합니다.
    - label: 컨슈머 4개
      steps:
      - from: 3
        to: 0
        label: A ← P0, B ← P1, C ← P2
        tone: ok
        note: 파티션 3개를 하나씩 맡습니다.
      - from: 3
        to: 3
        label: D는 할당 없음
        tone: warn
        note: 파티션 수보다 많은 컨슈머는 놉니다.
  commit:
    type: choice
    title: 커밋 방식
    options:
    - label: 처리 후 수동 커밋
      tone: ok
      code: 'records = consumer.poll(...)

        for (r in records) process(r)

        consumer.commitSync()

        // 장애 시 마지막 배치 재처리 → 중복 가능'
      note: 최소 한 번(at-least-once). 유실이 없고 멱등 처리와 함께 씁니다.
    - label: 처리 전 커밋
      tone: bad
      code: 'records = consumer.poll(...)

        consumer.commitSync()

        for (r in records) process(r)

        // 처리 중 장애 시 남은 메시지 유실'
      note: 최대 한 번(at-most-once). 로그 수집처럼 유실이 허용될 때만.
    - label: 자동 커밋
      tone: warn
      code: 'enable.auto.commit=true

        auto.commit.interval.ms=5000

        // 처리 완료와 무관하게 주기적으로 커밋'
      note: 처리 시점과 커밋 시점이 어긋나 중복과 유실이 모두 가능합니다.
  rebalance:
    type: sequence
    title: 처리 지연으로 인한 리밸런스
    actors:
    - 컨슈머 A
    - 그룹 코디네이터
    - 컨슈머 B
    variants:
    - label: max.poll.interval 초과
      steps:
      - from: 0
        to: 0
        label: 500건 처리에 6분 소요
        tone: warn
        note: 다음 poll()을 5분 안에 못 부릅니다.
      - from: 1
        to: 1
        label: A를 그룹에서 제외
        tone: bad
        note: 처리 불가 컨슈머로 판단합니다.
      - from: 1
        to: 2
        label: P0를 B에 재할당
        note: 리밸런스가 일어납니다.
      - from: 2
        to: 2
        label: 마지막 커밋 위치부터 재처리
        tone: bad
        note: A가 이미 처리한 메시지가 다시 처리됩니다.
      - from: 0
        to: 1
        label: A 커밋 시도 → CommitFailedException
        tone: bad
        note: 이미 파티션을 잃었습니다.
  dedupe:
    type: matrix
    title: 중복 대응 방법
    rows:
    - 처리 ID 저장
    - 결과+오프셋 같은 트랜잭션
    - Kafka 트랜잭션
    cols:
    - 방식
    - 범위
    cells:
    - row: 0
      col: 0
      items:
      - processed(message_id) 유일 제약
      tone: ok
      note: 처리와 같은 트랜잭션에 저장합니다.
    - row: 0
      col: 1
      items:
      - DB에 쓰는 처리
      tone: info
      note: 가장 흔한 방법입니다.
    - row: 1
      col: 0
      items:
      - DB에 오프셋 저장 후 seek()
      tone: ok
      note: Kafka 커밋 대신 DB를 기준으로 합니다.
    - row: 1
      col: 1
      items:
      - 단일 DB 결과
      tone: info
      note: 재시작 시 DB 오프셋부터 읽습니다.
    - row: 2
      col: 0
      items:
      - 트랜잭션 프로듀서 + read_committed
      tone: ok
      note: 소비·생산·커밋을 원자적으로.
    - row: 2
      col: 1
      items:
      - Kafka → Kafka만
      tone: warn
      note: 외부 API·DB 부수 효과는 보장 밖입니다.
pitfalls:
- title: 배포할 때마다 메시지 중복 처리
  symptom: 롤링 배포 후 같은 알림이 두 번 나갑니다.
  cause: 종료 시 처리 후 커밋하지 못한 메시지를 새 컨슈머가 다시 읽습니다.
  fix: 정상 종료 시 커밋하고, 처리 ID 저장으로 중복을 건너뜁니다.
- title: CommitFailedException 반복
  symptom: 로그에 커밋 실패와 리밸런스가 계속 찍힙니다.
  cause: 배치 처리 시간이 max.poll.interval.ms를 넘습니다.
  fix: max.poll.records를 줄이거나 처리를 빠르게 하고 무거운 작업은 분리합니다.
- title: 컨슈머를 늘렸는데 처리량이 그대로
  symptom: 인스턴스를 6개로 늘려도 속도가 같습니다.
  cause: 파티션이 3개라 3개 컨슈머는 할당이 없습니다.
  fix: 파티션 수를 목표 병렬도에 맞게 늘립니다.
quiz:
- q: 한 파티션을 같은 그룹의 몇 개 컨슈머가 동시에 읽을까?
  options:
  - 1개
  - 0개
  - 모든 컨슈머
  - 2개
  answer: 0
  why: 그룹 안에서 파티션은 한 컨슈머에만 할당됩니다.
- q: 처리 후 커밋 방식의 전달 보장은?
  options:
  - at-most-once
  - exactly-once
  - at-least-once
  - 보장 없음
  answer: 2
  why: 커밋 전 장애 시 다시 처리해 중복은 있지만 유실은 없습니다.
- q: 처리가 max.poll.interval.ms를 넘으면?
  options:
  - 메시지 삭제
  - 그룹에서 제외되고 리밸런스
  - 자동으로 시간 연장
  - 토픽 삭제
  answer: 1
  why: 코디네이터가 컨슈머를 죽은 것으로 보고 파티션을 재할당합니다.
checks:
- '컨슈머 그룹: 파티션은 그룹 내 한 컨슈머에만, 컨슈머 수 ≤ 파티션 수'
- '오프셋 커밋: 다음에 읽을 위치를 __consumer_offsets에 기록'
- '처리 후 커밋: at-least-once, 중복 가능 / 처리 전 커밋: at-most-once, 유실 가능'
- '리밸런스: 컨슈머 변화나 max.poll.interval.ms 초과 시 파티션 재할당'
- '중복 대응: 처리 ID 저장, 결과와 오프셋 같은 트랜잭션'
- 'Kafka 트랜잭션: Kafka→Kafka 정확히 한 번, 외부 부수 효과는 제외'
---

> **짧은 답변 가이드**  
> 컨슈머는 파티션별로 처리한 위치(오프셋)를 커밋하고, 재시작이나 리밸런스 후 마지막 커밋 위치부터 다시 읽습니다. 처리 후 커밋하면 커밋 전 장애에서 중복이 생기고(at-least-once), 커밋 후 처리하면 처리 전 장애에서 유실이 생기므로(at-most-once), 보통 처리 후 커밋에 멱등 처리를 더해 중복을 무해하게 만듭니다.

## 파티션, 컨슈머 그룹, 오프셋

Kafka 토픽은 여러 파티션으로 나뉘고, 각 파티션은 메시지가 순서대로 쌓이는 로그입니다. 같은 `group.id`를 가진 컨슈머들은 파티션을 나눠 맡으며, 한 파티션은 그룹 안에서 한 컨슈머만 읽습니다. 그래서 파티션 수보다 많은 컨슈머는 놀게 됩니다. 각 메시지는 파티션 안의 번호인 오프셋을 가지며, 컨슈머는 "다음에 읽을 오프셋"을 `__consumer_offsets` 토픽에 커밋해 재시작 후 이어서 읽습니다. 메시지는 읽어도 지워지지 않고 보존 기간 동안 남습니다.

::lab(w:model)

## 커밋 시점과 전달 보장

`enable.auto.commit=true`(기본값)이면 `poll()` 때 5초(`auto.commit.interval.ms`)마다 마지막으로 받은 위치를 자동 커밋합니다. 처리가 끝나기 전에 커밋될 수 있어 장애 시 유실이 가능하고, 커밋 직전 장애면 중복도 생깁니다. 처리를 마친 뒤 `commitSync()`로 직접 커밋하면 유실은 없지만 커밋 전 장애에서 마지막 배치가 다시 처리됩니다. 이것이 최소 한 번(at-least-once)이며 대부분의 시스템이 택합니다. Spring Kafka는 기본적으로 리스너 처리 후 커밋(`AckMode.BATCH`)합니다.

::lab(w:commit)

오프셋 100~109 배치를 처리하다 105에서 장애가 났을 때 커밋 시점별로 다시 읽는 위치를 비교해 보세요.

::lab(case)

## 리밸런스와 중복

컨슈머가 추가·종료되거나 `max.poll.interval.ms`(기본 5분) 안에 다음 `poll()`을 호출하지 못하면 그룹 코디네이터가 파티션을 다시 나눕니다(리밸런스). 처리가 오래 걸려 그룹에서 쫓겨난 컨슈머는 커밋하지 못한 메시지를 이미 처리했을 수 있고, 새로 파티션을 맡은 컨슈머는 마지막 커밋 위치부터 다시 처리해 중복이 생깁니다. 처리 시간을 줄이거나 `max.poll.records`를 낮추고, 리밸런스 직전 `onPartitionsRevoked`에서 처리한 위치까지 커밋합니다. 협력적 리밸런스(CooperativeStickyAssignor)는 옮길 파티션만 멈춰 전체 중단을 줄입니다.

::lab(w:rebalance)

배치 처리 시간이 길어질 때 설정에 따라 그룹에서 어떤 일이 일어나는지 확인해 보세요.

::lab(review)

## 중복을 무해하게 만들기

최소 한 번 전달에서는 중복을 없애기보다 중복을 처리해도 결과가 같게 만드는 것이 현실적입니다. 메시지에 고유 ID를 넣고 처리한 ID를 DB에 같은 트랜잭션으로 저장해 이미 처리한 메시지는 건너뜁니다. 결과를 DB에 쓴다면 처리 결과와 오프셋을 같은 DB 트랜잭션에 저장하고 시작 시 그 오프셋으로 `seek()`하는 방법도 있습니다. Kafka에서 Kafka로 이어지는 처리는 트랜잭션 프로듀서와 `isolation.level=read_committed`로 정확히 한 번 처리를 구성할 수 있지만, 외부 DB·API 호출까지 포함하지는 않습니다.

::lab(w:dedupe)

## 꼬리질문과 해설

### 같은 주문의 이벤트 순서를 지키려면?

주문 ID를 메시지 키로 써서 같은 주문이 항상 같은 파티션에 들어가게 합니다. 파티션 안에서만 순서가 보장되므로 컨슈머 안에서 병렬 처리할 때도 키별 순서를 유지해야 합니다.

### 처리에 실패한 메시지는 어떻게 할까?

몇 번 재시도한 뒤 DLT(Dead Letter Topic)로 보내 나머지 메시지 처리가 막히지 않게 합니다. Spring Kafka의 DefaultErrorHandler와 DeadLetterPublishingRecoverer가 이를 지원합니다.
