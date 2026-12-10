---
slug: "spring-ioc"
title: "누가 객체를 만들고 의존성을 연결할까?"
category: "Spring"
summary: "IoC 컨테이너는 어떤 객체를 생성하고 연결할지 설정에서 읽습니다. 비즈니스 객체는 필요한 의존성을 받습니다."
minutes: 16
date: "2026-12-09"
published: true
tags: ["Spring IoC","Spring"]
cover: "topic"
sources: [["Spring IoC 컨테이너","https://docs.spring.io/spring-framework/reference/core/beans.html"]]
section: ["spring","컨테이너와 빈",10]
exercise:
  title: Spring IoC 실습
  input: 비교 조건
  labels:
    - 객체를 조립하는 곳
    - 서비스의 의존성
  scenarios:
    - option: 수동 팩토리
      stages:
        - action: 설정 읽기
          why: 팩토리가 발송기를 고릅니다.
          values:
            - 애플리케이션 팩토리
            - 결정 전
        - action: 직접 생성자 호출
          why: 팩토리가 발송기를 생성해 서비스에 전달합니다.
          values:
            - 애플리케이션 팩토리
            - MailSender
    - option: Spring 컨테이너
      stages:
        - action: 정의 등록
          why: 테스트 프로필의 BeanDefinition이 후보로 등록됩니다.
          values:
            - ApplicationContext
            - 결정 전
        - action: 의존성 연결
          why: 컨테이너가 같은 서비스 생성자에 테스트 빈을 전달합니다.
          values:
            - ApplicationContext
            - RecordingSender
review:
  title: 같은 인터페이스에 공급자가 두 개라면?
  requestLabel: 등록 빈과 생성자 계약
  resultLabel: 컨테이너 조립 결과
  examples:
    - condition: 후보 지정 없음
      input: |-
        Sender: mailSender, archiveSender 
        단건 Sender 주입, 우선 후보 등 없음
      output: |-
        조립 실패 
        고유한 후보 없음
      explanation: 같은 계약을 구현했다는 이유로 임의 객체를 고르면 조립 결과가 불명확합니다.
    - condition: 한정자 지정
      input: |-
        같은 후보 2개 
        @Qualifier("archiveSender") 조건
      output: archiveSender를 주입
      explanation: 선택 규칙을 생성자 계약에서 드러냅니다.
