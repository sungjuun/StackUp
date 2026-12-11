---
slug: "java-polymorphism-casting"
title: "부모 타입 변수로 자식 메서드가 실행되는 이유는?"
category: "Java"
summary: "부모 타입 변수는 자식 객체를 담을 수 있고, 호출되는 메서드는 실제 객체의 오버라이딩된 메서드입니다. 업캐스팅·다운캐스팅·instanceof의 동작을 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["다형성과 캐스팅", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["Polymorphism (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html"]]
section: ["java", "객체 지향 기본", 40]
exercise:
  title: 다운캐스팅 실습
  input: animal이 가리키는 객체
  labels:
  - instanceof Dog
  - (Dog) 캐스팅 결과
  scenarios:
  - option: Dog
    stages:
    - action: animal instanceof Dog 확인
      why: 실제 객체가 Dog입니다.
      values:
      - 'true'
      - '-'
    - action: (Dog) animal 후 fetch()
      why: 캐스팅이 성공합니다.
      values:
      - 'true'
      - 성공
  - option: Cat
    stages:
    - action: animal instanceof Dog 확인
      why: 실제 객체가 Cat입니다.
      values:
      - 'false'
      - '-'
    - action: 확인 없이 (Dog) animal
      why: Cat은 Dog로 바꿀 수 없습니다.
      values:
      - 'false'
      - ClassCastException
review:
  title: 부모 타입 변수로 호출
  requestLabel: 호출 코드
  resultLabel: 결과
  examples:
  - condition: 오버라이딩된 메서드
    input: 'Animal a = new Dog();

      a.sound();   // Dog가 sound() 재정의'
    output: 멍멍
    explanation: 오버라이딩된 메서드는 실제 인스턴스 기준으로 실행됩니다.
  - condition: 자식에만 있는 메서드
    input: 'Animal a = new Dog();

      a.fetch();'
    output: 컴파일 오류
    explanation: 변수 타입 Animal에 fetch가 없어 찾지 못합니다.
  - condition: 같은 이름의 필드
    input: '// Animal.name = "동물", Dog.name = "강아지"

      Animal a = new Dog();

      a.name'
    output: 동물
    explanation: 필드는 오버라이딩되지 않고 변수 타입 기준으로 접근합니다.
widgets:
  assign:
    type: matrix
    title: 대입 가능 여부
    rows:
    - Animal a = new Dog()
    - Dog d = new Animal()
    - Dog d = (Dog) a  (a는 Dog)
    - Dog d = (Dog) a  (a는 Cat)
    cols:
    - 컴파일
    - 실행
    cells:
    - row: 0
      col: 0
      items:
      - 성공
      tone: ok
      note: 업캐스팅은 자동입니다.
    - row: 0
      col: 1
      items:
      - 성공
      tone: ok
      note: 항상 안전합니다.
    - row: 1
      col: 0
      items:
      - 오류
      tone: bad
      note: 부모 인스턴스에 자식 부분이 없습니다.
    - row: 1
      col: 1
      items:
      - '-'
      tone: info
      note: 실행되지 않습니다.
    - row: 2
      col: 0
      items:
      - 성공
      tone: ok
      note: 명시적 다운캐스팅.
    - row: 2
      col: 1
      items:
      - 성공
      tone: ok
      note: 실제 객체가 Dog입니다.
    - row: 3
      col: 0
      items:
      - 성공
      tone: warn
      note: 컴파일러는 실제 객체를 모릅니다.
    - row: 3
      col: 1
      items:
      - ClassCastException
      tone: bad
      note: Cat은 Dog가 아닙니다.
  downcast:
    type: sequence
    title: 다운캐스팅
    actors:
    - Animal 변수
    - 실제 객체
    - Dog 변수
    variants:
    - label: 실제 Dog
      steps:
      - from: 0
        to: 1
        label: animal → Dog 인스턴스
        note: 업캐스팅된 상태입니다.
      - from: 0
        to: 2
        label: (Dog) animal
        tone: ok
        note: 실제 객체에 Dog 부분이 있습니다.
      - from: 2
        to: 1
        label: fetch() 호출
        tone: ok
        note: 자식 고유 기능을 씁니다.
    - label: 실제 Cat
      steps:
      - from: 0
        to: 1
        label: animal → Cat 인스턴스
        note: Cat이 담겨 있습니다.
      - from: 0
        to: 2
        label: (Dog) animal
        tone: bad
        note: 실행 중 ClassCastException이 납니다.
  instanceofw:
    type: choice
    title: 타입 확인
    options:
    - label: 확인 없이 캐스팅
      tone: bad
      code: 'Dog dog = (Dog) animal;   // animal이 Cat이면 예외

        dog.fetch();'
      note: 실제 타입이 다르면 실행 중 실패합니다.
    - label: instanceof 후 캐스팅
      tone: ok
      code: "if (animal instanceof Dog) {\n  Dog dog = (Dog) animal;\n  dog.fetch();\n}"
      note: 실제 객체가 Dog일 때만 캐스팅합니다.
    - label: 패턴 매칭 (Java 16+)
      tone: ok
      code: "if (animal instanceof Dog dog) {\n  dog.fetch();\n}"
      note: 확인과 캐스팅을 한 번에 합니다.
  dispatch:
    type: sequence
    title: animals 배열 순회
    actors:
    - 반복문
    - Dog 객체
    - Cat 객체
    - Cow 객체
    variants:
    - label: animal.sound()
      steps:
      - from: 0
        to: 1
        label: sound() → 멍멍
        tone: ok
        note: Dog가 오버라이딩한 메서드입니다.
      - from: 0
        to: 2
        label: sound() → 냐옹
        tone: ok
        note: Cat의 메서드입니다.
      - from: 0
        to: 3
        label: sound() → 음매
        tone: ok
        note: 새 동물을 추가해도 반복문은 그대로입니다.
pitfalls:
- title: 실행 중 ClassCastException
  symptom: 특정 데이터에서만 캐스팅 예외가 납니다.
  cause: 실제 객체 타입을 확인하지 않고 다운캐스팅했습니다.
  fix: instanceof 패턴 매칭으로 확인하거나 캐스팅이 필요 없게 설계합니다.
- title: instanceof 분기가 계속 늘어남
  symptom: 새 타입마다 if-else를 추가합니다.
  cause: 타입별 동작을 호출하는 쪽에서 분기합니다.
  fix: 부모에 메서드를 두고 자식에서 오버라이딩합니다.
- title: 부모 변수로 자식 메서드 호출 불가
  symptom: cannot find symbol 컴파일 오류가 납니다.
  cause: 변수 타입에 해당 메서드가 없습니다.
  fix: 부모에 추상 메서드로 선언하거나 필요한 곳에서만 다운캐스팅합니다.
quiz:
- q: Animal a = new Dog(); a.sound(); 에서 Dog가 sound를 오버라이딩했다면?
  options:
  - Animal.sound()
  - 컴파일 오류
  - Dog.sound()
  - 둘 다 실행
  answer: 2
  why: 오버라이딩된 메서드가 우선합니다.
- q: 항상 안전해 생략 가능한 캐스팅은?
  options:
  - 업캐스팅
  - 다운캐스팅
  - 둘 다
  - 둘 다 아님
  answer: 0
  why: 자식 인스턴스에는 항상 부모 부분이 있습니다.
- q: ClassCastException이 나는 경우는?
  options:
  - Cat을 담은 Animal을 Dog로
  - Dog를 Animal로
  - Dog를 Dog로
  - null을 Dog로
  answer: 0
  why: 실제 객체가 대상 타입이 아닙니다.
checks:
- '업캐스팅: 부모 타입에 자식 인스턴스 대입, 자동·안전'
- '호출 범위: 변수 타입에 있는 메서드만 호출 가능'
- '다운캐스팅: 명시 필요, 실제 타입이 다르면 ClassCastException'
- 'instanceof: 실제 객체 타입 확인, 패턴 매칭으로 캐스팅까지'
- '오버라이딩 우선: 실제 인스턴스의 재정의 메서드 실행, 필드는 변수 타입 기준'
---

> **짧은 답변 가이드**  
> 부모 타입 변수에 자식 인스턴스를 담는 업캐스팅은 항상 안전해 자동으로 일어나며, 그 변수로는 부모 타입에 있는 메서드만 호출할 수 있습니다. 호출된 메서드가 자식에서 오버라이딩됐다면 실제 객체의 메서드가 실행되고, 자식 고유 기능이 필요하면 instanceof로 확인한 뒤 다운캐스팅합니다.

## 부모는 자식을 담을 수 있다

`Animal animal = new Dog();`처럼 부모 타입 변수에 자식 인스턴스를 담을 수 있습니다. 자식 인스턴스 안에 부모 부분이 함께 있기 때문입니다. 반대로 `Dog dog = new Animal();`은 Animal 인스턴스에 Dog 부분이 없으므로 컴파일 오류입니다. 이렇게 하나의 변수 타입으로 여러 자식 객체를 다룰 수 있는 성질이 다형성의 출발점입니다.

::lab(w:assign)

## 다운캐스팅과 ClassCastException

`Animal animal = new Dog();`의 animal로는 Animal에 정의된 메서드만 호출할 수 있어 Dog의 `fetch()`는 컴파일 오류입니다. 변수 타입부터 메서드를 찾는데 Animal에는 fetch가 없기 때문입니다. `((Dog) animal).fetch()`처럼 자식 타입으로 바꾸는 다운캐스팅을 하면 호출할 수 있습니다. 하지만 실제 객체가 Cat이라면 실행 중에 `ClassCastException`이 납니다. 업캐스팅은 생략할 수 있지만 다운캐스팅은 위험하므로 명시해야 합니다.

::lab(w:downcast)

실제 객체 타입에 따라 Dog로 다운캐스팅할 때의 결과를 비교해 보세요.

::lab(case)

## instanceof로 안전하게 확인

`animal instanceof Dog`는 animal이 가리키는 실제 객체가 Dog이거나 Dog의 자식이면 true입니다. 다운캐스팅 전에 확인하면 예외를 피할 수 있습니다. Java 16부터는 `if (animal instanceof Dog dog) { dog.fetch(); }`처럼 확인과 캐스팅을 한 번에 하는 패턴 매칭을 씁니다. 다만 instanceof 분기가 많아진다면 오버라이딩으로 풀 수 있는지 먼저 생각해야 합니다.

::lab(w:instanceofw)

## 메서드 오버라이딩이 우선한다

`Animal animal = new Dog(); animal.sound();`에서 변수 타입은 Animal이지만 Dog가 sound를 오버라이딩했다면 "멍멍"이 출력됩니다. 오버라이딩된 메서드는 변수 타입이 아니라 실제 인스턴스를 기준으로 항상 우선 실행되기 때문입니다. 그래서 `Animal[] animals = {new Dog(), new Cat()}`를 돌며 `sound()`만 호출해도 각자의 소리가 나며, 새 동물을 추가해도 호출 코드는 바뀌지 않습니다. 필드는 오버라이딩되지 않고 변수 타입 기준으로 접근됩니다.

::lab(w:dispatch)

부모 타입 변수로 메서드와 필드를 호출했을 때 무엇이 실행되는지 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 다형성이 왜 유용할까?

호출하는 코드는 부모 타입에만 의존하므로 새 자식 클래스를 추가해도 그 코드를 고치지 않아도 됩니다. 반복문, 메서드 매개변수, 컬렉션에서 여러 타입을 한 방식으로 다룰 수 있습니다.

### static 메서드도 실제 객체 기준으로 호출될까?

static 메서드는 인스턴스와 무관하게 변수 타입(클래스) 기준으로 결정됩니다. 그래서 자식에 같은 static 메서드가 있어도 부모 타입 변수로 부르면 부모 것이 실행됩니다.
