---
slug: "java-gc"
title: "어떤 객체가 가비지 컬렉션 대상이 될까?"
category: "Java"
summary: "가비지 컬렉터는 살아 있는 참조를 기준으로 객체의 도달 가능성을 판별합니다. 접근할 수 없어진 객체는 수거 대상이 될 수 있습니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Java 가비지 컬렉션","Java"]
cover: "index"
sources: [["Java 참조와 도달 가능성","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html"],["JVM 힙","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5.3"]]
section: ["java","JVM과 메모리",20]
exercise:
  title: Java 가비지 컬렉션 실습
  input: 비교 조건
  labels:
    - 루트에서의 경로
    - 수거 대상
  scenarios:
    - option: 등록 유지
      stages:
        - action: 창 닫기
          why: View 지역 참조가 사라집니다.
          values:
            - Registry → Listener
            - 아직 추적 전
        - action: 참조 추적
          why: 리스너가 다시 View를 참조합니다.
          values:
            - Registry → Listener → View
            - 둘 다 도달 가능
    - option: 등록 해제
      stages:
        - action: 창 닫기와 해제
          why: 전역 레지스트리에서 리스너 참조를 지웁니다.
          values:
            - Registry에 참조 없음
            - 아직 추적 전
        - action: 참조 추적
          why: 객체 내부의 순환만 남아 루트에서 닿지 않습니다.
          values:
            - Listener ↔ View
            - 두 객체가 수거 대상
review:
  title: 서로 참조하는 두 객체의 수거
  requestLabel: 루트와 순환 참조 상태
  resultLabel: 수거 판단
  examples:
    - condition: 단순 참조 카운팅 모형
      input: |-
        외부 루트 없음 
        A → B, B → A
      output: |-
        A=1, B=1 
        자동 해제되지 않음
      explanation: 순환 자체가 카운트를 계속 유지합니다.
    - condition: 루트 추적 모형
      input: |-
        같은 참조 상태 
        루트에서 A 또는 B로 가는 경로 없음
      output: |-
        둘 다 표시되지 않음 
        수거 대상
      explanation: 객체끼리 연결돼 있어도 루트 경로를 대체하지는 않습니다.
widgets:
  reach:
    type: sequence
    title: 루트에서 따라가기
    actors:
    - GC Root (static)
    - Registry
    - Listener
    - View
    variants:
    - label: 등록 유지
      steps:
      - from: 0
        to: 1
        label: static REGISTRY
        note: 클래스 정적 필드는 루트입니다.
      - from: 1
        to: 2
        label: listeners.add(l)
        note: 레지스트리가 리스너를 보관합니다.
      - from: 2
        to: 3
        label: l.view
        tone: bad
        note: 창을 닫아도 View가 도달 가능해 수거되지 않습니다(메모리 누수).
    - label: 등록 해제
      steps:
      - from: 1
        to: 2
        label: listeners.remove(l)
        tone: ok
        note: 루트에서 Listener로 가는 경로가 끊깁니다.
      - from: 2
        to: 3
        label: Listener ↔ View 순환
        tone: ok
        note: 서로 참조해도 루트와 끊겼으므로 둘 다 수거 대상입니다.
  algo:
    type: choice
    title: 수거 알고리즘
    options:
    - label: Reference Counting
      tone: warn
      code: 'A.ref = B;  B.ref = A;   // 각각 count = 1

        root → A 끊음            // A=1, B=1 그대로

        → 영원히 해제되지 않음'
      facts:
      - - 해제 시점
        - count 0 즉시
      - - 순환 참조
        - 처리 못함
      - - 사용
        - Python(보조 GC 병행), Swift ARC
      note: 카운트 갱신 비용이 모든 대입에 붙습니다.
    - label: Mark-and-Sweep
      tone: ok
      code: '1. Mark: 루트에서 도달한 객체 표시

        2. Sweep: 표시 안 된 객체 해제

        3. (Compact: 살아남은 객체를 모아 단편화 제거)'
      facts:
      - - 해제 시점
        - GC 주기
      - - 순환 참조
        - 처리 가능
      - - 사용
        - JVM 계열 GC의 기본 원리
      note: 표시 중 그래프가 바뀌지 않게 정지 구간이 필요합니다.
  gens:
    type: sequence
    title: 객체의 승격 경로
    actors:
    - Eden
    - Survivor 0/1
    - Old
    variants:
    - label: 단명 객체
      steps:
      - from: 0
        to: 0
        label: new Order() 할당
        note: Eden에 빠르게 할당합니다(포인터 증가).
      - from: 0
        to: 0
        label: 'Minor GC: 도달 불가'
        tone: ok
        note: 복사되지 않고 Eden과 함께 통째로 비워집니다.
    - label: 장수 객체
      steps:
      - from: 0
        to: 1
        label: Minor GC 생존 → age 1
        note: 살아남은 객체만 Survivor로 복사합니다.
      - from: 1
        to: 1
        label: S0 ↔ S1 왕복, age 증가
        note: 매 Minor GC마다 다른 Survivor로 옮깁니다.
      - from: 1
        to: 2
        label: 임계 age 도달 → 승격
        tone: warn
        note: 캐시·커넥션 풀처럼 오래 사는 객체입니다.
      - from: 2
        to: 2
        label: Old 가득 → Major GC
        tone: bad
        note: 범위가 넓어 정지 시간이 깁니다.
  modern:
    type: matrix
    title: GC 종류별 특징
    rows:
    - Serial
    - Parallel
    - G1
    - ZGC
    cols:
    - 정지 방식
    - 적합한 곳
    cells:
    - row: 0
      col: 0
      items:
      - 단일 스레드 STW
      tone: bad
      note: 수거 동안 전부 멈춥니다.
    - row: 0
      col: 1
      items:
      - 작은 힙·클라이언트
      tone: info
      note: 오버헤드가 가장 작습니다.
    - row: 1
      col: 0
      items:
      - 멀티 스레드 STW
      tone: warn
      note: 멈추지만 여러 스레드로 빨리 끝냅니다.
    - row: 1
      col: 1
      items:
      - 배치·처리량 중시
      tone: info
      note: Java 8 기본값.
    - row: 2
      col: 0
      items:
      - Region 단위, 목표 정지 시간
      tone: ok
      note: -XX:MaxGCPauseMillis로 목표를 정합니다.
    - row: 2
      col: 1
      items:
      - 일반 서버 (기본값)
      tone: ok
      note: Java 9 이후 기본입니다.
    - row: 3
      col: 0
      items:
      - 대부분 동시 수행
      tone: ok
      note: 정지가 힙 크기와 거의 무관하게 1ms 이하입니다.
    - row: 3
      col: 1
      items:
      - 큰 힙·지연 민감
      tone: ok
      note: Java 21부터 세대별 ZGC를 지원합니다.