widgets:
  invert:
    type: choice
    title: 누가 조립하는가
    options:
    - label: 직접 생성
      tone: bad
      code: "class OrderService {\n  private final OrderRepository repo = new JdbcOrderRepository();\n  private final PaymentClient pay = new TossPaymentClient(\"key…\");\n}"
      note: 구현을 바꾸려면 OrderService를 고쳐야 하고, 테스트에서 가짜 객체로 바꿀 수 없습니다.
    - label: 수동 팩토리
      tone: warn
      code: "class AppConfig {\n  OrderService orderService() {\n    return new OrderService(new JdbcOrderRepository(), new TossPaymentClient(key));\n  }\n}"
      note: 조립 책임이 한곳으로 모였습니다. 생명주기와 공유 관리는 아직 직접 해야 합니다.
    - label: IoC 컨테이너
      tone: ok
      code: "@Service\nclass OrderService {\n  OrderService(OrderRepository repo, PaymentClient pay) { … }\n}\n// 컨테이너가 구현을 찾아 생성자에 넣어 줌"
      note: 서비스는 필요한 것만 선언합니다. 생성, 주입, 공유, 종료를 컨테이너가 맡습니다.
  iocdi:
    type: matrix
    title: IoC와 DI의 관계
    rows:
    - IoC (원칙)
    - DI (방법)
    - Service Locator
    cols:
    - 의존성을 얻는 방식
    - Spring 예
    cells:
    - row: 0
      col: 0
      items:
      - 제어권을 외부로
      tone: info
      note: 생성·호출 흐름의 주도권을 프레임워크가 갖는 설계 원칙입니다.
    - row: 0
      col: 1
      items:
      - 컨테이너
      - 콜백
      - 이벤트
      tone: info
      note: DI 외에도 템플릿 메서드, 이벤트 리스너가 IoC의 예입니다.
    - row: 1
      col: 0
      items:
      - 외부에서 넣어 줌
      tone: ok
      note: 객체는 받기만 합니다.
    - row: 1
      col: 1
      items:
      - 생성자
      - 세터
      - 필드
      tone: ok
      note: '@Autowired나 단일 생성자로 주입합니다.'
    - row: 2
      col: 0
      items:
      - 스스로 찾아옴
      tone: warn
      note: IoC이긴 하지만 컨테이너에 대한 의존이 코드에 드러납니다.
    - row: 2
      col: 1
      items:
      - ctx.getBean()
      tone: warn
      note: 일반 코드에서는 피합니다.
  roles:
    type: sequence
    title: 컨테이너가 하는 일
    actors:
    - 설정
    - 컨테이너
    - 빈 정의
    - 빈 인스턴스
    variants:
    - label: 세 가지 역할
      steps:
      - from: 0
        to: 1
        label: '@Configuration, 스캔'
        note: 어떤 클래스를 빈으로 만들지 읽습니다.
      - from: 1
        to: 2
        label: 1. 빈 정의 등록
        tone: info
        note: 클래스, 스코프, 의존성, 초기화 메서드를 메타데이터로 보관합니다.
      - from: 1
        to: 3
        label: 2. 생성 + 의존성 주입
        tone: ok
        note: 정의를 바탕으로 객체를 만들고 연결합니다.
      - from: 1
        to: 3
        label: 3. 생명주기·스코프 관리
        tone: ok
        note: 초기화·소멸 콜백을 부르고 싱글턴은 캐시해 공유합니다.
  di:
    type: choice
    title: 주입 방식
    options:
    - label: 생성자
      tone: ok
      code: "@Service\nclass OrderService {\n  private final OrderRepository repo;\n  OrderService(OrderRepository repo) { this.repo = repo; }\n}"
      note: 필수 의존성 보장, 불변, 테스트에서 new로 바로 생성 가능. 권장 방식입니다.
    - label: 세터
      tone: info
      code: '@Autowired(required = false)

        void setNotifier(Notifier n) { this.notifier = n; }'
      note: 없어도 되는 선택 의존성에 씁니다.
    - label: 필드
      tone: warn
      code: '@Autowired private OrderRepository repo;'
      note: 짧지만 final을 쓸 수 없고 컨테이너 없이 테스트하기 어렵습니다.
    - label: 후보가 둘
      tone: bad
      code: 'interface PaymentClient {}

        @Component class TossClient implements PaymentClient {}

        @Component class KakaoClient implements PaymentClient {}

        OrderService(PaymentClient pay)  // NoUniqueBeanDefinitionException

        → @Primary 또는 @Qualifier("tossClient")로 지정'
      note: 컨테이너는 둘 중 무엇을 넣을지 모르므로 시작에 실패합니다.
  factory:
    type: matrix
    title: 컨테이너 인터페이스
    rows:
    - BeanFactory
    - ApplicationContext
    cols:
    - 싱글턴 생성 시점
    - 부가 기능
    cells:
    - row: 0
      col: 0
      items:
      - 처음 요청할 때
      tone: warn
      note: 설정 오류가 실제 사용 시점까지 숨어 있을 수 있습니다.
    - row: 0
      col: 1
      items:
      - 빈 생성·조회
      note: 최소 기능만 제공합니다.
    - row: 1
      col: 0
      items:
      - 시작할 때 미리
      tone: ok
      note: 의존성 누락이 앱 시작 시 바로 드러납니다.
    - row: 1
      col: 1
      items:
      - 이벤트
      - 메시지
      - 리소스
      - Environment
      tone: ok
      note: BeanPostProcessor 자동 등록도 해 줍니다.
  scope:
    type: sequence
    title: 싱글턴에 상태를 두면
    actors:
    - 요청 A 스레드
    - 싱글턴 빈
    - 요청 B 스레드
    variants:
    - label: 필드에 저장
      steps:
      - from: 0
        to: 1
        label: this.userId = 7
        note: 요청 A가 필드에 사용자 ID를 저장합니다.
      - from: 2
        to: 1
        label: this.userId = 9
        tone: bad
        note: 거의 동시에 요청 B가 같은 필드를 덮어씁니다.
      - from: 1
        to: 0
        label: 주문 조회 userId=9
        tone: bad
        note: A가 B의 주문을 보게 됩니다.
    - label: 지역 변수 사용
      steps:
      - from: 0
        to: 1
        label: find(7)
        note: 값을 인자로 넘깁니다.
      - from: 2
        to: 1
        label: find(9)
        note: 각 호출은 자기 스택에서 실행됩니다.
      - from: 1
        to: 0
        label: userId=7 결과
        tone: ok
        note: 공유 상태가 없어 섞이지 않습니다.
  boot:
    type: sequence
    title: refresh() 안에서 일어나는 일
    actors:
    - SpringApplication
    - ApplicationContext
    - BeanFactoryPostProcessor
    - BeanPostProcessor
    - 싱글턴 빈
    variants:
    - label: 정상 시작
      steps:
      - from: 0
        to: 1
        label: 빈 정의 수집
        note: 설정 클래스와 컴포넌트 스캔 결과를 정의로 등록합니다.
      - from: 1
        to: 2
        label: 정의 보정
        note: ${…} 플레이스홀더 해석 등 정의를 수정합니다.
      - from: 1
        to: 3
        label: BPP 먼저 생성·등록
        note: 다른 빈을 가공할 후처리기를 먼저 준비합니다.
      - from: 1
        to: 4
        label: 싱글턴 생성·주입·초기화
        tone: ok
        note: 의존성 순서대로 만듭니다. 이때 프록시도 씌워집니다.
      - from: 1
        to: 0
        label: ContextRefreshedEvent
        tone: ok
        note: 준비 완료.
    - label: 의존성 누락
      steps:
      - from: 1
        to: 4
        label: OrderService 생성
        note: PaymentClient가 필요합니다.
      - from: 4
        to: 1
        label: NoSuchBeanDefinition
        tone: bad
        note: 후보가 없어 시작이 실패합니다. 운영 중이 아니라 배포 시점에 발견되는 것이 장점입니다.
