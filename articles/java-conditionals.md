---
slug: "java-conditionals"
title: "if를 여러 개 쓰는 것과 else if는 무엇이 다를까?"
category: "Java"
summary: "else if는 처음 참이 된 조건 하나만 실행하고, 독립된 if는 조건마다 따로 검사합니다. 조건 순서, switch의 fall-through와 화살표 문법, 삼항 연산자를 흐름으로 비교합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["조건문", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - Control Flow Statements", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/flow.html"], ["JEP 361 Switch Expressions", "https://openjdk.org/jeps/361"]]
section: ["java-start", "조건문", 10]
exercise:
  title: 점수 85점 판정
  input: 조건문 구조
  labels:
  - 검사한 조건
  - 출력된 등급
  scenarios:
  - option: if - else if - else
    stages:
    - action: if (score >= 90)
      why: 85는 90 미만이라 다음 조건으로 넘어갑니다.
      values:
      - '>= 90 거짓'
      - '-'
    - action: else if (score >= 80)
      why: 참이므로 B를 출력하고 나머지 조건은 검사하지 않습니다.
      values:
      - '>= 80 참'
      - B
    - action: 조건문 종료
      why: else if 묶음은 하나의 블록만 실행합니다.
      values:
      - 2개 검사
      - B
  - option: 독립된 if 세 개
    stages:
    - action: if (score >= 90)
      why: 거짓이라 건너뜁니다.
      values:
      - '>= 90 거짓'
      - '-'
    - action: if (score >= 80)
      why: 참이므로 B를 출력합니다.
      values:
      - '>= 80 참'
      - B
    - action: if (score >= 70)
      why: 별개의 if라 다시 검사하고, 85는 70 이상이라 C도 출력합니다.
      values:
      - '>= 70 참'
      - B, C
  - option: 조건 순서가 뒤바뀐 else if
    stages:
    - action: if (score >= 70)
      why: 넓은 조건이 먼저 와서 85도 바로 참이 됩니다.
      values:
      - '>= 70 참'
      - C
    - action: 조건문 종료
      why: 뒤의 >= 80, >= 90은 검사조차 하지 않아 잘못된 등급이 나옵니다.
      values:
      - 1개 검사
      - C
review:
  title: switch 실행 결과
  requestLabel: 코드 (day = 2)
  resultLabel: 출력
  examples:
  - condition: break 있음
    input: |-
      switch (day) {
        case 1: System.out.println("월"); break;
        case 2: System.out.println("화"); break;
        default: System.out.println("기타");
      }
    output: 화
    explanation: 일치한 case를 실행하고 break에서 switch를 빠져나옵니다.
  - condition: break 누락
    input: |-
      switch (day) {
        case 1: System.out.println("월");
        case 2: System.out.println("화");
        default: System.out.println("기타");
      }
    output: |-
      화
      기타
    explanation: break가 없으면 아래 case로 계속 흘러내립니다(fall-through).
  - condition: 화살표 switch 식
    input: |-
      String name = switch (day) {
        case 1 -> "월";
        case 2 -> "화";
        default -> "기타";
      };
      System.out.println(name);
    output: 화
    explanation: 화살표 문법은 흘러내리지 않고, switch 자체가 값을 돌려줍니다(자바 14+).
widgets:
  flow:
    type: sequence
    title: 할인 계산 — 독립된 조건
    actors:
    - 주문 정보
    - 조건 검사
    - 할인 합계
    variants:
    - label: 독립된 if (중복 할인)
      steps:
      - from: 0
        to: 1
        label: 금액 12만 원, 첫 주문
        note: 두 할인은 서로 관계가 없는 조건입니다.
      - from: 1
        to: 2
        label: if (금액 >= 10만) +5000
        tone: ok
        note: 첫 번째 조건이 참입니다.
      - from: 1
        to: 2
        label: if (첫 주문) +3000
        tone: ok
        note: 별개의 if라 이것도 검사해 할인이 8000원이 됩니다.
    - label: else if로 잘못 묶음
      steps:
      - from: 0
        to: 1
        label: 금액 12만 원, 첫 주문
        note: 같은 입력입니다.
      - from: 1
        to: 2
        label: if (금액 >= 10만) +5000
        tone: ok
        note: 참이라 실행합니다.
      - from: 1
        to: 2
        label: else if (첫 주문) 건너뜀
        tone: bad
        note: 앞 조건이 참이면 else if는 검사하지 않아 첫 주문 할인이 빠집니다.
  pick:
    type: choice
    title: 어떤 조건문을 쓸까?
    options:
    - label: if - else if
      tone: ok
      code: |-
        if (age < 8) fee = 0;
        else if (age < 20) fee = 1000;
        else fee = 2000;
      note: 서로 배타적인 범위 중 하나를 고를 때 씁니다. 좁은 조건을 먼저 둡니다.
    - label: 독립된 if 여러 개
      tone: ok
      code: |-
        if (isMember) discount += 1000;
        if (hasCoupon) discount += 2000;
      note: 조건마다 따로 적용해야 할 때 씁니다.
    - label: switch
      tone: info
      code: |-
        String label = switch (grade) {
          case 1, 2 -> "우수";
          case 3 -> "보통";
          default -> "노력";
        };
      note: 하나의 값이 특정 값들과 같은지 비교할 때 읽기 좋습니다. 범위 비교에는 맞지 않습니다.
    - label: 삼항 연산자
      tone: info
      code: |-
        String status = (age >= 18) ? "성인" : "미성년";
      note: 조건에 따라 값 하나를 고를 때만 씁니다. 중첩하면 읽기 어려워집니다.
