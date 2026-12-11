---
slug: "java-abstract-interface"
title: "추상 클래스와 인터페이스는 언제 무엇을 쓸까?"
category: "Java"
summary: "추상 클래스는 공통 상태와 일부 구현을 물려주고, 인터페이스는 구현해야 할 기능 목록만 정합니다. 두 도구의 제약과 다중 구현, 선택 기준을 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["추상 클래스와 인터페이스", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["Abstract Methods and Classes (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/IandI/abstract.html"], ["Interfaces (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html"]]
section: ["java", "객체 지향 기본", 50]
exercise:
  title: 추상 메서드 구현 실습
  input: Dog 클래스 정의
  labels:
  - 컴파일
  - animal.sound() 결과
  scenarios:
  - option: sound() 구현
    stages:
    - action: class Dog extends Animal { void sound() {...} }
      why: 추상 메서드를 모두 구현했습니다.
      values:
      - 성공
      - '-'
    - action: Animal a = new Dog(); a.sound()
      why: Dog의 구현이 실행됩니다.
      values:
      - 성공
      - 멍멍
  - option: sound() 미구현
    stages:
    - action: class Dog extends Animal { }
      why: 추상 메서드가 남아 있습니다.
      values:
      - 컴파일 오류
      - '-'
    - action: Dog를 abstract로 선언하면
      why: Dog도 인스턴스를 만들 수 없게 됩니다.
      values:
      - 성공
      - new Dog() 불가
review:
  title: 클래스 선언 컴파일
  requestLabel: 선언
  resultLabel: 결과
  examples:
  - condition: 클래스 두 개 상속
    input: class Bird extends Animal, Machine { }
    output: 컴파일 오류
    explanation: 자바 클래스는 하나만 상속할 수 있습니다.
  - condition: 상속 하나 + 인터페이스 둘
    input: class Bird extends Animal implements Fly, Swim { ... }
    output: 성공 (모든 추상 메서드 구현 시)
    explanation: 인터페이스는 여러 개 구현할 수 있습니다.
widgets:
  abstractw:
    type: choice
    title: 추상 클래스 정의와 사용
    options:
    - label: 추상 클래스 선언
      tone: info
      code: "abstract class Animal {\n  protected String name;          // 공통 상태\n  void move() { ... }             // 공통 구현\n  abstract void sound();          // 자식이 반드시 구현\n}"
      note: 상태·구현·강제할 메서드를 함께 가질 수 있습니다.
    - label: 인스턴스 생성
      tone: bad
      code: new Animal();   // Animal is abstract; cannot be instantiated
      note: 추상 클래스는 직접 만들 수 없습니다.
    - label: 구현 누락
      tone: bad
      code: class Dog extends Animal { }   // sound() 미구현 → 컴파일 오류
      note: 추상 메서드 구현을 빠뜨리면 컴파일러가 알려 줍니다.
  interfacew:
    type: choice
    title: 인터페이스 구성
    options:
    - label: 추상 메서드와 상수
      tone: info
      code: "interface Payment {\n  int MAX_AMOUNT = 1_000_000;   // public static final\n  void pay(int amount);         // public abstract\n}"
      note: 인스턴스 필드는 가질 수 없습니다.
    - label: 구현
      tone: ok
      code: "class CardPayment implements Payment {\n  public void pay(int amount) { ... }\n}"
      note: 구현 메서드는 public이어야 합니다.
    - label: default 메서드
      tone: ok
      code: "interface Payment {\n  void pay(int amount);\n  default void refund(int amount) { throw new UnsupportedOperationException(); }\n}"
      note: 기존 구현을 깨지 않고 메서드를 추가합니다.
  multi:
    type: sequence
    title: class Bird extends Animal implements Fly, Swim
    actors:
    - Bird
    - Animal
    - Fly
    - Swim
    variants:
    - label: 상속 + 다중 구현
      steps:
      - from: 0
        to: 1
        label: extends Animal
        note: 클래스 상속은 하나만 가능합니다.
      - from: 0
        to: 2
        label: implements Fly
        tone: ok
        note: fly()를 구현합니다.
      - from: 0
        to: 3
        label: implements Swim
        tone: ok
        note: swim()을 구현합니다.
      - from: 0
        to: 0
        label: Animal·Fly·Swim 타입으로 모두 사용 가능
        tone: ok
        note: 역할별로 다형성을 씁니다.
  choose:
    type: matrix
    title: 추상 클래스 vs 인터페이스
    rows:
    - 추상 클래스
    - 인터페이스
    cols:
    - 인스턴스 필드
    - 생성자
    - 다중 상속·구현
    - 맞는 경우
    cells:
    - row: 0
      col: 0
      items:
      - 가능
      tone: ok
      note: 공통 상태를 가집니다.
    - row: 0
      col: 1
      items:
      - 가능
      tone: ok
      note: 자식이 super()로 호출합니다.
    - row: 0
      col: 2
      items:
      - 하나만 상속
      tone: warn
      note: 단일 상속.
    - row: 0
      col: 3
      items:
      - is-a + 공통 구현
      tone: info
      note: 템플릿 메서드 등.
    - row: 1
      col: 0
      items:
      - 상수만
      tone: info
      note: public static final.
    - row: 1
      col: 1
      items:
      - 없음
      tone: info
      note: 인스턴스를 만들지 않습니다.
    - row: 1
      col: 2
      items:
      - 여러 개 구현
      tone: ok
      note: 역할 조합.
    - row: 1
      col: 3
      items:
      - 기능 계약, 역할 조합
      tone: info
      note: 외부 공개 타입.
pitfalls:
- title: 인터페이스 구현 메서드 접근 오류
  symptom: attempting to assign weaker access privileges 오류가 납니다.
  cause: public인 인터페이스 메서드를 default 접근으로 구현했습니다.
  fix: 구현 메서드에 public을 붙입니다.
- title: 인터페이스에 메서드 추가 후 모든 구현 클래스 오류
  symptom: 메서드 하나 추가로 여러 모듈 빌드가 깨집니다.
  cause: 새 추상 메서드를 모든 구현 클래스가 구현해야 합니다.
  fix: default 메서드로 기본 구현을 제공하고 점진적으로 옮깁니다.
- title: 추상 클래스가 비대해짐
  symptom: 자식마다 필요 없는 메서드까지 물려받습니다.
  cause: 서로 다른 역할을 한 추상 클래스에 몰아넣었습니다.
  fix: 역할별 인터페이스로 나누고 필요한 것만 구현합니다.
quiz:
- q: 추상 클래스에 대해 틀린 것은?
  options:
  - 필드를 가질 수 있다
  - new로 생성할 수 있다
  - 생성자를 가질 수 있다
  - 일반 메서드를 가질 수 있다
  answer: 1
  why: 추상 클래스는 직접 인스턴스를 만들 수 없습니다.
- q: 인터페이스 필드의 기본 제어자는?
  options:
  - private
  - protected
  - public static final
  - default
  answer: 2
  why: 인터페이스는 상수만 가집니다.
- q: 다중 구현이 다이아몬드 문제를 피하는 이유는?
  options:
  - 메서드가 없어서
  - JVM이 무작위 선택해서
  - 추상 메서드는 구현 클래스가 하나로 정의해서
  - 컴파일러가 막아서
  answer: 2
  why: 구현은 클래스에 하나만 존재합니다.
checks:
- '추상 클래스: 인스턴스 생성 불가, 추상 메서드로 구현 강제, 필드·일반 메서드 가능'
- '추상 메서드: 몸체 없음, 자식이 구현하지 않으면 컴파일 오류'
- '인터페이스: public abstract 메서드 + 상수, implements로 구현'
- '다중 구현: 클래스는 단일 상속, 인터페이스는 여러 개 구현'
- '선택: 공통 상태·구현은 추상 클래스, 기능 계약·역할 조합은 인터페이스'
---

> **짧은 답변 가이드**  
> 추상 클래스는 인스턴스를 만들 수 없고 추상 메서드로 자식이 반드시 구현할 부분을 강제하면서, 필드와 일반 메서드로 공통 상태와 구현도 제공합니다. 인터페이스는 인스턴스 필드 없이 public 추상 메서드로 기능 계약만 정하며, 한 클래스가 여러 인터페이스를 구현할 수 있어 서로 다른 역할을 조합할 때 씁니다.

## 추상 클래스 — 직접 만들 수 없는 부모

Animal은 개념일 뿐 실제로는 Dog, Cat만 존재한다면 `abstract class Animal`로 선언해 `new Animal()`을 막습니다. 자식마다 구현이 다른 `sound()`는 몸체 없는 `abstract void sound();`로 선언하면, 자식이 구현하지 않으면 컴파일 오류가 납니다. 부모의 sound를 오버라이딩하지 않는 실수를 컴파일러가 잡아 주는 셈입니다. 추상 클래스는 필드, 생성자, 일반 메서드를 가질 수 있어 공통 상태와 구현을 함께 물려줍니다.

::lab(w:abstractw)

자식 클래스가 추상 메서드를 구현했는지에 따라 컴파일과 실행 결과를 비교해 보세요.

::lab(case)

## 인터페이스 — 기능 계약

모든 메서드가 추상 메서드이고 공통 상태가 없다면 인터페이스가 맞습니다. 인터페이스의 메서드는 public abstract가 기본이고 필드는 public static final 상수만 가질 수 있습니다. 클래스는 `implements`로 인터페이스를 구현하며 모든 추상 메서드를 구현해야 합니다. Java 8부터는 `default` 메서드로 기본 구현을 추가할 수 있어 기존 구현 클래스를 깨지 않고 기능을 늘릴 수 있습니다.

::lab(w:interfacew)

## 다중 구현

클래스는 하나만 상속할 수 있지만 인터페이스는 여러 개 구현할 수 있습니다. 두 부모가 같은 메서드를 다르게 구현하면 어느 것을 쓸지 모호한 다이아몬드 문제가 생기는데, 인터페이스의 추상 메서드는 구현이 없고 구현 클래스가 직접 하나를 정의하므로 문제가 없습니다. 그래서 `class Bird extends Animal implements Fly, Swim`처럼 기본 정체성은 상속으로, 부가 역할은 인터페이스로 붙입니다.

::lab(w:multi)

상속과 구현을 조합한 클래스 선언이 컴파일되는지 확인해 보세요.

::lab(review)

## 무엇을 선택할까

자식들이 공통 필드와 상당 부분의 구현을 공유하고 "is-a" 관계가 분명하면 추상 클래스, 서로 관련 없는 클래스들이 같은 기능을 제공해야 하거나 여러 역할을 조합해야 하면 인터페이스를 씁니다. 실무에서는 외부에 공개하는 타입을 인터페이스로 정하고, 구현 사이 중복이 많으면 그 아래에 추상 클래스를 두는 구성이 흔합니다. Spring의 `Repository`, `Comparable`, `Runnable`은 모두 인터페이스입니다.

::lab(w:choose)

## 꼬리질문과 해설

### default 메서드가 있으면 인터페이스와 추상 클래스의 차이가 없어질까?

default 메서드도 인스턴스 필드를 쓸 수 없어 상태를 가진 공통 구현은 여전히 추상 클래스가 필요합니다. default 메서드는 주로 하위 호환을 위해 기능을 추가하는 용도입니다.

### 두 인터페이스에 같은 default 메서드가 있으면?

구현 클래스가 어느 것을 쓸지 정해야 하므로 컴파일 오류가 나고, 클래스에서 오버라이딩한 뒤 필요하면 A.super.method()로 하나를 선택합니다.
