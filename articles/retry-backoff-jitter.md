---
slug: "retry-backoff-jitter"
title: "재시도가 장애를 더 키우는 이유는?"
category: "설계"
summary: "실패한 요청을 즉시 같은 간격으로 재시도하면 장애 서버에 부하가 몰립니다. 지수 백오프·지터·재시도 예산·서킷 브레이커로 재시도를 안전하게 만드는 법을 봅니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["재시도·백오프·서킷 브레이커", "설계"]
cover: "topic"
sources: [["Timeouts, retries, and backoff with jitter (Amazon Builders' Library)", "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"], ["Exponential Backoff And Jitter (AWS Architecture Blog)", "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/"], ["Resilience4j CircuitBreaker", "https://resilience4j.readme.io/docs/circuitbreaker"]]
section: ["design", "분산 서비스", 60]
exercise:
  title: 동시 실패 1,000건 재시도 실습
  input: 재시도 방식
  labels:
  - 첫 재시도 순간 요청 수
  - 서버 상태
  scenarios:
  - option: 고정 100ms
    stages:
    - action: 1,000건 동시 실패
      why: 서버가 잠시 과부하였습니다.
      values:
      - '-'
      - 회복 중
    - action: 100ms 뒤 재시도
      why: 모두 같은 순간에 다시 보냅니다.
      values:
      - 1,000
      - 다시 과부하
  - option: 백오프 + Full Jitter
    stages:
    - action: 1,000건 동시 실패
      why: 서버가 잠시 과부하였습니다.
      values:
      - '-'
      - 회복 중
    - action: 0~200ms 임의 시각 재시도
      why: 재시도가 구간에 흩어집니다.
      values:
      - 약 5 (1ms당)
      - 회복
review:
  title: 하위 결제 조회 API 장애
  requestLabel: 서킷 상태
  resultLabel: 호출 결과
  examples:
  - condition: Closed (실패율 20%)
    input: '최근 100건 중 20건 실패

      임계값 50%'
    output: 하위 서비스로 정상 호출
    explanation: 임계값 아래라 호출을 보내며 실패율을 계속 집계합니다.
  - condition: Open (실패율 70%)
    input: '최근 100건 중 70건 실패

      대기 30초 중'
    output: 즉시 fallback 응답 (대기 0ms)
    explanation: 하위 서비스에 보내지 않아 회복 시간을 주고 호출 측 스레드도 묶이지 않습니다.
