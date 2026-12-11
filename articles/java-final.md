---
slug: "java-final"
title: "final을 붙이면 무엇이 바뀌지 않을까?"
category: "Java"
summary: "final은 변수·메서드·클래스에 붙어 한 번 정한 것을 다시 바꾸지 못하게 합니다. final 참조와 불변 객체의 차이, 상수 선언 방법을 봅니다."
minutes: 10
date: "2026-12-10"
published: true
tags: ["final과 상수", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["JLS 4.12.4 final Variables", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.4"]]
section: ["java", "객체와 값", 40]
exercise:
  title: final 필드 초기화 실습
  input: 초기화 위치
  labels:
  - 컴파일
  - 객체별 값
  scenarios:
  - option: 생성자에서 초기화
    stages:
    - action: private final String id; 선언
      why: 아직 값이 없습니다.
      values:
      - 진행 중
      - '-'
    - action: 생성자에서 this.id = id
      why: 모든 생성 경로에서 한 번 초기화합니다.
      values:
      - 성공
      - 객체마다 다름
  - option: 초기화 누락
    stages:
    - action: private final String id; 선언
      why: 아직 값이 없습니다.
      values:
      - 진행 중
      - '-'
    - action: 생성자에서 대입하지 않음
      why: final 필드는 반드시 초기화돼야 합니다.
      values:
      - 컴파일 오류
      - '-'
review:
  title: final 참조 변수 사용
  requestLabel: 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: 내부 필드 변경
    input: 'final Data data = new Data();

      data.value = 20;'
    output: 성공
    explanation: final은 참조 재대입만 막고 객체 내부는 막지 않습니다.
  - condition: 다른 객체 대입
    input: 'final Data data = new Data();

      data = new Data();'
    output: 컴파일 오류
    explanation: final 변수에 두 번째 대입을 할 수 없습니다.
widgets:
  assign:
    type: choice
    title: final 변수 대입
    options:
    - label: 한 번 대입
      tone: ok
      code: 'final int a;

        a = 10;      // OK'
      note: 선언 후 한 번은 대입할 수 있습니다.
    - label: 재대입
      tone: bad
      code: 'final int a = 10;

        a = 20;      // cannot assign a value to final variable'
      note: 두 번째 대입은 컴파일 오류입니다.
    - label: 생성자 초기화
      tone: ok
      code: "class Member {\n  private final String id;\n  Member(String id) { this.id = id; }\n}"
      note: 객체마다 다른 값이지만 이후 바뀌지 않습니다.
  constant:
    type: matrix
    title: 필드 선언 비교
    rows:
    - final int max = 10
    - static final int MAX = 10
    - final int id (생성자 초기화)
    cols:
    - 저장 개수
    - 용도
    cells:
    - row: 0
      col: 0
      items:
      - 인스턴스마다
      tone: warn
      note: 같은 값을 중복 보관합니다.
    - row: 0
      col: 1
      items:
      - static final로 바꾸기
      tone: warn
      note: 의미상 상수입니다.
    - row: 1
      col: 0
      items:
      - 클래스에 하나
      tone: ok
      note: 메서드 영역에 있습니다.
    - row: 1
      col: 1
      items:
      - 상수
      tone: ok
      note: 대문자_밑줄 이름.
    - row: 2
      col: 0
      items:
      - 인스턴스마다
      tone: ok
      note: 값이 객체마다 다릅니다.
    - row: 2
      col: 1
      items:
      - 불변 식별자
      tone: ok
      note: 회원 ID, 생성 시각.
  reference:
    type: sequence
    title: final Data data
    actors:
    - 변수 data
    - Data@x001
    - Data@x002
    variants:
    - label: 허용과 금지
      steps:
      - from: 0
        to: 1
        label: data = new Data() (x001)
        note: 처음 한 번 대입합니다.
      - from: 0
        to: 1
        label: data.value = 20
        tone: ok
        note: 가리키는 객체 내부는 바꿀 수 있습니다.
      - from: 0
        to: 2
        label: data = new Data() (x002)
        tone: bad
        note: 다른 객체로 바꾸는 것은 컴파일 오류입니다.
  classes:
    type: choice
    title: final 메서드·클래스
    options:
    - label: final 메서드
      tone: info
      code: "class Parent {\n  final void check() { ... }\n}\nclass Child extends Parent {\n  void check() { }   // 컴파일 오류\n}"
      note: 오버라이딩을 막아 동작을 고정합니다.
    - label: final 클래스
      tone: info
      code: 'final class Money { ... }

        class MyMoney extends Money { }   // 컴파일 오류'
      note: 상속 자체를 막습니다. String도 final입니다.
pitfalls:
- title: final인데 값이 바뀜
  symptom: final List로 선언했는데 원소가 추가돼 있습니다.
  cause: final은 참조만 고정하고 리스트 내용은 막지 않습니다.
  fix: List.of나 Collections.unmodifiableList로 불변 컬렉션을 씁니다.
- title: final 필드 초기화 누락 오류
  symptom: variable might not have been initialized 오류가 납니다.
  cause: 어떤 생성자에서 final 필드를 초기화하지 않았습니다.
  fix: 모든 생성자에서 초기화하거나 this()로 한 생성자에 모읍니다.
- title: 같은 숫자가 코드 곳곳에
  symptom: 최대 인원을 바꿀 때 여러 파일을 고쳐야 합니다.
  cause: 매직 넘버를 직접 썼습니다.
  fix: static final 상수로 한 곳에 정의합니다.
quiz:
- q: final 필드를 초기화할 수 있는 곳은?
  options:
  - 아무 메서드
  - setter
  - static 메서드
  - 선언부 또는 생성자
  answer: 3
  why: 객체 생성이 끝나기 전에 한 번 초기화돼야 합니다.
- q: final int[] arr = new int[3]; arr[0] = 5; 는?
  options:
  - 컴파일 오류
  - 런타임 오류
  - 경고
  - 허용
  answer: 3
  why: 배열 참조는 고정이지만 원소는 바꿀 수 있습니다.
- q: final 클래스의 의미는?
  options:
  - 인스턴스 생성 불가
  - 메서드 호출 불가
  - 필드가 모두 final
  - 상속 불가
  answer: 3
  why: 자식 클래스를 만들 수 없습니다.
checks:
- 'final 변수: 한 번만 대입, 재대입은 컴파일 오류'
- 'final 필드: 선언부나 생성자에서 반드시 초기화'
- '상수: static final, 대문자_밑줄 이름, 매직 넘버 제거'
- 'final 참조: 다른 객체 대입만 금지, 내부 상태는 변경 가능'
- 'final 메서드·클래스: 오버라이딩·상속 금지'
---

> **짧은 답변 가이드**  
> final 변수는 한 번 대입하면 다시 대입할 수 없고, final 메서드는 오버라이딩할 수 없으며, final 클래스는 상속할 수 없습니다. 참조형 변수에 final을 붙이면 다른 객체를 가리키지 못할 뿐 그 객체 내부의 값은 여전히 바뀔 수 있으므로, 내용까지 고정하려면 객체 자체를 불변으로 설계해야 합니다.

## final 지역 변수와 필드

final 지역 변수는 선언할 때나 그 이후 한 번만 대입할 수 있고 두 번째 대입은 컴파일 오류입니다. final 필드는 선언과 동시에 초기화하거나 생성자에서 반드시 한 번 초기화해야 합니다. 생성자에서 초기화하면 객체마다 다른 값을 가지면서도 이후에는 바뀌지 않는 필드(예를 들어 회원 ID)를 만들 수 있습니다. 매개변수에 final을 붙이면 메서드 안에서 매개변수를 다시 대입하지 못합니다.

::lab(w:assign)

final 필드를 초기화하는 위치에 따라 컴파일 결과를 비교해 보세요.

::lab(case)

## static final 상수

필드를 `final int MAX = 10;`처럼 선언과 동시에 초기화하면 모든 인스턴스가 같은 값을 따로 들고 있게 되어 낭비입니다. 바뀌지 않고 모두가 같은 값을 쓴다면 `static final`로 클래스에 하나만 두는 것이 상수입니다. 상수 이름은 `MAX_USER_COUNT`처럼 대문자와 밑줄로 쓰며, 코드에 숫자를 직접 쓰는 대신(매직 넘버) 의미 있는 이름을 붙여 한 곳에서 바꿀 수 있게 합니다.

::lab(w:constant)

## final 참조는 내부까지 고정하지 않는다

`final Data data = new Data();`에서 final이 막는 것은 `data = new Data();`처럼 변수에 다른 참조를 대입하는 것뿐입니다. `data.value = 20;`으로 가리키는 객체의 필드를 바꾸는 것은 허용됩니다. `final List<String> list`에 `add`가 되는 것도 같은 이유입니다. 내용까지 바뀌지 않게 하려면 필드를 private final로 두고 setter를 없앤 불변 객체를 만들거나 `List.of`처럼 불변 컬렉션을 씁니다.

::lab(w:reference)

final 참조 변수로 할 수 있는 일과 없는 일을 확인해 보세요.

::lab(review)

## final 메서드와 final 클래스

메서드에 final을 붙이면 자식 클래스가 오버라이딩할 수 없어, 반드시 지켜야 하는 처리 순서나 보안 검사를 고정할 수 있습니다. 클래스에 final을 붙이면 상속 자체가 막힙니다. String, Integer 같은 클래스가 final인 이유는 자식 클래스가 동작을 바꿔 불변성이 깨지는 것을 막기 위해서입니다.

::lab(w:classes)

## 꼬리질문과 해설

### 불변 객체는 어떻게 만들까?

모든 필드를 private final로 두고 setter를 없애며, 변경이 필요하면 새 객체를 반환합니다. 필드에 가변 객체가 있으면 생성자와 getter에서 방어적 복사를 합니다.

### 람다에서 쓰는 지역 변수는 왜 final이어야 할까?

람다는 지역 변수의 값을 복사해 캡처합니다. 원본이 나중에 바뀌면 복사본과 달라지므로 자바는 사실상 final인(다시 대입하지 않는) 변수만 쓰게 합니다.
