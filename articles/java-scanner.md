---
slug: "java-scanner"
title: "Scanner에서 nextInt 다음 nextLine이 왜 빈 문자열일까?"
category: "Java"
summary: "Scanner는 키보드 입력을 버퍼에 모아 두고 메서드마다 다른 단위로 꺼냅니다. nextInt가 남기는 줄바꿈, 타입 불일치 예외, 종료 조건이 있는 반복 입력을 버퍼 상태로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["Scanner 입력", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["java.util.Scanner (Java SE 21 API)", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Scanner.html"]]
section: ["java-start", "훈련", 10]
exercise:
  title: 나이와 이름 입력
  input: 읽는 방법
  labels:
  - 입력 버퍼
  - age
  - name
  scenarios:
  - option: nextInt 후 nextLine
    stages:
    - action: 사용자가 20 입력 후 Enter
      why: 키보드 입력은 줄바꿈 문자까지 버퍼에 쌓입니다.
      values:
      - 20⏎
      - '-'
      - '-'
    - action: age = sc.nextInt()
      why: nextInt는 숫자 토큰만 읽고 뒤의 줄바꿈은 버퍼에 남깁니다.
      values:
      - ⏎
      - '20'
      - '-'
    - action: name = sc.nextLine()
      why: 버퍼에 남은 줄바꿈까지를 한 줄로 읽어 즉시 빈 문자열을 반환합니다. 사용자는 이름을 입력할 기회가 없습니다.
      values:
      - (비어 있음)
      - '20'
      - '""'
  - option: 모두 nextLine 후 변환
    stages:
    - action: 사용자가 20 입력 후 Enter
      why: 같은 입력입니다.
      values:
      - 20⏎
      - '-'
      - '-'
    - action: age = Integer.parseInt(sc.nextLine())
      why: 줄 전체를 읽고 줄바꿈도 소비합니다. 문자열 "20"을 정수로 바꿉니다.
      values:
      - (비어 있음)
      - '20'
      - '-'
    - action: 사용자가 김자바 입력 후 Enter
      why: 버퍼가 비어 있어 nextLine이 새 입력을 기다립니다.
      values:
      - 김자바⏎
      - '20'
      - '-'
    - action: name = sc.nextLine()
      why: 줄 하나를 읽고 줄바꿈은 버립니다.
      values:
      - (비어 있음)
      - '20'
      - 김자바
review:
  title: 입력에 따른 결과
  requestLabel: 입력
  resultLabel: 결과
  examples:
  - condition: nextInt에 문자 입력
    input: abc
    output: InputMismatchException
    explanation: 다음 토큰이 정수 형식이 아니면 예외가 발생합니다. 잘못된 토큰은 버퍼에 그대로 남습니다.
  - condition: nextInt에 공백 구분 입력
    input: 10 20
    output: 'a = 10, b = 20 (nextInt 두 번)'
    explanation: next 계열은 공백과 줄바꿈을 구분자로 토큰을 하나씩 꺼냅니다.
  - condition: nextLine에 공백 포함 입력
    input: 김 자바
    output: '"김 자바"'
    explanation: nextLine은 공백을 포함해 줄 끝까지 읽습니다. next()라면 "김"만 읽습니다.
