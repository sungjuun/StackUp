---
slug: "virtual-thread-pinning"
title: "가상 스레드를 켰는데 왜 더 느려졌을까?"
category: "Java"
summary: "가상 스레드는 블로킹 시 캐리어 스레드를 반납해 적은 OS 스레드로 많은 요청을 처리합니다. 반납하지 못하는 피닝과 자원 고갈 함정을 봅니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["가상 스레드와 피닝", "Java"]
cover: "topic"
sources: [["JEP 444 Virtual Threads", "https://openjdk.org/jeps/444"], ["JEP 491 Synchronize Virtual Threads without Pinning", "https://openjdk.org/jeps/491"], ["Java Virtual Threads pinning discussion (Hacker News)", "https://news.ycombinator.com/item?id=39012631"]]
section: ["java", "컬렉션과 동시성", 60]
exercise:
  title: 대기 요청 1만 개 처리 실습
  input: 스레드 방식
  labels:
  - 동시 처리 수
  - 총 처리 시간
  scenarios:
  - option: 플랫폼 스레드 풀 200
    stages:
    - action: 1만 요청 유입
      why: 200개만 실행되고 나머지는 큐에서 대기합니다.
      values:
      - '200'
      - 진행 중
    - action: 200ms 대기 작업 반복
      why: 50번에 나눠 처리합니다.
      values:
      - '200'
      - 약 10초
  - option: 가상 스레드
    stages:
    - action: 1만 요청 유입
      why: 요청마다 가상 스레드를 만듭니다.
      values:
      - 10,000
      - 진행 중
    - action: 200ms 대기 작업
      why: 대기 중 캐리어를 반납해 모두 동시에 기다립니다.
      values:
      - 10,000
      - 약 0.2초
review:
  title: JDK 21 + synchronized 내 DB 호출
  requestLabel: 동기화 방식
  resultLabel: 서비스 상태
  examples:
  - condition: synchronized 블록
    input: '캐리어 8개, 동시 요청 1,000개

      synchronized 안에서 DB 조회 100ms'
    output: 처리량 급감, 요청 대기 누적
    explanation: 8개 가상 스레드가 캐리어를 고정한 채 기다려 나머지가 실행되지 못합니다.
  - condition: ReentrantLock으로 교체
    input: '캐리어 8개, 동시 요청 1,000개

      lock() 안에서 DB 조회 100ms'
    output: 정상 처리
    explanation: 블로킹 시 언마운트되어 캐리어가 다른 가상 스레드를 실행합니다.
widgets:
  platform:
    type: matrix
    title: 플랫폼 vs 가상 스레드
    rows:
    - 플랫폼 스레드
    - 가상 스레드
    cols:
    - OS 스레드 관계
    - 생성 비용
    - 블로킹 시
    - 적정 개수
    cells:
    - row: 0
      col: 0
      items:
      - '1:1'
      tone: info
      note: 커널이 스케줄링합니다.
    - row: 0
      col: 1
      items:
      - 스택 ~1MB
      tone: warn
      note: 풀로 재사용합니다.
    - row: 0
      col: 2
      items:
      - OS 스레드도 대기
      tone: bad
      note: 기다리는 동안 자원을 점유합니다.
    - row: 0
      col: 3
      items:
      - 수백
      tone: warn
      note: 톰캣 기본 200.
    - row: 1
      col: 0
      items:
      - M:N (캐리어 위)
      tone: info
      note: JVM이 스케줄링합니다.
    - row: 1
      col: 1
      items:
      - 힙에 수 KB
      tone: ok
      note: 작업마다 새로 만듭니다.
    - row: 1
      col: 2
      items:
      - 캐리어 반납
      tone: ok
      note: 다른 가상 스레드가 실행됩니다.
    - row: 1
      col: 3
      items:
      - 수십만
      tone: ok
      note: 대기 위주 작업에 적합합니다.
  mount:
    type: sequence
    title: 블로킹 I/O와 캐리어
    actors:
    - 가상 스레드 A
    - 캐리어 스레드
    - 가상 스레드 B
    - 외부 API
    variants:
    - label: 언마운트
      steps:
      - from: 0
        to: 1
        label: mount 후 실행
        note: 캐리어 위에서 코드를 실행합니다.
      - from: 0
        to: 3
        label: HTTP 요청 후 응답 대기
        tone: info
        note: 블로킹 호출을 만납니다.
      - from: 0
        to: 0
        label: 스택을 힙에 저장, unmount
        tone: ok
        note: 캐리어를 반납합니다.
      - from: 2
        to: 1
        label: B가 같은 캐리어에서 실행
        tone: ok
        note: 대기 시간 동안 캐리어가 놀지 않습니다.
      - from: 3
        to: 0
        label: 응답 도착 → 다시 mount
        tone: ok
        note: 빈 캐리어에서 이어서 실행합니다.
  pinning:
    type: choice
    title: 피닝 여부
    options:
    - label: synchronized (JDK 21~23)
      tone: bad
      code: "synchronized (lock) {\n  repository.findById(id);   // DB 대기 중 캐리어 고정\n}"
      note: 모니터를 쥔 채 블로킹하면 캐리어에서 내려오지 못합니다.
    - label: ReentrantLock
      tone: ok
      code: 'lock.lock();

        try { repository.findById(id); }   // unmount 가능

        finally { lock.unlock(); }'
      note: java.util.concurrent 락은 가상 스레드를 인지해 반납합니다.
    - label: synchronized (JDK 24+)
      tone: ok
      code: "synchronized (lock) {\n  repository.findById(id);   // JEP 491 이후 unmount 가능\n}"
      note: JEP 491로 synchronized 피닝이 해소됐습니다. 네이티브 호출 피닝은 남습니다.
  adopt:
    type: choice
    title: 도입 판단
    options:
    - label: I/O 대기 위주 API
      tone: ok
      facts:
      - - 예
        - DB·외부 API 호출이 대부분
      - - 효과
        - 처리량 증가, 스레드 풀 튜닝 감소
      note: 가상 스레드가 가장 잘 맞습니다.
    - label: CPU 계산 위주
      tone: bad
      facts:
      - - 예
        - 이미지 변환, 암호화
      - - 효과
        - 거의 없음
      note: 코어 수보다 빨라지지 않습니다.
    - label: 제한된 하위 자원
      tone: warn
      facts:
      - - 예
        - 커넥션 풀 20개
      - - 대응
        - Semaphore로 동시성 제한
      note: 요청이 몰리면 풀 대기·타임아웃이 늘어납니다.
