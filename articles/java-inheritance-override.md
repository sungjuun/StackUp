---
slug: "java-inheritance-override"
title: "자식 객체를 만들면 부모는 어디에 생길까?"
category: "Java"
summary: "상속하면 자식 인스턴스 안에 부모 부분이 함께 만들어집니다. 메서드 탐색 순서, 오버라이딩 규칙, super와 super()의 동작을 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["상속과 오버라이딩", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["Inheritance (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html"]]
section: ["java", "객체 지향 기본", 30]
exercise:
  title: 메서드 탐색 실습
  input: ElectricCar 정의
  labels:
  - 탐색한 클래스
  - 실행된 메서드
  scenarios:
  - option: move() 재정의 없음
    stages:
    - action: car.move() 호출
      why: ElectricCar에서 먼저 찾습니다.
      values:
      - ElectricCar
      - '-'
    - action: 부모로 탐색
      why: 자식에 없어 Car로 올라갑니다.
      values:
      - Car
      - Car.move()
  - option: move() 오버라이딩
    stages:
    - action: car.move() 호출
      why: ElectricCar에서 찾았습니다.
      values:
      - ElectricCar
      - ElectricCar.move()
    - action: super.move() 호출 추가
      why: 부모 기능을 명시적으로 사용합니다.
      values:
      - Car
      - Car.move()
review:
  title: 오버라이딩 인정 여부
  requestLabel: 자식 메서드 정의
  resultLabel: 컴파일 결과
  examples:
  - condition: 이름 오타
    input: '@Override

      void mvoe() { ... }'
    output: 컴파일 오류
    explanation: 부모에 같은 메서드가 없어 @Override가 오류를 알려 줍니다.
  - condition: 접근 범위 축소
    input: '// 부모: public void move()

      @Override

      void move() { ... }'
    output: 컴파일 오류
    explanation: public을 default로 좁힐 수 없습니다.
widgets:
  extend:
    type: choice
    title: 상속으로 중복 제거
    options:
    - label: 상속 전
      tone: bad
      code: 'class ElectricCar { void move() {...}  void charge() {...} }

        class GasCar      { void move() {...}  void fillUp() {...} }'
      note: move()가 두 클래스에 중복됩니다.
    - label: 상속 후
      tone: ok
      code: 'class Car { void move() {...} }

        class ElectricCar extends Car { void charge() {...} }

        class GasCar extends Car { void fillUp() {...} }'
      note: 공통 기능은 부모에, 고유 기능은 자식에 둡니다.
  lookup:
    type: sequence
    title: electricCar.move() 탐색
    actors:
    - 호출 코드
    - ElectricCar 부분
    - Car 부분
    variants:
    - label: 오버라이딩 없음
      steps:
      - from: 0
        to: 1
        label: move() 찾기
        note: 변수 타입 ElectricCar에서 먼저 찾습니다.
      - from: 1
        to: 2
        label: 없음 → 부모로
        tone: info
        note: Car에서 찾습니다.
      - from: 2
        to: 0
        label: Car.move() 실행
        tone: ok
        note: 부모 메서드를 실행합니다.
    - label: 오버라이딩 있음
      steps:
      - from: 0
        to: 1
        label: move() 찾기
        note: ElectricCar에서 찾습니다.
      - from: 1
        to: 0
        label: ElectricCar.move() 실행
        tone: ok
        note: 자식에 있으므로 부모로 가지 않습니다.
  rules:
    type: matrix
    title: 오버라이딩 가능 여부
    rows:
    - 같은 시그니처 + @Override
    - 매개변수 다름
    - public → private으로 축소
    - static 메서드
    cols:
    - 결과
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 오버라이딩
      tone: ok
      note: 자식 것이 우선합니다.
    - row: 0
      col: 1
      items:
      - 규칙 충족
      tone: info
      note: 컴파일러가 확인합니다.
    - row: 1
      col: 0
      items:
      - 오버로딩
      tone: warn
      note: '@Override면 컴파일 오류.'
    - row: 1
      col: 1
      items:
      - 시그니처 불일치
      tone: info
      note: 다른 메서드입니다.
    - row: 2
      col: 0
      items:
      - 컴파일 오류
      tone: bad
      note: 접근 범위를 좁힐 수 없습니다.
    - row: 2
      col: 1
      items:
      - 부모 타입 호출 보장
      tone: info
      note: 부모로 쓸 때 호출 가능해야 합니다.
    - row: 3
      col: 0
      items:
      - 숨김(hiding)
      tone: warn
      note: 오버라이딩이 아닙니다.
    - row: 3
      col: 1
      items:
      - 인스턴스와 무관
      tone: info
      note: 클래스에 속한 메서드입니다.
  superctor:
    type: sequence
    title: new ElectricCar() 초기화 순서
    actors:
    - 호출 코드
    - ElectricCar 생성자
    - Car 생성자
    variants:
    - label: super() 호출
      steps:
      - from: 0
        to: 1
        label: new ElectricCar()
        note: 자식 생성자가 호출됩니다.
      - from: 1
        to: 2
        label: 첫 줄 super("EV")
        tone: info
        note: 부모 생성자를 먼저 실행합니다.
      - from: 2
        to: 1
        label: Car 필드 초기화 완료
        tone: ok
        note: 부모 부분이 먼저 준비됩니다.
      - from: 1
        to: 0
        label: ElectricCar 필드 초기화 완료
        tone: ok
        note: 그다음 자식 부분입니다.
pitfalls:
- title: 오버라이딩했는데 부모 메서드가 실행됨
  symptom: 자식에 만든 메서드가 호출되지 않습니다.
  cause: 매개변수나 이름이 달라 오버로딩·새 메서드가 됐습니다.
  fix: '@Override를 붙여 컴파일러가 확인하게 합니다.'
- title: 자식 생성자 컴파일 오류
  symptom: 자식 클래스를 만들자 생성자 오류가 납니다.
  cause: 부모에 기본 생성자가 없는데 super()가 자동 삽입됐습니다.
  fix: 자식 생성자 첫 줄에서 super(인자)를 직접 호출합니다.
- title: 부모 private 필드 접근 오류
  symptom: 자식에서 부모 필드를 쓸 수 없습니다.
  cause: private 멤버는 상속돼도 직접 접근이 불가합니다.
  fix: protected로 바꾸거나 부모의 메서드를 통해 접근합니다.
quiz:
- q: 자식 객체 생성 시 힙에 생기는 인스턴스는?
  options:
  - 부모와 자식 각각 따로
  - 자식만
  - 부모 부분을 포함한 하나의 인스턴스
  - 부모만
  answer: 2
  why: 하나의 인스턴스 안에 부모·자식 부분이 함께 있습니다.
- q: 오버라이딩할 수 없는 메서드는?
  options:
  - public 메서드
  - protected 메서드
  - 추상 메서드
  - final 메서드
  answer: 3
  why: final은 재정의를 막습니다.
- q: 자식 생성자에서 super()의 위치는?
  options:
  - 첫 줄
  - 마지막 줄
  - 어디든
  - 호출 불가
  answer: 0
  why: 부모 부분을 먼저 초기화해야 합니다.
checks:
- '상속: extends로 부모 기능 물려받기, 단일 상속'
- '메모리: 자식 인스턴스 안에 부모 부분 포함'
- '메서드 탐색: 변수 타입부터 찾고 없으면 부모로'
- '오버라이딩: 같은 시그니처, @Override, 접근 범위 축소 불가, final·static·private 불가'
- 'super: 부모 멤버 호출 / super(): 생성자 첫 줄에서 부모 생성자 호출'
---

> **짧은 답변 가이드**  
> extends로 상속하면 자식 객체를 만들 때 부모 부분까지 하나의 인스턴스로 생성되고, 메서드를 호출하면 자식 타입에서 먼저 찾고 없으면 부모로 올라갑니다. 자식이 같은 시그니처로 메서드를 다시 정의하면 오버라이딩되어 자식 것이 우선 실행되며, super는 부모 쪽 멤버를, super()는 부모 생성자를 가리킵니다.

## 상속 — 공통 기능 물려받기

전기차와 가솔린차가 모두 `move()`를 갖는다면 공통 부분을 `Car`에 두고 `class ElectricCar extends Car`로 상속받아 중복을 없앱니다. 자식은 부모의 필드와 메서드를 그대로 쓰면서 `charge()`처럼 자기만의 기능을 더합니다. 자바는 클래스 다중 상속을 지원하지 않아 부모를 하나만 가질 수 있습니다. 부모의 private 멤버는 자식에게 상속되어도 직접 접근할 수 없습니다.

::lab(w:extend)

## 메모리 구조와 메서드 탐색

`new ElectricCar()`를 하면 힙에 객체가 하나 생기지만 그 안에 Car 부분과 ElectricCar 부분이 함께 있습니다. 메서드를 호출하면 변수의 타입(ElectricCar)부터 찾고, 없으면 부모(Car)로 올라가 찾습니다. 끝까지 없으면 컴파일 오류입니다. 반대로 부모 타입은 자식을 알지 못하므로 부모에서 자식 쪽으로 내려가며 찾지는 않습니다.

::lab(w:lookup)

자식 객체에서 메서드를 호출할 때 어느 클래스의 메서드가 실행되는지 따라가 보세요.

::lab(case)

## 오버라이딩 규칙

부모의 `move()`가 "차를 이동합니다"를 출력할 때 전기차는 "전기차를 빠르게 이동합니다"로 바꾸고 싶다면 같은 이름·매개변수·반환 타입으로 다시 정의합니다. `@Override`를 붙이면 컴파일러가 정말 부모 메서드를 재정의했는지 확인해 오타를 잡아 줍니다. 접근 제어자는 부모보다 좁힐 수 없고, static·private·final 메서드와 생성자는 오버라이딩할 수 없습니다. 매개변수가 다르면 오버라이딩이 아니라 오버로딩이 됩니다.

::lab(w:rules)

자식 클래스의 메서드 정의가 오버라이딩으로 인정되는지 확인해 보세요.

::lab(review)

## super와 super()

자식에서 오버라이딩한 뒤에도 부모의 원래 메서드를 쓰고 싶으면 `super.move()`로 호출합니다. 자식 생성자는 첫 줄에서 반드시 부모 생성자 `super(...)`를 호출해야 부모 부분이 먼저 초기화됩니다. 생략하면 컴파일러가 `super()`를 넣는데, 부모에 기본 생성자가 없으면 컴파일 오류가 나므로 맞는 인자로 직접 호출해야 합니다. 그래서 생성자는 부모 → 자식 순서로 초기화가 끝납니다.

::lab(w:superctor)

## 꼬리질문과 해설

### 상속은 언제 쓰면 안 될까?

단지 코드를 재사용하려고 "is-a" 관계가 아닌 클래스를 상속하면 부모 변경이 자식을 깨뜨립니다. 이런 경우 필드로 다른 객체를 가지는 조합(composition)이 더 안전합니다.

### 모든 클래스의 부모는?

extends를 쓰지 않은 클래스는 자동으로 java.lang.Object를 상속합니다. 그래서 모든 객체가 toString, equals, hashCode를 갖습니다.
