---
slug: "java-primitive-reference"
title: "변수를 복사했는데 왜 원본까지 바뀔까?"
category: "Java"
summary: "기본형 변수는 값 자체를, 참조형 변수는 객체의 위치를 담습니다. 대입·비교·null이 두 타입에서 어떻게 다르게 동작하는지 봅니다."
minutes: 10
date: "2026-12-10"
published: true
tags: ["기본형과 참조형", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["JLS 4 Types, Values, and Variables", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html"]]
section: ["java", "객체와 값", 30]
exercise:
  title: 변수 복사 실습
  input: 변수 타입
  labels:
  - 원본
  - 복사본
  scenarios:
  - option: int
    stages:
    - action: int b = a (a = 10)
      why: 값 10이 복사됩니다.
      values:
      - '10'
      - '10'
    - action: b = 20
      why: b의 칸만 바뀝니다.
      values:
      - '10'
      - '20'
  - option: Student
    stages:
    - action: Student s2 = s1
      why: 참조값이 복사되어 같은 객체를 가리킵니다.
      values:
      - lee
      - lee
    - action: s2.name = kim
      why: 공유한 객체를 바꿉니다.
      values:
      - kim
      - kim
review:
  title: == 와 equals 비교
  requestLabel: 비교식
  resultLabel: 결과
  examples:
  - condition: 같은 값의 int
    input: 'int a = 5; int b = 5;

      a == b'
    output: 'true'
    explanation: 기본형 ==는 값을 비교합니다.
  - condition: 같은 내용의 서로 다른 객체
    input: 'new String("hi") == new String("hi")

      new String("hi").equals(new String("hi"))'
    output: false / true
    explanation: ==는 참조값을, equals는 내용을 비교합니다.
widgets:
  memory:
    type: matrix
    title: 기본형 vs 참조형
    rows:
    - 기본형
    - 참조형
    cols:
    - 변수에 저장
    - 예
    - 기본값(필드)
    - 'null'
    cells:
    - row: 0
      col: 0
      items:
      - 값 자체
      tone: info
      note: 스택의 변수 칸에 값이 들어갑니다.
    - row: 0
      col: 1
      items:
      - int, double, boolean
      tone: info
      note: 8가지입니다.
    - row: 0
      col: 2
      items:
      - 0, false
      tone: info
      note: 숫자는 0입니다.
    - row: 0
      col: 3
      items:
      - 불가
      tone: warn
      note: Integer 등 래퍼는 가능합니다.
    - row: 1
      col: 0
      items:
      - 참조값(위치)
      tone: info
      note: 객체는 힙에 있습니다.
    - row: 1
      col: 1
      items:
      - String, 배열, 클래스
      tone: info
      note: 기본형을 제외한 전부.
    - row: 1
      col: 2
      items:
      - 'null'
      tone: info
      note: 가리키는 객체가 없습니다.
    - row: 1
      col: 3
      items:
      - 가능
      tone: warn
      note: 접근하면 NPE.
  assign:
    type: sequence
    title: 참조 복사
    actors:
    - s1
    - s2
    - '힙: Student@x001'
    variants:
    - label: 같은 객체 공유
      steps:
      - from: 0
        to: 2
        label: s1 = new Student("lee")
        note: s1에 x001이 저장됩니다.
      - from: 1
        to: 2
        label: s2 = s1 (x001 복사)
        tone: info
        note: 두 변수가 같은 객체를 가리킵니다.
      - from: 1
        to: 2
        label: s2.name = "kim"
        tone: warn
        note: x001 객체가 바뀝니다.
      - from: 0
        to: 2
        label: s1.name → kim
        tone: bad
        note: 원본도 바뀐 것처럼 보입니다.
  compare:
    type: choice
    title: 비교 결과
    options:
    - label: 기본형 ==
      tone: ok
      code: 'int a = 10, b = 10;

        a == b   // true'
      note: 값 자체를 비교합니다.
    - label: 참조형 ==
      tone: warn
      code: 'Address a1 = new Address("서울");

        Address a2 = new Address("서울");

        a1 == a2   // false'
      note: 서로 다른 인스턴스라 참조값이 다릅니다.
    - label: equals 재정의
      tone: ok
      code: '// Address가 equals를 재정의했을 때

        a1.equals(a2)   // true'
      note: 내용으로 비교합니다.
  nulls:
    type: sequence
    title: null 참조 접근
    actors:
    - 코드
    - 변수 member
    - 힙
    variants:
    - label: NPE 발생
      steps:
      - from: 0
        to: 1
        label: Member member = null
        note: 가리키는 객체가 없습니다.
      - from: 0
        to: 1
        label: member.getName()
        tone: bad
        note: 찾아갈 객체가 없어 NullPointerException.
    - label: 객체 생성 후 접근
      steps:
      - from: 0
        to: 2
        label: member = new Member()
        tone: ok
        note: 힙에 객체를 만들고 참조값을 저장합니다.
      - from: 0
        to: 2
        label: member.getName()
        tone: ok
        note: 정상 접근합니다.
pitfalls:
- title: 복사한 객체를 바꿨는데 원본도 바뀜
  symptom: 수정용으로 받은 객체를 바꾸자 원본 데이터도 바뀝니다.
  cause: 참조값만 복사해 같은 객체를 공유합니다.
  fix: 새 객체를 생성해 필드를 복사하거나 불변 객체로 설계합니다.
- title: 같은 내용인데 == 비교가 false
  symptom: 문자열 비교 조건이 통과하지 않습니다.
  cause: 참조형을 ==로 비교했습니다.
  fix: equals로 비교하고 직접 만든 클래스는 equals·hashCode를 재정의합니다.
- title: 필드 접근 시 NullPointerException
  symptom: 생성 직후 객체의 하위 객체 필드 접근에서 NPE가 납니다.
  cause: 참조형 필드의 기본값이 null입니다.
  fix: 생성자에서 초기화하거나 null 여부를 확인합니다.
quiz:
- q: 참조형 변수에 실제로 저장되는 것은?
  options:
  - 객체 전체
  - 객체의 해시코드 문자열
  - 클래스 이름
  - 객체의 참조값
  answer: 3
  why: 객체는 힙에 있고 변수는 위치를 담습니다.
- q: Student s2 = s1; s2.age = 30; 후 s1.age는?
  options:
  - 원래 값
  - '0'
  - '30'
  - 오류
  answer: 2
  why: 같은 객체를 가리킵니다.
- q: 필드로 선언한 String의 기본값은?
  options:
  - '""'
  - '"null"'
  - 컴파일 오류
  - 'null'
  answer: 3
  why: 참조형 필드는 null로 초기화됩니다.
checks:
- '기본형: 변수에 값 자체 저장, 8가지'
- '참조형: 변수에 객체 참조값 저장, 객체는 힙'
- '대입: 항상 값 복사, 참조형은 같은 객체 공유'
- '비교: ==는 값·참조값 비교, 내용 비교는 equals'
- 'null: 참조형만 가능, 접근 시 NullPointerException'
---

> **짧은 답변 가이드**  
> int, double 같은 기본형 변수에는 값이 직접 들어 있어 대입하면 값이 복사됩니다. 클래스·배열 같은 참조형 변수에는 힙에 있는 객체의 참조값이 들어 있어 대입하면 같은 객체를 가리키는 변수가 하나 더 생길 뿐이며, 그래서 한쪽에서 내부를 바꾸면 다른 쪽에서도 바뀐 값이 보입니다.

## 변수에 무엇이 들어 있나

자바의 타입은 8가지 기본형(byte, short, int, long, float, double, char, boolean)과 그 외 모든 참조형으로 나뉩니다. 기본형 변수에는 10, 3.14 같은 값이 직접 저장되고, 참조형 변수에는 `new`로 힙에 만든 객체를 찾아갈 참조값이 저장됩니다. 기본형은 소문자로 시작하고 메서드나 필드가 없으며, 참조형은 `.`으로 객체의 필드와 메서드에 접근합니다. String은 참조형이지만 리터럴과 + 연산을 특별히 지원합니다.

::lab(w:memory)

## 대입은 항상 값 복사

자바의 대입은 변수에 든 값을 복사합니다. `int b = a;` 후 `b = 20;`을 해도 a는 그대로입니다. `Student s2 = s1;`도 s1에 든 참조값을 복사하는데, 그 결과 두 변수가 같은 객체를 가리킵니다. 따라서 `s2.name = "kim"`은 s1이 가리키는 객체를 바꾼 것과 같습니다. 독립된 객체가 필요하면 `new`로 새로 만들거나 필드를 복사해야 합니다.

::lab(w:assign)

기본형과 참조형 변수를 복사한 뒤 복사본을 바꿨을 때 원본을 비교해 보세요.

::lab(case)

## == 비교와 equals

`==`는 변수에 든 값을 비교합니다. 기본형이면 숫자 자체를, 참조형이면 참조값을 비교하므로 내용이 같은 두 객체도 서로 다른 인스턴스면 false입니다. 내용 비교는 `equals()`로 하며, 직접 만든 클래스는 equals를 재정의해야 내용 비교가 됩니다. `new String("a") == new String("a")`는 false, `.equals`는 true입니다.

::lab(w:compare)

두 변수를 ==와 equals로 비교한 결과를 타입별로 확인해 보세요.

::lab(review)

## null과 NullPointerException

참조형 변수는 아무 객체도 가리키지 않는 `null`을 가질 수 있고, 기본형은 null을 가질 수 없습니다. null인 변수로 필드나 메서드에 접근하면 `NullPointerException`이 납니다. 필드로 선언한 참조형은 초기값이 null, 숫자 기본형은 0, boolean은 false입니다. 지역 변수는 초기화하지 않으면 사용할 때 컴파일 오류가 납니다. 아무도 참조하지 않게 된 객체는 GC가 메모리에서 제거합니다.

::lab(w:nulls)

## 꼬리질문과 해설

### Integer는 기본형일까 참조형일까?

int를 감싼 래퍼 클래스로 참조형입니다. null을 가질 수 있고 == 비교는 참조값을 비교하므로 -128~127 캐시 범위 밖에서는 같은 값도 false가 될 수 있어 equals로 비교합니다.

### 배열 int[]는 어떤 타입일까?

원소가 기본형이어도 배열 자체는 객체라 참조형입니다. 배열 변수를 다른 변수에 대입하면 같은 배열을 공유합니다.
