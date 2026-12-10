---
slug: "spring-injection-styles"
title: "필수 의존성을 어떤 시점에 전달할까?"
category: "Spring"
summary: "생성자 주입은 필수 의존성을 생성 시점에 드러냅니다. 세터와 필드 주입은 인스턴스가 만들어진 뒤 의존성을 채웁니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Spring 의존성 주입","Spring"]
cover: "topic"
sources: [["Spring 의존성 주입","https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html"]]
section: ["spring","컨테이너와 빈",40]
exercise:
  title: Spring 의존성 주입 실습
  input: 비교 조건
  labels:
    - 객체 상태
    - 요율 공급원
  scenarios:
    - option: 생성자 주입
      stages:
        - action: 생성자 호출
          why: 인수를 준비해야 객체 생성이 시작됩니다.
          values:
            - 생성 중
            - 생성자 인수
        - action: 생성 완료
          why: 필수 값이 생성 과정에서 연결됩니다.
          values:
            - 즉시 사용 가능
            - 연결됨
    - option: 세터 주입
      stages:
        - action: 기본 객체 생성
          why: 필드가 기본값을 가지거나 주입 전입니다.
          values:
            - 생성됨
            - 기본값
        - action: 세터 호출
          why: 컨테이너가 설정 값을 전달합니다.
          values:
            - 설정 완료
            - 연결됨
    - option: 필드 주입
      stages:
        - action: 기본 객체 생성
          why: new만 호출하면 컨테이너 처리가 없습니다.
          values:
            - 생성됨
            - 비어 있음
        - action: 컨테이너 주입
          why: 관리되는 빈에서 필드를 채운 뒤 초기화로 넘어갑니다.
          values:
            - 주입 완료
            - 연결됨
review:
  title: 객체 두 개의 생성 순서 비교
  requestLabel: 생성자 의존성
  resultLabel: 컨테이너 조립
  examples:
    - condition: 서로 필요
      input: |-
        A(B) 
        B(A)
      output: 일반 생성자 조립에서 순환 참조 오류
      explanation: 양쪽에 필요한 값이 먼저 완성되어야 합니다.
    - condition: 공통 책임으로 분리
      input: |-
        A(Reader) 
        B(Reader) 
        Reader는 독립
      output: 'Reader → A, B 순으로 생성'
      explanation: 대상을 새 책임으로 추출해 순환이 없어집니다.