widgets:
  buffer:
    type: sequence
    title: 키보드에서 변수까지
    actors:
    - 사용자
    - System.in 버퍼
    - Scanner
    - 프로그램
    variants:
    - label: nextInt 한 번
      steps:
      - from: 2
        to: 1
        label: 읽을 데이터 요청
        note: 버퍼가 비어 있으면 프로그램이 입력을 기다리며 멈춥니다.
      - from: 0
        to: 1
        label: 42⏎
        note: Enter를 눌러야 한 줄이 버퍼로 넘어갑니다.
      - from: 1
        to: 2
        label: 토큰 "42"
        note: 공백·줄바꿈을 구분자로 다음 토큰을 자릅니다.
      - from: 2
        to: 3
        label: int 42 반환
        tone: ok
        note: 문자열 "42"를 정수로 변환해 돌려줍니다. 줄바꿈은 버퍼에 남습니다.
  methods:
    type: matrix
    title: 메서드별 읽는 단위
    rows:
    - nextLine()
    - next()
    - nextInt()
    - nextDouble()
    cols:
    - 읽는 범위
    - 줄바꿈 처리
    cells:
    - row: 0
      col: 0
      items:
      - 줄 끝까지 (공백 포함)
      tone: ok
      note: 문장이나 공백 있는 이름을 받을 때 씁니다.
    - row: 0
      col: 1
      items:
      - 소비하고 버림
      tone: ok
      note: 다음 읽기가 새 줄에서 시작합니다.
    - row: 1
      col: 0
      items:
      - 공백 전까지 한 단어
      note: 앞쪽 공백은 건너뜁니다.
    - row: 1
      col: 1
      items:
      - 남김
      tone: warn
      note: 뒤에 nextLine이 오면 남은 부분을 읽습니다.
    - row: 2
      col: 0
      items:
      - 정수 토큰 하나
      note: 형식이 다르면 InputMismatchException입니다.
    - row: 2
      col: 1
      items:
      - 남김
      tone: warn
      note: 바로 nextLine을 부르면 빈 문자열이 됩니다.
    - row: 3
      col: 0
      items:
      - 실수 토큰 하나
      note: 정수 입력도 실수로 받아 줍니다.
    - row: 3
      col: 1
      items:
      - 남김
      tone: warn
      note: nextInt와 같은 주의가 필요합니다.
  loop:
    type: choice
    title: 반복 입력 종료 방법
    options:
    - label: 종료 값 확인
      tone: ok
      code: |-
        int sum = 0, count = 0;
        while (true) {
          int n = sc.nextInt();
          if (n == -1) break;    // 종료 값
          sum += n;
          count++;
        }
        System.out.println((double) sum / count);
      note: 종료 값을 정해 break로 빠져나옵니다. 종료 값은 합계에 넣지 않도록 검사를 먼저 합니다.
    - label: 개수를 먼저 입력
      tone: ok
      code: |-
        int size = sc.nextInt();
        int sum = 0;
        for (int i = 0; i < size; i++) {
          sum += sc.nextInt();
        }
      note: 반복 횟수를 알면 for문으로 씁니다.
    - label: 종료 조건 없음
      tone: bad
      code: |-
        while (true) {
          sum += sc.nextInt();
        }
        System.out.println(sum); // 도달 불가
      note: 빠져나갈 경로가 없어 컴파일러가 unreachable statement로 막습니다.
pitfalls:
- title: 이름 입력이 건너뛰어짐
  symptom: 나이를 입력하자마자 이름 입력 없이 다음 줄이 출력됩니다.
  cause: nextInt가 남긴 줄바꿈을 nextLine이 읽었습니다.
  fix: 숫자를 읽은 뒤 sc.nextLine()을 한 번 호출해 비우거나, 모두 nextLine으로 읽고 Integer.parseInt로 바꿉니다.
- title: 잘못된 입력 뒤 무한 반복
  symptom: 문자를 한 번 입력하자 예외 처리 반복문이 끝없이 돕니다.
  cause: InputMismatchException이 나도 잘못된 토큰이 버퍼에 남아 계속 다시 읽힙니다.
  fix: 예외 처리에서 sc.nextLine()으로 버퍼를 비우거나 hasNextInt()로 먼저 확인합니다.
- title: 평균 계산이 정수로 나옴
  symptom: 합계 7, 개수 2인데 평균이 3입니다.
  cause: int / int 정수 나눗셈입니다.
  fix: (double) sum / count처럼 한쪽을 double로 바꿉니다.
quiz:
- q: nextInt() 다음에 바로 nextLine()을 호출하면?
  options:
  - 다음 줄을 기다린다
  - 빈 문자열을 반환한다
  - 예외가 발생한다
  - 같은 숫자를 다시 읽는다
  answer: 1
  why: nextInt가 남긴 줄바꿈까지를 한 줄로 읽습니다.
- q: 입력 "홍 길동"을 next()로 읽으면?
  options:
  - 홍 길동
  - 홍
  - 길동
  - 예외
  answer: 1
  why: next()는 공백 전까지 한 토큰만 읽습니다.
- q: 정수 입력 전에 형식을 확인하는 메서드는?
  options:
  - hasNext()
  - hasNextInt()
  - isInt()
  - canRead()
  answer: 1
  why: hasNextInt()는 다음 토큰을 정수로 읽을 수 있는지 소비 없이 확인합니다.
