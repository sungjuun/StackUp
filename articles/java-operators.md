---
slug: "java-operators"
title: "a++와 ++a, &&와 &는 결과가 왜 다를까?"
category: "Java"
summary: "연산자는 우선순위와 평가 순서에 따라 결과가 달라집니다. 정수 나눗셈과 나머지, 문자열 더하기, 증감 연산자의 전위·후위, 논리 연산의 단축 평가, 복합 대입을 단계별로 봅니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["연산자", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - Operators", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html"], ["JLS 15.7 Evaluation Order", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.7"]]
section: ["java-start", "연산자", 10]
exercise:
  title: 증감 연산자 추적
  input: 대입 문장
  labels:
  - a
  - b
  scenarios:
  - option: b = ++a (전위)
    stages:
    - action: int a = 5
      why: 시작 값입니다.
      values:
      - '5'
      - '-'
    - action: ++a 먼저 실행
      why: 전위는 증가를 먼저 하고 그 결과를 식의 값으로 씁니다.
      values:
      - '6'
      - '-'
    - action: b = (식의 값 6)
      why: 증가된 값이 b에 들어갑니다.
      values:
      - '6'
      - '6'
  - option: b = a++ (후위)
    stages:
    - action: int a = 5
      why: 시작 값입니다.
      values:
      - '5'
      - '-'
    - action: a++의 식 값 5를 기억
      why: 후위는 지금 값을 식의 결과로 먼저 정합니다.
      values:
      - '5'
      - '-'
    - action: a를 1 증가
      why: 식의 값을 정한 뒤 변수를 증가시킵니다.
      values:
      - '6'
      - '-'
    - action: b = (기억한 값 5)
      why: 증가 전 값이 b에 들어가 a와 b가 달라집니다.
      values:
      - '6'
      - '5'
review:
  title: 문자열 더하기
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: 숫자 먼저
    input: System.out.println(1 + 2 + "개");
    output: 3개
    explanation: 왼쪽부터 계산하므로 1 + 2 = 3을 먼저 구한 뒤 문자열과 잇습니다.
  - condition: 문자열 먼저
    input: |-
      System.out.println("개수: " + 1 + 2);
    output: '개수: 12'
    explanation: '"개수: " + 1이 문자열이 되고, 이어서 2를 문자로 붙입니다.'
  - condition: 괄호로 묶기
    input: |-
      System.out.println("개수: " + (1 + 2));
    output: '개수: 3'
    explanation: 괄호 안을 먼저 숫자로 계산합니다.
  - condition: char 더하기
    input: System.out.println('A' + 1);
    output: '66'
    explanation: char는 정수 코드값이라 int 덧셈이 됩니다. 문자열 더하기가 아닙니다.