checks:
- '도달 가능성: GC Root(스택 지역 변수, static 필드 등)에서 닿지 않는 객체가 수거 대상'
- '참조 카운팅 vs Mark-and-Sweep: 순환 참조는 카운팅으로 못 풀고 루트 추적으로 해결'
- '세대별 GC: Eden → Survivor → Old 승격, Minor GC는 빠르고 Major GC는 비쌈'
- 'STW: GC 중 애플리케이션 정지, G1은 목표 정지 시간, ZGC는 동시 수행으로 최소화'
- '메모리 누수: 루트에 남은 불필요한 참조(static 컬렉션, 리스너)가 객체를 붙잡음'
---

> **짧은 답변 가이드**  
> 가비지 컬렉터는 살아 있는 참조를 기준으로 객체의 도달 가능성을 판별합니다. 접근할 수 없어진 객체는 수거 대상이 될 수 있습니다.

## 도달 가능성 — GC의 판단 기준

GC는 "더 이상 쓰지 않는 객체"를 직접 알 수 없으므로 "도달할 수 없는 객체"를 대신 찾습니다. 출발점은 GC Root입니다. 실행 중인 스레드 스택의 지역 변수, 클래스의 static 필드, JNI 참조 등이 루트입니다. 루트에서 참조를 따라가 닿는 객체는 살아 있고, 어떤 경로로도 닿지 않는 객체가 수거 대상입니다. 서로를 참조하는 객체 묶음이라도 루트와 끊기면 함께 수거됩니다.

::lab(w:reach)

창을 닫은 뒤 전역 레지스트리가 리스너를 보관할 때와 등록을 해제했을 때 도달 경로를 비교해 보세요.

::lab(case)

## 알고리즘 비교 — Reference Counting vs Mark-and-Sweep

참조 카운팅은 객체마다 자신을 가리키는 참조 수를 세다가 0이 되면 즉시 해제합니다. 단순하지만 서로를 가리키는 순환 구조는 영원히 0이 되지 않습니다. Mark-and-Sweep은 루트에서 출발해 도달 가능한 객체에 표시(mark)하고, 표시되지 않은 객체를 쓸어(sweep) 냅니다. 순환 참조도 처리하지만 표시하는 동안 객체 그래프가 바뀌지 않도록 애플리케이션을 멈춰야 하는 구간이 생깁니다. 조각난 빈 공간은 Compact로 모아 줍니다.

::lab(w:algo)

두 객체가 서로를 가리킬 때 참조 카운팅과 루트 추적 방식의 결과를 비교해 보세요.

::lab(review)

### 도달 불가능해진 순간 메모리가 즉시 비워질까?

수거 대상이 되는 것과 수집 주기에서 실제 메모리가 회수되는 시점은 다릅니다.

## 세대별 GC — 대부분의 객체는 금방 죽는다

실제 프로그램에서 만들어진 객체 대부분은 요청 하나, 반복문 한 번 안에서 쓰이고 버려집니다(약한 세대 가설). 그래서 힙을 Young과 Old로 나눕니다. 새 객체는 Young의 Eden에 생기고, Eden이 차면 Minor GC가 살아남은 객체만 Survivor로 복사합니다. 여러 번 살아남은 객체는 Old로 승격되고, Old가 차면 더 비싼 Major(Full) GC가 일어납니다. 살아남은 소수만 복사하면 되니 Minor GC는 빠릅니다.

::lab(w:gens)

## STW와 현대 GC — 멈춤을 얼마나 줄일 수 있나

GC가 객체 그래프를 안전하게 다루려고 모든 애플리케이션 스레드를 멈추는 것을 Stop-The-World(STW)라고 합니다. Serial·Parallel GC는 수거 전체를 멈춘 채 처리합니다. Java 9 이후 기본인 G1은 힙을 작은 Region으로 나눠 쓰레기가 많은 영역부터 회수하고 목표 정지 시간(기본 200ms)을 맞추려 합니다. ZGC와 Shenandoah는 표시와 이동 대부분을 애플리케이션과 동시에 수행해 큰 힙에서도 정지를 밀리초 이하로 줄입니다.

::lab(w:modern)

## 꼬리질문과 해설

### GC가 있는 언어에서도 메모리가 계속 늘어날 수 있을까?

불필요한 참조가 루트에 연결돼 있으면 여전히 사용 가능한 객체입니다. 힙 분석에서 어떤 참조가 객체를 유지하는지 찾고, 소유자가 적절한 때에 참조를 제거하도록 설계합니다.
