---
slug: "cache-stampede"
title: "캐시가 만료되는 순간 DB가 왜 터질까?"
category: "데이터베이스"
summary: "인기 키가 만료되면 수많은 요청이 동시에 DB로 몰립니다. Cache-Aside의 흐름과 스탬피드를 막는 락·조기 갱신·지터를 비교합니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["캐시 스탬피드(Cache Stampede)", "데이터베이스"]
cover: "topic"
sources: [["How to tame the thundering herd problem (Redis)", "https://redis.io/blog/how-to-tame-the-thundering-herd-problem/"], ["Optimal Probabilistic Cache Stampede Prevention (VLDB 2015)", "https://cseweb.ucsd.edu/~avattani/papers/cache_stampede.pdf"]]
section: ["database", "조회 성능과 캐시", 30]
exercise:
  title: 인기 키 만료 실습
  input: 스탬피드 대응
  labels:
  - DB 쿼리 수
  - DB 상태
  scenarios:
  - option: 대응 없음
    stages:
    - action: 키 만료 직후 요청 1,000개
      why: 모든 요청이 캐시 미스를 봅니다.
      values:
      - 1,000
      - 과부하
    - action: 조회 지연으로 요청 추가 유입
      why: 미스가 계속 쌓입니다.
      values:
      - 1,800
      - 장애
  - option: 키별 락
    stages:
    - action: 키 만료 직후 요청 1,000개
      why: 락을 잡은 1개만 DB를 조회합니다.
      values:
      - '1'
      - 정상
    - action: 나머지 요청 캐시 재조회
      why: 채워진 값을 캐시에서 읽습니다.
      values:
      - '1'
      - 정상
review:
  title: 메인 피드 캐시 만료
  requestLabel: 대응 방식
  resultLabel: 사용자 응답
  examples:
  - condition: 대응 없음
    input: 'home:feed 만료, 초당 5,000 요청

      DB 조회 200ms'
    output: 응답 지연 수 초, 일부 타임아웃
    explanation: 만료 순간의 요청이 모두 같은 쿼리를 보내 DB가 포화됩니다.
  - condition: 락 + 이전 값 반환
    input: '1개 요청만 락 획득 후 재적재

      나머지는 직전 값(stale) 반환'
    output: 평소와 같은 응답 속도
    explanation: 잠깐 이전 값을 보여 주는 대신 DB 쿼리를 1번으로 줄입니다.
widgets:
  aside:
    type: sequence
    title: Cache-Aside 읽기
    actors:
    - 애플리케이션
    - 캐시
    - DB
    variants:
    - label: 캐시 미스
      steps:
      - from: 0
        to: 1
        label: GET product:42
        note: 먼저 캐시를 확인합니다.
      - from: 1
        to: 0
        label: 없음
        tone: warn
        note: 만료되었거나 처음 조회입니다.
      - from: 0
        to: 2
        label: SELECT ... WHERE id=42
        note: 원본에서 읽습니다.
      - from: 0
        to: 1
        label: SET product:42 EX 600
        tone: ok
        note: 다음 요청을 위해 TTL과 함께 저장합니다.
    - label: 캐시 히트
      steps:
      - from: 0
        to: 1
        label: GET product:42
        note: 먼저 캐시를 확인합니다.
      - from: 1
        to: 0
        label: 값 반환 (1ms)
        tone: ok
        note: DB에 가지 않습니다.
    - label: 쓰기
      steps:
      - from: 0
        to: 2
        label: UPDATE product
        tone: ok
        note: 원본을 먼저 바꿉니다.
      - from: 0
        to: 1
        label: DEL product:42
        tone: info
        note: 다음 읽기가 새 값을 채웁니다.
  herd:
    type: sequence
    title: 인기 키 만료 순간
    actors:
    - 요청 1
    - 000개
    - 캐시
    - DB
    variants:
    - label: 대응 없음
      steps:
      - from: 1
        to: 1
        label: home:feed 만료
        tone: warn
        note: TTL이 끝났습니다.
      - from: 0
        to: 1
        label: 1,000개 동시 GET → 미스
        tone: bad
        note: 모두 비어 있는 값을 봅니다.
      - from: 0
        to: 2
        label: 같은 쿼리 1,000번
        tone: bad
        note: DB CPU가 치솟고 응답이 느려집니다.
      - from: 2
        to: 2
        label: 조회 시간 증가 → 미스 더 누적
        tone: bad
        note: 악순환으로 장애가 번집니다.
  fixes:
    type: choice
    title: 스탬피드 대응
    options:
    - label: 키별 락
      tone: ok
      code: "v = GET key\nif v == null:\n  if SET lock:key 1 NX PX 3000:\n    v = db.load(); SET key v EX 600; DEL lock:key\n  else:\n    sleep(50ms); retry GET key"
      note: DB 조회는 1번만 일어납니다. 락을 잡은 요청이 실패하면 PX로 락이 풀립니다.
    - label: 확률적 조기 갱신
      tone: ok
      code: "// 남은 TTL이 짧을수록 갱신 확률 증가 (XFetch)\nif now - delta * beta * ln(rand()) >= expiry:\n  v = db.load(); SET key v EX 600"
      note: 만료 전에 한 요청이 미리 갱신해 만료 순간 자체를 없앱니다.
    - label: TTL 지터
      tone: info
      code: 'ttl = 600 + random(-60, 60)

        SET key v EX ttl'
      note: 한꺼번에 넣은 키들이 같은 순간 만료되지 않게 흩습니다.
    - label: 아무 대응 없음
      tone: bad
      code: 'v = GET key ?: db.load().also { SET key it EX 600 }'
      note: 만료 순간 동시 요청 수만큼 DB 쿼리가 나갑니다.
  issues:
    type: matrix
    title: 캐시 문제 구분
    rows:
    - 스탬피드
    - 관통
    - 동시 만료(avalanche)
    cols:
    - 원인
    - 대응
    cells:
    - row: 0
      col: 0
      items:
      - 인기 키 1개 만료
      tone: bad
      note: 동시 미스가 DB로 몰립니다.
    - row: 0
      col: 1
      items:
      - 락, 조기 갱신
      tone: ok
      note: 재적재를 1번으로 줄입니다.
    - row: 1
      col: 0
      items:
      - DB에 없는 키 반복
      tone: bad
      note: 캐시에 넣을 값이 없습니다.
    - row: 1
      col: 1
      items:
      - 빈 값 캐시, 블룸 필터
      tone: ok
      note: 없음도 짧게 캐시합니다.
    - row: 2
      col: 0
      items:
      - 많은 키 동시 만료·캐시 재시작
      tone: bad
      note: 전체 미스율이 급증합니다.
    - row: 2
      col: 1
      items:
      - TTL 지터, 예열
      tone: ok
      note: 배포 전에 핵심 키를 미리 채웁니다.
