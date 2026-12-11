---
slug: "java-method"
title: "메서드는 어떻게 호출되고 값을 돌려줄까?"
category: "Java"
summary: "메서드를 호출하면 새 스택 프레임에 매개변수가 만들어지고, return을 만나면 값을 들고 호출한 위치로 돌아갑니다. 정의 구조, 반환 타입과 return 규칙, 호출 스택, 인수의 형변환을 단계별로 봅니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["메서드 정의와 반환", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - Defining Methods", "https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html"], ["JLS 8.4 Method Declarations", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4"]]
section: ["java-start", "메서드", 10]
exercise:
  title: 호출 스택 추적
  input: 호출 코드
  labels:
  - 스택 (위가 실행 중)
  - 반환된 값
  scenarios:
  - option: int r = add(2, 3)
    stages:
    - action: main 실행 중
      why: 프로그램은 main 프레임 하나로 시작합니다.
      values:
      - main
      - '-'
    - action: add(2, 3) 호출
      why: 새 프레임이 쌓이고 매개변수 a = 2, b = 3이 그 안에 만들어집니다. main은 멈춰 기다립니다.
      values:
      - add(a=2, b=3) / main
      - '-'
    - action: return a + b
      why: 5를 들고 add 프레임이 사라집니다.
      values:
      - main
      - '5'
    - action: r = 5
      why: 호출식 add(2, 3) 자리가 반환값 5로 바뀐 것처럼 대입됩니다.
      values:
      - main (r=5)
      - '5'
  - option: int r = square(add(2, 3))
    stages:
    - action: main 실행 중
      why: 같은 시작입니다.
      values:
      - main
      - '-'
    - action: 인수 add(2, 3) 먼저 호출
      why: square를 부르기 전에 인수 값을 먼저 계산해야 합니다.
      values:
      - add(a=2, b=3) / main
      - '-'
    - action: add가 5 반환
      why: add 프레임이 사라지고 5가 square의 인수가 됩니다.
      values:
      - main
      - '5'
    - action: square(5) 호출
      why: 새 프레임에 n = 5가 만들어집니다.
      values:
      - square(n=5) / main
      - '-'
    - action: return n * n
      why: 25를 반환하고 main으로 돌아갑니다.
      values:
      - main (r=25)
      - '25'
review:
  title: 반환 규칙 확인
  requestLabel: 메서드 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: 모든 경로에서 return
    input: |-
      static String grade(int score) {
        if (score >= 60) return "통과";
        return "재시험";
      }
    output: 정상
    explanation: 어떤 값이 들어와도 반드시 return을 만납니다.
  - condition: 일부 경로에 return 없음
    input: |-
      static String grade(int score) {
        if (score >= 60) return "통과";
        else if (score < 60) return "재시험";
      }
    output: '컴파일 오류: missing return statement'
    explanation: 컴파일러는 조건의 의미를 따지지 않아 두 조건이 모두 거짓인 경로가 있다고 봅니다.
  - condition: void에서 조기 종료
    input: |-
      static void printAge(int age) {
        if (age < 0) {
          System.out.println("잘못된 나이");
          return;
        }
        System.out.println(age + "살");
      }
    output: 정상
    explanation: void 메서드도 값 없는 return으로 중간에 끝낼 수 있습니다.
widgets:
  anatomy:
    type: choice
    title: 메서드 선언의 각 부분
    prompt: 'public static int add(int a, int b) { return a + b; }'
    options:
    - label: public static
      badge: 제어자
      tone: info
      note: 접근 범위와 static 여부입니다. 지금 단계에서는 main에서 바로 부르기 위해 static을 붙입니다.
    - label: int
      badge: 반환 타입
      tone: ok
      note: 돌려줄 값의 타입입니다. 돌려줄 값이 없으면 void를 씁니다.
    - label: add
      badge: 이름
      tone: ok
      note: 무엇을 하는지 드러나는 동사로 짓습니다. 예 calculateTotal, printReport.
    - label: (int a, int b)
      badge: 매개변수
      tone: ok
      note: 호출할 때 넘긴 인수 값을 받는 지역 변수입니다. 개수, 타입, 순서가 맞아야 합니다.
    - label: '{ return a + b; }'
      badge: 본문
      tone: ok
      note: 실제 동작입니다. return은 값을 돌려주며 메서드를 즉시 끝냅니다.
  calls:
    type: sequence
    title: 호출하고 돌아오기
    actors:
    - main
    - discount
    - 콘솔
    variants:
    - label: 반환값이 있는 메서드
      steps:
      - from: 0
        to: 1
        label: discount(10000, 10)
        note: 인수 10000, 10이 매개변수 price, rate에 복사됩니다.
      - from: 1
        to: 1
        label: price * rate / 100
        note: 본문을 실행합니다. main은 이 줄에서 기다립니다.
      - from: 1
        to: 0
        label: return 1000
        tone: ok
        note: 값을 들고 호출한 위치로 돌아갑니다. 매개변수는 프레임과 함께 사라집니다.
      - from: 0
        to: 2
        label: println(10000 - 1000)
        note: 반환값을 이용해 다음 계산을 이어 갑니다.
    - label: 반환값을 무시
      steps:
      - from: 0
        to: 1
        label: discount(10000, 10);
        note: 반환값을 변수에 받지 않고 문장으로만 호출했습니다.
      - from: 1
        to: 0
        label: return 1000
        tone: warn
        note: 반환값이 버려집니다. 컴파일 오류는 아니지만 계산 결과가 사용되지 않습니다.
  convert:
    type: matrix
    title: 인수와 매개변수 타입
    rows:
    - printDouble(double x)에 int 5
    - printInt(int x)에 double 5.0
    - printInt(int x)에 (int) 5.7
    cols:
    - 결과
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 정상, x = 5.0
      tone: ok
      note: 작은 범위에서 큰 범위로 자동 형변환됩니다.
    - row: 0
      col: 1
      items:
      - 대입 규칙과 같음
      note: 인수 전달은 매개변수에 값을 대입하는 것과 같습니다.
    - row: 1
      col: 0
      items:
      - 컴파일 오류
      tone: bad
      note: 큰 범위에서 작은 범위로는 자동으로 바뀌지 않습니다.
    - row: 1
      col: 1
      items:
      - 값 손실 가능성
      note: 컴파일러가 소수점 손실을 막습니다.
    - row: 2
      col: 0
      items:
      - 정상, x = 5
      tone: warn
      note: 명시적으로 바꿔 넘기면 호출됩니다. 소수점 아래는 버려집니다.
    - row: 2
      col: 1
      items:
      - 개발자가 손실을 감수
      note: 형변환은 호출하는 쪽에서 의도를 드러내야 합니다.
pitfalls:
- title: missing return statement
  symptom: if와 else if 모두에 return이 있는데 컴파일 오류가 납니다.
  cause: 컴파일러는 모든 조건이 거짓인 경로가 있다고 판단합니다.
  fix: 마지막 분기를 else로 바꾸거나 메서드 끝에 return을 둡니다.
- title: 메서드 안에서 바꾼 값이 반영되지 않음
  symptom: 매개변수 값을 바꿨는데 호출한 쪽 변수는 그대로입니다.
  cause: 매개변수는 인수 값을 복사한 새 지역 변수입니다.
  fix: 바뀐 값을 return으로 돌려주고 호출한 쪽에서 다시 대입합니다.
- title: 같은 코드 복사
  symptom: 할인 계산식이 여러 곳에 복사되어 한 곳만 고쳐집니다.
  cause: 반복되는 로직을 메서드로 분리하지 않았습니다.
  fix: 한 가지 일을 하는 메서드로 뽑아 이름을 붙이고 여러 곳에서 호출합니다.
quiz:
- q: 반환값이 없는 메서드의 반환 타입은?
  options:
  - 'null'
  - void
  - empty
  - 생략한다
  answer: 1
  why: 돌려줄 값이 없으면 void로 선언합니다.
- q: return 문 뒤에 같은 블록의 코드가 있으면?
  options:
  - 이어서 실행된다
  - 경고만 난다
  - 도달할 수 없어 컴파일 오류
  - 다음 호출 때 실행된다
  answer: 2
  why: return은 메서드를 즉시 끝내므로 바로 뒤 문장은 unreachable statement 오류입니다.
- q: square(add(1, 2))에서 먼저 실행되는 메서드는?
  options:
  - square
  - add
  - 동시에 실행
  - 정해지지 않음
  answer: 1
  why: 인수 값을 먼저 계산해야 square를 호출할 수 있습니다.
checks:
- '선언 = 제어자 + 반환 타입 + 이름 + (매개변수) + { 본문 }'
- '호출 시 새 스택 프레임, 인수 값이 매개변수에 복사'
- 'return은 값을 돌려주며 즉시 종료, 반환 타입이 있으면 모든 경로에 return'
- 'void 메서드도 return;으로 조기 종료 가능'
- '인수는 대입 규칙대로 자동 형변환(작은 → 큰), 반대는 명시적 변환'
---

> **짧은 답변 가이드**  
> 메서드를 호출하면 호출 스택에 새 프레임이 쌓이고, 넘긴 인수 값이 매개변수라는 새 지역 변수에 복사됩니다. 본문이 return을 만나면 그 값을 들고 프레임이 사라지면서 호출한 위치로 돌아가고, 호출식 자리에 반환값이 놓인 것처럼 다음 계산이 이어집니다. 반환 타입이 있는 메서드는 모든 실행 경로에서 return이 필요합니다.

이 장은 『김영한의 자바 입문』 9장(메서드)의 주제를 따라 직접 다시 정리했습니다. 값 전달과 오버로딩은 [메서드에서 바꾼 값이 호출한 쪽에는 왜 안 바뀔까?](/articles/java-pass-by-value)에서 이어집니다.

## 왜 메서드로 나눌까

할인 금액을 구하는 식이 주문, 장바구니, 영수증 세 곳에 복사되어 있다면 할인 정책이 바뀔 때 세 곳을 모두 고쳐야 합니다. 이 식을 `discount(price, rate)`라는 메서드로 분리하면 한 곳만 바꾸면 되고, 호출하는 쪽은 이름만 보고 무엇을 하는지 알 수 있습니다. 메서드는 **중복을 없애고 코드에 이름을 붙이는 도구**입니다.

## 메서드의 구조

```java
public static int discount(int price, int rate) {
    return price * rate / 100;
}

int amount = discount(10000, 10); // 1000
```

선언부의 각 부분을 눌러 역할을 확인해 보세요. 메서드를 정의할 때 받는 변수를 **매개변수(parameter)**, 호출할 때 넘기는 값을 **인수(argument)**라고 합니다.

::lab(w:anatomy)

## 호출과 반환의 흐름

메서드를 호출하면 호출한 쪽은 그 줄에서 멈추고 메서드 본문이 실행됩니다. return을 만나면 값이 호출한 위치로 돌아오고, 호출식 `discount(10000, 10)`이 반환값 1000으로 바뀐 것처럼 계산이 이어집니다. 반환값을 변수에 받지 않으면 그 값은 그냥 버려집니다.

::lab(w:calls)

이 과정은 JVM의 호출 스택에 프레임이 쌓이고 빠지는 것으로 설명할 수 있습니다. 호출이 중첩되면 안쪽 인수부터 계산되어 프레임이 차례로 쌓였다가 사라집니다. 호출 코드를 바꿔 가며 스택 변화를 따라가 보세요. 스택 프레임의 구조는 [클래스 파일은 JVM에서 어떻게 실행될까?](/articles/jvm-runtime)에서 더 깊게 다룹니다.

::lab(case)

## 반환 타입과 return 규칙

반환 타입이 void가 아니면 어떤 입력이 와도 반드시 return을 만나야 합니다. 컴파일러는 조건식의 의미를 해석하지 않으므로 `if`와 `else if`로 모든 경우를 덮었다고 생각해도 마지막에 else나 return이 없으면 오류를 냅니다. void 메서드에서도 `return;`으로 조건이 맞지 않을 때 일찍 끝낼 수 있어, 깊은 if 중첩을 줄이는 데 유용합니다.

::lab(review)

## 인수와 형변환

인수를 매개변수에 넘기는 것은 매개변수에 값을 대입하는 것과 같습니다. 그래서 대입 규칙이 그대로 적용됩니다. double 매개변수에 int를 넘기면 자동으로 바뀌지만, int 매개변수에 double을 넘기면 컴파일 오류가 나고 `(int)`로 명시해야 합니다.

::lab(w:convert)

## 꼬리질문과 해설

### 메서드 이름이 같아도 되는 경우는?

매개변수의 타입, 개수, 순서가 다르면 같은 이름의 메서드를 여러 개 정의할 수 있습니다(오버로딩). 반환 타입만 다른 것은 허용되지 않습니다. 호출 시 정확히 맞는 메서드가 없으면 자동 형변환으로 맞출 수 있는 메서드를 찾습니다.

### 메서드는 얼마나 작게 나눠야 할까?

메서드 하나는 한 가지 일만 하도록 나누는 것이 기본입니다. 이름에 "그리고"가 들어가야 설명된다면 두 메서드로 나눌 신호입니다.
