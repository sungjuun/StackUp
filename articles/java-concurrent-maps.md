---
slug: "java-concurrent-maps"
title: "동시에 맵을 갱신할 때 어떤 연산을 써야 할까?"
category: "Java"
summary: "ConcurrentHashMap을 써도 get과 put을 따로 호출한 복합 연산은 원자적이지 않습니다. 같은 키의 원자적 갱신에는 merge나 compute와 같은 연산을 선택합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["Java 동시 맵 갱신","Java"]
cover: "index"
sources: [["HashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],["ConcurrentHashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html"]]
section: ["java","컬렉션과 동시성",10]
exercise:
  title: Java 동시 맵 갱신 실습
  input: 비교 조건
  labels:
    - 요청이 계산한 값
    - 최종 카운트
  scenarios:
    - option: get 후 put
      stages:
        - action: 두 요청 읽기
          why: 서로 갱신을 보기 전에 둘 다 0을 읽습니다.
          values:
            - 'A: 1, B: 1'
            - '0'
        - action: 두 요청 쓰기
          why: 같은 1로 덮어써 증가 하나가 사라집니다.
          values:
            - 'A: 1, B: 1'
            - '1'
    - option: merge로 증가
      stages:
        - action: 첫 갱신
          why: 한 키의 갱신이 원자적으로 반영됩니다.
          values:
            - 'A: 1'
            - '1'
        - action: 두 번째 갱신
          why: 두 번째 연산은 반영된 값에 1을 더합니다.
          values:
            - 'B: 2'
            - '2'
review:
  title: 캐시 초기화 작업이 몇 번 실행될까?
  requestLabel: 두 요청의 코드 경로
  resultLabel: 로더 호출
  examples:
    - condition: get과 put 분리
      input: A·B가 작업 완료 전에 모두 null 조회
      output: 로더 2회 가능
      explanation: 둘 다 캐시에 값이 없다고 판단합니다.
    - condition: computeIfAbsent
      input: |-
        A·B가 같은 키 요청 
        함수는 정상 non-null 반환
      output: 예제 키 초기화 1회
      explanation: 성공 결과가 저장된 뒤 다른 요청이 같은 값을 사용할 수 있습니다.
widgets:
  buckets:
    type: sequence
    title: put과 get의 경로
    actors:
    - 호출자
    - hash()
    - 버킷 배열
    - 버킷 노드
    variants:
    - label: put("kim", 1)
      steps:
      - from: 0
        to: 1
        label: '"kim".hashCode()'
        note: 상위 비트를 섞어(h ^ h>>>16) 분산을 높입니다.
      - from: 1
        to: 2
        label: index = (16-1) & hash = 5
        note: 배열 크기가 2의 거듭제곱이라 비트 AND로 계산합니다.
      - from: 2
        to: 3
        label: 버킷 5에 노드 추가
        tone: ok
        note: 비어 있으면 바로 넣습니다.
    - label: 충돌한 get("lee")
      steps:
      - from: 1
        to: 2
        label: index = 5
        note: 다른 키와 같은 버킷입니다.
      - from: 2
        to: 3
        label: kim → lee 순회
        tone: warn
        note: 해시를 비교하고 같으면 equals로 확인합니다.
      - from: 3
        to: 0
        label: lee의 값 반환
        tone: ok
        note: 충돌이 많을수록 순회가 길어집니다.
  treeify:
    type: choice
    title: 버킷 형태 변화
    options:
    - label: 노드 1~7개
      badge: 연결 리스트
      tone: ok
      facts:
      - - 탐색
        - O(n), n은 작음
      note: 대부분의 버킷은 0~2개입니다.
    - label: 노드 8개 이상, 배열 < 64
      badge: 리사이즈
      tone: warn
      facts:
      - - 동작
        - 배열을 두 배로
      note: 충돌을 트리화보다 먼저 분산으로 해결합니다.
    - label: 노드 8개 이상, 배열 ≥ 64
      badge: 레드-블랙 트리
      tone: ok
      facts:
      - - 탐색
        - O(log n)
      - - 정렬 기준
        - 해시 → Comparable → 동률 처리
      note: 악의적 충돌 공격에도 성능을 지킵니다.
    - label: 노드 6개 이하로 감소
      badge: 리스트 복귀
      tone: info
      facts:
      - - UNTREEIFY_THRESHOLD
        - '6'
      note: 임계값 차이로 경계에서 왕복을 막습니다.
  race:
    type: sequence
    title: 동시 put 경합
    actors:
    - 스레드 A
    - HashMap 버킷 3
    - 스레드 B
    variants:
    - label: 값 유실
      steps:
      - from: 0
        to: 1
        label: 버킷 3 비어 있음 확인
        note: A가 빈 버킷을 확인합니다.
      - from: 2
        to: 1
        label: 버킷 3 비어 있음 확인
        note: A가 쓰기 전입니다.
      - from: 0
        to: 1
        label: table[3] = nodeA
        tone: ok
        note: A가 먼저 씁니다.
      - from: 2
        to: 1
        label: table[3] = nodeB
        tone: bad
        note: A의 노드를 덮어써 키 하나가 사라집니다.
  evolution:
    type: matrix
    title: 동기화 방식 비교
    rows:
    - Hashtable·synchronizedMap
    - CHM (Java 7)
    - CHM (Java 8+)
    cols:
    - 락 범위
    - 읽기
    - 동시 쓰기
    cells:
    - row: 0
      col: 0
      items:
      - 맵 전체 하나
      tone: bad
      note: 모든 메서드가 같은 락입니다.
    - row: 0
      col: 1
      items:
      - 락 필요
      tone: bad
      note: 읽기도 줄을 섭니다.
    - row: 0
      col: 2
      items:
      - 1개
      tone: bad
      note: 한 번에 한 스레드만.
    - row: 1
      col: 0
      items:
      - 세그먼트(기본 16)
      tone: warn
      note: ReentrantLock을 상속한 세그먼트.
    - row: 1
      col: 1
      items:
      - 대부분 락 없음
      tone: ok
      note: volatile 읽기.
    - row: 1
      col: 2
      items:
      - 최대 16
      tone: warn
      note: 세그먼트 수가 동시성 상한입니다.
    - row: 2
      col: 0
      items:
      - 버킷 첫 노드
      tone: ok
      note: 빈 버킷은 CAS로 락 없이 넣습니다.
    - row: 2
      col: 1
      items:
      - 락 없음
      tone: ok
      note: volatile 배열 읽기.
    - row: 2
      col: 2
      items:
      - 버킷 수만큼
      tone: ok
      note: 리사이즈도 여러 스레드가 나눠 돕습니다.
  atomic:
    type: choice
    title: 조회수 증가 코드
    options:
    - label: get + put
      tone: bad
      code: 'Integer v = views.get(id);         // A, B 모두 0을 읽음

        views.put(id, v == null ? 1 : v + 1);   // 둘 다 1을 씀

        → 결과 1 (갱신 하나 유실)'
      note: CHM이어도 두 호출 사이는 보호되지 않습니다.
    - label: merge
      tone: ok
      code: 'views.merge(id, 1, Integer::sum);   // 키 단위 원자적 실행

        → 결과 2'
      note: 없으면 1을 넣고 있으면 더합니다.
    - label: computeIfAbsent
      tone: ok
      code: Profile p = cache.computeIfAbsent(id, k -> loadProfile(k));
      note: 같은 키에 대해 한 번만 계산합니다. loadProfile이 오래 걸리면 같은 버킷의 다른 갱신이 기다립니다.
    - label: compute 안에서 다른 키 갱신
      tone: bad
      code: map.compute(a, (k, v) -> { map.put(b, 1); return v; });
      note: 재귀 갱신으로 IllegalStateException이나 교착이 생길 수 있습니다.
pitfalls:
- title: ConcurrentHashMap인데 카운트가 덜 올라감
  symptom: 동시 요청에서 조회수 합계가 실제보다 작습니다.
  cause: get과 put을 따로 호출해 그 사이에 다른 스레드가 끼었습니다.
  fix: merge나 compute를 쓰거나 값으로 LongAdder를 둡니다.
- title: computeIfAbsent 안의 원격 호출로 지연 전파
  symptom: 캐시 미스 하나가 다른 키 갱신까지 느리게 만듭니다.
  cause: 버킷 락을 잡은 채 느린 I/O를 실행했습니다.
  fix: 계산 함수는 짧게 두고, 비동기 캐시(Caffeine 등)나 CompletableFuture 값을 사용합니다.
- title: ConcurrentHashMap에 null을 넣다가 NPE
  symptom: put(key, null)에서 NullPointerException이 납니다.
  cause: CHM은 null 키·값을 허용하지 않습니다(없음과 null을 구분할 수 없기 때문).
  fix: Optional이나 별도 표식 객체로 "값 없음"을 표현합니다.
quiz:
- q: Java 8 HashMap에서 한 버킷이 트리로 바뀌는 조건은?
  options:
  - 노드 4개 이상
  - 노드 8개 이상이고 배열 크기 64 이상
  - 적재율 0.75 초과
  - 키가 Comparable일 때
  answer: 1
  why: TREEIFY_THRESHOLD 8, MIN_TREEIFY_CAPACITY 64입니다.
- q: Java 8 ConcurrentHashMap이 빈 버킷에 값을 넣는 방식은?
  options:
  - 세그먼트 락
  - 맵 전체 synchronized
  - ReadWriteLock
  - CAS
  answer: 3
  why: 빈 버킷은 CAS로 락 없이 넣고, 노드가 있으면 첫 노드에 synchronized를 겁니다.
- q: 동시 환경에서 카운터를 안전하게 증가시키는 코드는?
  options:
  - map.put(k, map.get(k) + 1)
  - map.merge(k, 1, Integer::sum)
  - if (map.containsKey(k)) map.put(k, …)
  - map.putIfAbsent(k, map.get(k) + 1)
  answer: 1
  why: merge는 키 단위로 원자적으로 실행됩니다.
checks:
- '버킷 구조: (n-1) & hash로 위치 결정, 충돌은 체이닝 후 equals로 비교'
- '트리화: 버킷 노드 8개 이상 + 배열 64 이상이면 레드-블랙 트리, 6개 이하면 복귀'
- 'HashMap 동시성: 동시 put에서 값 유실, synchronizedMap은 전체 락'
- 'CHM 진화: Java 7 세그먼트 락 → Java 8 CAS + 버킷 첫 노드 synchronized'
- '원자적 연산: get+put 대신 merge·compute·computeIfAbsent, 계산 함수는 짧게'
---

> **짧은 답변 가이드**  
> ConcurrentHashMap을 써도 get과 put을 따로 호출한 복합 연산은 원자적이지 않습니다. 같은 키의 원자적 갱신에는 merge나 compute와 같은 연산을 선택합니다.

## 해시 버킷의 구조와 충돌 처리

HashMap은 내부에 버킷 배열을 두고, 키의 `hashCode()`를 섞은 값으로 버킷 위치를 정합니다(`(n - 1) & hash`). 서로 다른 키가 같은 버킷에 오면 그 버킷에 노드를 연결 리스트로 이어 붙이는 체이닝으로 충돌을 처리합니다. 조회는 버킷을 찾은 뒤 노드를 따라가며 해시와 `equals()`로 키를 비교합니다.

::lab(w:buckets)

## Java 8 트리화 — 연결 리스트에서 레드-블랙 트리로

한 버킷에 충돌이 몰리면 연결 리스트 탐색이 O(n)이 됩니다. Java 8부터는 한 버킷의 노드가 8개 이상이고 배열 크기가 64 이상이면 그 버킷을 레드-블랙 트리로 바꿔 O(log n)을 보장합니다. 배열이 64보다 작으면 트리화 대신 배열을 늘립니다. 노드가 6개 이하로 줄면 다시 리스트로 돌아갑니다.

::lab(w:treeify)

## HashMap의 스레드 안전 문제

HashMap은 동기화되지 않습니다. 두 스레드가 동시에 put하면 같은 버킷에 쓴 값 하나가 사라지거나, 리사이즈 중에 노드가 유실될 수 있습니다(Java 7 이전에는 리사이즈 중 순환 리스트로 무한 루프도 났습니다). `Collections.synchronizedMap`은 모든 메서드를 하나의 락으로 감싸 안전하지만 동시 처리량이 떨어집니다.

::lab(w:race)

## ConcurrentHashMap의 진화 — 세그먼트 락에서 CAS로

Java 7의 ConcurrentHashMap은 맵을 16개 세그먼트로 나눠 세그먼트마다 락을 걸었습니다. Java 8부터는 세그먼트를 없애고, 빈 버킷에 넣을 때는 CAS(Compare-And-Swap)로 락 없이 넣고, 이미 노드가 있는 버킷은 그 버킷의 첫 노드에만 `synchronized`를 겁니다. 읽기는 volatile 읽기로 락 없이 수행합니다. 서로 다른 버킷의 쓰기는 거의 경합하지 않습니다.

::lab(w:evolution)

## 원자적 복합 연산 — computeIfAbsent, merge, compute

ConcurrentHashMap이어도 `get` 후 `put`처럼 두 호출을 조합하면 그 사이에 다른 스레드가 끼어듭니다. 조회수 증가, 없으면 생성하기 같은 작업은 `merge`, `compute`, `computeIfAbsent`처럼 키 단위로 원자적으로 실행되는 메서드를 써야 합니다. 이 함수들은 해당 버킷을 잠근 채 실행되므로, 계산 함수 안에서 오래 걸리는 I/O를 하거나 같은 맵의 다른 키를 갱신하면 안 됩니다.

::lab(w:atomic)

조회수 0에서 두 요청이 각각 1씩 증가시킬 때, 분리한 읽기·쓰기와 원자적 연산의 결과를 비교해 보세요.

::lab(case)

get 뒤 null이면 로드하고 put하는 코드와 computeIfAbsent의 차이를 확인해 보세요.

::lab(review)

### 시간이 오래 걸리는 I/O를 함수 안에 넣어도 될까?

다른 갱신이 대기할 수 있으므로 비용과 동시성 정책을 검토합니다. 이미 필요한 비동기 캐시나 별도 로딩 경계를 쓰는 선택도 있습니다.

## 꼬리질문과 해설

### compute 내부에서 다른 키를 마음대로 갱신해도 될까?

맵 구현의 연산 계약을 따라야 합니다. ConcurrentHashMap에서 계산 함수는 짧고 단순하게 두고, 여러 키가 함께 변경되는 업무는 별도 동기화 또는 트랜잭션으로 표현합니다.