pitfalls:
- title: 배포 직후 DB CPU 100%
  symptom: 캐시 서버 교체나 재시작 후 몇 분간 DB가 느려집니다.
  cause: 캐시가 비어 모든 요청이 미스를 냅니다.
  fix: 핵심 키를 미리 채우고(예열) 트래픽을 단계적으로 늘립니다.
- title: 정시마다 응답이 튐
  symptom: 매시 정각에 DB 부하가 급증합니다.
  cause: 같은 배치에서 같은 TTL로 넣은 키들이 동시에 만료됩니다.
  fix: TTL에 랜덤 지터를 더합니다.
- title: 락을 잡은 요청이 실패해 모두 대기
  symptom: 재적재 실패 후 요청들이 계속 기다리다 타임아웃됩니다.
  cause: 락에 만료 시간이 없거나 예외 시 해제하지 않았습니다.
  fix: 락에 PX 만료를 두고, 대기 요청은 짧게 기다린 뒤 이전 값이나 DB로 대체합니다.
quiz:
- q: Cache-Aside에서 쓰기 시 캐시를 보통 어떻게 처리할까?
  options:
  - 캐시만 갱신
  - 아무것도 안 함
  - DB 갱신 후 캐시 키 삭제
  - 캐시 전체 비우기
  answer: 2
  why: 삭제하면 다음 읽기가 최신 값을 채웁니다.
- q: 인기 키 만료 시 DB 쿼리를 1번으로 줄이는 방법은?
  options:
  - TTL 늘리기만
  - 캐시 서버 추가
  - 키별 락으로 한 요청만 재적재
  - 인덱스 추가
  answer: 2
  why: 나머지 요청은 기다렸다 채워진 값을 읽습니다.
- q: TTL 지터의 목적은?
  options:
  - 여러 키의 동시 만료 방지
  - 보안
  - 메모리 절약
  - 일관성 강화
  answer: 0
  why: 만료 시각을 흩어 한순간에 미스가 몰리지 않게 합니다.
checks:
- 'Cache-Aside: 캐시 확인 → 미스면 DB 조회 후 TTL과 함께 저장, 쓰기는 DB 갱신 후 키 삭제'
- '스탬피드: 인기 키 만료 순간 동시 미스가 모두 DB로 몰림'
- '키별 락: SET NX PX로 한 요청만 재적재, 나머지는 대기·이전 값'
- '조기 갱신: 만료 전에 확률적·백그라운드로 미리 갱신'
- 'TTL 지터·예열: 동시 만료와 재시작 직후 미스 폭증 방지'
- '캐시 관통: 없는 키는 빈 값 캐시나 블룸 필터로 차단'
---

