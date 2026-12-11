---
slug: "volatile-happens-before"
title: "다른 스레드가 바꾼 값이 왜 안 보일까?"
category: "Java"
summary: "CPU 캐시와 재정렬 때문에 한 스레드의 쓰기가 다른 스레드에 보장 없이 늦게 보입니다. volatile과 happens-before 규칙으로 가시성을 확보하는 법을 봅니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["volatile과 happens-before", "Java"]
cover: "topic"
sources: [["Java Happens Before Guarantee (Jenkov)", "https://jenkov.com/tutorials/java-concurrency/java-happens-before-guarantee.html"], ["JLS 17.4 Memory Model", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4"]]
section: ["java", "컬렉션과 동시성", 50]
exercise:
  title: 종료 플래그 실습
  input: running 선언
  labels:
  - 메인이 쓴 값
  - 작업 스레드가 본 값
  scenarios:
  - option: boolean running
    stages:
    - action: 작업 스레드 루프 시작
      why: JIT가 읽기를 루프 밖으로 끌어낼 수 있습니다.
      values:
      - 'true'
      - 'true'
    - action: 메인이 false로 변경
      why: 변경을 다시 읽는다는 보장이 없습니다.
      values:
      - 'false'
      - true (무한 루프)
  - option: volatile boolean running
    stages:
    - action: 작업 스레드 루프 시작
      why: 매 반복 메모리에서 읽습니다.
      values:
      - 'true'
      - 'true'
    - action: 메인이 false로 변경
      why: volatile 쓰기 → 읽기에 happens-before가 생깁니다.
      values:
      - 'false'
      - false (종료)
review:
  title: 두 스레드가 1만 번씩 증가
  requestLabel: 카운터 선언
  resultLabel: 최종 값
  examples:
  - condition: volatile int count
    input: 'volatile int count = 0;

      두 스레드가 count++ 1만 번씩'
    output: 20000보다 작은 값 (예를 들어 17342)
    explanation: count++는 읽기·더하기·쓰기 세 단계라 사이에 끼어든 쓰기가 사라집니다.
  - condition: AtomicInteger
    input: 'AtomicInteger count = new AtomicInteger();

      두 스레드가 incrementAndGet() 1만 번씩'
    output: '20000'
    explanation: CAS로 비교 후 교환을 원자적으로 하고 실패하면 다시 시도합니다.
widgets:
  visibility:
    type: sequence
    title: running 플래그 종료
    actors:
    - 메인 스레드
    - 메모리
    - 작업 스레드
    variants:
    - label: 일반 필드
      steps:
      - from: 2
        to: 2
        label: while (running) 반복
        note: JIT가 running 읽기를 루프 밖으로 끌어낼 수 있습니다.
      - from: 0
        to: 1
        label: running = false
        note: 메인 스레드의 쓰기입니다.
      - from: 2
        to: 2
        label: 여전히 true로 봄
        tone: bad
        note: 변경을 다시 읽지 않아 루프가 끝나지 않습니다.
    - label: volatile 필드
      steps:
      - from: 2
        to: 1
        label: 매 반복 running 읽기
        tone: info
        note: volatile 읽기는 최적화로 생략되지 않습니다.
      - from: 0
        to: 1
        label: running = false (volatile 쓰기)
        tone: ok
        note: 다른 스레드에 보이도록 발행됩니다.
      - from: 1
        to: 2
        label: false 읽고 종료
        tone: ok
        note: 다음 읽기에서 변경을 봅니다.
  reorder:
    type: choice
    title: 발행 순서
    options:
    - label: 일반 필드
      tone: bad
      code: '// 스레드 A

        data = 42;

        ready = true;

        // 스레드 B

        if (ready) print(data);   // 0이 출력될 수 있음'
      note: 두 쓰기의 순서나 가시성이 보장되지 않습니다.
    - label: volatile ready
      tone: ok
      code: 'volatile boolean ready;

        // 스레드 A

        data = 42;

        ready = true;          // volatile 쓰기

        // 스레드 B

        if (ready) print(data); // 항상 42'
      note: volatile 쓰기 이전의 모든 쓰기가 volatile 읽기 이후에 보입니다.
    - label: synchronized
      tone: ok
      code: 'synchronized (lock) { data = 42; ready = true; }

        synchronized (lock) { if (ready) print(data); }'
      note: unlock → lock 규칙으로 같은 보장을 얻습니다.
  atomicity:
    type: sequence
    title: volatile count++ 경쟁
    actors:
    - 스레드 A
    - count (volatile)
    - 스레드 B
    variants:
    - label: 갱신 손실
      steps:
      - from: 1
        to: 0
        label: 읽기 10
        note: A가 현재 값을 읽습니다.
      - from: 1
        to: 2
        label: 읽기 10
        tone: warn
        note: B도 같은 값을 읽습니다.
      - from: 0
        to: 1
        label: 쓰기 11
        note: A가 1을 더해 씁니다.
      - from: 2
        to: 1
        label: 쓰기 11
        tone: bad
        note: B도 11을 써서 한 번의 증가가 사라집니다.
  usage:
    type: matrix
    title: 도구 선택
    rows:
    - volatile
    - AtomicInteger
    - synchronized
    cols:
    - 가시성
    - 원자성
    - 맞는 용도
    cells:
    - row: 0
      col: 0
      items:
      - 보장
      tone: ok
      note: 쓰기가 다음 읽기에 보입니다.
    - row: 0
      col: 1
      items:
      - 단일 읽기·쓰기만
      tone: warn
      note: count++ 같은 복합 연산은 안전하지 않습니다.
    - row: 0
      col: 2
      items:
      - 종료 플래그, 참조 교체, DCL
      tone: info
      note: 쓰는 스레드가 하나일 때 적합합니다.
    - row: 1
      col: 0
      items:
      - 보장
      tone: ok
      note: 내부 값이 volatile입니다.
    - row: 1
      col: 1
      items:
      - CAS로 보장
      tone: ok
      note: 락 없이 증가·비교교환을 합니다.
    - row: 1
      col: 2
      items:
      - 카운터, 시퀀스
      tone: info
      note: 경합이 심하면 LongAdder.
    - row: 2
      col: 0
      items:
      - 보장
      tone: ok
      note: unlock → lock 순서.
    - row: 2
      col: 1
      items:
      - 블록 전체 보장
      tone: ok
      note: 여러 변수를 함께 바꿉니다.
    - row: 2
      col: 2
      items:
      - 불변식이 걸린 복합 상태
      tone: info
      note: 대기 스레드가 생길 수 있습니다.
pitfalls:
- title: 종료 신호를 보내도 스레드가 안 멈춤
  symptom: 로컬에선 되는데 서버에서 종료 플래그가 무시됩니다.
  cause: 플래그가 volatile이 아니라 JIT 최적화 후 변경을 다시 읽지 않습니다.
  fix: 플래그를 volatile로 선언하거나 인터럽트를 사용합니다.
- title: volatile 카운터 값이 모자람
  symptom: 요청 수 집계가 실제보다 적습니다.
  cause: volatile은 count++의 원자성을 보장하지 않습니다.
  fix: AtomicLong이나 LongAdder를 사용합니다.
- title: DCL 싱글톤에서 가끔 NPE
  symptom: 초기화된 싱글톤의 필드가 null로 보입니다.
  cause: instance 필드가 volatile이 아니라 생성 완료 전에 참조가 보였습니다.
  fix: instance를 volatile로 선언하거나 holder 클래스 방식으로 바꿉니다.
quiz:
- q: volatile이 보장하지 않는 것은?
  options:
  - count++ 원자성
  - 가시성
  - 재정렬 제한
  - 최신 값 읽기
  answer: 0
  why: 복합 연산은 원자 클래스나 락이 필요합니다.
- q: happens-before 관계를 만드는 것은?
  options:
  - 두 스레드의 일반 쓰기
  - System.out 출력
  - final 아닌 지역 변수
  - 같은 변수의 volatile 쓰기 → 이후 읽기
  answer: 3
  why: volatile 쓰기 이전의 변경이 그 읽기 이후에 보입니다.
- q: DCL 싱글톤의 instance에 volatile이 필요한 이유는?
  options:
  - 속도 향상
  - 생성 완료 전 참조가 보이는 재정렬 방지
  - GC 회피
  - 직렬화
  answer: 1
  why: 참조 대입이 생성자보다 먼저 보이면 미완성 객체를 씁니다.
checks:
- '가시성: 동기화 없는 쓰기는 다른 스레드에 보인다는 보장이 없음'
- '재정렬: 컴파일러·CPU가 의존 없는 명령 순서를 바꿈'
- 'happens-before: 프로그램 순서, unlock→lock, volatile 쓰기→읽기, start, join'
- 'volatile 한계: 가시성·순서만 보장, count++ 원자성은 없음'
- '원자성: AtomicInteger(CAS), LongAdder, synchronized·Lock'
- '용도: 종료 플래그, 참조 교체, DCL 싱글톤 instance'
---

> **짧은 답변 가이드**  
> 스레드는 값을 CPU 캐시나 레지스터에 두고 쓰며, 컴파일러와 CPU는 결과가 같다면 명령 순서를 바꿉니다. 그래서 동기화 없이 공유한 변수는 다른 스레드에 언제 보일지 보장되지 않습니다. volatile 쓰기와 그 뒤 같은 변수의 volatile 읽기 사이에는 happens-before 관계가 생겨, 쓰기 이전의 모든 변경이 읽은 스레드에 보입니다.

## 가시성 문제 — 멈추지 않는 루프

`boolean running = true`를 두고 작업 스레드가 `while (running) {}`을 돌 때, 메인 스레드가 `running = false`로 바꿔도 루프가 끝나지 않을 수 있습니다. JIT 컴파일러가 루프 안에서 바뀌지 않는다고 보고 값을 한 번만 읽도록 최적화하거나, 값이 코어의 캐시에 머물러 있기 때문입니다. 자바 메모리 모델(JMM)은 동기화 없는 쓰기가 다른 스레드에 보인다고 약속하지 않습니다. 변수에 `volatile`을 붙이면 매번 메인 메모리 기준으로 읽고 쓰여 루프가 멈춥니다.

::lab(w:visibility)

running 플래그에 volatile을 붙였을 때와 붙이지 않았을 때 작업 스레드가 보는 값을 비교해 보세요.

::lab(case)

## 재정렬과 happens-before

`data = 42; ready = true;`를 실행해도 다른 스레드는 `ready == true`인데 `data == 0`인 상태를 볼 수 있습니다. 두 쓰기는 서로 의존이 없어 순서가 바뀔 수 있기 때문입니다. JMM은 happens-before 규칙으로 순서를 보장합니다. 같은 스레드 안의 프로그램 순서, 모니터 unlock → 이후 같은 모니터 lock, volatile 쓰기 → 이후 같은 변수 읽기, `Thread.start()` → 시작된 스레드의 동작, 스레드 종료 → `join()` 반환이 대표 규칙입니다. `ready`를 volatile로 만들면 `data = 42`가 `ready = true`보다 앞서고, `ready`를 읽은 스레드는 42를 봅니다.

::lab(w:reorder)

## volatile이 해 주지 않는 것 — 원자성

volatile은 가시성과 순서만 보장하고 복합 연산의 원자성은 보장하지 않습니다. `volatile int count`에 두 스레드가 `count++`를 1만 번씩 실행하면 읽기·더하기·쓰기 사이에 다른 스레드가 끼어들어 결과가 2만보다 작아집니다. 카운터는 `AtomicInteger.incrementAndGet()`(CAS)이나 `LongAdder`, 여러 변수를 함께 바꿔야 하면 `synchronized`나 `Lock`을 씁니다.

::lab(w:atomicity)

두 스레드가 1만 번씩 증가시킬 때 선언 방식별 최종 값을 확인해 보세요.

::lab(review)

## 어디에 volatile을 쓸까

volatile은 한 스레드가 쓰고 여러 스레드가 읽는 상태 플래그(종료 신호, 설정 갱신), 안전한 발행(불변 객체 참조를 한 번에 교체), 이중 검사 잠금(DCL) 싱글톤의 인스턴스 필드에 맞습니다. DCL에서 volatile이 없으면 생성자가 끝나기 전 참조가 먼저 보여 반쯤 초기화된 객체를 쓸 수 있습니다. 여러 스레드가 값을 바꾸고 이전 값에 따라 결정하는 경우에는 원자 클래스나 락이 필요합니다.

::lab(w:usage)

## 꼬리질문과 해설

### synchronized만 쓰면 volatile은 필요 없을까?

같은 락으로 읽기와 쓰기를 모두 감싸면 가시성도 보장되어 volatile이 필요 없습니다. 하지만 읽기까지 락을 잡으면 경합이 생기므로, 단순 플래그나 참조 교체는 volatile이 더 가볍습니다.

### final 필드는 어떤 보장을 받을까?

생성자가 정상 종료되고 this가 생성 중에 새지 않았다면 final 필드는 다른 스레드에서도 초기화된 값으로 보입니다. 그래서 불변 객체는 동기화 없이 안전하게 공유할 수 있습니다.
