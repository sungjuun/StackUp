---
slug: "jvm-runtime"
title: "클래스 파일은 JVM에서 어떻게 실행될까?"
category: "Java"
summary: "JVM은 클래스 파일을 로드하고 검증·준비·해결 등 링킹을 수행합니다. 능동적 사용 시 클래스 초기화가 필요할 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["JVM 로딩과 실행","Java"]
cover: "index"
sources: [["JVM 실행 데이터 영역","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html"],["로딩·링킹·초기화","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html"]]
section: ["java","JVM과 메모리",10]
exercise:
  title: JVM 로딩과 실행 실습
  input: 비교 조건
  labels:
    - 클래스 상태
    - 실행 흐름
  scenarios:
    - option: 초기화 없이 찾기
      stages:
        - action: 클래스 로드
          why: 이름으로 정의를 찾고 Class 객체를 얻습니다.
          values:
            - 정의 로드됨
            - 초기화 없음
        - action: 조회 종료
          why: 초기화를 지시하지 않는 조회입니다.
          values:
            - 정의 확인 가능
            - 정적 초기화 보류
    - option: 정적 메서드 사용
      stages:
        - action: 클래스 준비
          why: 링킹 규칙에 따라 검증과 준비가 진행됩니다.
          values:
            - 사용 전 준비
            - 메서드 호출 대기
        - action: 초기화 후 호출
          why: 첫 능동적 사용이 초기화를 요구합니다.
          values:
            - 정적 초기화 완료
            - 호출 프레임 생성
review:
  title: 메서드 호출에서 생기는 실행 프레임
  requestLabel: 바이트코드의 실행 지점
  resultLabel: 스택과 값
  examples:
    - condition: 호출 전
      input: main이 doubleValue(4) 호출 직전
      output: |-
        main 프레임 
        호출 인수 4
      explanation: 아직 새 프레임이 생성되기 전입니다.
    - condition: 타깃이 실행 중
      input: doubleValue(int n)에서 n * 2 계산
      output: |-
        main 아래 보존 
        doubleValue 프레임의 지역 변수 n=4
      explanation: 현재 호출의 프레임에서 실행합니다.
    - condition: 반환 직후
      input: doubleValue가 8 반환
      output: |-
        doubleValue 프레임 제거 
        main이 8을 받음
      explanation: 호출자의 다음 명령이 값을 사용합니다.