pitfalls:
- title: 같은 타입 빈이 둘이라 시작 실패
  symptom: NoUniqueBeanDefinitionException으로 애플리케이션이 뜨지 않습니다.
  cause: 같은 인터페이스 구현이 두 개 등록됐고 주입 지점은 하나만 원합니다.
  fix: 기본 구현에 @Primary를 붙이거나 주입 지점에 @Qualifier로 이름을 지정합니다. 모두 필요하면 List로 받습니다.
- title: 싱글턴 빈에서 사용자 정보가 섞임
  symptom: 동시 요청이 많을 때 다른 사용자의 데이터가 보입니다.
  cause: 싱글턴 빈의 인스턴스 필드에 요청별 값을 저장했습니다.
  fix: 요청 값은 지역 변수나 인자로 다루고, 꼭 필요하면 request 스코프 빈을 씁니다.
- title: new로 만든 객체에 주입이 안 됨
  symptom: '@Autowired 필드가 null입니다.'
  cause: 직접 new로 만든 객체는 컨테이너가 모르므로 주입하지 않습니다.
  fix: 그 객체를 빈으로 등록해 주입받거나, 필요한 의존성을 생성자 인자로 넘깁니다.
quiz:
- q: IoC에서 "역전"되는 것은?
  options:
  - 객체 생성과 연결의 제어권
  - 메서드 호출 순서
  - 상속 관계
  - 예외 전파 방향
  answer: 0
  why: 사용하는 쪽이 아니라 컨테이너가 객체를 만들고 연결합니다.
- q: 권장되는 의존성 주입 방식과 그 이유는?
  options:
  - 필드 주입, 코드가 짧아서
  - 세터 주입, 순환 참조가 없어서
  - 생성자 주입, 필수 의존성과 불변성을 보장해서
  - getBean, 유연해서
  answer: 2
  why: 생성자 주입은 생성 시점에 모든 필수 의존성을 받고 final로 둘 수 있습니다.
- q: ApplicationContext가 BeanFactory와 다른 점이 아닌 것은?
  options:
  - 이벤트 발행
  - 시작 시 싱글턴 미리 생성
  - 메시지 국제화
  - 빈을 생성하고 조회
  answer: 3
  why: 빈 생성과 조회는 BeanFactory의 기본 기능입니다.
- q: 싱글턴 빈이 지켜야 할 원칙은?
  options:
  - 요청별 값을 필드에 저장
  - 매 요청 새로 생성
  - 상태를 두지 않음
  - synchronized 필수
  answer: 2
  why: 여러 스레드가 공유하므로 상태가 없어야 안전합니다.
checks:
- 'IoC: 객체 생성·연결·생명주기의 제어권을 컨테이너로 넘기는 원칙'
- 'DI: IoC의 구현 방법, 의존성을 외부에서 생성자·세터·필드로 주입'
- '컨테이너 역할: 빈 정의 관리, 생성과 의존성 주입, 생명주기·스코프 관리'
- '생성자 주입: 필수 의존성 보장과 불변성, 후보가 여럿이면 @Primary·@Qualifier'
- '싱글턴 주의: 모든 스레드가 공유하므로 요청별 상태를 필드에 두지 않음'
- '초기화 과정: 정의 수집 → BFPP 보정 → BPP 등록 → 싱글턴 생성 → ContextRefreshedEvent'
---

> **짧은 답변 가이드**  
> IoC 컨테이너는 어떤 객체를 생성하고 연결할지 설정에서 읽습니다. 비즈니스 객체는 필요한 의존성을 받습니다.

## 제어의 역전 — 무엇이 역전되는가

