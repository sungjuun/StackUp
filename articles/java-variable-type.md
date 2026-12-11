---
slug: "java-variable-type"
title: "변수에는 값이 어떻게 담기고 타입은 왜 필요할까?"
category: "Java"
summary: "변수는 타입만큼 크기가 정해진 이름 붙은 저장 공간입니다. 선언·대입·초기화 순서, 타입별 크기와 리터럴 규칙, 이름 짓는 관례를 값의 변화로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["변수와 타입", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - Primitive Data Types", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html"], ["JLS 4.12 Variables", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12"]]
section: ["java-start", "변수", 10]
exercise:
  title: 두 변수 값 바꾸기
  input: 교환 방법
  labels:
  - a
  - b
  - temp
  scenarios:
  - option: 임시 변수 사용
    stages:
    - action: int a = 10, b = 20
      why: 두 변수에 서로 다른 값이 있습니다.
      values:
      - '10'
      - '20'
      - '-'
    - action: int temp = a
      why: a의 값을 잃지 않도록 먼저 복사해 둡니다.
      values:
      - '10'
      - '20'
      - '10'
    - action: a = b
      why: a를 b 값으로 덮어씁니다. 원래 10은 temp에 남아 있습니다.
      values:
      - '20'
      - '20'
      - '10'
    - action: b = temp
      why: 보관해 둔 10을 b에 넣어 교환이 끝납니다.
      values:
      - '20'
      - '10'
      - '10'
  - option: 바로 대입
    stages:
    - action: int a = 10, b = 20
      why: 두 변수에 서로 다른 값이 있습니다.
      values:
      - '10'
      - '20'
      - '-'
    - action: a = b
      why: 대입은 덮어쓰기라서 a의 원래 값 10이 사라집니다.
      values:
      - '20'
      - '20'
      - '-'
    - action: b = a
      why: a는 이미 20이므로 b도 20입니다. 교환에 실패했습니다.
      values:
      - '20'
      - '20'
      - '-'
review:
  title: 리터럴과 타입
  requestLabel: 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: int 범위를 넘는 정수
    input: long big = 10000000000;
    output: '컴파일 오류: integer number too large'
    explanation: 접미사가 없는 정수 리터럴은 int로 읽히는데 int 범위(약 21억)를 넘습니다.
  - condition: L 접미사
    input: long big = 10000000000L;
    output: 정상
    explanation: L을 붙이면 long 리터럴로 읽힙니다.
  - condition: 실수 리터럴을 float에
    input: float rate = 0.5;
    output: '컴파일 오류: possible lossy conversion from double to float'
    explanation: 소수점 리터럴은 double입니다. float에는 0.5f처럼 f를 붙입니다.
  - condition: 문자와 문자열
    input: char grade = "A";
    output: '컴파일 오류: incompatible types'
    explanation: char는 작은따옴표 'A', String은 큰따옴표 "A"를 씁니다.