widgets:
  overview:
    type: sequence
    title: 소스에서 실행까지
    actors:
    - 소스·javac
    - 클래스 로더
    - 런타임 데이터 영역
    - 실행 엔진
    variants:
    - label: 실행 과정
      steps:
      - from: 0
        to: 0
        label: Order.java → Order.class
        note: 플랫폼 독립적인 바이트코드를 만듭니다.
      - from: 0
        to: 1
        label: java App 실행
        note: main 클래스부터 필요한 클래스를 로딩합니다.
      - from: 1
        to: 2
        label: 클래스 메타데이터 저장
        note: Metaspace에 클래스 구조와 바이트코드가 올라갑니다.
      - from: 3
        to: 2
        label: 스택 프레임 생성, 힙에 객체 할당
        tone: ok
        note: 실행 엔진이 바이트코드를 실행합니다.
      - from: 3
        to: 3
        label: 핫 메서드 JIT 컴파일
        tone: ok
        note: 자주 쓰는 코드는 기계어로 바뀝니다.
  loader:
    type: sequence
    title: 부모 위임
    actors:
    - Application 로더
    - Platform 로더
    - Bootstrap 로더
    variants:
    - label: java.lang.String
      steps:
      - from: 0
        to: 1
        label: loadClass 위임
        note: 자기가 찾기 전에 부모에게 먼저 묻습니다.
      - from: 1
        to: 2
        label: 위임
        note: 최상위 로더까지 올라갑니다.
      - from: 2
        to: 0
        label: java.base에서 찾음
        tone: ok
        note: 핵심 클래스는 항상 Bootstrap이 로딩합니다.
    - label: com.shop.Order
      steps:
      - from: 0
        to: 2
        label: 위임
        note: 부모들에게 먼저 묻습니다.
      - from: 2
        to: 1
        label: 없음
        tone: warn
        note: JDK 모듈에 없는 클래스입니다.
      - from: 1
        to: 0
        label: 없음
        tone: warn
        note: 플랫폼 모듈에도 없습니다.
      - from: 0
        to: 0
        label: 클래스패스에서 로딩
        tone: ok
        note: 부모가 못 찾았을 때만 직접 찾습니다.
  areas:
    type: matrix
    title: 메모리 영역
    rows:
    - 힙
    - 메서드 영역 (Metaspace)
    - JVM 스택
    - PC 레지스터
    cols:
    - 공유 범위
    - 저장 내용
    - 오류
    cells:
    - row: 0
      col: 0
      items:
      - 모든 스레드
      tone: warn
      note: 동시 접근을 고려해야 합니다.
    - row: 0
      col: 1
      items:
      - 객체, 배열
      tone: info
      note: GC 대상 영역입니다.
    - row: 0
      col: 2
      items:
      - 'OutOfMemoryError: Java heap space'
      tone: bad
      note: -Xmx로 최대 크기를 정합니다.
    - row: 1
      col: 0
      items:
      - 모든 스레드
      tone: warn
      note: Java 8부터 네이티브 메모리의 Metaspace입니다.
    - row: 1
      col: 1
      items:
      - 클래스 구조, 상수 풀, static 변수 참조
      tone: info
      note: static 필드 값 자체는 HotSpot에서 힙의 Class 객체에 있습니다.
    - row: 1
      col: 2
      items:
      - 'OutOfMemoryError: Metaspace'
      tone: bad
      note: 동적 클래스 생성이 많을 때 납니다.
    - row: 2
      col: 0
      items:
      - 스레드별
      tone: ok
      note: 다른 스레드와 공유하지 않습니다.
    - row: 2
      col: 1
      items:
      - 스택 프레임
      tone: info
      note: 지역 변수, 피연산자 스택.
    - row: 2
      col: 2
      items:
      - StackOverflowError
      tone: bad
      note: -Xss로 크기를 정합니다.
    - row: 3
      col: 0
      items:
      - 스레드별
      tone: ok
      note: 스레드마다 하나씩 있습니다.
    - row: 3
      col: 1
      items:
      - 다음 실행할 명령 주소
      tone: info
      note: 스레드 전환 후 이어서 실행할 위치입니다.
    - row: 3
      col: 2
      items:
      - 없음
      tone: ok
      note: 크기가 고정돼 있습니다.
  frame:
    type: choice
    title: 프레임과 힙의 관계
    options:
    - label: 지역 객체
      tone: ok
      code: "int total(List<Item> items) {\n  int sum = 0;                      // 프레임 지역 변수\n  Calc c = new Calc();              // c(참조)는 프레임, Calc 객체는 힙\n  for (Item i : items) sum = c.add(sum, i.price());\n  return sum;                       // 프레임 제거 → Calc 도달 불가\n}"
      note: 반환 후 Calc를 가리키는 경로가 없어 GC 대상이 됩니다.
    - label: 외부로 새는 참조
      tone: warn
      code: "Order create() {\n  Order o = new Order();\n  cache.put(o.id(), o);             // 공유 맵이 참조\n  return o;\n}"
      note: 프레임은 사라져도 cache가 참조해 Order는 계속 살아 있습니다.
    - label: 피연산자 스택
      tone: info
      code: a + b * 2  →  iload_1, iload_2, iconst_2, imul, iadd
      note: 바이트코드는 값을 피연산자 스택에 쌓고 꺼내며 계산합니다.
  jit:
    type: sequence
    title: 워밍업과 단계별 컴파일
    actors:
    - 인터프리터
    - 프로파일러
    - C1
    - C2
    variants:
    - label: 핫 메서드
      steps:
      - from: 0
        to: 0
        label: 바이트코드 해석 실행
        note: 시작은 빠르지만 실행은 느립니다.
      - from: 0
        to: 1
        label: 호출·반복 횟수 집계
        note: 임계치를 넘으면 핫스팟입니다.
      - from: 1
        to: 2
        label: C1 컴파일 (빠른 최적화)
        tone: ok
        note: 프로파일 정보를 계속 수집합니다.
      - from: 2
        to: 3
        label: C2 컴파일 (인라이닝, 탈출 분석)
        tone: ok
        note: 가장 빠른 기계어가 됩니다.
      - from: 3
        to: 0
        label: 가정이 깨지면 역최적화
        tone: warn
        note: 새 타입이 등장하면 인터프리터로 돌아갑니다.
pitfalls:
- title: 배포 직후 응답 지연이 튐
  symptom: 재시작 후 몇 분 동안 p99 지연이 높습니다.
  cause: JIT 컴파일 전이라 인터프리터로 실행되고 있습니다.
  fix: 트래픽을 점진적으로 붓거나 워밍업 요청을 보내고, 필요하면 CDS·AOT 캐시를 검토합니다.
- title: OutOfMemoryError Metaspace
  symptom: 힙에 여유가 있는데 OOM이 납니다.
  cause: 동적 프록시나 스크립트 엔진이 클래스를 계속 생성하고 클래스 로더가 해제되지 않습니다.
  fix: 클래스 로더 누수를 힙 덤프로 찾고 MaxMetaspaceSize를 설정해 조기에 감지합니다.
- title: 깊은 재귀에서 StackOverflowError
  symptom: 트리 순회 중 스택 오버플로가 납니다.
  cause: 재귀 깊이만큼 프레임이 쌓여 스레드 스택 크기를 넘었습니다.
  fix: 반복문과 명시적 스택으로 바꾸거나 -Xss를 조정합니다.
