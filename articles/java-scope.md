---
slug: "java-scope"
title: "변수는 어디까지 살아 있을까? 지역 변수와 스코프"
category: "Java"
summary: "지역 변수는 선언된 코드 블록 안에서만 접근할 수 있고 블록을 벗어나면 사라집니다. 블록 중첩에 따른 접근 범위와 스코프를 좁게 잡아야 하는 이유를 단계별로 봅니다."
minutes: 8
date: "2026-12-11"
published: true
tags: ["스코프", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["JLS 6.3 Scope of a Declaration", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-6.html#jls-6.3"]]
section: ["java-start", "스코프와 형변환", 10]
exercise:
  title: 블록에 따른 변수 생존
  input: total 선언 위치
  labels:
  - 살아 있는 변수
  - println(total)
  scenarios:
  - option: if 블록 안에서 선언
    stages:
    - action: int price = 1000 (main 블록)
      why: main 블록에서 선언해 main이 끝날 때까지 유효합니다.
      values:
      - price
      - '-'
    - action: if (price > 0) { int total = price * 2; }
      why: total은 if 블록 안에서 태어납니다. 블록 안에서는 price와 total 모두 보입니다.
      values:
      - price, total
      - '-'
    - action: if 블록 종료
      why: 닫는 중괄호에서 total이 사라집니다.
      values:
      - price
      - '-'
    - action: System.out.println(total)
      why: total이 이 위치의 스코프에 없어 cannot find symbol 컴파일 오류가 납니다.
      values:
      - price
      - 컴파일 오류
  - option: if 블록 밖에서 선언
    stages:
    - action: int price = 1000 (main 블록)
      why: 같은 시작입니다.
      values:
      - price
      - '-'
    - action: int total = 0 (main 블록)
      why: 결과를 블록 밖에서 써야 하므로 바깥에 선언합니다.
      values:
      - price, total
      - '-'
    - action: if (price > 0) { total = price * 2; }
      why: 안쪽 블록은 바깥 변수에 접근해 값을 바꿀 수 있습니다.
      values:
      - price, total
      - '-'
    - action: System.out.println(total)
      why: total이 여전히 스코프 안이라 2000을 출력합니다.
      values:
      - price, total
      - '2000'
review:
  title: 스코프 규칙 확인
  requestLabel: 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: for 변수를 밖에서 사용
    input: |-
      for (int i = 0; i < 3; i++) { }
      System.out.println(i);
    output: '컴파일 오류: cannot find symbol'
    explanation: i는 for문 블록의 지역 변수라 반복이 끝나면 사라집니다.
  - condition: 안쪽 블록에서 같은 이름 재선언
    input: |-
      int count = 1;
      if (true) {
        int count = 2;
      }
    output: '컴파일 오류: variable count is already defined'
    explanation: 자바는 바깥 지역 변수와 같은 이름을 안쪽 블록에서 다시 선언하지 못하게 막습니다.
  - condition: 형제 블록의 같은 이름
    input: |-
      if (a) { int temp = 1; }
      if (b) { int temp = 2; }
    output: 정상
    explanation: 두 temp는 서로 다른 블록에 있어 스코프가 겹치지 않습니다.
widgets:
  stack:
    type: sequence
    title: 블록 진입과 종료
    actors:
    - 실행 위치
    - main 블록 변수
    - if 블록 변수
    variants:
    - label: 블록 중첩
      steps:
      - from: 0
        to: 1
        label: int m = 10
        note: main 블록의 지역 변수가 생깁니다.
      - from: 0
        to: 2
        label: if 진입, int x = 20
        tone: info
        note: 안쪽 블록 변수가 추가로 생깁니다. 이 안에서는 m과 x를 모두 씁니다.
      - from: 0
        to: 2
        label: if 종료
        tone: warn
        note: x가 사라집니다. 더 이상 접근할 수 없습니다.
      - from: 0
        to: 1
        label: main 종료
        tone: ok
        note: m도 사라집니다. 지역 변수는 블록과 함께 생기고 함께 없어집니다.
  why:
    type: choice
    title: 스코프를 좁게 잡는 이유
    options:
    - label: 넓은 스코프
      tone: warn
      code: |-
        int temp = 0;            // main 처음에 선언
        // ... 30줄 ...
        if (needSwap) {
          temp = a; a = b; b = temp;
        }
        // ... temp를 실수로 다시 사용 ...
      note: temp가 끝까지 살아 있어 어디서 바뀌는지 추적해야 하고, 다른 용도로 잘못 재사용하기 쉽습니다.
    - label: 좁은 스코프
      tone: ok
      code: |-
        if (needSwap) {
          int temp = a;          // 필요한 곳에서 선언
          a = b;
          b = temp;
        }
      note: temp는 교환에만 쓰이고 블록이 끝나면 사라집니다. 읽는 사람이 신경 쓸 변수가 줄어듭니다.
pitfalls:
- title: 반복문 결과를 밖에서 못 씀
  symptom: 반복문 뒤에서 합계 변수를 출력하면 cannot find symbol 오류가 납니다.
  cause: 합계 변수를 반복문 블록 안에서 선언해 반복이 끝날 때 사라졌습니다.
  fix: 반복문 밖에서 쓸 변수는 반복문 앞에서 선언합니다.
- title: 반복마다 값이 초기화됨
  symptom: 누적 합계가 항상 마지막 값만 남습니다.
  cause: int sum = 0을 반복문 본문 안에 둬서 회차마다 새로 만들어졌습니다.
  fix: 누적 변수는 반복문 앞에서 한 번만 초기화합니다.
quiz:
- q: 블록 안에서 선언한 변수는 언제 사라질까?
  options:
  - 메서드가 끝날 때
  - 프로그램이 끝날 때
  - 선언한 블록의 닫는 중괄호에서
  - GC가 실행될 때
  answer: 2
  why: 지역 변수의 스코프는 선언 위치부터 그 블록 끝까지입니다.
- q: 안쪽 블록에서 바깥 블록의 지역 변수를 읽을 수 있을까?
  options:
  - 읽고 쓸 수 있다
  - 읽기만 가능
  - 불가능
  - static일 때만
  answer: 0
  why: 바깥 블록의 변수는 안쪽 블록에서도 스코프 안이라 읽고 쓸 수 있습니다.
checks:
- '지역 변수 스코프: 선언 위치 ~ 그 블록의 닫는 중괄호'
- '안쪽 블록은 바깥 변수 사용 가능, 바깥은 안쪽 변수 사용 불가'
- 'for (int i...)의 i는 for문 안에서만 유효'
- '바깥 지역 변수와 같은 이름을 안쪽에서 재선언하면 컴파일 오류'
- '스코프는 필요한 곳에서 가장 좁게: 가독성·실수 감소·메모리 정리'
---

> **짧은 답변 가이드**  
> 지역 변수는 선언한 위치부터 그 코드 블록의 닫는 중괄호까지만 존재합니다. 안쪽 블록에서는 바깥 변수를 쓸 수 있지만, 바깥에서는 안쪽 블록의 변수를 쓸 수 없습니다. 변수는 필요한 곳에서 가장 좁은 범위로 선언해야 읽기 쉽고 실수가 줄어듭니다.

이 장은 『김영한의 자바 입문』 6장(스코프, 형변환) 앞부분의 주제를 따라 직접 다시 정리했습니다. 뒷부분의 형변환은 [int끼리 나눴는데 왜 소수점이 사라질까?](/articles/java-casting-overflow)에서 이어집니다.

## 지역 변수와 코드 블록

메서드 안, if·for·while의 중괄호 안에서 선언한 변수를 **지역 변수**라고 합니다. 지역 변수는 자신이 선언된 블록 안에서만 살아 있고, 블록이 끝나면 사라집니다. 이 접근 가능한 범위를 **스코프(scope)**라고 합니다.

::lab(w:stack)

블록이 중첩되면 안쪽은 바깥의 변수를 볼 수 있지만 반대는 안 됩니다. 결과를 블록 밖에서도 써야 한다면 변수를 어디에 선언해야 할지, 선언 위치를 바꿔 가며 확인해 보세요.

::lab(case)

## 스코프 규칙이 막아 주는 것들

for문의 카운터 변수 `i`는 for 블록의 지역 변수이므로 반복이 끝나면 사라집니다. 서로 겹치지 않는 형제 블록에서는 같은 이름을 각자 선언할 수 있지만, 바깥 지역 변수와 같은 이름을 안쪽 블록에서 다시 선언하는 것은 금지되어 있습니다. 같은 이름이 무엇을 가리키는지 헷갈릴 여지를 언어가 막아 주는 것입니다.

::lab(review)

## 스코프는 왜 좁게 잡을까

변수를 메서드 맨 위에 모두 선언해 두면 그 변수가 메서드 끝까지 살아 있습니다. 읽는 사람은 그 변수가 어디서 바뀌는지 메서드 전체를 살펴야 하고, 같은 변수를 다른 용도로 재사용하는 실수도 생깁니다. 필요한 위치에서 선언하면 블록이 끝날 때 함께 정리되어 신경 쓸 변수가 줄어듭니다.

::lab(w:why)

## 꼬리질문과 해설

### 지역 변수는 메모리의 어디에 있을까?

메서드가 호출될 때 스택에 만들어지는 스택 프레임 안에 있습니다. 메서드가 끝나면 프레임과 함께 사라집니다. 객체를 가리키는 지역 변수가 사라져도 객체 자체는 힙에 남아 있다가, 더 이상 참조되지 않으면 GC가 정리합니다. [static 변수는 왜 모든 객체가 같은 값을 볼까?](/articles/java-static-memory)에서 메모리 영역을 함께 볼 수 있습니다.

### 필드도 스코프가 있을까?

필드(멤버 변수)는 블록이 아니라 객체나 클래스에 속하므로 객체가 살아 있는 동안 유지됩니다. 지역 변수가 필드와 같은 이름이면 지역 변수가 우선하고, 필드는 this.name처럼 구분해서 씁니다.
