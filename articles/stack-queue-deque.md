---
slug: "stack-queue-deque"
title: "꺼낼 위치를 바꾸면 같은 데이터도 어떻게 처리될까?"
category: "자료구조"
summary: "스택은 최근에 넣은 값을 먼저 꺼내고, 큐는 먼저 넣은 값을 먼저 꺼냅니다. 덱은 양쪽 끝에서 삽입과 제거를 허용합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["스택·큐·덱","자료구조"]
cover: "index"
sources: [["Java Deque API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Deque.html"]]
section: ["systems","자료구조",10]
exercise:
  title: 스택·큐·덱 실습
  input: 비교 조건
  labels:
    - 앞 → 뒤
    - 꺼낸 순서
  scenarios:
    - option: 스택
      stages:
        - action: 세 항목 추가
          why: 뒤쪽을 스택의 꼭대기로 둡니다.
          values:
            - A B C
            - 없음
        - action: 뒤에서 제거
          why: 최근 항목 C가 먼저 나옵니다.
          values:
            - A B
            - C
    - option: FIFO 큐
      stages:
        - action: 세 항목 추가
          why: 도착 항목이 뒤에 붙습니다.
          values:
            - A B C
            - 없음
        - action: 앞에서 제거
          why: 처음 도착한 A가 먼저 나옵니다.
          values:
            - B C
            - A
    - option: 덱에서 양 끝 사용
      stages:
        - action: 앞에서 제거
          why: 한쪽 끝의 A를 제거합니다.
          values:
            - B C
            - A
        - action: 뒤에서 제거
          why: 반대쪽 끝의 C를 제거합니다.
          values:
            - B
            - A → C
review:
  title: 슬라이딩 윈도우에서 후보를 줄이는 덱
  requestLabel: 값이 들어오는 순서
  resultLabel: 덱에 남는 최대 후보
  examples:
    - condition: 새 값이 더 큼
      input: |-
        입력 4, 2를 처리한 뒤 5 도착 
        현재 창 크기 3
      output: |-
        덱에 5만 남음 
        최대 5
      explanation: 4와 2는 새 5가 창에 있는 동안 최대가 될 수 없습니다.
    - condition: 맨 앞이 범위 밖
      input: |-
        이전 덱에 5와 3 
        5의 인덱스가 창 밖으로 이동
      output: |-
        5 제거 
        남은 3이 최대
      explanation: 값이 커도 현재 창에 속해야 합니다.