widgets:
  styles:
    type: choice
    title: 주입 방식별 코드
    options:
    - label: 생성자 주입
      badge: 권장
      tone: ok
      code: "@Service\nclass PriceCalculator {\n  private final RateProvider rates;\n  PriceCalculator(RateProvider rates) { this.rates = rates; }\n}"
      facts:
      - - 생성 직후
        - 완전한 객체
      - - 불변
        - final 가능
      - - 누락 시
        - 시작 시 실패
      note: 필수 의존성을 생성자 시그니처로 드러냅니다.
    - label: 세터 주입
      badge: 선택적 의존성
      tone: warn
      code: "@Service\nclass PriceCalculator {\n  private RateProvider rates;\n  @Autowired void setRates(RateProvider r) { this.rates = r; }\n}"
      facts:
      - - 생성 직후
        - rates == null
      - - 불변
        - 불가
      - - 용도
        - 기본값이 있는 설정
      note: 실행 중 교체가 필요하거나 없어도 동작하는 의존성에 씁니다.
    - label: 필드 주입
      badge: 비권장
      tone: bad
      code: "@Service\nclass PriceCalculator {\n  @Autowired private RateProvider rates;\n}"
      facts:
      - - 생성 직후
        - rates == null
      - - 불변
        - 불가
      - - 테스트
        - 리플렉션·컨텍스트 필요
      note: 짧지만 의존성이 숨겨지고 컨테이너 밖에서 쓰기 어렵습니다.
  reasons:
    type: matrix
    title: 방식별 장단점
    rows:
    - 생성자
    - 세터
    - 필드
    cols:
    - 불변성
    - 누락 감지
    - 단위 테스트
    cells:
    - row: 0
      col: 0
      items:
      - final 필드
      tone: ok
      note: 주입 후 바뀌지 않습니다.
    - row: 0
      col: 1
      items:
      - 컴파일·시작 시점
      tone: ok
      note: 인자가 없으면 객체를 만들 수 없습니다.
    - row: 0
      col: 2
      items:
      - new로 생성
      tone: ok
      note: 가짜 구현을 인자로 넘기면 됩니다.
    - row: 1
      col: 0
      items:
      - 변경 가능
      tone: warn
      note: 누군가 setter를 다시 부를 수 있습니다.
    - row: 1
      col: 1
      items:
      - 사용 시 NPE
      tone: bad
      note: 호출되기 전까지 null입니다.
    - row: 1
      col: 2
      items:
      - setter 호출
      tone: warn
      note: 가능하지만 빠뜨리기 쉽습니다.
    - row: 2
      col: 0
      items:
      - 변경 가능
      tone: bad
      note: final을 쓸 수 없습니다.
    - row: 2
      col: 1
      items:
      - 사용 시 NPE
      tone: bad
      note: 컨테이너 밖에서는 항상 null입니다.
    - row: 2
      col: 2
      items:
      - 리플렉션 필요
      tone: bad
      note: ReflectionTestUtils나 Spring 컨텍스트를 씁니다.
  cycle:
    type: sequence
    title: 순환 참조와 생성 순서
    actors:
    - 컨테이너
    - OrderService
    - PaymentService
    - CustomerLookup
    variants:
    - label: 생성자 순환
      steps:
      - from: 0
        to: 1
        label: OrderService 생성 시작
        note: 생성자가 PaymentService를 요구합니다.
      - from: 0
        to: 2
        label: PaymentService 생성 시작
        note: 생성자가 OrderService를 요구합니다.
      - from: 2
        to: 1
        label: OrderService 필요
        tone: bad
        note: 아직 생성 중이므로 BeanCurrentlyInCreationException으로 시작이 실패합니다.
    - label: 공통 책임 분리
      steps:
      - from: 0
        to: 3
        label: CustomerLookup 생성
        tone: ok
        note: 둘이 공유하던 조회 로직을 꺼냈습니다.
      - from: 0
        to: 2
        label: PaymentService(lookup)
        tone: ok
        note: OrderService를 더 이상 알 필요가 없습니다.
      - from: 0
        to: 1
        label: OrderService(payment, lookup)
        tone: ok
        note: 의존 방향이 한쪽으로 정리됐습니다.
  lombok:
    type: choice
    title: 생성자 작성 방법
    options:
    - label: 직접 작성
      code: "@Service\npublic class OrderService {\n  private final OrderRepository repo;\n  private final Clock clock;\n  public OrderService(OrderRepository repo, Clock clock) {\n    this.repo = repo; this.clock = clock;\n  }\n}"
      note: 생성자가 하나면 @Autowired를 생략할 수 있습니다.
    - label: '@RequiredArgsConstructor'
      tone: ok
      code: "@Service\n@RequiredArgsConstructor\npublic class OrderService {\n  private final OrderRepository repo;\n  private final Clock clock;\n}"
      note: final 필드를 인자로 받는 생성자를 컴파일 시 생성합니다.
    - label: 생성자가 둘 이상
      tone: warn
      code: 'public OrderService(OrderRepository repo) { … }

        @Autowired

        public OrderService(OrderRepository repo, Clock clock) { … }'
      note: 어느 생성자로 주입할지 @Autowired로 표시해야 합니다.
pitfalls:
- title: 테스트에서 필드 주입한 의존성이 null
  symptom: 단위 테스트에서 new로 만든 객체가 NPE를 던집니다.
  cause: 필드 주입은 컨테이너만 값을 넣을 수 있습니다.
  fix: 생성자 주입으로 바꾸고 테스트에서 가짜 구현을 인자로 넘깁니다.