widgets:
  classify:
    type: matrix
    title: 재시도 판단
    rows:
    - 타임아웃·연결 실패
    - 503 / 429
    - 400 / 404
    - 멱등하지 않은 POST
    cols:
    - 재시도
    - 주의
    cells:
    - row: 0
      col: 0
      items:
      - 한다
      tone: ok
      note: 일시적일 가능성이 큽니다.
    - row: 0
      col: 1
      items:
      - 처리됐을 수 있음
      tone: warn
      note: 멱등성을 확인합니다.
    - row: 1
      col: 0
      items:
      - 한다
      tone: ok
      note: 과부하·한도 초과입니다.
    - row: 1
      col: 1
      items:
      - Retry-After 준수
      tone: warn
      note: 서버가 알려 준 시간 뒤에.
    - row: 2
      col: 0
      items:
      - 안 한다
      tone: bad
      note: 결과가 바뀌지 않습니다.
    - row: 2
      col: 1
      items:
      - 요청 수정 필요
      tone: info
      note: 오류를 그대로 전달합니다.
    - row: 3
      col: 0
      items:
      - 키 있을 때만
      tone: warn
      note: 중복 실행 위험.
    - row: 3
      col: 1
      items:
      - Idempotency-Key
      tone: info
      note: 같은 키로 재시도합니다.
  backoff:
    type: choice
    title: 재시도 간격 (base 100ms, cap 10s)
    options:
    - label: 고정 간격
      tone: bad
      code: '시도 1: 100ms 뒤

        시도 2: 100ms 뒤

        시도 3: 100ms 뒤

        → 1,000개 클라이언트가 매번 같은 순간에 몰림'
      note: 회복 중인 서버를 계속 같은 크기의 파도로 칩니다.
    - label: 지수 백오프
      tone: warn
      code: '시도 1: 100ms, 시도 2: 200ms

        시도 3: 400ms, 시도 4: 800ms

        → 간격은 늘지만 여전히 동시에 몰림'
      note: 총 요청 수는 줄지만 순간 부하의 뾰족함이 남습니다.
    - label: 지수 백오프 + Full Jitter
      tone: ok
      code: 'sleep = random(0, min(10s, 100ms * 2^attempt))

        시도 3: 0~800ms 사이 임의 시각

        → 재시도가 구간에 고르게 흩어짐'
      note: 동기화를 깨 서버가 받는 순간 부하가 평평해집니다.
  amplify:
    type: sequence
    title: 계층별 재시도 증폭
    actors:
    - 클라이언트
    - 서비스 A
    - 서비스 B
    - 서비스 C
    variants:
    - label: 계층마다 3회
      steps:
      - from: 0
        to: 1
        label: 요청 1개 (최대 3회)
        note: 클라이언트가 재시도합니다.
      - from: 1
        to: 2
        label: 최대 9회
        tone: warn
        note: A도 시도마다 3번 재시도합니다.
      - from: 2
        to: 3
        label: 최대 27회
        tone: bad
        note: 장애가 난 C에 가장 많은 부하가 갑니다.
    - label: 한 계층만 재시도
      steps:
      - from: 0
        to: 1
        label: 요청 1개
        note: 바깥은 재시도하지 않습니다.
      - from: 1
        to: 2
        label: 1회 전달
        tone: ok
        note: 중간 계층도 그대로 전달합니다.
      - from: 2
        to: 3
        label: 최대 3회 + 재시도 예산
        tone: ok
        note: 호출 직전 한 곳에서만 제한적으로 재시도합니다.
  breaker:
    type: sequence
    title: 서킷 브레이커 상태 전이
    actors:
    - 호출 서비스
    - 서킷 브레이커
    - 하위 서비스
    variants:
    - label: Closed → Open → Half-Open
      steps:
      - from: 0
        to: 2
        label: 'Closed: 호출 통과'
        note: 실패율을 계속 집계합니다.
      - from: 1
        to: 1
        label: 실패율 60% > 50%
        tone: bad
        note: 임계값을 넘어 Open으로 전환합니다.
      - from: 0
        to: 1
        label: 'Open: 즉시 실패 / fallback'
        tone: warn
        note: 하위 서비스로 보내지 않습니다.
      - from: 1
        to: 2
        label: '30초 뒤 Half-Open: 시험 호출 3개'
        tone: info
        note: 회복 여부를 확인합니다.
      - from: 1
        to: 1
        label: 성공 → Closed
        tone: ok
        note: 정상 호출을 재개합니다.
pitfalls:
- title: 장애 서비스 회복이 계속 실패
  symptom: 재시작해도 곧바로 다시 과부하가 됩니다.
  cause: 클라이언트들이 고정 간격으로 동시에 재시도합니다.
  fix: 지수 백오프와 지터를 적용하고 재시도 예산을 둡니다.
- title: 하위 장애에 상위 서비스까지 다운
  symptom: 하나의 외부 API 장애로 전체 스레드 풀이 고갈됩니다.
  cause: 긴 타임아웃 대기와 재시도로 스레드가 묶였습니다.
  fix: 짧은 타임아웃과 서킷 브레이커, 벌크헤드로 격리합니다.
- title: 재시도로 중복 주문 생성
  symptom: 타임아웃 뒤 주문이 두 개 생깁니다.
  cause: 멱등하지 않은 POST를 자동 재시도했습니다.
  fix: 멱등성 키를 함께 보내거나 해당 요청은 재시도에서 제외합니다.
quiz:
- q: 재시도하지 않아야 하는 응답은?
  options:
  - '503'
  - '429'
  - '400'
  - 연결 타임아웃
  answer: 2
  why: 요청 자체가 잘못되어 다시 보내도 같습니다.
- q: 지터의 목적은?
  options:
  - 재시도 횟수 증가
  - 타임아웃 연장
  - 클라이언트 재시도 시각을 흩어 동시 몰림 방지
  - 암호화
  answer: 2
  why: 같은 시각에 실패한 클라이언트들의 동기화를 깹니다.
- q: 서킷 브레이커가 Open일 때 요청은?
  options:
  - 하위 서비스로 전달
  - 무한 대기
  - 즉시 실패하거나 fallback
  - 재시도 3회
  answer: 2
  why: 하위 서비스에 회복 시간을 줍니다.