widgets:
  arithmetic:
    type: matrix
    title: 산술 연산 결과
    rows:
    - 7 / 2
    - 7 % 2
    - 7.0 / 2
    - 7 / 0
    - 7.0 / 0
    cols:
    - 결과
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - '3'
      tone: warn
      note: int끼리 나누면 소수점 아래를 버린 몫만 남습니다.
    - row: 0
      col: 1
      items:
      - 정수 나눗셈
      note: 결과 타입도 int입니다.
    - row: 1
      col: 0
      items:
      - '1'
      tone: ok
      note: 나머지입니다. 짝수·홀수 판정(n % 2 == 0)에 자주 씁니다.
    - row: 1
      col: 1
      items:
      - 나머지 연산
      note: 나머지 부호는 왼쪽 피연산자를 따릅니다. -7 % 2는 -1입니다.
    - row: 2
      col: 0
      items:
      - '3.5'
      tone: ok
      note: 한쪽이 double이면 실수 나눗셈입니다.
    - row: 2
      col: 1
      items:
      - 실수 나눗셈
      note: 2가 2.0으로 바뀐 뒤 계산합니다.
    - row: 3
      col: 0
      items:
      - ArithmeticException
      tone: bad
      note: 정수를 0으로 나누면 실행 중 예외가 발생합니다.
    - row: 3
      col: 1
      items:
      - 정수 0 나누기
      note: 컴파일은 되지만 실행하면 프로그램이 멈춥니다.
    - row: 4
      col: 0
      items:
      - Infinity
      tone: warn
      note: 실수는 예외 대신 Infinity를 냅니다. 0.0 / 0은 NaN입니다.
    - row: 4
      col: 1
      items:
      - 실수 0 나누기
      note: 예외가 없어 잘못된 값이 조용히 퍼질 수 있습니다.
  shortcircuit:
    type: sequence
    title: 단축 평가
    actors:
    - 조건식
    - 왼쪽 피연산자
    - 오른쪽 피연산자
    variants:
    - label: '&& 왼쪽이 false'
      steps:
      - from: 0
        to: 1
        label: user != null → false
        note: 왼쪽이 false면 &&의 결과는 이미 false입니다.
      - from: 0
        to: 2
        label: user.isAdmin() 건너뜀
        tone: ok
        note: 오른쪽을 평가하지 않으므로 NullPointerException이 나지 않습니다.
    - label: '& 왼쪽이 false'
      steps:
      - from: 0
        to: 1
        label: user != null → false
        note: '&는 결과가 정해져도 양쪽을 모두 평가합니다.'
      - from: 0
        to: 2
        label: user.isAdmin() 실행
        tone: bad
        note: user가 null이라 NullPointerException이 발생합니다.
    - label: '|| 왼쪽이 true'
      steps:
      - from: 0
        to: 1
        label: cached → true
        note: '||는 한쪽만 true면 결과가 true입니다.'
      - from: 0
        to: 2
        label: loadFromDb() 건너뜀
        tone: ok
        note: 비싼 작업을 생략할 수 있어 가벼운 조건을 왼쪽에 둡니다.
  compound:
    type: choice
    title: 대입 연산자
    options:
    - label: 복합 대입
      tone: ok
      code: |-
        int total = 100;
        total += 50;   // total = total + 50 → 150
        total -= 30;   // 120
        total *= 2;    // 240
      note: 같은 변수를 읽고 다시 저장하는 코드를 짧게 씁니다.
    - label: 숨은 형변환
      tone: warn
      code: |-
        byte b = 10;
        b = b + 1;   // 컴파일 오류 (int 결과)
        b += 1;      // 정상, (byte)(b + 1)
      note: 복합 대입은 결과를 왼쪽 타입으로 자동 형변환합니다. 범위를 넘으면 조용히 잘립니다.
    - label: 우선순위
      tone: info
      code: |-
        int r = 2 + 3 * 4;      // 14
        int s = (2 + 3) * 4;    // 20
        boolean ok = 1 + 1 == 2 && 3 > 1;  // true
      note: 산술 → 비교 → 논리 → 대입 순입니다. 헷갈리면 괄호로 의도를 드러냅니다.
pitfalls:
- title: 문자열 비교에 ==
  symptom: 같은 글자인데 if (input == "yes")가 false입니다.
  cause: ==는 참조형에서 같은 객체인지를 비교합니다.
  fix: 문자열 내용은 input.equals("yes")로 비교합니다.
- title: 출력 문장에서 숫자가 붙어 나옴
  symptom: '"합계: " + a + b가 합이 아니라 숫자를 이어 붙입니다.'
  cause: 왼쪽부터 평가해 문자열이 된 뒤 숫자를 문자로 붙였습니다.
  fix: '"합계: " + (a + b)처럼 괄호로 계산을 먼저 묶습니다.'
- title: 조건식 안의 증감 연산자
  symptom: if (count++ > 3) 같은 코드의 동작을 예측하기 어렵습니다.
  cause: 후위 연산은 비교에 이전 값을 쓰고 나중에 증가합니다.
  fix: 증감은 별도 문장으로 분리해 한 줄에 한 가지 일만 하게 합니다.
quiz:
- q: int a = 3; int b = a++ + 1; 실행 후 a와 b는?
  options:
  - a=4, b=5
  - a=4, b=4
  - a=3, b=4
  - a=3, b=5
  answer: 1
  why: a++의 값은 3이라 b는 4이고, 그 뒤 a가 4가 됩니다.
- q: 10 % 3의 결과는?
  options:
  - '3'
  - '1'
  - '3.33'
  - '0'
  answer: 1
  why: 10을 3으로 나눈 나머지는 1입니다.
- q: str != null && str.length() > 0 에서 str이 null이면?
  options:
  - NullPointerException
  - 'true'
  - false, 오른쪽은 평가 안 함
  - 컴파일 오류
  answer: 2
  why: 왼쪽이 false라 단축 평가로 오른쪽을 건너뜁니다.
