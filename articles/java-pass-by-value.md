---
slug: "java-pass-by-value"
title: "메서드에서 바꾼 값이 호출한 쪽에는 왜 안 바뀔까?"
category: "Java"
summary: "자바는 메서드 인자를 항상 값으로 복사해 전달합니다. 기본형과 참조형에서 이 복사가 어떻게 다르게 보이는지, 오버로딩이 어떤 메서드를 고르는지 봅니다."
minutes: 11
date: "2026-12-10"
published: true
tags: ["메서드 값 전달과 오버로딩", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["JLS 15.12 Method Invocation Expressions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12"]]
section: ["java", "자바 기초 문법", 20]
exercise:
  title: 인자 변경 실습
  input: 인자 종류
  labels:
  - 메서드 안
  - 호출한 쪽
  scenarios:
  - option: int num
    stages:
    - action: change(num) 호출
      why: 10이 매개변수에 복사됩니다.
      values:
      - x = 10
      - num = 10
    - action: x = 20 대입
      why: 복사본만 바뀝니다.
      values:
      - x = 20
      - num = 10
  - option: Member m
    stages:
    - action: grow(m) 호출
      why: 같은 객체의 주소가 복사됩니다.
      values:
      - age 10
      - age 10
    - action: m.age = 20
      why: 같은 객체 내부를 바꿉니다.
      values:
      - age 20
      - age 20
review:
  title: 메서드 안에서 객체 다루기
  requestLabel: 메서드 코드
  resultLabel: 호출 후 a.age
  examples:
  - condition: 필드 변경
    input: 'void f(Member m) { m.age++; }

      Member a = new Member(10); f(a);'
    output: '11'
    explanation: 복사된 참조값이 같은 객체를 가리켜 내부 변경이 보입니다.
  - condition: 매개변수에 새 객체
    input: 'void f(Member m) { m = new Member(99); }

      Member a = new Member(10); f(a);'
    output: '10'
    explanation: 매개변수만 다른 객체를 가리키고 a는 그대로입니다.
widgets:
  call:
    type: sequence
    title: add(3, 4) 호출
    actors:
    - main
    - add 메서드
    variants:
    - label: 호출과 반환
      steps:
      - from: 0
        to: 1
        label: a = 3, b = 4 복사
        note: 인자 값이 매개변수에 복사됩니다.
      - from: 1
        to: 1
        label: sum = a + b
        note: 매개변수는 메서드 안의 지역 변수입니다.
      - from: 1
        to: 0
        label: return 7
        tone: ok
        note: 결과를 돌려주고 매개변수는 사라집니다.
  primitive:
    type: sequence
    title: change(num)
    actors:
    - main의 num
    - change의 x
    variants:
    - label: 반환값 무시
      steps:
      - from: 0
        to: 1
        label: 10 복사
        note: num과 x는 서로 다른 칸입니다.
      - from: 1
        to: 1
        label: x = 20
        note: x만 바뀝니다.
      - from: 0
        to: 0
        label: num은 여전히 10
        tone: bad
        note: 원본에는 영향이 없습니다.
    - label: 반환값 대입
      steps:
      - from: 0
        to: 1
        label: 10 복사
        note: 값을 복사해 넘깁니다.
      - from: 1
        to: 0
        label: return 20
        tone: info
        note: 결과를 반환합니다.
      - from: 0
        to: 0
        label: num = 20
        tone: ok
        note: 호출한 쪽이 직접 대입합니다.
  reference:
    type: choice
    title: 객체 인자 다루기
    options:
    - label: 내부 필드 변경
      tone: ok
      code: 'void grow(Member m) { m.age = 20; }

        Member a = new Member(10);

        grow(a);

        a.age   // 20'
      note: 같은 객체를 가리키므로 변경이 보입니다.
    - label: 새 객체 대입
      tone: warn
      code: 'void reset(Member m) { m = new Member(0); }

        Member a = new Member(10);

        reset(a);

        a.age   // 10'
      note: 매개변수만 새 객체를 가리킵니다. 원본 변수는 그대로입니다.
    - label: 새 객체 반환
      tone: ok
      code: 'Member reset() { return new Member(0); }

        a = reset();

        a.age   // 0'
      note: 호출한 쪽 변수를 바꾸려면 반환값을 대입합니다.
  overload:
    type: matrix
    title: 오버로딩 선택
    rows:
    - print(5)
    - print(5L)
    - print(5.0f)
    - print("5")
    cols:
    - 선택된 메서드
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - print(int)
      tone: ok
      note: 정확히 일치합니다.
    - row: 0
      col: 1
      items:
      - 타입 일치
      tone: info
      note: 가장 우선합니다.
    - row: 1
      col: 0
      items:
      - print(double)
      tone: warn
      note: long 버전이 없습니다.
    - row: 1
      col: 1
      items:
      - long → double 자동 변환
      tone: info
      note: 넓히는 변환만 허용됩니다.
    - row: 2
      col: 0
      items:
      - print(double)
      tone: warn
      note: float 버전이 없습니다.
    - row: 2
      col: 1
      items:
      - float → double
      tone: info
      note: int로는 좁힐 수 없습니다.
    - row: 3
      col: 0
      items:
      - 컴파일 오류
      tone: bad
      note: String을 받는 메서드가 없습니다.
    - row: 3
      col: 1
      items:
      - 변환 불가
      tone: info
      note: 참조형은 숫자로 바뀌지 않습니다.
pitfalls:
- title: 메서드로 값을 바꿨는데 반영 안 됨
  symptom: swap(a, b)를 호출해도 a, b가 그대로입니다.
  cause: 기본형 값의 복사본끼리 바꿨습니다.
  fix: 결과를 반환해 대입하거나 배열·객체로 감싸 내부를 바꿉니다.