checks:
- '재시도 대상: 타임아웃·연결 실패·503·429는 재시도, 4xx 검증 오류는 제외'
- '지수 백오프: 대기를 두 배씩 늘리고 상한을 둠'
- 'Full Jitter: random(0, min(cap, base×2^n))로 동시 재시도 분산'
- '재시도 증폭: 계층마다 재시도하면 곱으로 늘어남, 한 계층·재시도 예산'
- '서킷 브레이커: Closed → 실패율 초과 시 Open → 대기 후 Half-Open 시험 호출'
- '전제: 짧은 타임아웃, 멱등하지 않은 요청은 키 없이 재시도 금지'
---

> **짧은 답변 가이드**  
> 일시적 오류는 재시도로 회복되지만, 모든 클라이언트가 즉시·같은 간격으로 재시도하면 회복 중인 서버에 부하가 몰립니다. 대기 시간을 지수적으로 늘리고 무작위 지터를 섞어 재시도를 흩고, 재시도 횟수와 비율을 제한하며, 실패가 계속되면 서킷 브레이커로 호출 자체를 잠시 끊어야 합니다.

## 재시도할 오류와 하지 말아야 할 오류

재시도는 일시적인 실패에만 의미가 있습니다. 연결 실패, 타임아웃, 503 Service Unavailable, 429 Too Many Requests(Retry-After 확인)는 잠시 뒤 성공할 수 있습니다. 400 Bad Request, 401·403, 404, 검증 실패는 몇 번을 보내도 결과가 같으므로 재시도하지 않습니다. 결제처럼 멱등하지 않은 요청은 멱등성 키가 있을 때만 재시도합니다. 모든 재시도의 바탕에는 타임아웃이 있어야 하며, 타임아웃이 없으면 실패를 알 수도 없습니다.

::lab(w:classify)

## 지수 백오프와 지터

고정 간격 재시도는 실패한 클라이언트들이 같은 순간에 다시 몰리게 합니다. 지수 백오프는 대기를 100ms, 200ms, 400ms, 800ms처럼 두 배씩 늘리고 상한(예를 들어 10초)을 둡니다. 하지만 같은 시각에 실패한 클라이언트들은 여전히 같은 시각에 재시도합니다. 지터는 대기 시간에 무작위성을 섞어 이 동기화를 깹니다. AWS가 권하는 Full Jitter는 `sleep = random(0, min(cap, base × 2^attempt))`로 재시도를 구간 전체에 고르게 흩습니다.

::lab(w:backoff)

1,000개 클라이언트가 동시에 실패했을 때 재시도 방식에 따른 서버 순간 부하를 비교해 보세요.

::lab(case)

## 재시도 증폭과 재시도 예산

서비스가 A → B → C로 이어지고 각 계층이 3번씩 재시도하면 C에는 최대 3 × 3 × 3 = 27배의 요청이 갈 수 있습니다. 장애가 난 C에 가장 많은 부하가 몰리는 셈입니다. 재시도는 한 계층(보통 가장 바깥이나 호출 직전)에서만 하고, 재시도 요청이 전체 요청의 10%를 넘지 않게 하는 재시도 예산(token bucket)을 둡니다. 하위 서비스가 과부하를 알리면(429, 503) 재시도를 멈추고 Retry-After를 따릅니다.

::lab(w:amplify)

## 서킷 브레이커

서킷 브레이커는 최근 호출의 실패율을 보고 임계값(예를 들어 50%)을 넘으면 Open 상태가 되어 일정 시간 호출을 보내지 않고 즉시 실패하거나 대체 응답(fallback)을 줍니다. 대기 시간이 지나면 Half-Open에서 몇 개의 시험 호출만 보내고, 성공하면 Closed로 돌아가며 실패하면 다시 Open이 됩니다. 장애 서비스에 회복할 시간을 주고 호출하는 쪽의 스레드·커넥션이 타임아웃 대기로 묶이는 것을 막습니다. Spring에서는 Resilience4j의 `@CircuitBreaker`, `@Retry`를 함께 씁니다.

::lab(w:breaker)

하위 서비스 장애 상황에서 서킷 브레이커 상태별로 요청이 어떻게 처리되는지 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 재시도와 서킷 브레이커의 순서는?

보통 재시도가 서킷 브레이커 바깥에 있어 각 시도가 브레이커를 거칩니다. 브레이커가 Open이면 재시도도 즉시 실패하므로 장애 서비스에 추가 부하가 가지 않습니다.

### 타임아웃 값은 어떻게 정할까?

하위 서비스 지연의 p99 정도에 여유를 더해 정하고, 상위 요청의 전체 시간 예산 안에 재시도까지 들어가는지 확인합니다. 너무 길면 스레드가 묶이고 너무 짧으면 정상 요청도 실패합니다.