> **짧은 답변 가이드**  
> Cache-Aside에서는 캐시가 비면 요청마다 DB를 조회해 다시 채웁니다. 인기 키가 만료되는 순간 동시 요청이 모두 DB로 가는 것이 캐시 스탬피드이며, 한 요청만 다시 채우게 하는 락, 만료 전에 미리 갱신하는 조기 갱신, 만료 시각을 흩뜨리는 TTL 지터로 막습니다.

## Cache-Aside 패턴의 흐름

Cache-Aside(Lazy Loading)는 애플리케이션이 먼저 캐시를 보고, 없으면 DB를 조회한 뒤 결과를 TTL과 함께 캐시에 넣는 방식입니다. 쓰기 때는 DB를 갱신하고 캐시 키를 삭제해 다음 읽기가 새 값을 채우게 합니다. 캐시 장애가 나도 DB로 동작을 이어 갈 수 있고 실제로 읽힌 데이터만 캐시에 올라간다는 장점이 있습니다. Spring의 `@Cacheable`도 이 방식으로 동작합니다.

::lab(w:aside)

## 캐시 스탬피드가 생기는 순간

초당 5,000번 읽히는 메인 페이지 키가 만료되면, DB 조회에 200ms가 걸리는 동안 들어온 약 1,000개의 요청이 모두 캐시 미스를 보고 같은 쿼리를 DB로 보냅니다. DB가 느려지면 조회 시간이 더 길어지고 그 사이 미스가 더 쌓여 장애로 번집니다. 서버 재시작이나 캐시 노드 교체로 캐시가 한꺼번에 비는 경우, 같은 TTL로 한꺼번에 넣은 키들이 동시에 만료되는 경우도 같은 현상을 만듭니다.

::lab(w:herd)

인기 키가 만료된 순간 동시 요청 1,000개가 들어올 때 대응 방식별 DB 쿼리 수를 비교해 보세요.

::lab(case)

## 막는 방법 — 락, 조기 갱신, 지터

첫째, 키별 락(single flight)은 미스가 난 요청 중 하나만 `SET lock:key NX PX 3000`으로 락을 잡아 DB를 조회하고, 나머지는 잠시 기다렸다 캐시를 다시 읽거나 이전 값을 돌려받게 합니다. 둘째, 조기 갱신은 만료가 가까워지면 일부 요청이 확률적으로(XFetch) 또는 백그라운드 작업이 미리 값을 새로 고쳐 만료 자체가 오지 않게 합니다. 셋째, TTL 지터는 `TTL = 600초 ± 랜덤 60초`처럼 만료 시각을 흩어 여러 키가 같은 순간 만료되지 않게 합니다. 한 서버 안에서는 Caffeine의 `refreshAfterWrite`나 `@Cacheable(sync = true)`가 같은 키 로딩을 하나로 묶어 줍니다.

::lab(w:fixes)

같은 만료 상황에서 대응 방식에 따라 사용자가 받는 응답을 비교해 보세요.

::lab(review)

## 캐시 관통과 일관성

DB에 없는 키(예를 들어 존재하지 않는 상품 ID)를 반복 요청하면 캐시에 넣을 값이 없어 매번 DB로 갑니다. 이를 캐시 관통(penetration)이라 하며 "없음"도 짧은 TTL로 캐시하거나 블룸 필터로 걸러 막습니다. 쓰기 때 캐시를 갱신하지 않고 삭제하는 이유는 두 요청이 동시에 갱신할 때 오래된 값이 나중에 덮어쓰는 경쟁을 줄이기 위해서입니다. 그래도 삭제와 재적재 사이 경쟁이 남으므로 TTL을 안전장치로 꼭 둡니다.

::lab(w:issues)

## 꼬리질문과 해설

### 이전 값(stale)을 돌려줘도 될까?

피드나 랭킹처럼 몇 초 늦어도 되는 데이터는 stale-while-revalidate 방식이 가장 효과적입니다. 재고나 잔액처럼 정확해야 하는 값은 캐시 대상에서 빼거나 TTL을 짧게 두고 락 방식을 씁니다.

### 로컬 캐시(Caffeine)와 Redis를 함께 쓰면?

로컬 캐시가 대부분의 읽기를 흡수해 Redis와 DB 부하를 줄입니다. 다만 서버마다 값이 달라질 수 있어 짧은 TTL이나 변경 이벤트로 무효화해야 합니다.
