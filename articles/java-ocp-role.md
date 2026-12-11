---
slug: "java-ocp-role"
title: "새 기능을 추가할 때 기존 코드를 고치지 않으려면?"
category: "Java"
summary: "클라이언트가 구체 클래스 대신 역할(인터페이스)에 의존하면 구현을 바꾸거나 늘려도 클라이언트 코드는 그대로입니다. 다형성으로 OCP를 지키는 구조를 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["역할과 구현, OCP", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["The Open-Closed Principle (Robert C. Martin)", "https://blog.cleancoder.com/uncle-bob/2014/05/12/TheOpenClosedPrinciple.html"]]
section: ["java", "객체 지향 기본", 60]
exercise:
  title: 새 차종 추가 실습
  input: Driver 구조
  labels:
  - Driver 수정
  - 추가한 클래스
  scenarios:
  - option: 구체 클래스 의존
    stages:
    - action: NewCar 클래스 작성
      why: 새 구현이 필요합니다.
      values:
      - 없음
      - NewCar
    - action: Driver에 NewCar 연결
      why: 필드와 분기를 추가해야 합니다.
      values:
      - 필드·분기 추가
      - NewCar
  - option: Car 역할 의존
    stages:
    - action: NewCar implements Car 작성
      why: 역할을 구현한 새 클래스입니다.
      values:
      - 없음
      - NewCar
    - action: main에서 setCar(new NewCar())
      why: 구현 선택만 바꿉니다.
      values:
      - 없음
      - NewCar
review:
  title: 결제 수단 추가
  requestLabel: 구조
  resultLabel: 바뀌는 코드
  examples:
  - condition: OrderService가 CardPayment 직접 생성
    input: "class OrderService {\n  private CardPayment card = new CardPayment();\n}\n요구: 카카오페이 추가"
    output: OrderService 수정 + 분기 추가
    explanation: 클라이언트가 구현을 직접 알고 생성까지 해서 변경이 번집니다.
  - condition: OrderService가 PaymentMethod 주입
    input: "class OrderService {\n  private final PaymentMethod payment;\n  OrderService(PaymentMethod p) { this.payment = p; }\n}\n요구: 카카오페이 추가"
    output: KakaoPayment 클래스 추가 + 설정 한 줄
    explanation: OrderService는 그대로이고 어떤 구현을 넣을지만 바깥에서 바꿉니다.