전통적인 코드에서는 `OrderService`가 직접 `new JdbcOrderRepository()`를 만들어 씁니다. 어떤 구현을 쓸지, 언제 만들지를 사용하는 쪽이 통제합니다. IoC에서는 이 통제권이 바깥(컨테이너)으로 넘어갑니다. `OrderService`는 "나는 `OrderRepository`가 필요하다"고만 선언하고, 어떤 구현을 언제 넣어 줄지는 컨테이너가 정합니다.

역전되는 것은 객체 생성과 연결, 그리고 생명주기 관리의 주도권입니다. 프레임워크가 내 코드를 호출하는 구조라는 점에서 "할리우드 원칙(Don't call us, we'll call you)"이라고도 부릅니다.

::lab(w:invert)

수동 팩토리로 객체를 조립할 때와 Spring 컨테이너가 조립할 때, 조립 책임이 어디에 있는지 비교해 보세요.

::lab(case)

## IoC vs DI — 원칙과 구현 방법의 차이

IoC는 "제어권을 넘긴다"는 원칙이고, DI(의존성 주입)는 그 원칙을 구현하는 대표적인 방법입니다. 필요한 의존성을 객체가 찾으러 가지 않고(Service Locator, `new`), 외부에서 생성자나 세터로 넣어 줍니다. 템플릿 메서드나 이벤트 콜백도 IoC의 다른 형태입니다.

::lab(w:iocdi)

## IoC 컨테이너의 3가지 핵심 역할

컨테이너는 첫째, 설정(어노테이션, `@Bean`, XML)을 읽어 어떤 객체를 만들지 빈 정의로 관리합니다. 둘째, 빈을 생성하고 필요한 의존성을 찾아 주입해 객체 그래프를 조립합니다. 셋째, 초기화부터 소멸까지 생명주기를 관리하고 스코프에 따라 인스턴스를 공유하거나 새로 만듭니다.

::lab(w:roles)

## 의존성 주입 3가지 방식 비교

생성자 주입은 객체가 만들어질 때 필요한 모든 의존성을 받으므로, 생성 이후 항상 완전한 상태이고 필드를 `final`로 둘 수 있습니다. 세터 주입은 선택적인 의존성에, 필드 주입은 간결하지만 테스트와 의존성 파악이 어려워 권장되지 않습니다. 같은 인터페이스의 구현이 여럿이면 `@Primary`나 `@Qualifier`로 어느 것을 주입할지 정합니다.

::lab(w:di)

같은 인터페이스에 공급자가 두 개 있을 때, 후보를 지정하지 않은 경우와 한정자를 지정한 경우를 비교해 보세요.

::lab(review)

### 어떤 구현체가 들어올지 주입 순서에 맡겨도 될까?

후보를 명확히 선택하거나 컬렉션으로 여러 구현을 받으며 순서가 필요한 경우 정책을 지정합니다.

## BeanFactory vs ApplicationContext

BeanFactory는 빈을 만들고 꺼내 주는 가장 기본 인터페이스입니다. ApplicationContext는 이를 확장해 이벤트 발행, 국제화 메시지, 리소스 로딩, 환경 설정(프로파일, 프로퍼티) 기능을 더하고, 시작할 때 싱글턴 빈을 미리 만들어 설정 오류를 빨리 드러냅니다. 실무에서 "컨테이너"라고 하면 거의 항상 ApplicationContext를 뜻합니다.

::lab(w:factory)

## Bean 스코프 — Singleton과 동시성 문제

기본 스코프는 싱글턴으로, 컨테이너당 인스턴스 하나를 모든 요청 스레드가 공유합니다. 그래서 싱글턴 빈에 요청마다 바뀌는 값을 필드로 저장하면 동시에 들어온 요청끼리 값이 섞입니다. 싱글턴 빈은 상태를 두지 않게(stateless) 만들고, 요청별 데이터는 메서드 지역 변수나 인자로 다룹니다.

::lab(w:scope)

## 컨테이너 초기화 과정 — Bean은 어떻게 생성되나

애플리케이션이 시작되면 컨테이너는 설정 클래스와 컴포넌트 스캔으로 빈 정의를 모으고, BeanFactoryPostProcessor로 정의를 보정합니다(프로퍼티 플레이스홀더 해석 등). 그다음 BeanPostProcessor를 먼저 등록하고, 나머지 싱글턴 빈을 의존성 순서대로 생성·주입·초기화합니다. 모든 준비가 끝나면 `ContextRefreshedEvent`를 발행합니다. 의존성이 없거나 순환이 있으면 이 단계에서 시작이 실패합니다.

::lab(w:boot)

## 꼬리질문과 해설

### 모든 객체를 빈으로 등록해야 할까?

아닙니다. 요청에서 임시로 만드는 값 객체나 단순 계산 객체는 직접 만들 수 있습니다. 앱의 구성요소로 공유하거나 수명·의존성을 관리할 대상부터 컨테이너에 맡깁니다.