pitfalls:
- title: 가상 스레드 켠 뒤 DB 커넥션 타임아웃
  symptom: 트래픽이 몰릴 때 커넥션 획득 대기 오류가 급증합니다.
  cause: 동시 요청 제한이 사라져 커넥션 풀보다 훨씬 많은 요청이 DB를 기다립니다.
  fix: Semaphore나 벌크헤드로 동시 DB 접근 수를 제한하고 풀 대기 시간을 확인합니다.
- title: 부하 중 서비스가 멈춘 것처럼 보임
  symptom: CPU는 낮은데 응답이 오지 않습니다.
  cause: synchronized나 네이티브 호출에서 피닝되어 캐리어가 모두 막혔습니다.
  fix: jdk.tracePinnedThreads·JFR로 찾아 ReentrantLock으로 바꾸거나 JDK 24 이상으로 올립니다.
- title: 메모리 사용량 급증
  symptom: 가상 스레드 도입 후 힙이 크게 늘었습니다.
  cause: 수십만 스레드 각각에 큰 ThreadLocal 캐시를 둡니다.
  fix: ThreadLocal 캐시를 줄이고 공유 객체나 Scoped Value를 검토합니다.
quiz:
- q: 가상 스레드가 블로킹 I/O를 만나면?
  options:
  - 캐리어와 함께 대기
  - 예외 발생
  - 캐리어에서 내려와 캐리어를 반납
  - 새 OS 스레드 생성
  answer: 2
  why: 스택을 힙에 저장하고 언마운트합니다.
- q: JDK 21에서 피닝을 일으키는 코드는?
  options:
  - ReentrantLock 안 I/O
  - synchronized 안 I/O
  - Thread.sleep 단독
  - BlockingQueue.take
  answer: 1
  why: 모니터를 쥔 채 블로킹하면 언마운트할 수 없었습니다(JDK 24에서 해소).
- q: 가상 스레드로 이점이 거의 없는 작업은?
  options:
  - CPU 집약적 계산
  - 외부 API 호출
  - DB 조회
  - 파일 대기
  answer: 0
  why: 대기 비용을 줄일 뿐 계산 속도를 높이지 않습니다.
checks:
- '플랫폼 스레드: OS 스레드 1:1, 비싸서 풀로 수백 개 제한'
- '가상 스레드: JVM이 캐리어 위에 M:N으로 스케줄링, 수십만 개 가능'
- '언마운트: 블로킹 시 스택을 힙에 저장하고 캐리어 반납'
- '피닝: synchronized(JDK 21~23)·네이티브 호출 중 블로킹 시 캐리어 고정'
- '진단·대응: jdk.tracePinnedThreads, JFR, ReentrantLock, JDK 24+'
- '도입 주의: CPU 작업 이점 없음, 하위 자원은 Semaphore로 제한, 풀링 금지'
---

