---
slug: "process-thread"
title: "하나의 프로세스 안에서 무엇을 공유할까?"
category: "운영체제"
summary: "프로세스는 일반적으로 독립된 가상 주소 공간을 갖습니다. 한 프로세스의 스레드는 그 주소 공간을 공유하면서 각자의 실행 상태와 스택을 갖습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["프로세스와 스레드","운영체제"]
cover: "topic"
sources: [["POSIX 스레드 개요","https://man7.org/linux/man-pages/man7/pthreads.7.html"],["Linux 주소 공간","https://man7.org/linux/man-pages/man5/proc_pid_maps.5.html"]]
section: ["systems","실행과 대기",20]
exercise:
  title: 프로세스와 스레드 실습
  input: 비교 조건
  labels:
    - 워커 A의 카운터
    - 워커 B가 읽는 카운터
  scenarios:
    - option: 같은 프로세스의 스레드
      stages:
        - action: 초기 상태
          why: 두 스레드가 같은 힙 객체를 참조합니다.
          values:
            - '0'
            - '0'
        - action: A가 저장
          why: B가 동기화된 뒤 같은 객체를 읽습니다.
          values:
            - '1'
            - '1'
    - option: 서로 다른 프로세스
      stages:
        - action: 초기 상태
          why: 같은 이름이어도 각 가상 메모리의 값입니다.
          values:
            - '0'
            - '0'
        - action: A가 저장
          why: 공유 메모리나 IPC가 없다면 B의 값은 그대로입니다.
          values:
            - '1'
            - '0'
review:
  title: 두 워커의 +1이 왜 하나만 반영될까?
  requestLabel: 증가의 실행 순서
  resultLabel: 공유 카운터
  examples:
    - condition: 분리한 읽기와 쓰기
      input: |-
        초기 8 
        A read=8, B read=8, A write=9, B write=9
      output: |-
        최종 9 
        증가 한 건 유실
      explanation: 두 작업이 읽은 근거가 같았습니다.
    - condition: 임계 구간에서 증가
      input: |-
        초기 8 
        A lock/read/write/unlock 
        B lock/read/write/unlock
      output: 최종 10
      explanation: B는 A의 기록이 끝난 값을 읽습니다.