widgets:
  compare:
    type: matrix
    title: 넣고 꺼내는 위치
    rows:
    - 스택
    - 큐
    - 덱
    cols:
    - 넣기
    - 꺼내기
    - A·B·C 넣은 뒤 꺼낸 순서
    cells:
    - row: 0
      col: 0
      items:
      - top
      tone: info
      note: push
    - row: 0
      col: 1
      items:
      - top
      tone: info
      note: pop
    - row: 0
      col: 2
      items:
      - C, B, A
      tone: warn
      note: 마지막에 넣은 것이 먼저 나옵니다.
    - row: 1
      col: 0
      items:
      - rear
      tone: info
      note: offer
    - row: 1
      col: 1
      items:
      - front
      tone: info
      note: poll
    - row: 1
      col: 2
      items:
      - A, B, C
      tone: ok
      note: 도착 순서를 지킵니다.
    - row: 2
      col: 0
      items:
      - front·rear
      tone: info
      note: offerFirst, offerLast
    - row: 2
      col: 1
      items:
      - front·rear
      tone: info
      note: pollFirst, pollLast
    - row: 2
      col: 2
      items:
      - 선택에 따라
      tone: ok
      note: 앞에서 빼면 A, 뒤에서 빼면 C.
  stack:
    type: sequence
    title: 괄호 짝 검사 "( [ ] )"
    actors:
    - 입력
    - 스택
    variants:
    - label: 올바른 괄호
      steps:
      - from: 0
        to: 1
        label: ( push
        note: '스택: ('
      - from: 0
        to: 1
        label: '[ push'
        note: '스택: ( ['
      - from: 0
        to: 1
        label: '] → top [ 짝 맞음, pop'
        tone: ok
        note: '스택: ('
      - from: 0
        to: 1
        label: ) → top ( 짝 맞음, pop
        tone: ok
        note: 끝에서 스택이 비었으므로 올바릅니다.
    - label: ( [ ) ]
      steps:
      - from: 0
        to: 1
        label: ( [ push
        note: '스택: ( ['
      - from: 0
        to: 1
        label: ) → top은 [
        tone: bad
        note: 짝이 맞지 않아 즉시 실패합니다.
  ring:
    type: sequence
    title: 용량 4 순환 버퍼
    actors:
    - 생산자
    - 버퍼 [0..3]
    - 소비자
    variants:
    - label: 끝에서 처음으로
      steps:
      - from: 0
        to: 1
        label: A, B, C, D 넣기 (tail 0→4%4=0)
        note: 가득 찼습니다. size=4.
      - from: 1
        to: 2
        label: poll → A (head 0→1)
        tone: ok
        note: 원소를 당기지 않고 head만 이동합니다.
      - from: 0
        to: 1
        label: E 넣기 → 칸 0
        tone: ok
        note: tail이 처음으로 돌아와 빈 칸을 재사용합니다.
      - from: 1
        to: 2
        label: poll → B, C, D, E
        tone: ok
        note: 순서는 FIFO 그대로입니다.
  deque:
    type: sequence
    title: 작업 훔치기
    actors:
    - 워커 1
    - 워커 1의 덱
    - 워커 2
    variants:
    - label: 유휴 워커의 훔치기
      steps:
      - from: 0
        to: 1
        label: pushFirst(t1, t2, t3)
        note: 작업을 쪼개 자기 덱 앞에 넣습니다.
      - from: 0
        to: 1
        label: popFirst → t3
        tone: ok
        note: 자기 작업은 앞(최근 것)에서 꺼냅니다.
      - from: 2
        to: 1
        label: pollLast → t1
        tone: ok
        note: 일이 없는 워커는 반대쪽(오래된 큰 작업)에서 가져갑니다.
      - from: 2
        to: 2
        label: 양 끝 접근으로 경합 감소
        tone: info
        note: ForkJoinPool의 기본 전략입니다.
  monotonic:
    type: sequence
    title: '[1, 3, -1, -3, 5], k = 3'
    actors:
    - 입력
    - 덱(인덱스)
    - 결과
    variants:
    - label: 진행
      steps:
      - from: 0
        to: 1
        label: 1 넣기 → [0]
        note: '덱 값: 1'
      - from: 0
        to: 1
        label: '3 넣기: 1 < 3 버림 → [1]'
        tone: warn
        note: 작은 뒤쪽 원소는 다시 최댓값이 될 수 없습니다.
      - from: 0
        to: 1
        label: -1 넣기 → [1, 2]
        note: 창 [1,3,-1] 완성.
      - from: 1
        to: 2
        label: 앞 = 3
        tone: ok
        note: 첫 창의 최댓값.
      - from: 0
        to: 1
        label: -3 넣기 → [1, 2, 3]
        note: 인덱스 1은 아직 창 안(1..3)입니다.
      - from: 1
        to: 2
        label: 앞 = 3
        tone: ok
        note: 둘째 창 [3,-1,-3]의 최댓값.
      - from: 0
        to: 1
        label: '5 넣기: 전부 버림 → [4]'
        tone: warn
        note: 인덱스 1은 창 밖으로 만료되기도 합니다.
      - from: 1
        to: 2
        label: 앞 = 5
        tone: ok
        note: 결과 [3, 3, 5].
  choose:
    type: choice
    title: 문제 유형별 선택
    options:
    - label: Undo, 괄호 검사, DFS
      badge: 스택
      tone: ok
      note: 가장 최근 상태로 되돌아갑니다.
    - label: 작업 대기열, BFS
      badge: 큐
      tone: ok
      note: 도착 순서대로 처리합니다.
    - label: 슬라이딩 윈도우, 양끝 처리
      badge: 덱
      tone: ok
      note: 양쪽에서 O(1)로 넣고 뺍니다.
    - label: 마감 시간·중요도 순
      badge: 우선순위 큐
      tone: warn
      note: 힙으로 O(log n). 같은 우선순위의 도착 순서는 보장되지 않습니다.
    - label: 생산자·소비자 스레드
      badge: BlockingQueue
      tone: info
      note: 비었으면 기다리고 가득 차면 생산자를 멈춥니다.
quiz:
- q: 1, 2, 3을 차례로 넣은 뒤 두 번 꺼냈을 때 스택에서 나온 값은?
  options:
  - 1, 2
  - 3, 2
  - 1, 3
  - 2, 3
  answer: 1
  why: LIFO이므로 마지막에 넣은 3이 먼저, 다음에 2가 나옵니다.
- q: 배열 기반 큐에서 순환 버퍼를 쓰는 이유는?
  options:
  - 앞에서 꺼낼 때 원소 이동 없이 O(1)로 빈 칸을 재사용하려고
  - 정렬을 유지하려고
  - 중간 삽입을 빠르게 하려고
  - 중복을 막으려고
  answer: 0
  why: head·tail 인덱스만 돌려 쓰므로 원소를 당길 필요가 없습니다.
- q: 슬라이딩 윈도우 최댓값을 단조 덱으로 구할 때 전체 시간 복잡도는?
  options:
  - O(nk)
  - O(n)
  - O(n log k)
  - O(k)
  answer: 1
  why: 각 원소가 덱에 한 번 들어가고 한 번 나옵니다.
- q: Java에서 스택이 필요할 때 권장하는 구현은?
  options:
  - java.util.Stack
  - ArrayDeque
  - LinkedList만 가능
  - PriorityQueue
  answer: 1
  why: Stack은 Vector 기반으로 불필요한 동기화가 있어 ArrayDeque를 권장합니다.
checks:
- '스택: LIFO, 호출 스택·Undo·괄호 검사·DFS, Java는 ArrayDeque 사용'
- '큐: FIFO, 작업 대기열·BFS, 배열 구현은 순환 버퍼로 O(1)'
- '덱: 양 끝 O(1) 삽입·삭제, 스택과 큐 모두 대체, 작업 훔치기'
- '단조 덱: 인덱스를 내림차순 값으로 유지해 슬라이딩 최댓값을 O(n)에'
- '선택: 되돌리기는 스택, 순서 보존은 큐, 양끝·윈도우는 덱, 우선순위는 힙'
---

> **짧은 답변 가이드**  
> 스택은 최근에 넣은 값을 먼저 꺼내고, 큐는 먼저 넣은 값을 먼저 꺼냅니다. 덱은 양쪽 끝에서 삽입과 제거를 허용합니다.

## 세 자료구조 한눈에 비교

스택, 큐, 덱은 모두 원소를 일렬로 보관하지만 어디서 넣고 어디서 꺼내는지가 다릅니다. 스택은 한쪽 끝에서만 넣고 빼는 LIFO(후입선출), 큐는 뒤에서 넣고 앞에서 빼는 FIFO(선입선출), 덱(Deque)은 양쪽 끝 모두에서 넣고 뺄 수 있습니다. 세 구조 모두 끝에서의 삽입·삭제가 O(1)이고, 중간 원소 접근은 지원하지 않거나 느립니다.

::lab(w:compare)

요청 A·B·C를 차례로 넣은 뒤 꺼내는 위치를 바꾸면 처리 순서가 어떻게 달라지는지 비교해 보세요.

::lab(case)

## 스택 — LIFO의 힘

가장 최근에 시작한 일을 먼저 끝내야 하는 구조에 스택이 맞습니다. 함수 호출 스택, 실행 취소(Undo), 괄호 짝 검사, 깊이 우선 탐색(DFS)이 대표적입니다. 괄호 검사는 여는 괄호를 넣고, 닫는 괄호를 만나면 맨 위와 짝이 맞는지 확인해 꺼냅니다. Java에서는 동기화 비용이 있는 `Stack` 클래스 대신 `ArrayDeque`의 `push`/`pop`을 씁니다.

::lab(w:stack)

## 큐 — FIFO와 순환 버퍼

도착한 순서대로 처리해야 하는 작업 대기열, 너비 우선 탐색(BFS), 프린터 스풀링에 큐를 씁니다. 배열로 큐를 만들 때 앞에서 꺼낼 때마다 원소를 당기면 O(n)이 됩니다. 순환 버퍼는 head와 tail 인덱스만 움직이고 배열 끝에 닿으면 처음으로 돌아가(`(i + 1) % capacity`) 앞의 빈 칸을 재사용해 O(1)을 유지합니다.

::lab(w:ring)

## 덱 — 양방향의 유연함

덱은 스택과 큐를 모두 대신할 수 있습니다. 앞에서만 쓰면 스택, 뒤에 넣고 앞에서 빼면 큐입니다. 양쪽을 다 쓰는 대표적인 예가 작업 훔치기(work stealing) 스케줄러입니다. 각 워커는 자기 덱의 한쪽 끝에서 작업을 꺼내고, 일이 없는 워커는 다른 워커 덱의 반대쪽 끝에서 작업을 가져가 충돌을 줄입니다. Java의 `ForkJoinPool`이 이 방식을 씁니다.

::lab(w:deque)

## 단조 덱 — 슬라이딩 윈도우 최댓값

길이 k 창을 한 칸씩 밀며 최댓값을 구할 때, 매번 창을 다시 훑으면 O(nk)입니다. 단조 덱은 덱 안의 값을 항상 내림차순으로 유지합니다. 새 값보다 작은 뒤쪽 원소는 앞으로 최댓값이 될 수 없으므로 꺼내 버리고, 앞쪽 원소가 창 밖으로 나가면 제거합니다. 그러면 덱의 맨 앞이 현재 창의 최댓값이고, 각 원소가 한 번씩만 들어가고 나와 전체 O(n)입니다. 만료 판단을 위해 값 대신 인덱스를 저장합니다.

::lab(w:monotonic)

인덱스를 보관하는 단조 덱에서 원소가 언제 버려지고 언제 만료되는지 따라가 보세요.

::lab(review)

### 같은 값이 두 번 나오면 무조건 둘 다 버릴까?

동일 값을 어떻게 처리할지 정해도 최대값은 유지할 수 있습니다. 어느 원소가 언제 만료되는지 판단할 인덱스는 보존합니다.

## 언제 무엇을 쓸까

되돌아가거나 중첩을 풀어야 하면 스택, 도착 순서를 지켜야 하면 큐, 양쪽 끝을 모두 다루거나 창을 미는 문제면 덱을 고릅니다. 순서가 아니라 우선순위로 꺼내야 하면 힙 기반 우선순위 큐가 맞습니다. 여러 스레드가 생산자·소비자로 함께 쓰면 `BlockingQueue`나 `ConcurrentLinkedDeque` 같은 동시성 구현을 씁니다.

::lab(w:choose)

## 꼬리질문과 해설

### 우선순위 큐도 들어온 순서를 유지할까?

우선순위 큐는 우선순위 기준으로 제거합니다. 같은 우선순위에서 도착 순서를 유지하려면 구현의 보장 또는 명시적 보조 정렬 기준을 확인해야 합니다.