checks:
- 'Scanner(System.in)은 키보드 입력을 버퍼에서 꺼냄, 버퍼가 비면 대기'
- 'nextLine은 줄 끝까지 읽고 줄바꿈 소비, next·nextInt는 토큰만 읽고 줄바꿈 남김'
- 'nextInt 후 nextLine 문제: 버퍼 비우기 또는 nextLine + parseInt'
- '형식이 틀리면 InputMismatchException, hasNextInt로 사전 확인'
- '반복 입력은 종료 값 + break, 평균은 (double) 변환'
---

> **짧은 답변 가이드**  
> Scanner는 사용자가 Enter를 누른 줄을 버퍼에 담아 두고 메서드마다 다른 단위로 꺼냅니다. nextInt는 숫자만 읽고 줄바꿈을 버퍼에 남기기 때문에, 바로 이어 부른 nextLine은 그 줄바꿈을 읽고 빈 문자열을 돌려줍니다. 숫자 뒤에 nextLine을 한 번 더 호출해 비우거나, 처음부터 nextLine으로 읽고 Integer.parseInt로 변환하면 해결됩니다.

이 장은 『김영한의 자바 입문』 7장(훈련)의 주제를 따라, 입력을 받아 지금까지 배운 문법을 조합하는 과정을 직접 다시 정리했습니다.

## Scanner로 입력 받기

지금까지는 값을 코드에 직접 적었지만, 실제 프로그램은 사용자 입력에 따라 동작합니다. `System.in`은 키보드 입력이고, `Scanner`는 그 입력을 원하는 타입으로 꺼내 주는 도구입니다.

```java
import java.util.Scanner;

Scanner sc = new Scanner(System.in);
System.out.print("가격: ");
int price = sc.nextInt();
System.out.print("수량: ");
int quantity = sc.nextInt();
System.out.println("합계: " + (price * quantity));
```

`nextXxx()`를 호출하면 읽을 데이터가 생길 때까지 프로그램이 멈춰 기다립니다. 사용자가 Enter를 누르면 그 줄이 버퍼로 넘어오고, Scanner가 필요한 만큼 잘라서 변환합니다.

::lab(w:buffer)

## 메서드마다 읽는 단위가 다르다

`nextLine()`은 줄 끝까지(공백 포함) 읽고 줄바꿈을 버립니다. 반면 `next()`, `nextInt()`, `nextDouble()`은 공백과 줄바꿈을 구분자로 삼아 **토큰** 하나만 읽고, 토큰 뒤의 줄바꿈은 버퍼에 남겨 둡니다.

::lab(w:methods)

이 차이 때문에 숫자를 읽은 직후 nextLine을 부르면 남아 있던 줄바꿈만 읽고 끝납니다. 읽는 방법을 바꿔 가며 버퍼와 변수 상태를 비교해 보세요.

::lab(case)

입력 형식이 맞지 않으면 예외가 발생하고, 공백이 포함되면 메서드에 따라 읽는 범위가 달라집니다.

::lab(review)

## 반복해서 입력 받기

여러 값을 입력받아 합계와 평균을 내려면 반복문과 종료 조건이 필요합니다. 입력 개수를 알 수 없으면 `while (true)`와 종료 값(예: -1)을 확인하는 `break`를 함께 쓰고, 개수를 먼저 받을 수 있으면 for문을 씁니다. 종료 값 검사는 합계에 더하기 **전에** 해야 종료 값이 계산에 섞이지 않습니다. 평균은 [정수 나눗셈](/articles/java-casting-overflow)을 피하려고 `(double)`로 바꿔 계산합니다.

::lab(w:loop)

## 꼬리질문과 해설

### Scanner를 close()하면 무엇이 닫힐까?

Scanner를 닫으면 감싸고 있던 System.in도 함께 닫힙니다. 이후 같은 프로그램에서 새 Scanner로 키보드를 다시 읽을 수 없으므로, 콘솔 입력용 Scanner는 하나만 만들어 프로그램 끝까지 재사용합니다.

### 입력이 많을 때도 Scanner가 적합할까?

Scanner는 정규식으로 토큰을 해석해 편하지만 느립니다. 수십만 줄을 읽는 알고리즘 문제나 대용량 처리에서는 BufferedReader로 줄을 읽고 직접 나누는 방식이 훨씬 빠릅니다.