pitfalls:
- title: 등급이 항상 낮게 나옴
  symptom: 95점도 C 등급으로 나옵니다.
  cause: else if에서 넓은 조건(>= 70)을 먼저 검사했습니다.
  fix: 좁은 조건부터 차례로 두거나 범위를 양쪽으로 명시합니다.
- title: switch에서 다음 case까지 실행
  symptom: 하나만 출력해야 하는데 여러 줄이 출력됩니다.
  cause: 콜론 문법의 case 끝에 break가 빠졌습니다.
  fix: 화살표(->) 문법을 쓰거나 모든 case 끝에 break를 넣습니다.
- title: 중괄호 없는 if
  symptom: 조건이 거짓인데도 두 번째 줄이 실행됩니다.
  cause: 중괄호가 없으면 바로 다음 한 문장만 if에 속합니다.
  fix: 한 줄이어도 항상 중괄호를 씁니다.
quiz:
- q: score = 95일 때 if (score >= 80) A; else if (score >= 90) S; 의 출력은?
  options:
  - S
  - A
  - A, S
  - 출력 없음
  answer: 1
  why: 첫 조건이 참이라 A를 출력하고 else if는 검사하지 않습니다.
- q: 콜론 switch에서 break를 빼면?
  options:
  - 컴파일 오류
  - 다음 case도 이어서 실행
  - default만 실행
  - 아무것도 실행 안 함
  answer: 1
  why: 일치한 case부터 break나 끝을 만날 때까지 흘러내립니다.
- q: 'int x = 5; String r = x > 3 ? "큼" : "작음"; 의 r은?'
  options:
  - 큼
  - 작음
  - 'true'
  - 컴파일 오류
  answer: 0
  why: 조건이 참이면 ? 뒤의 값을 고릅니다.
checks:
- 'if - else if - else: 위에서부터 처음 참인 블록 하나만 실행'
- '독립된 if: 조건마다 따로 검사, 여러 블록이 실행될 수 있음'
- 'else if는 좁은 조건부터, 서로 독립이면 if로 분리'
- 'switch: 값 비교용, 콜론 문법은 break 필요, 화살표 문법은 흘러내림 없음'
- '삼항 연산자: 조건 ? 참일 때 값 : 거짓일 때 값'
---

> **짧은 답변 가이드**  
> if - else if - else는 위에서부터 조건을 검사해 처음 참이 된 블록 하나만 실행하고 나머지는 건너뜁니다. 독립된 if를 여러 개 쓰면 조건마다 따로 검사하므로 여러 블록이 실행될 수 있습니다. 서로 배타적인 경우는 else if로 묶고, 각각 적용해야 하는 조건은 if로 분리합니다.

이 장은 『김영한의 자바 입문』 4장(조건문)의 주제를 따라 직접 다시 정리했습니다.

## if와 else

`if (조건) { ... }`은 조건이 true일 때만 블록을 실행하고, `else`는 그렇지 않을 때 실행됩니다. 조건 자리에는 반드시 boolean 값이 와야 하며 `if (count)`처럼 숫자를 쓸 수 없습니다. 블록 안 문장이 하나면 중괄호를 생략할 수 있지만, 나중에 문장을 추가할 때 실수하기 쉬우므로 항상 쓰는 편이 안전합니다.

## else if — 처음 참인 것 하나만

여러 범위 중 하나를 고를 때는 `else if`로 이어 붙입니다. 위에서부터 검사하다 참인 조건을 만나면 그 블록만 실행하고 조건문 전체를 빠져나옵니다. 그래서 **조건의 순서**가 결과를 바꿉니다. 같은 85점이라도 구조와 순서에 따라 결과가 어떻게 달라지는지 따라가 보세요.

::lab(case)

반대로 조건들이 서로 관계없이 각각 적용되어야 한다면 else if로 묶으면 안 됩니다. 할인 규칙처럼 여러 조건이 동시에 참일 수 있으면 독립된 if를 씁니다.

::lab(w:flow)

## switch — 값 하나를 여러 값과 비교

`switch`는 변수 하나가 어떤 값과 같은지에 따라 분기합니다. 전통적인 콜론 문법은 일치한 case부터 아래로 흘러내리므로 각 case 끝에 `break`가 필요합니다. 자바 14부터 정식 기능인 화살표 문법(`case 1 ->`)은 흘러내리지 않고, `case 1, 2 ->`처럼 여러 값을 묶을 수 있으며 switch 자체가 값을 돌려주는 식으로 쓸 수 있습니다.

::lab(review)

## 삼항 연산자와 선택 기준

`조건 ? 값1 : 값2`는 조건에 따라 두 값 중 하나를 고르는 연산자입니다. 짧은 값 선택에는 편하지만 실행할 문장이 많거나 조건이 중첩되면 if문이 더 읽기 좋습니다. 상황별로 어떤 조건문이 어울리는지 비교해 보세요.

::lab(w:pick)

## 꼬리질문과 해설

### switch에 쓸 수 있는 타입은?

int 이하의 정수 타입(byte, short, char, int)과 그 래퍼 타입, String, enum을 쓸 수 있습니다. long, double, boolean은 쓸 수 없습니다. 자바 21부터는 타입 패턴으로 객체의 타입에 따라 분기하는 것도 가능합니다.

### else if가 길어지면 어떻게 정리할까?

조건마다 값만 다르다면 switch 식이나 Map으로 바꾸고, 조건마다 동작이 크게 다르다면 메서드로 분리해 조기 반환(return)을 쓰면 중첩이 줄어듭니다.