widgets:
  memory:
    type: matrix
    title: 공유 여부
    rows:
    - 코드·데이터(전역)
    - 힙
    - 열린 파일
    - 스택
    - 레지스터·PC
    cols:
    - 같은 프로세스의 스레드끼리
    - 다른 프로세스끼리
    cells:
    - row: 0
      col: 0
      items:
      - 공유
      tone: warn
      note: 전역 변수를 함께 씁니다.
    - row: 0
      col: 1
      items:
      - 독립
      tone: ok
      note: fork 직후에도 쓰기 시 복사됩니다(Copy-on-Write).
    - row: 1
      col: 0
      items:
      - 공유
      tone: warn
      note: 같은 객체를 동시에 수정할 수 있습니다.
    - row: 1
      col: 1
      items:
      - 독립
      tone: ok
      note: 서로의 힙을 볼 수 없습니다.
    - row: 2
      col: 0
      items:
      - 공유
      tone: warn
      note: 파일 디스크립터 테이블을 함께 씁니다.
    - row: 2
      col: 1
      items:
      - 독립 (같은 파일은 열 수 있음)
      tone: info
      note: 파일 내용 공유와 주소 공간 격리는 별개입니다.
    - row: 3
      col: 0
      items:
      - 스레드별
      tone: ok
      note: 지역 변수와 호출 기록.
    - row: 3
      col: 1
      items:
      - 독립
      tone: ok
      note: 각 프로세스의 스레드가 자기 스택을 갖습니다.
    - row: 4
      col: 0
      items:
      - 스레드별
      tone: ok
      note: 각자 실행 위치가 다릅니다.
    - row: 4
      col: 1
      items:
      - 독립
      tone: ok
      note: 프로세스마다 실행 흐름이 따로 있습니다.
  switch:
    type: choice
    title: 전환 비용
    options:
    - label: 스레드 전환
      tone: ok
      facts:
      - - 저장·복원
        - 레지스터, PC, 스택 포인터
      - - 주소 공간
        - 그대로
      - - TLB·캐시
        - 유지
      note: 같은 페이지 테이블을 쓰므로 상대적으로 가볍습니다.
    - label: 프로세스 전환
      tone: warn
      facts:
      - - 저장·복원
        - 레지스터 + 메모리 관리 정보
      - - 주소 공간
        - 페이지 테이블 교체
      - - TLB·캐시
        - 무효화·미스 증가
      note: 전환 직후 메모리 접근이 느려지는 간접 비용이 큽니다.
  ipc:
    type: sequence
    title: 데이터 전달 경로
    actors:
    - 작업자 A
    - 커널
    - 작업자 B
    variants:
    - label: 프로세스 (파이프)
      steps:
      - from: 0
        to: 1
        label: write(pipe, data)
        note: 시스템 호출로 커널 버퍼에 복사합니다.
      - from: 1
        to: 2
        label: read(pipe)
        tone: info
        note: 커널 버퍼에서 B의 메모리로 다시 복사합니다.
      - from: 2
        to: 2
        label: 격리 유지
        tone: ok
        note: A가 죽어도 B의 메모리는 안전합니다.
    - label: 스레드 (공유 힙)
      steps:
      - from: 0
        to: 0
        label: queue.add(job)
        note: 같은 힙 객체에 직접 씁니다.
      - from: 2
        to: 2
        label: queue.poll()
        tone: ok
        note: 복사나 커널 개입 없이 읽습니다.
      - from: 2
        to: 2
        label: 동기화 필요
        tone: warn
        note: BlockingQueue 같은 스레드 안전 구조를 써야 합니다.
  race:
    type: sequence
    title: count++ 경합
    actors:
    - 스레드 A
    - count (힙)
    - 스레드 B
    variants:
    - label: 보호 없음
      steps:
      - from: 0
        to: 1
        label: read 5
        note: A가 현재 값 5를 읽습니다.
      - from: 2
        to: 1
        label: read 5
        note: A가 쓰기 전에 읽었습니다.
      - from: 0
        to: 1
        label: write 6
        note: A가 6을 씁니다.
      - from: 2
        to: 1
        label: write 6
        tone: bad
        note: 두 번 증가했는데 결과는 6입니다.
    - label: 락 또는 원자 연산
      steps:
      - from: 0
        to: 1
        label: lock → read 5 → write 6 → unlock
        tone: ok
        note: 세 단계를 하나로 묶습니다.
      - from: 2
        to: 1
        label: lock 대기 → read 6 → write 7
        tone: ok
        note: 결과 7.
  choose:
    type: choice
    title: 선택 가이드
    options:
    - label: 브라우저 탭·플러그인
      badge: 프로세스
      tone: ok
      note: 하나가 죽어도 다른 탭에 영향이 없고 보안 샌드박스를 적용합니다.
    - label: 웹 서버 요청 처리
      badge: 스레드
      tone: ok
      note: 요청마다 스레드를 할당하고 공유 캐시·커넥션 풀을 씁니다.
    - label: I/O 대기가 많은 대량 작업
      badge: 가상 스레드·비동기
      tone: ok
      note: Java 21 가상 스레드는 블로킹 코드를 유지하면서 수만 개를 띄울 수 있습니다.
    - label: CPU 집약 계산 (Python)
      badge: 멀티 프로세스
      tone: warn
      note: GIL 때문에 스레드로는 CPU 병렬화가 제한됩니다.
checks:
- '프로세스: 독립된 주소 공간을 가진 자원 할당 단위'
- '스레드: 코드·데이터·힙·파일 공유, 스택·레지스터·PC는 스레드별'
- '컨텍스트 스위칭: 프로세스 전환은 페이지 테이블 교체와 TLB 무효화로 더 비쌈'
- '통신: 프로세스는 커널을 거치는 IPC, 스레드는 공유 메모리 직접 접근'
- 'Race Condition: 읽기-계산-쓰기가 섞여 갱신 유실, 락이나 원자 연산으로 해결'
- '선택: 격리·안정성은 프로세스, 데이터 공유·응답성은 스레드'
---