widgets:
  lifecycle:
    type: sequence
    title: 선언, 대입, 읽기
    actors:
    - 코드
    - 변수 count
    - 출력
    variants:
    - label: 선언 후 대입
      steps:
      - from: 0
        to: 1
        label: int count;
        note: int 크기(4바이트)의 공간에 count라는 이름을 붙입니다. 아직 값은 없습니다.
      - from: 0
        to: 1
        label: count = 3;
        tone: ok
        note: 오른쪽 값을 계산해 왼쪽 변수에 저장합니다. 처음 넣는 것을 초기화라고 합니다.
      - from: 1
        to: 2
        label: println(count) → 3
        note: 변수 이름을 쓰면 그 안의 값을 꺼내 씁니다.
      - from: 0
        to: 1
        label: count = count + 1;
        tone: info
        note: 오른쪽에서 3을 읽어 4를 만든 뒤 다시 저장합니다. 이전 값은 사라집니다.
    - label: 초기화 없이 읽기
      steps:
      - from: 0
        to: 1
        label: int count;
        note: 선언만 했습니다.
      - from: 1
        to: 2
        label: println(count)
        tone: bad
        note: "지역 변수는 초기화 전에 읽을 수 없습니다. variable count might not have been initialized 컴파일 오류가 납니다."
  types:
    type: matrix
    title: 기본 타입과 크기
    rows:
    - 정수
    - 실수
    - 문자
    - 논리
    cols:
    - 실무에서 주로 쓰는 타입
    - 그 밖의 타입
    cells:
    - row: 0
      col: 0
      items:
      - int 4바이트 (약 ±21억)
      - long 8바이트
      tone: ok
      note: 정수는 int가 기본이고, 21억을 넘을 수 있으면 long을 씁니다.
    - row: 0
      col: 1
      items:
      - byte 1바이트 (-128~127)
      - short 2바이트
      tone: info
      note: 파일·네트워크의 바이트 데이터를 다룰 때 외에는 잘 쓰지 않습니다.
    - row: 1
      col: 0
      items:
      - double 8바이트
      tone: ok
      note: 실수의 기본 타입입니다. 소수점 리터럴은 double입니다.
    - row: 1
      col: 1
      items:
      - float 4바이트 (0.5f)
      tone: info
      note: 정밀도가 낮아 메모리를 아껴야 할 때만 씁니다.
    - row: 2
      col: 0
      items:
      - String (참조형)
      tone: ok
      note: 문자 하나만 다룰 일은 드물어 대부분 문자열을 씁니다.
    - row: 2
      col: 1
      items:
      - char 2바이트 ('A')
      tone: info
      note: 유니코드 문자 하나를 담습니다.
    - row: 3
      col: 0
      items:
      - boolean (true, false)
      tone: ok
      note: 조건 결과를 담습니다. 0과 1로 대신할 수 없습니다.
    - row: 3
      col: 1
      items:
      - '-'
      note: 논리 타입은 boolean 하나뿐입니다.
  naming:
    type: choice
    title: 이 이름은 써도 될까?
    options:
    - label: orderCount
      tone: ok
      badge: 권장
      note: 변수와 메서드는 소문자로 시작하고 단어마다 대문자로 잇는 camelCase를 씁니다.
    - label: 2ndPrice
      tone: bad
      badge: 오류
      note: 숫자로 시작할 수 없습니다. secondPrice처럼 바꿉니다.
    - label: class
      tone: bad
      badge: 오류
      note: class, int, if 같은 예약어는 이름으로 쓸 수 없습니다.
    - label: MAX_RETRY
      tone: info
      badge: 상수
      note: 값이 변하지 않는 상수는 대문자와 밑줄을 씁니다.
    - label: a, tmp1
      tone: warn
      badge: 지양
      note: 문법상 가능하지만 무엇을 담는지 알 수 없습니다. 의미가 드러나는 이름을 씁니다.
pitfalls:
- title: 초기화하지 않은 지역 변수
  symptom: might not have been initialized 컴파일 오류가 납니다.
  cause: 메서드 안의 지역 변수는 기본값이 없어 값을 넣기 전에는 읽을 수 없습니다.
  fix: 선언과 동시에 초기화하거나 모든 분기에서 값을 넣습니다.
- title: 큰 정수 리터럴 오류
  symptom: long 변수에 큰 수를 넣었는데 integer number too large 오류가 납니다.
  cause: 접미사 없는 정수 리터럴은 int로 해석됩니다.
  fix: 숫자 뒤에 L을 붙이고, 밑줄로 10_000_000_000L처럼 자릿수를 구분합니다.
- title: 교환 중 값 사라짐
  symptom: 두 변수를 바꿨는데 둘 다 같은 값이 됩니다.
  cause: 대입은 덮어쓰기라서 먼저 바꾼 쪽의 원래 값이 사라졌습니다.
  fix: 임시 변수에 한쪽 값을 먼저 보관합니다.
quiz:
- q: 다음 중 컴파일되는 코드는?
  options:
  - long x = 3000000000;
  - float f = 1.5;
  - char c = 'A';
  - boolean b = 1;
  answer: 2
  why: char는 작은따옴표 문자 하나입니다. 나머지는 리터럴 타입이 맞지 않습니다.
- q: int x = 5; x = x * 2; 실행 후 x는?
  options:
  - '5'
  - '10'
  - '25'
  - 컴파일 오류
  answer: 1
  why: 오른쪽을 먼저 계산한 10을 x에 다시 저장합니다.
- q: 정수를 담을 때 기본으로 고를 타입은?
  options:
  - byte
  - short
  - int
  - double
  answer: 2
  why: int가 기본이고 범위를 넘을 수 있으면 long을 씁니다.