checks:
- 'int / int는 몫(int), %는 나머지, 정수 0 나누기는 ArithmeticException'
- '문자열 + 숫자는 문자열 연결, 왼쪽부터 평가하므로 괄호로 계산을 먼저'
- '++a는 증가 후 값, a++는 증가 전 값을 식의 결과로 사용'
- '&&, ||는 단축 평가, &, |는 양쪽 모두 평가'
- '복합 대입(+=)은 자동 형변환 포함, 우선순위가 헷갈리면 괄호'
---

> **짧은 답변 가이드**  
> 연산 결과는 우선순위와 평가 순서로 정해집니다. ++a는 값을 먼저 올린 뒤 그 값을, a++는 올리기 전 값을 식의 결과로 씁니다. &&와 ||는 왼쪽만으로 결과가 정해지면 오른쪽을 평가하지 않는 단축 평가를 하지만, &와 |는 항상 양쪽을 모두 평가합니다.

이 장은 『김영한의 자바 입문』 3장(연산자)의 주제를 따라 직접 다시 정리했습니다.

## 산술 연산자와 정수 나눗셈

`+ - * / %` 중 주의할 것은 나눗셈입니다. int끼리 나누면 몫만 남고(7 / 2 = 3), 나머지는 `%`로 구합니다. 한쪽이라도 double이면 실수 나눗셈이 됩니다. 정수를 0으로 나누면 실행 중 `ArithmeticException`이 발생하고, 실수는 예외 없이 Infinity나 NaN이 됩니다. 타입이 다른 값끼리의 계산 규칙은 [int끼리 나눴는데 왜 소수점이 사라질까?](/articles/java-casting-overflow)에서 자세히 다룹니다.

::lab(w:arithmetic)

## 문자열 더하기와 평가 순서

`+`의 한쪽이 String이면 다른 쪽도 문자열로 바꿔 이어 붙입니다. 같은 우선순위의 연산은 왼쪽부터 처리되므로 문자열이 앞에 나오는지 뒤에 나오는지에 따라 결과가 달라집니다.

::lab(review)

## 증감 연산자 — 전위와 후위

`++`와 `--`는 변수를 1 늘리거나 줄입니다. 단독 문장(`a++;`)일 때는 전위와 후위가 같지만, 다른 식 안에서 쓰면 **식의 값**이 달라집니다. 전위(`++a`)는 증가한 뒤의 값을, 후위(`a++`)는 증가하기 전의 값을 돌려줍니다.

::lab(case)

## 비교 연산자와 논리 연산자

`== != > < >= <=`는 boolean을 돌려줍니다. 기본형은 값을 비교하지만 String 같은 참조형에서 `==`는 같은 객체인지를 비교하므로 내용 비교에는 `equals()`를 씁니다. 이 차이는 [주소와 값은 언제 같다고 판단할까?](/articles/java-equality)에서 이어집니다.

논리 연산자 `&&`(그리고), `||`(또는), `!`(부정)는 boolean을 조합합니다. `&&`는 왼쪽이 false면, `||`는 왼쪽이 true면 오른쪽을 평가하지 않습니다. 이 단축 평가 덕분에 `user != null && user.isAdmin()`처럼 null 검사와 사용을 한 줄에 안전하게 쓸 수 있습니다. 범위 검사는 `10 < x < 20`이 아니라 `x > 10 && x < 20`으로 씁니다.

::lab(w:shortcircuit)

## 대입 연산자와 우선순위

`+=`, `-=`, `*=`, `/=`, `%=`는 계산 결과를 같은 변수에 다시 저장합니다. 복합 대입은 결과를 왼쪽 변수 타입으로 자동 형변환한다는 점이 일반 대입과 다릅니다. 우선순위는 대략 괄호 → 단항(++, !) → 산술(* / % 다음 + -) → 비교 → 논리(&& 다음 ||) → 대입 순입니다. 모두 외우기보다 괄호로 의도를 드러내는 편이 읽기 좋습니다.

::lab(w:compound)

## 꼬리질문과 해설

### i = i++를 실행하면 i는 몇이 될까?

변하지 않습니다. 오른쪽 i++가 이전 값을 식의 결과로 정한 뒤 i를 증가시키지만, 이어서 대입이 그 이전 값을 다시 i에 넣기 때문입니다. 증감은 단독 문장으로 쓰는 것이 안전합니다.

### 실수 비교에 ==를 써도 될까?

0.1 + 0.2 == 0.3은 false입니다. 실수는 2진 근사값이라 오차가 생기므로 Math.abs(a - b) < 1e-9처럼 허용 오차로 비교하거나, 정확해야 하는 금액은 정수나 BigDecimal을 씁니다.