checks:
- 'JVM 구조: 클래스 로더 + 런타임 데이터 영역 + 실행 엔진(인터프리터, JIT, GC)'
- '부모 위임: Application → Platform → Bootstrap 순으로 위임해 핵심 클래스 보호'
- '로드와 초기화: 로딩·링킹 후 첫 능동적 사용 시 static 초기화'
- '메모리 영역: 힙·Metaspace는 공유, JVM 스택·PC는 스레드별'
- '스택 프레임: 지역 변수 배열 + 피연산자 스택, 반환 시 제거, 객체는 힙에 남을 수 있음'
- 'JIT: 핫스팟을 C1 → C2로 컴파일, 워밍업 후 빨라짐'
---

> **짧은 답변 가이드**  
> JVM은 클래스 파일을 로드하고 검증·준비·해결 등 링킹을 수행합니다. 능동적 사용 시 클래스 초기화가 필요할 수 있습니다.

## JVM 전체 구조 — 세 개의 엔진

`javac`가 만든 `.class` 파일은 특정 CPU의 기계어가 아니라 JVM 바이트코드입니다. JVM은 이를 세 부분으로 처리합니다. 클래스 로더 서브시스템이 클래스를 찾아 메모리에 올리고 검증·초기화합니다. 런타임 데이터 영역이 클래스 정보와 객체, 스레드별 실행 상태를 저장합니다. 실행 엔진이 바이트코드를 해석하거나 기계어로 컴파일해 실행하고, GC가 힙을 관리합니다.

::lab(w:overview)

## 클래스 로더 — 부모 위임 모델

클래스 로딩 요청이 오면 로더는 먼저 부모에게 위임합니다. Application 로더는 Platform 로더에게, Platform 로더는 Bootstrap 로더에게 묻고, 부모가 찾지 못할 때만 자신이 찾습니다. 덕분에 `java.lang.String` 같은 핵심 클래스를 애플리케이션이 같은 이름으로 바꿔치기할 수 없습니다. 로딩 뒤에는 링킹(검증, 준비, 해석)을 거치고, 클래스가 처음 능동적으로 사용될 때 static 초기화가 실행됩니다.

::lab(w:loader)

Class.forName으로 초기화 없이 확인하는 경로와 정적 메서드를 실제로 호출하는 경로에서 static 블록이 실행되는지 비교해 보세요.

::lab(case)

## 런타임 데이터 영역 — 메모리 구조

모든 스레드가 공유하는 영역은 힙과 메서드 영역입니다. 힙에는 `new`로 만든 객체와 배열이, 메서드 영역(HotSpot의 Metaspace)에는 클래스 구조, 메서드 바이트코드, 런타임 상수 풀이 저장됩니다. 스레드마다 따로 갖는 영역은 JVM 스택, PC 레지스터, 네이티브 메서드 스택입니다. 공유 영역은 동시 접근을 고려해야 하고, 스레드 영역은 다른 스레드가 볼 수 없습니다.

::lab(w:areas)

## 스택 프레임 — 메서드 실행의 단위

메서드를 호출할 때마다 JVM 스택에 프레임 하나가 쌓입니다. 프레임에는 매개변수와 지역 변수를 담는 지역 변수 배열, 계산 중간값을 쌓는 피연산자 스택, 상수 풀 참조가 들어 있습니다. 메서드가 반환되면 프레임이 제거됩니다. 지역 변수가 객체를 참조하면 객체 자체는 힙에 있고 프레임에는 참조만 있으므로, 다른 곳에서 여전히 참조하면 객체는 계속 살아 있습니다. 재귀가 너무 깊으면 `StackOverflowError`가 납니다.

::lab(w:frame)

메서드 프레임이 사라진 뒤에도 힙의 객체가 살아남는 경우를 확인해 보세요.

::lab(review)

### 메서드가 반환되면 그 안에서 참조한 객체도 바로 사라질까?

프레임은 종료되지만 공유 객체가 다른 참조로 도달 가능하면 수명을 이어갈 수 있습니다.

## 실행 엔진 — 인터프리터와 JIT 컴파일러

JVM은 처음에는 바이트코드를 인터프리터로 한 줄씩 해석해 바로 실행합니다. 메서드 호출 횟수와 반복 횟수를 세다가 자주 실행되는 코드(핫스팟)를 찾으면 JIT 컴파일러가 기계어로 컴파일해 캐시합니다. HotSpot은 빠르게 컴파일하는 C1과 프로파일 정보로 깊게 최적화하는 C2를 단계적으로 사용합니다(Tiered Compilation). 그래서 Java 서비스는 시작 직후보다 워밍업 후에 더 빨라집니다.

::lab(w:jit)

## 꼬리질문과 해설

### 로드된 클래스를 보면 정적 초기화도 끝난 걸까?

로드와 초기화는 다른 단계입니다. 로딩 API의 옵션과 프로그램의 첫 능동적 사용이 초기화 조건을 결정합니다.
