---
slug: "java-constructor-this"
title: "생성자는 왜 필요하고 this는 무엇을 가리킬까?"
category: "Java"
summary: "생성자는 객체가 만들어지는 순간 반드시 필요한 값을 채우도록 강제합니다. this로 필드와 매개변수를 구분하고 this()로 생성자 중복을 줄이는 법을 봅니다."
minutes: 10
date: "2026-12-10"
published: true
tags: ["생성자와 this", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["JLS 8.8 Constructor Declarations", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.8"]]
section: ["java", "객체 지향 기본", 10]
exercise:
  title: 회원 생성 실습
  input: 생성 방식
  labels:
  - name
  - age
  scenarios:
  - option: 필드 직접 대입
    stages:
    - action: new Member()
      why: 필드가 기본값으로 만들어집니다.
      values:
      - 'null'
      - '0'
    - action: m.age = 20 (name 대입 누락)
      why: 누락을 컴파일러가 알 수 없습니다.
      values:
      - 'null'
      - '20'
  - option: 생성자
    stages:
    - action: new Member("kim", 20)
      why: 생성과 동시에 초기화합니다.
      values:
      - kim
      - '20'
    - action: new Member(20) 시도
      why: 맞는 생성자가 없어 컴파일 오류입니다.
      values:
      - kim
      - '20'
review:
  title: new Member() 컴파일 여부
  requestLabel: 클래스 정의
  resultLabel: 컴파일 결과
  examples:
  - condition: 생성자 없음
    input: 'class Member { String name; }

      new Member();'
    output: 성공
    explanation: 컴파일러가 기본 생성자를 넣어 줍니다.
  - condition: 매개변수 있는 생성자만 정의
    input: 'class Member { Member(String name) {...} }

      new Member();'
    output: 컴파일 오류
    explanation: 생성자를 직접 정의하면 기본 생성자가 자동으로 생기지 않습니다.
widgets:
  why:
    type: choice
    title: 객체 생성 방식
    options:
    - label: 필드 직접 대입
      tone: bad
      code: 'Member m = new Member();

        m.age = 20;

        // m.name 대입을 빠뜨림 → name == null'
      note: 빠뜨려도 컴파일러가 잡지 못합니다.
    - label: 생성자 사용
      tone: ok
      code: 'Member m = new Member("kim", 20);

        new Member(20);   // 컴파일 오류: 맞는 생성자 없음'
      note: 필수 값 없이는 객체를 만들 수 없습니다.
  shadow:
    type: choice
    title: 필드와 매개변수 이름이 같을 때
    options:
    - label: this 없음
      tone: bad
      code: "Member(String name) {\n  name = name;   // 매개변수 = 매개변수\n}\n// 필드 name은 null"
      note: 가까운 매개변수가 우선이라 필드가 바뀌지 않습니다.
    - label: this 사용
      tone: ok
      code: "Member(String name) {\n  this.name = name;   // 필드 = 매개변수\n}"
      note: this가 생성 중인 인스턴스를 가리킵니다.
  defaultctor:
    type: matrix
    title: 기본 생성자 자동 생성
    rows:
    - 생성자 없음
    - Member(String) 정의
    - Member()와 Member(String) 정의
    cols:
    - 기본 생성자
    - new Member()
    cells:
    - row: 0
      col: 0
      items:
      - 컴파일러가 추가
      tone: ok
      note: 매개변수 없는 빈 생성자입니다.
    - row: 0
      col: 1
      items:
      - 가능
      tone: ok
      note: 필드는 기본값입니다.
    - row: 1
      col: 0
      items:
      - 추가 안 됨
      tone: warn
      note: 생성자가 하나라도 있으면 만들지 않습니다.
    - row: 1
      col: 1
      items:
      - 컴파일 오류
      tone: bad
      note: 맞는 생성자가 없습니다.
    - row: 2
      col: 0
      items:
      - 직접 정의
      tone: ok
      note: 오버로딩입니다.
    - row: 2
      col: 1
      items:
      - 가능
      tone: ok
      note: 직접 만든 생성자가 호출됩니다.
  chain:
    type: sequence
    title: this()로 생성자 위임
    actors:
    - 호출 코드
    - Member(String)
    - Member(String, int)
    variants:
    - label: 위임 호출
      steps:
      - from: 0
        to: 1
        label: new Member("kim")
        note: 짧은 생성자를 호출합니다.
      - from: 1
        to: 2
        label: this(name, 0)
        tone: info
        note: 첫 줄에서 다른 생성자에 위임합니다.
      - from: 2
        to: 2
        label: this.name, this.age 초기화
        tone: ok
        note: 초기화 코드는 여기 한 곳에 있습니다.
pitfalls:
- title: 생성자를 썼는데 필드가 null
  symptom: new Member("kim") 후 getName()이 null입니다.
  cause: this 없이 name = name;으로 매개변수에 자기 자신을 대입했습니다.
  fix: this.name = name;으로 필드를 지정합니다.
- title: 생성자 추가 후 다른 코드가 컴파일 안 됨
  symptom: 기존 new Member() 호출이 모두 오류가 납니다.
  cause: 매개변수 있는 생성자를 추가해 기본 생성자가 사라졌습니다.
  fix: 필요하면 기본 생성자를 직접 정의합니다.
- title: this() 위치 오류
  symptom: this() 호출이 첫 문장이어야 한다는 컴파일 오류가 납니다.
  cause: 다른 코드 다음에 this()를 호출했습니다.
  fix: this()를 생성자의 첫 줄로 옮깁니다.
quiz:
- q: 생성자의 특징이 아닌 것은?
  options:
  - 클래스 이름과 같다
  - 반환 타입이 없다
  - 여러 번 직접 호출해 재초기화한다
  - 객체 생성 시 호출된다
  answer: 2
  why: 생성자는 new로 객체를 만들 때 한 번 호출됩니다.
- q: 기본 생성자가 자동으로 추가되는 경우는?
  options:
  - 항상
  - 생성자를 하나도 정의하지 않았을 때
  - 필드가 없을 때
  - static 클래스일 때
  answer: 1
  why: 생성자를 하나라도 정의하면 추가되지 않습니다.
- q: this.name = name에서 this가 가리키는 것은?
  options:
  - 클래스
  - 매개변수
  - 부모 객체
  - 현재 인스턴스
  answer: 3
  why: 지금 생성·호출 중인 객체 자신입니다.
checks:
- '생성자: 클래스 이름과 같고 반환 타입 없음, new 시 한 번 호출'
- '필수 값 강제: 생성자 매개변수로 받아 누락을 컴파일 오류로'
- 'this: 현재 인스턴스, 같은 이름의 필드와 매개변수 구분'
- '기본 생성자: 생성자가 하나도 없을 때만 컴파일러가 추가'
- 'this(): 다른 생성자 호출로 중복 제거, 첫 줄에만'
---

> **짧은 답변 가이드**  
> 생성자는 new로 객체를 만들 때 한 번 호출되어 필드를 초기화하는 특별한 메서드로, 클래스 이름과 같고 반환 타입이 없습니다. 필수 값을 생성자 매개변수로 받으면 빠뜨린 채 객체를 만들 수 없게 되고, this는 지금 생성·호출 중인 객체 자신을 가리켜 같은 이름의 필드와 매개변수를 구분합니다.

## 생성자가 없을 때의 문제

`Member m = new Member(); m.name = "kim"; m.age = 20;`처럼 객체를 만든 뒤 필드를 하나씩 채우면, 한 줄을 빠뜨려도 컴파일러는 알려 주지 않고 이름이 null인 회원이 만들어집니다. 생성자 `Member(String name, int age)`를 정의하면 `new Member("kim", 20)`처럼 객체 생성과 초기화가 한 번에 일어나고, 필수 값을 빠뜨리면 컴파일 오류가 납니다. 생성자는 클래스 이름과 같고 반환 타입을 쓰지 않습니다.

::lab(w:why)

필드를 직접 채우는 방식과 생성자를 쓰는 방식으로 회원을 만들 때 이름을 빠뜨리면 어떻게 되는지 비교해 보세요.

::lab(case)

## this — 객체 자신

생성자나 메서드의 매개변수 이름이 필드 이름과 같으면, 이름은 가장 가까운 매개변수를 가리킵니다. 그래서 `name = name;`은 매개변수에 자기 자신을 대입할 뿐 필드는 그대로 null입니다. `this.name = name;`처럼 쓰면 this가 지금 만들어지는 인스턴스를 가리켜 필드에 대입됩니다. 이름이 겹치지 않으면 this를 생략할 수 있습니다.

::lab(w:shadow)

## 기본 생성자와 생성자 오버로딩

클래스에 생성자를 하나도 쓰지 않으면 컴파일러가 매개변수 없는 기본 생성자를 자동으로 넣어 줍니다. 생성자를 하나라도 직접 정의하면 기본 생성자는 만들어지지 않아 `new Member()`가 컴파일 오류가 됩니다. 생성자도 매개변수를 달리해 여러 개 둘 수 있으며(오버로딩), 예를 들어 `Member(String name)`은 나이를 기본값으로 채우는 짧은 버전이 됩니다.

::lab(w:defaultctor)

생성자 정의 방식에 따라 new Member()가 컴파일되는지 확인해 보세요.

::lab(review)

## this()로 생성자 중복 줄이기

오버로딩한 생성자마다 같은 초기화 코드를 반복하면 한 곳을 고칠 때 다른 곳을 놓치기 쉽습니다. `this(name, 0);`처럼 같은 클래스의 다른 생성자를 호출하면 초기화를 한 생성자에 모을 수 있습니다. this()는 생성자 안에서 첫 줄에만 쓸 수 있습니다.

::lab(w:chain)

## 꼬리질문과 해설

### 생성자에서 너무 많은 매개변수를 받아야 한다면?

같은 타입 매개변수가 많으면 순서를 바꿔 넣는 실수가 생깁니다. 빌더 패턴이나 의미 있는 이름의 정적 팩토리 메서드를 쓰면 읽기 쉬워집니다.

### 생성자를 private으로 만들면?

외부에서 new로 객체를 만들 수 없습니다. 싱글톤이나 정적 팩토리 메서드만으로 생성하게 할 때, 또는 유틸리티 클래스의 인스턴스화를 막을 때 씁니다.