> **짧은 답변 가이드**  
> 프로세스는 일반적으로 독립된 가상 주소 공간을 갖습니다. 한 프로세스의 스레드는 그 주소 공간을 공유하면서 각자의 실행 상태와 스택을 갖습니다.

## 메모리 구조 — 무엇을 공유하고 무엇을 따로 갖는가

프로세스는 운영체제가 자원을 나눠 주는 단위로, 각자 독립된 가상 주소 공간(코드, 데이터, 힙, 스택)을 갖습니다. 스레드는 프로세스 안의 실행 흐름입니다. 같은 프로세스의 스레드들은 코드, 데이터, 힙, 열린 파일을 공유하고, 스택과 레지스터(프로그램 카운터 포함), 스레드 지역 저장소만 따로 갖습니다.

::lab(w:memory)

두 워커가 카운터를 갱신할 때 같은 프로세스의 스레드인 경우와 별도 프로세스인 경우 B가 보는 값을 비교해 보세요.

::lab(case)

## 컨텍스트 스위칭 — 프로세스 전환이 더 비싼 이유

CPU가 실행 흐름을 바꿀 때 현재 레지스터와 프로그램 카운터를 저장하고 다음 흐름의 값을 복원합니다. 같은 프로세스의 스레드 사이 전환은 여기서 끝납니다. 다른 프로세스로 전환하면 주소 공간이 바뀌므로 페이지 테이블을 교체하고, 주소 변환 캐시(TLB)가 무효화돼 한동안 메모리 접근이 느려집니다. 그래서 프로세스 전환 비용이 더 큽니다.

::lab(w:switch)

## 통신 — 커널을 거치느냐, 메모리를 직접 읽느냐

프로세스는 서로의 메모리를 볼 수 없으므로 파이프, 소켓, 메시지 큐, 공유 메모리 같은 IPC를 운영체제를 통해 사용합니다. 데이터 복사와 시스템 호출 비용이 들지만 서로 격리돼 있습니다. 스레드는 같은 힙의 객체를 그냥 읽고 쓰면 되므로 빠르지만, 그 대신 동시 접근을 직접 조율해야 합니다.

::lab(w:ipc)

## Race Condition — 공유 메모리의 함정

`count++`는 한 줄이지만 실제로는 읽기, 더하기, 쓰기 세 단계입니다. 두 스레드가 같은 값을 읽고 각자 1을 더해 쓰면 한 번의 증가가 사라집니다. 실행 순서에 따라 결과가 달라지는 이 상황을 경쟁 조건이라 합니다. 임계 구역을 락(`synchronized`, mutex)으로 감싸거나 원자적 연산(`AtomicInteger`, CAS)을 써서 세 단계를 하나로 묶어야 합니다.

::lab(w:race)

읽기-계산-쓰기가 섞이는 순서와 잠금으로 묶은 순서를 비교해 보세요.

::lab(review)

### 한 번 실행해서 값이 맞으면 스레드 안전한 걸까?

스케줄링 순서에 따라 문제가 재현되지 않을 수 있습니다. 코드가 어떤 연산 단위를 보호하는지 검증합니다.

## 언제 무엇을 쓸까 — 실무 선택 가이드

격리와 안정성이 중요하면 프로세스를 나눕니다. 브라우저는 탭마다 프로세스를 두어 한 탭이 죽어도 나머지가 살아남고, 웹 서버의 워커 프로세스도 같은 이유입니다. 같은 데이터를 자주 주고받고 응답성이 중요하면 스레드가 유리합니다. Java 웹 서버는 요청마다 스레드를 쓰고, Java 21의 가상 스레드는 I/O 대기가 많은 작업에서 스레드 비용을 더 낮춥니다.

::lab(w:choose)

## 꼬리질문과 해설

### 프로세스가 다르면 파일 변경도 서로 보이지 않을까?

주소 공간 격리와 파일 시스템 공유는 별개입니다. 같은 파일을 열면 내용을 공유할 수 있으며 동시성 제어는 여전히 필요합니다.