- title: Boot 업그레이드 후 순환 참조로 시작 실패
  symptom: '''The dependencies of some of the beans form a cycle'' 오류로 기동이 멈춥니다.'
  cause: Spring Boot 2.6부터 순환 참조를 기본으로 금지합니다.
  fix: 공통 책임을 분리해 순환을 없앱니다. allow-circular-references는 임시 방편입니다.
- title: '@RequiredArgsConstructor인데 주입되지 않는 필드'
  symptom: 특정 의존성만 null입니다.
  cause: 그 필드를 final로 선언하지 않아 생성자 인자에서 빠졌습니다.
  fix: 필수 의존성 필드는 모두 final로 선언합니다.
quiz:
- q: 생성자 주입의 장점이 아닌 것은?
  options:
  - final 필드로 불변 유지
  - 필수 의존성 누락을 생성 시점에 발견
  - 컨테이너 없이 테스트 가능
  - 순환 참조를 자동으로 해결
  answer: 3
  why: 생성자 주입은 순환 참조를 해결하지 않고 시작 시점에 드러냅니다.
- q: 생성자가 하나뿐인 빈에서 @Autowired는?
  options:
  - 반드시 필요
  - 붙이면 오류
  - 필드에 붙여야 함
  - 생략 가능
  answer: 3
  why: Spring 4.3부터 단일 생성자는 자동으로 주입에 사용됩니다.
- q: '@RequiredArgsConstructor가 생성자 인자로 포함하는 필드는?'
  options:
  - 모든 필드
  - '@Autowired 필드'
  - static 필드
  - final 필드와 @NonNull 필드
  answer: 3
  why: 초기화가 필요한 final 필드와 @NonNull 필드만 포함합니다.
checks:
- '생성자 주입: 생성 시점에 필수 의존성 보장, final로 불변, 컨테이너 없이 테스트 가능'
- '세터 주입: 선택적·변경 가능한 의존성에 사용, 호출 전까지 null'
- '필드 주입: 의존성이 숨겨지고 테스트에 리플렉션 필요해 비권장'
- '순환 참조: 생성자 주입은 시작 시 바로 실패, 공통 책임 분리로 해결'
- '@RequiredArgsConstructor: final 필드로 생성자 생성, 단일 생성자는 @Autowired 생략'
---

> **짧은 답변 가이드**  
> 생성자 주입은 필수 의존성을 생성 시점에 드러냅니다. 세터와 필드 주입은 인스턴스가 만들어진 뒤 의존성을 채웁니다.

## 세 가지 주입 방식 비교

Spring은 생성자, 세터, 필드 세 가지 방법으로 의존성을 넣습니다. 생성자 주입은 객체를 만드는 순간 필요한 의존성을 모두 받습니다. 세터 주입은 기본 생성자로 객체를 먼저 만든 뒤 setter를 호출해 채웁니다. 필드 주입은 리플렉션으로 private 필드에 직접 값을 넣습니다.

차이는 "객체가 만들어진 직후 어떤 상태인가"에서 드러납니다. 생성자 주입만 생성 직후 바로 쓸 수 있는 완전한 객체를 보장합니다.

::lab(w:styles)

가격 계산기가 요율 공급원을 요구할 때 세 방식에서 생성 직후 상태가 어떻게 다른지 확인해 보세요.

::lab(case)

## 생성자 주입을 권장하는 세 가지 이유

첫째, 필드를 `final`로 선언할 수 있어 주입 후 바뀌지 않습니다. 둘째, 필수 의존성이 빠지면 객체 자체를 만들 수 없으므로 NPE가 실행 중이 아니라 생성 시점에 드러납니다. 셋째, 컨테이너 없이 `new PriceCalculator(fakeRates)`처럼 일반 Java 코드로 테스트할 수 있습니다. 필드 주입은 테스트에서 리플렉션이나 Spring 컨텍스트가 필요합니다.

::lab(w:reasons)

## 순환 참조 — 생성자 주입이 막아 주는 것

A가 B를, B가 A를 생성자로 요구하면 어느 쪽도 먼저 완성될 수 없습니다. 생성자 주입에서는 애플리케이션 시작 시 `BeanCurrentlyInCreationException`으로 바로 실패합니다. Spring Boot 2.6부터는 세터·필드 주입의 순환 참조도 기본적으로 금지됩니다.

세터나 `@Lazy`로 시작 오류를 피할 수는 있지만 서로를 호출하는 구조는 남습니다. 공통 책임을 별도 객체로 빼서 의존 방향을 한쪽으로 정리하는 것이 근본 해결입니다.

::lab(w:cycle)

두 생성자가 서로를 요구할 때와 공통 조회를 별도 객체로 분리했을 때 생성 순서를 비교해 보세요.

::lab(review)

### 필드 주입으로 바꾸면 순환 참조가 항상 해결될까?

컨테이너와 프록시 설정에 따라 가능 여부가 다르고, 호출의 상호 의존은 여전히 남습니다.

## @RequiredArgsConstructor와 생성자 생략

Spring 4.3부터는 생성자가 하나뿐이면 `@Autowired`를 생략해도 그 생성자로 주입합니다. Lombok의 `@RequiredArgsConstructor`는 `final` 필드와 `@NonNull` 필드를 인자로 받는 생성자를 만들어 주므로, 필드만 선언하면 생성자 주입이 완성됩니다. 생성자가 둘 이상이면 어느 것을 쓸지 `@Autowired`로 표시해야 합니다.

::lab(w:lombok)

## 꼬리질문과 해설

### 생성자 순환 참조를 세터로 바꾸면 설계가 해결될까?

생성 시점의 제약은 달라질 수 있지만 상호 의존은 남습니다. 공통 책임을 꺼내거나 호출 방향을 단순화할 수 있는지 확인합니다.
