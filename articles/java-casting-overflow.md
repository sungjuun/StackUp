---
slug: "java-casting-overflow"
title: "int끼리 나눴는데 왜 소수점이 사라질까?"
category: "Java"
summary: "자바는 연산 전에 두 피연산자의 타입을 맞추고 결과도 그 타입으로 냅니다. 자동·명시적 형변환, 정수 나눗셈, 오버플로가 생기는 원리를 봅니다."
minutes: 10
date: "2026-12-10"
published: true
tags: ["형변환과 오버플로", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["JLS 5.1 Kinds of Conversion", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-5.html#jls-5.1"]]
section: ["java", "자바 기초 문법", 10]
exercise:
  title: 평균 계산 실습
  input: 계산식
  labels:
  - 계산 타입
  - 평균 결과
  scenarios:
  - option: sum / count
    stages:
    - action: int sum = 7, count = 2
      why: 두 값 모두 int입니다.
      values:
      - int / int
      - '-'
    - action: double avg = sum / count
      why: int로 나눈 3을 double로 바꿉니다.
      values:
      - int / int
      - '3.0'
  - option: (double) sum / count
    stages:
    - action: int sum = 7, count = 2
      why: 두 값 모두 int입니다.
      values:
      - int / int
      - '-'
    - action: double avg = (double) sum / count
      why: sum을 먼저 double로 바꿔 실수 나눗셈을 합니다.
      values:
      - double / double
      - '3.5'
review:
  title: 큰 수 곱셈
  requestLabel: 코드
  resultLabel: 실행 결과
  examples:
  - condition: int 곱을 long에 대입
    input: 'int a = 100_000, b = 100_000;

      long r = a * b;'
    output: '1410065408'
    explanation: a * b가 int로 계산되며 오버플로가 난 뒤 long으로 바뀝니다.
  - condition: 곱하기 전에 long 변환
    input: 'int a = 100_000, b = 100_000;

      long r = (long) a * b;'
    output: '10000000000'
    explanation: a를 long으로 바꿔 long 곱셈이 됩니다.
widgets:
  widen:
    type: choice
    title: 대입 시 형변환
    options:
    - label: 작은 → 큰 범위
      tone: ok
      code: 'int i = 100;

        long l = i;      // 자동 형변환

        double d = l;    // 100.0'
      note: 값 손실이 없어 컴파일러가 자동으로 바꿉니다.
    - label: 큰 → 작은 범위
      tone: warn
      code: 'double d = 10.7;

        int i = (int) d; // 10 (소수점 버림)'
      note: 명시적 형변환이 필요하고 소수점 아래가 버려집니다.
    - label: 형변환 누락
      tone: bad
      code: 'long l = 5L;

        int i = l;       // 컴파일 오류'
      note: 값이 잘릴 수 있으므로 컴파일러가 막습니다.
  promote:
    type: matrix
    title: 연산 결과 타입
    rows:
    - 3 / 2
    - 3 / 2.0
    - (double) 3 / 2
    - (double) (3 / 2)
    cols:
    - 계산 타입
    - 결과
    cells:
    - row: 0
      col: 0
      items:
      - int / int
      tone: info
      note: 둘 다 int입니다.
    - row: 0
      col: 1
      items:
      - '1'
      tone: bad
      note: 소수점이 버려집니다.
    - row: 1
      col: 0
      items:
      - double / double
      tone: info
      note: 2가 2.0으로 바뀝니다.
    - row: 1
      col: 1
      items:
      - '1.5'
      tone: ok
      note: 실수 나눗셈입니다.
    - row: 2
      col: 0
      items:
      - double / double
      tone: info
      note: 3을 먼저 바꿉니다.
    - row: 2
      col: 1
      items:
      - '1.5'
      tone: ok
      note: 형변환이 나눗셈보다 먼저입니다.
    - row: 3
      col: 0
      items:
      - int / int 후 변환
      tone: info
      note: 괄호 안이 먼저 계산됩니다.
    - row: 3
      col: 1
      items:
      - '1.0'
      tone: bad
      note: 이미 잘린 1을 바꿉니다.
  overflow:
    type: sequence
    title: int 최댓값 + 1
    actors:
    - 코드
    - int 변수 (32비트)
    - 결과
    variants:
    - label: 오버플로
      steps:
      - from: 0
        to: 1
        label: int x = 2147483647
        note: 0111...1, 부호 비트 0입니다.
      - from: 0
        to: 1
        label: x + 1
        tone: warn
        note: 올림이 부호 비트까지 넘어갑니다.
      - from: 1
        to: 2
        label: '-2147483648'
        tone: bad
        note: 1000...0이 되어 최솟값이 됩니다. 예외는 없습니다.
    - label: long 사용
      steps:
      - from: 0
        to: 1
        label: long x = 2147483647L
        note: 64비트에 담습니다.
      - from: 1
        to: 2
        label: x + 1 = 2147483648
        tone: ok
        note: 범위 안이라 정상입니다.
  floating:
    type: choice
    title: 금액 계산
    options:
    - label: double
      tone: bad
      code: 'double a = 0.1 + 0.2;

        a == 0.3          // false

        // 0.30000000000000004'
      note: 2진수로 0.1을 정확히 표현할 수 없습니다.
    - label: BigDecimal
      tone: ok
      code: 'new BigDecimal("0.1").add(new BigDecimal("0.2"))

        // 0.3'
      note: 10진수 그대로 계산합니다. 문자열로 생성합니다.
    - label: 원 단위 long
      tone: ok
      code: long won = 1_000 + 2_500;   // 3500
      note: 소수점이 없는 화폐 단위는 정수로 다룹니다.
pitfalls:
- title: 평균이나 비율이 항상 0
  symptom: 성공률이 0%로만 나옵니다.
  cause: success / total이 정수 나눗셈이라 1보다 작은 값은 0이 됩니다.
  fix: 한쪽을 double로 바꾸거나 100을 먼저 곱합니다.
- title: 합계가 갑자기 음수
  symptom: 누적 금액이나 조회 수가 음수로 바뀝니다.
  cause: int 범위를 넘어 오버플로가 났습니다.
  fix: long을 쓰고 필요하면 Math.addExact로 넘침을 감지합니다.
- title: 금액 계산에서 1원 오차
  symptom: 합계가 기대값과 1원씩 다릅니다.
  cause: double의 2진 근사 오차가 누적됐습니다.
  fix: BigDecimal이나 원 단위 long으로 계산합니다.
quiz:
- q: double d = 7 / 2; 의 d 값은?
  options:
  - '3.5'
  - '3.0'
  - '4.0'
  - 컴파일 오류
  answer: 1
  why: 7 / 2가 int 3으로 계산된 뒤 3.0이 됩니다.
- q: (int) 9.9 의 결과는?
  options:
  - '10'
  - '9.9'
  - 오류
  - '9'
  answer: 3
  why: 실수를 정수로 바꾸면 소수점 아래를 버립니다.
- q: int 최댓값에 1을 더하면?
  options:
  - 예외 발생
  - 최댓값 유지
  - long으로 자동 확장
  - int 최솟값
  answer: 3
  why: 오류 없이 반대편 끝으로 넘어갑니다.
checks:
- '자동 형변환: 작은 범위 → 큰 범위는 자동, 반대는 (타입) 명시'
- '실수 → 정수: 반올림이 아니라 소수점 버림'
- '연산 타입: 큰 범위 타입으로 맞춰 계산, int / int는 int'
- '오버플로: 범위를 넘으면 예외 없이 반대편 끝, long·Math.addExact로 대비'
- '실수 오차: double은 근사값, 금액은 BigDecimal·long'
---

> **짧은 답변 가이드**  
> 작은 범위 타입을 큰 범위 타입에 넣는 것은 자동으로 변환되지만 반대는 값이 잘릴 수 있어 (int)처럼 명시해야 합니다. 연산은 두 피연산자 중 큰 타입으로 맞춰 실행되므로 int / int는 int 결과를 내고, 타입 범위를 넘는 결과는 오류 없이 반대쪽 끝으로 넘어가는 오버플로가 됩니다.

## 자동 형변환과 명시적 형변환

자바의 숫자 타입은 표현 범위가 byte < short < int < long < float < double 순서입니다. 작은 범위의 값을 큰 범위 변수에 대입하면 값이 손실될 일이 없으므로 컴파일러가 자동으로 바꿔 줍니다(`long l = intValue;`). 반대로 큰 범위를 작은 범위에 넣으면 값이 잘릴 수 있어 컴파일 오류가 나고, 개발자가 `(int) 10.7`처럼 직접 형변환을 적어야 합니다. 실수를 정수로 바꾸면 반올림이 아니라 소수점 아래를 버려 10이 됩니다.

::lab(w:widen)

## 연산 시 타입 맞추기와 정수 나눗셈

자바는 서로 다른 타입끼리 연산할 수 없으므로 연산 전에 더 큰 범위 타입으로 맞춥니다. `int + long`은 long, `int * double`은 double로 계산됩니다. 그래서 `3 / 2`는 두 값이 모두 int라 결과도 int인 1이 되고, `3 / 2.0`이나 `(double) 3 / 2`는 1.5가 됩니다. 결과를 double 변수에 담아도 `double d = 3 / 2;`는 이미 int로 계산된 1을 1.0으로 바꿀 뿐입니다. byte·short끼리의 연산은 int로 올려 계산되므로 `byte c = a + b;`는 컴파일 오류가 납니다.

::lab(w:promote)

평균을 구하는 식을 계산 순서별로 바꿔 가며 결과를 비교해 보세요.

::lab(case)

## 오버플로 — 범위를 넘으면 반대편으로

int는 약 -21억에서 +21억(2^31 - 1 = 2,147,483,647)까지 담습니다. 최댓값에 1을 더하면 예외 없이 최솟값 -2,147,483,648이 됩니다. 2진수의 맨 앞 부호 비트까지 올림이 넘어가기 때문입니다. 금액 합계나 밀리초 계산처럼 커질 수 있는 값은 처음부터 long을 쓰고, `int * int`를 long에 담을 때는 `(long) a * b`처럼 곱하기 전에 바꿔야 합니다. 오버플로를 예외로 잡고 싶으면 `Math.addExact`, `Math.multiplyExact`를 씁니다.

::lab(w:overflow)

큰 수를 곱하는 코드를 작성 방식별로 실행한 결과를 확인해 보세요.

::lab(review)

## 실수의 오차와 금액 계산

float와 double은 2진수로 소수를 근사해 저장하므로 `0.1 + 0.2`가 0.30000000000000004가 됩니다. 비교할 때 `==` 대신 작은 오차 범위로 비교하고, 금액처럼 정확해야 하는 계산은 원 단위 long이나 `BigDecimal`을 씁니다. BigDecimal은 `new BigDecimal("0.1")`처럼 문자열로 만들어야 근사값이 들어가지 않습니다.

::lab(w:floating)

## 꼬리질문과 해설

### char와 int를 더하면 어떻게 될까?

char는 유니코드 번호를 가진 정수 타입이라 int로 올라가 계산됩니다. 'A' + 1은 66이며 문자로 보려면 (char) ('A' + 1)처럼 다시 바꿔야 합니다.

### 문자열과 숫자를 더하면?

한쪽이 String이면 + 는 문자열 연결이 됩니다. "합계=" + 1 + 2는 "합계=12"가 되므로 숫자 덧셈을 괄호로 먼저 묶어야 합니다.