> **짧은 답변 가이드**  
> 가상 스레드는 JVM이 관리하는 가벼운 스레드로, I/O 등에서 블로킹되면 실행 중이던 캐리어(OS) 스레드에서 내려와 다른 가상 스레드가 그 캐리어를 쓰게 합니다. synchronized 안에서 블로킹하거나 네이티브 호출 중이면 내려오지 못하는 피닝이 생겨 캐리어가 막히며, JDK 24부터 synchronized 피닝은 해소됐습니다.

## 플랫폼 스레드의 한계

전통적인 톰캣은 요청마다 플랫폼 스레드 하나를 쓰고, 플랫폼 스레드는 OS 스레드와 1:1입니다. 스레드마다 스택 메모리(기본 약 1MB)와 커널 스케줄링 비용이 들어 보통 수백 개로 풀을 제한합니다. 요청 처리 시간의 대부분이 DB·외부 API 응답 대기라면, 풀의 200개 스레드가 모두 기다리기만 하는 동안 CPU는 놀고 새 요청은 큐에서 대기합니다. 이를 피하려고 리액티브·비동기 코드를 썼지만 코드가 복잡해졌습니다.

::lab(w:platform)

## 가상 스레드의 동작 — 마운트와 언마운트

가상 스레드(Java 21 정식)는 힙에 저장되는 가벼운 객체로 수십만 개를 만들 수 있습니다. JVM은 CPU 코어 수만큼의 캐리어 스레드(ForkJoinPool) 위에 가상 스레드를 올려(mount) 실행합니다. 가상 스레드가 소켓 읽기·`Thread.sleep`·`BlockingQueue.take` 같은 블로킹 호출을 만나면 스택을 힙에 저장하고 캐리어에서 내려오며(unmount), 캐리어는 다른 가상 스레드를 실행합니다. 응답이 오면 아무 캐리어에 다시 올라가 이어서 실행합니다. 코드는 동기 방식 그대로입니다. Spring Boot 3.2부터 `spring.threads.virtual.enabled=true`로 요청 처리에 쓸 수 있습니다.

::lab(w:mount)

외부 API를 200ms 기다리는 요청 1만 개를 플랫폼 스레드 풀과 가상 스레드로 처리할 때를 비교해 보세요.

::lab(case)

## 피닝 — 캐리어를 놓지 못하는 경우

가상 스레드가 캐리어에 고정(pinned)되면 블로킹 중에도 내려오지 못해 캐리어 하나를 통째로 막습니다. JDK 21~23에서는 `synchronized` 블록·메서드 안에서 블로킹하면 피닝됐고, 네이티브 메서드나 외부 함수 호출 중에도 피닝됩니다. 캐리어가 8개인데 8개의 가상 스레드가 synchronized 안에서 DB를 기다리면 나머지 수만 개 가상 스레드는 실행되지 못해 서비스가 멈춘 것처럼 보입니다. JDK 24(JEP 491)부터 synchronized 피닝은 해소됐고, 이전 버전에서는 `ReentrantLock`으로 바꾸고 `-Djdk.tracePinnedThreads=full`이나 JFR `jdk.VirtualThreadPinned` 이벤트로 찾습니다.

::lab(w:pinning)

JDK 21에서 synchronized 안의 DB 호출이 있을 때 동기화 방식별 결과를 비교해 보세요.

::lab(review)

## 도입할 때 주의할 점

가상 스레드는 대기 시간을 싸게 만들 뿐 CPU 계산을 빠르게 하지 않으므로 CPU 중심 작업에는 이점이 없습니다. 동시 요청이 쉽게 수만 개로 늘어나 DB 커넥션 풀이나 외부 API 한도가 먼저 고갈되므로 `Semaphore` 등으로 동시성을 명시적으로 제한해야 합니다. 가상 스레드는 풀링하지 않고 작업마다 새로 만들며(`Executors.newVirtualThreadPerTaskExecutor()`), 수십만 개 스레드에 큰 객체를 담은 `ThreadLocal`을 두면 메모리가 커집니다.

::lab(w:adopt)

## 꼬리질문과 해설

### 가상 스레드를 쓰면 WebFlux는 필요 없을까?

요청마다 대기가 많은 일반 API는 가상 스레드로 동기 코드 그대로 높은 처리량을 얻을 수 있습니다. 스트리밍, 백프레셔, 이벤트 조합이 핵심인 경우에는 여전히 리액티브 모델이 맞습니다.

### 가상 스레드를 풀에 담아 재사용하면 안 될까?

생성 비용이 매우 싸서 풀링 이점이 없고, 풀은 오히려 동시성 제한 장치처럼 동작합니다. 동시성을 제한하려면 풀 대신 Semaphore를 씁니다.