- title: 넘긴 리스트가 예기치 않게 변경됨
  symptom: 조회용으로 넘긴 리스트에 원소가 추가돼 있습니다.
  cause: 같은 리스트 객체의 참조가 전달되어 내부가 바뀌었습니다.
  fix: List.copyOf 등으로 방어적 복사나 불변 리스트를 넘깁니다.
- title: 반환 타입만 다른 메서드 컴파일 오류
  symptom: int get()과 long get()을 함께 정의할 수 없습니다.
  cause: 오버로딩은 매개변수로만 구분합니다.
  fix: 매개변수를 다르게 하거나 이름을 바꿉니다.
quiz:
- q: 자바의 인자 전달 방식은?
  options:
  - 항상 참조 전달
  - 항상 값 전달
  - 기본형만 참조 전달
  - 객체는 깊은 복사
  answer: 1
  why: 참조형도 참조값을 복사해 전달합니다.
- q: 메서드 안에서 m = new Member()를 하면 호출한 쪽 변수는?
  options:
  - 새 객체를 가리킨다
  - null이 된다
  - 컴파일 오류
  - 그대로다
  answer: 3
  why: 매개변수만 바뀝니다.
- q: 오버로딩 조건이 아닌 것은?
  options:
  - 매개변수 개수
  - 매개변수 타입
  - 반환 타입
  - 매개변수 순서
  answer: 2
  why: 반환 타입만 다르면 같은 메서드로 봅니다.
checks:
- '값 전달: 인자 변수의 값을 매개변수에 복사'
- '기본형 인자: 값 자체 복사, 메서드에서 바꿔도 원본 유지'
- '참조형 인자: 참조값 복사, 내부 변경은 보이고 재대입은 안 보임'
- '결과 반영: 반환값을 받아 다시 대입'
- '오버로딩: 매개변수 타입·개수·순서로 구분, 정확히 일치 → 자동 형변환 순으로 선택'
---

> **짧은 답변 가이드**  
> 자바는 메서드를 호출할 때 인자 변수에 든 값을 매개변수로 복사합니다. 기본형은 숫자 자체가 복사되어 메서드 안에서 바꿔도 원본이 그대로이고, 참조형은 객체 주소가 복사되어 같은 객체의 내부는 바꿀 수 있지만 매개변수에 새 객체를 대입해도 원본 변수는 바뀌지 않습니다.

## 메서드 호출과 매개변수

메서드는 이름, 매개변수, 반환 타입으로 정의됩니다. `add(3, 4)`를 호출하면 3과 4가 메서드의 매개변수 a, b에 복사되고, 메서드가 끝나면 매개변수는 사라집니다. 매개변수는 메서드 안의 지역 변수이므로 호출한 쪽 변수와는 별개의 저장 공간입니다. 반환 타입이 void가 아니면 모든 실행 경로에서 return으로 값을 돌려줘야 합니다.

::lab(w:call)

## 기본형 인자 — 값 자체를 복사

`int num = 10; change(num);`에서 change가 `x = 20;`으로 매개변수를 바꿔도 num은 10입니다. num에 든 10이 x에 복사됐을 뿐 두 변수는 서로 다른 칸이기 때문입니다. 메서드에서 계산한 결과를 호출한 쪽에 반영하려면 `num = change(num);`처럼 반환값을 받아 다시 대입해야 합니다.

::lab(w:primitive)

기본형과 참조형 인자를 메서드 안에서 바꿨을 때 호출한 쪽 변수를 비교해 보세요.

::lab(case)

## 참조형 인자 — 주소를 복사

객체를 넘기면 객체 자체가 아니라 그 객체를 가리키는 참조값(주소)이 복사됩니다. 매개변수와 원본 변수가 같은 객체를 가리키므로 `member.age = 20`처럼 내부를 바꾸면 호출한 쪽에서도 바뀐 값이 보입니다. 하지만 메서드 안에서 `member = new Member()`로 새 객체를 대입하면 매개변수만 다른 객체를 가리킬 뿐 원본 변수는 그대로입니다. 그래서 자바는 참조형도 "참조에 의한 전달"이 아니라 "참조값을 복사하는 값 전달"입니다.

::lab(w:reference)

메서드 안에서 객체를 다루는 방식별로 호출한 쪽에 남는 결과를 확인해 보세요.

::lab(review)

## 오버로딩 — 같은 이름, 다른 매개변수

매개변수의 타입·개수·순서가 다르면 같은 이름의 메서드를 여러 개 정의할 수 있습니다. 반환 타입만 다른 것은 오버로딩이 되지 않습니다. 호출 시 컴파일러는 인자 타입과 정확히 맞는 메서드를 먼저 찾고, 없으면 자동 형변환으로 맞출 수 있는 메서드를 고릅니다. `print(int)`와 `print(double)`이 있을 때 `print(5)`는 int 버전, `print(5L)`은 long이 double로 자동 변환되어 double 버전이 호출됩니다.

::lab(w:overload)

## 꼬리질문과 해설

### 배열을 넘기면 어떻게 될까?

배열도 객체라 참조값이 복사됩니다. 메서드에서 arr[0] = 9로 바꾸면 호출한 쪽 배열도 바뀌지만, arr = new int[3]으로 새 배열을 대입하면 원본은 그대로입니다.

### String을 넘겨 메서드에서 바꾸면?

String은 불변이라 s = s + "!"는 새 String을 만들어 매개변수에만 대입합니다. 호출한 쪽 문자열은 바뀌지 않으므로 결과를 반환해야 합니다.