widgets:
  before:
    type: choice
    title: 구체 클래스 의존
    options:
    - label: K3만 지원
      tone: warn
      code: "class Driver {\n  private K3Car k3;\n  void drive() { k3.startEngine(); k3.press(); }\n}"
      note: Driver가 K3Car를 직접 압니다.
    - label: 차종 추가
      tone: bad
      code: "class Driver {\n  private K3Car k3;  private ModelYCar modelY;\n  void drive() {\n    if (k3 != null) k3.press();\n    else if (modelY != null) modelY.press();\n  }\n}"
      note: 차종이 늘 때마다 Driver를 수정합니다.
  after:
    type: sequence
    title: Driver가 역할에 의존
    actors:
    - Driver
    - Car (인터페이스)
    - K3Car
    - ModelYCar
    variants:
    - label: K3 주입
      steps:
      - from: 0
        to: 1
        label: car.press()
        note: Driver는 Car 역할만 압니다.
      - from: 1
        to: 2
        label: K3Car.press() 실행
        tone: ok
        note: 실제 객체의 구현이 실행됩니다.
    - label: 모델Y 주입
      steps:
      - from: 0
        to: 1
        label: car.press()
        note: Driver 코드는 같습니다.
      - from: 1
        to: 3
        label: ModelYCar.press() 실행
        tone: ok
        note: 구현만 바뀌었습니다.
  ocp:
    type: matrix
    title: 새 차종 추가 시 변경
    rows:
    - 구체 클래스 의존
    - 역할 의존
    cols:
    - 새 클래스
    - Driver
    - 구현 선택 코드
    cells:
    - row: 0
      col: 0
      items:
      - 추가
      tone: info
      note: NewCar 작성.
    - row: 0
      col: 1
      items:
      - 수정
      tone: bad
      note: 필드와 분기 추가.
    - row: 0
      col: 2
      items:
      - 수정
      tone: warn
      note: 생성 코드 변경.
    - row: 1
      col: 0
      items:
      - 추가
      tone: ok
      note: NewCar implements Car.
    - row: 1
      col: 1
      items:
      - 변경 없음
      tone: ok
      note: Car 역할만 사용합니다.
    - row: 1
      col: 2
      items:
      - 한 곳만 수정
      tone: info
      note: main·설정 클래스에서 주입.
  strategy:
    type: choice
    title: 역할 분리가 쓰이는 곳
    options:
    - label: 할인 정책
      tone: ok
      facts:
      - - 역할
        - DiscountPolicy
      - - 구현
        - FixDiscount, RateDiscount
      note: 정책 변경이 주문 서비스에 번지지 않습니다.
    - label: 결제 수단
      tone: ok
      facts:
      - - 역할
        - PaymentMethod
      - - 구현
        - Card, Kakao, Toss
      note: 새 결제 수단은 클래스 추가로 끝납니다.
    - label: 구현 하나뿐인 유틸
      tone: warn
      facts:
      - - 역할
        - 불필요
      - - 판단
        - 필요해질 때 추출
      note: 추상화도 비용이므로 변화가 예상될 때 도입합니다.
pitfalls:
- title: 기능 추가마다 if-else가 늘어남
  symptom: 결제 수단이 늘 때마다 서비스 메서드에 분기가 추가됩니다.
  cause: 클라이언트가 구현 종류를 직접 판단합니다.
  fix: 역할 인터페이스를 두고 구현별 클래스로 나눕니다.
- title: 인터페이스를 썼는데도 클라이언트 수정
  symptom: 구현을 바꿀 때 서비스의 new 코드를 고칩니다.
  cause: 클라이언트 안에서 구현 객체를 직접 생성합니다.
  fix: 생성자로 주입받고 생성·연결은 설정 클래스나 Spring에 맡깁니다.
- title: 모든 클래스에 인터페이스
  symptom: 구현이 하나뿐인 인터페이스가 넘쳐 코드 탐색이 어렵습니다.
  cause: 변화 가능성과 무관하게 추상화했습니다.
  fix: 여러 구현이 예상되는 경계에만 역할을 분리합니다.
quiz:
- q: OCP의 의미는?
  options:
  - 코드를 공개한다
  - 확장에는 열리고 변경에는 닫힌다
  - 클래스를 final로 한다
  - 상속을 금지한다
  answer: 1
  why: 기존 코드를 고치지 않고 기능을 추가합니다.
- q: Driver가 Car 인터페이스에 의존할 때 새 차종 추가에 필요한 것은?
  options:
  - Driver 수정
  - Car 인터페이스 삭제
  - 모든 차종 수정
  - Car 구현 클래스 추가와 주입 설정
  answer: 3
  why: Driver 코드는 바뀌지 않습니다.
- q: 구현 객체 생성과 연결을 바깥에서 해 주는 것은?
  options:
  - 오버로딩
  - 캡슐화
  - 의존관계 주입
  - 다운캐스팅
  answer: 2
  why: 클라이언트는 받은 역할만 사용합니다.
checks:
- '역할과 구현: 인터페이스로 역할, 구현 클래스로 구현 분리'
- '클라이언트: 구체 클래스가 아닌 역할에 의존'
- '다형성: 역할로 호출하면 실제 구현이 실행'
- 'OCP: 새 기능은 클래스 추가로, 클라이언트 코드는 변경 없음'
- '구현 선택: 생성·연결을 main·설정·Spring(DI) 한 곳에 모음'
---