checks:
- '변수 = 타입 크기만큼의 이름 붙은 공간, 대입(=)은 오른쪽 값을 왼쪽에 덮어쓰기'
- '지역 변수는 초기화 전에 읽으면 컴파일 오류'
- '실무 기본: 정수 int·long, 실수 double, 논리 boolean, 문자열 String'
- '리터럴: 정수는 int, 소수는 double, long은 L, float는 f, char는 작은따옴표'
- '이름: camelCase, 상수 UPPER_SNAKE, 숫자 시작·예약어 불가'
---

> **짧은 답변 가이드**  
> 변수는 타입에 따라 크기가 정해진 메모리 공간에 이름을 붙인 것입니다. 선언으로 공간을 만들고 대입으로 값을 덮어쓰며, 지역 변수는 초기화 전에 읽을 수 없습니다. 타입은 담을 수 있는 값의 종류와 범위를 정해 주므로 컴파일러가 잘못된 값을 미리 막아 줍니다.

이 장은 『김영한의 자바 입문』 2장(변수)의 주제를 따라 직접 다시 정리했습니다.

## 변수는 이름 붙은 저장 공간

같은 숫자를 코드 여러 곳에 직접 적으면 값을 바꿀 때 모든 곳을 고쳐야 합니다. 값을 변수에 담아 두면 한 곳만 바꾸면 됩니다.

```java
int price = 1500;      // 선언과 동시에 초기화
int quantity;          // 선언만
quantity = 3;          // 대입(초기화)
System.out.println(price * quantity);  // 4500
```

`=`는 수학의 "같다"가 아니라 **오른쪽 값을 계산해 왼쪽 변수에 저장**한다는 뜻입니다. 그래서 `count = count + 1`은 현재 값을 읽어 1 더한 결과를 다시 넣는 문장입니다. 새 값을 넣으면 이전 값은 사라집니다.

::lab(w:lifecycle)

대입이 덮어쓰기라는 점은 두 변수의 값을 바꿀 때 바로 드러납니다. 방법을 바꿔 가며 값의 변화를 따라가 보세요.

::lab(case)

## 타입이 정하는 것

타입은 변수에 담을 수 있는 값의 종류와 크기를 정합니다. `int`에는 정수만, `boolean`에는 true와 false만 들어가며, 맞지 않는 값을 넣으면 실행 전에 컴파일 오류가 납니다.

자바의 기본형(primitive)은 8개지만 실무에서 자주 쓰는 것은 몇 개로 좁혀집니다. 정수는 `int`, 21억을 넘을 수 있으면 `long`, 실수는 `double`, 참과 거짓은 `boolean`, 글자는 대부분 `String`을 씁니다. String은 기본형이 아니라 참조형이며 그 차이는 [변수를 복사했는데 왜 원본까지 바뀔까?](/articles/java-primitive-reference)에서 다룹니다.

::lab(w:types)

## 리터럴에도 타입이 있다

코드에 직접 적은 값(리터럴)도 타입을 가집니다. 접미사 없는 정수는 int, 소수점이 있으면 double입니다. 그래서 int 범위를 넘는 수에는 `L`, float에는 `f`를 붙여야 합니다. 문자 하나는 작은따옴표, 문자열은 큰따옴표입니다.

::lab(review)

## 이름 짓기 규칙과 관례

반드시 지켜야 하는 **규칙**은 숫자로 시작하지 않기, 공백과 예약어 쓰지 않기, 영문자·숫자·`_`·`$`만 쓰기입니다. 여기에 지키기를 권하는 **관례**가 있습니다. 변수와 메서드는 camelCase, 클래스는 대문자로 시작하는 PascalCase, 상수는 `MAX_RETRY`처럼 대문자와 밑줄을 씁니다. 가장 중요한 관례는 이름만 보고 무엇을 담는지 알 수 있게 짓는 것입니다.

::lab(w:naming)

## 꼬리질문과 해설

### 클래스의 필드는 초기화하지 않아도 되는데 지역 변수는 왜 안 될까?

필드는 객체가 만들어질 때 0, false, null 같은 기본값으로 자동 초기화됩니다. 지역 변수는 성능과 실수 방지를 위해 자동 초기화하지 않으며, 대신 컴파일러가 값을 넣기 전에 읽는 코드를 찾아 막습니다.

### var로 선언하면 타입이 없는 걸까?

아닙니다. `var count = 3;`은 컴파일러가 오른쪽 값을 보고 int로 정해 줄 뿐, 이후 count는 int 변수입니다. 문자열을 다시 넣으면 컴파일 오류가 납니다.