> **짧은 답변 가이드**  
> 역할은 인터페이스로, 구현은 그 인터페이스를 구현한 클래스로 나누고, 클라이언트는 역할에만 의존하게 합니다. 그러면 새 구현을 추가하는 것은 클래스를 하나 더 만드는 일(확장에 열림)이 되고, 클라이언트 코드는 바꾸지 않아도 되어(변경에 닫힘) OCP를 지킬 수 있으며, 어떤 구현을 쓸지는 바깥에서 정해 넣어 줍니다.

## 구체 클래스에 의존할 때

운전자 클래스가 `K3Car k3 = new K3Car();`를 직접 가지고 `k3.startEngine()`을 호출한다고 합시다. 사용자가 모델Y로 바꾸면 Driver에 ModelY 필드와 분기가 추가되고, 차종이 늘 때마다 Driver를 고쳐야 합니다. 클라이언트가 구체 구현을 직접 알고 있으면 구현의 변화가 클라이언트의 변경으로 번집니다.

::lab(w:before)

## 역할과 구현을 분리

운전자에게 필요한 것은 특정 차가 아니라 "자동차"라는 역할입니다. `interface Car { void startEngine(); void press(); }`를 정의하고 K3Car와 ModelYCar가 이를 구현합니다. Driver는 `Car car` 필드 하나만 가지고 `car.press()`를 호출합니다. 다형성 덕분에 실제로 담긴 객체의 구현이 실행되므로, Driver는 어떤 차인지 몰라도 운전할 수 있습니다.

::lab(w:after)

새 차종을 추가할 때 구체 클래스 의존 구조와 역할 의존 구조에서 고쳐야 할 코드를 비교해 보세요.

::lab(case)

## OCP — 확장에 열리고 변경에 닫힘

개방-폐쇄 원칙(OCP)은 새로운 기능을 추가할 때 기존 코드를 수정하지 않고 확장할 수 있어야 한다는 원칙입니다. 역할에 의존하는 구조에서 새 차종 `NewCar implements Car`를 추가하는 것은 새 클래스를 만드는 확장이고, Driver는 바뀌지 않습니다. 다만 어딘가에서는 `driver.setCar(new NewCar())`처럼 어떤 구현을 쓸지 정하는 코드가 바뀌어야 하는데, 이 결정을 main이나 설정 클래스 한 곳에 모아 두는 것이 핵심입니다.

::lab(w:ocp)

결제 수단을 하나 더 추가하는 요구에 대해 구조별로 바뀌는 코드를 확인해 보세요.

::lab(review)

## 전략 패턴과 Spring으로 이어지기

실행 중에 알고리즘을 바꿔 끼우는 이 구조를 전략 패턴이라고 부릅니다. 할인 정책, 결제 수단, 알림 채널처럼 같은 역할에 여러 구현이 있는 곳에 적합합니다. 객체를 생성하고 연결하는 책임을 바깥에 두는 것이 의존관계 주입(DI)이며, Spring 컨테이너가 이 역할을 맡아 `@Component` 구현을 생성자로 넣어 줍니다. 구현이 하나뿐이고 바뀔 가능성이 낮다면 인터페이스를 미리 만들지 않는 것도 실용적인 선택입니다.

::lab(w:strategy)

## 꼬리질문과 해설

### OCP를 지켜도 어딘가는 코드가 바뀌는데 의미가 있을까?

바뀌는 곳을 객체를 생성하고 연결하는 한 곳으로 모으는 것이 핵심입니다. 비즈니스 로직이 있는 클라이언트는 그대로 두므로 변경 범위와 테스트 범위가 작아집니다.

### 역할이 바뀌면 어떻게 될까?

인터페이스 자체가 바뀌면 모든 구현과 클라이언트가 영향을 받습니다. 그래서 역할은 처음에 신중하게, 클라이언트가 정말 필요로 하는 기능 중심으로 작게 설계합니다.
