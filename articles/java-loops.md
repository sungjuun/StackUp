---
slug: "java-loops"
title: "while과 for는 어떤 순서로 반복할까?"
category: "Java"
summary: "반복문은 초기화, 조건 검사, 본문, 증감을 정해진 순서로 되풀이합니다. while·do-while·for의 실행 순서와 break·continue, 중첩 반복, 경계값 실수를 값 변화로 따라갑니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["반복문", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - The for Statement", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/for.html"], ["The Java Tutorials - Branching Statements", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/branch.html"]]
section: ["java-start", "반복문", 10]
exercise:
  title: 1부터 3까지 더하기
  input: 반복 조건
  labels:
  - i
  - sum
  - 조건 결과
  scenarios:
  - option: i <= 3
    stages:
    - action: int i = 1, sum = 0
      why: 초기식은 처음 한 번만 실행됩니다.
      values:
      - '1'
      - '0'
      - '-'
    - action: 1 <= 3 → sum += 1, i++
      why: 조건이 참이라 본문을 실행하고 i를 늘립니다.
      values:
      - '2'
      - '1'
      - 'true'
    - action: 2 <= 3 → sum += 2, i++
      why: 다시 조건을 검사하고 본문을 실행합니다.
      values:
      - '3'
      - '3'
      - 'true'
    - action: 3 <= 3 → sum += 3, i++
      why: 3도 포함되어 마지막 값까지 더합니다.
      values:
      - '4'
      - '6'
      - 'true'
    - action: 4 <= 3 → 종료
      why: 조건이 거짓이면 본문 없이 반복을 끝냅니다.
      values:
      - '4'
      - '6'
      - 'false'
  - option: i < 3
    stages:
    - action: int i = 1, sum = 0
      why: 초기식은 같습니다.
      values:
      - '1'
      - '0'
      - '-'
    - action: 1 < 3 → sum += 1, i++
      why: 참이라 1을 더합니다.
      values:
      - '2'
      - '1'
      - 'true'
    - action: 2 < 3 → sum += 2, i++
      why: 참이라 2를 더합니다.
      values:
      - '3'
      - '3'
      - 'true'
    - action: 3 < 3 → 종료
      why: 3이 빠져 합계가 3이 됩니다. 경계값 한 칸 차이(off-by-one) 오류입니다.
      values:
      - '3'
      - '3'
      - 'false'
review:
  title: break와 continue
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: continue
    input: |-
      for (int i = 1; i <= 5; i++) {
        if (i == 3) continue;
        System.out.print(i + " ");
      }
    output: 1 2 4 5
    explanation: continue는 이번 회차의 남은 본문만 건너뛰고 증감식으로 갑니다.
  - condition: break
    input: |-
      for (int i = 1; i <= 5; i++) {
        if (i == 3) break;
        System.out.print(i + " ");
      }
    output: 1 2
    explanation: break는 반복문 자체를 즉시 빠져나옵니다.
  - condition: 중첩 반복의 break
    input: |-
      for (int i = 1; i <= 2; i++) {
        for (int j = 1; j <= 3; j++) {
          if (j == 2) break;
          System.out.print(i + "-" + j + " ");
        }
      }
    output: 1-1 2-1
    explanation: break는 가장 가까운 안쪽 반복문만 빠져나오고 바깥 반복은 계속됩니다.
widgets:
  order:
    type: sequence
    title: for문 실행 순서
    actors:
    - 초기식
    - 조건식
    - 본문
    - 증감식
    variants:
    - label: for (int i = 0; i < 2; i++)
      steps:
      - from: 0
        to: 1
        label: i = 0
        note: 초기식은 맨 처음 한 번만 실행됩니다.
      - from: 1
        to: 2
        label: 0 < 2 참
        tone: ok
        note: 조건이 참이면 본문을 실행합니다.
      - from: 2
        to: 3
        label: 본문 끝 → i++
        note: 본문을 마친 뒤 증감식이 실행됩니다.
      - from: 3
        to: 1
        label: i = 1, 다시 검사
        note: 증감 후 곧바로 조건식으로 돌아갑니다.
      - from: 1
        to: 2
        label: 1 < 2 참
        tone: ok
        note: 두 번째 회차입니다.
      - from: 2
        to: 3
        label: 본문 끝 → i++
        note: i가 2가 됩니다.
      - from: 3
        to: 1
        label: 2 < 2 거짓
        tone: warn
        note: 반복을 끝냅니다. 본문은 정확히 2번 실행됐습니다.
  kinds:
    type: choice
    title: 어떤 반복문을 쓸까?
    options:
    - label: for
      tone: ok
      code: |-
        for (int i = 1; i <= 10; i++) {
          System.out.println(i);
        }
      note: 반복 횟수가 정해져 있을 때 씁니다. 초기식·조건·증감이 한 줄에 모여 있고 i는 반복문 안에서만 유효합니다.
    - label: while
      tone: ok
      code: |-
        int balance = 10000;
        while (balance >= 3000) {
          balance -= 3000;
        }
      note: 횟수보다 조건이 중요할 때 씁니다. 조건이 처음부터 거짓이면 한 번도 실행하지 않습니다.
    - label: do-while
      tone: info
      code: |-
        int menu;
        do {
          menu = readMenu();
        } while (menu != 0);
      note: 본문을 최소 한 번 실행한 뒤 조건을 검사합니다. 입력을 먼저 받아야 하는 메뉴에 어울립니다.
    - label: 무한 반복 + break
      tone: warn
      code: |-
        while (true) {
          String cmd = read();
          if (cmd.equals("exit")) break;
          handle(cmd);
        }
      note: 종료 시점이 본문 중간에 정해질 때 씁니다. break 조건이 없으면 영원히 돕니다.
  nested:
    type: matrix
    title: 중첩 반복 — 구구단 2~3단 일부
    rows:
    - 바깥 i = 2
    - 바깥 i = 3
    cols:
    - 안쪽 j = 1
    - 안쪽 j = 2
    - 안쪽 j = 3
    cells:
    - row: 0
      col: 0
      items:
      - 2 x 1 = 2
      note: 바깥 반복 1회차에서 안쪽 반복이 처음부터 시작합니다.
    - row: 0
      col: 1
      items:
      - 2 x 2 = 4
      note: 안쪽 j만 증가합니다.
    - row: 0
      col: 2
      items:
      - 2 x 3 = 6
      tone: info
      note: 안쪽 반복이 끝나야 바깥 i가 증가합니다.
    - row: 1
      col: 0
      items:
      - 3 x 1 = 3
      tone: info
      note: 바깥 i가 3이 되면 j는 다시 1부터 시작합니다.
    - row: 1
      col: 1
      items:
      - 3 x 2 = 6
      note: 총 실행 횟수는 바깥 횟수 × 안쪽 횟수입니다.
    - row: 1
      col: 2
      items:
      - 3 x 3 = 9
      tone: ok
      note: 2 × 3 = 6번 본문이 실행됐습니다.
pitfalls:
- title: 끝나지 않는 while
  symptom: 프로그램이 멈추지 않고 CPU를 계속 씁니다.
  cause: 본문에서 조건에 쓰인 변수를 바꾸지 않아 조건이 계속 참입니다.
  fix: 조건 변수가 언젠가 바뀌는지 확인하고, 가능하면 for로 증감을 한 줄에 둡니다.
- title: 마지막 값이 빠짐
  symptom: 1부터 10까지 더했는데 45가 나옵니다.
  cause: i < 10으로 써서 10이 빠졌습니다(off-by-one).
  fix: 포함 여부를 확인해 <=를 쓰고, 첫 값과 마지막 값으로 직접 검산합니다.
- title: 중첩 반복을 한 번에 빠져나오지 못함
  symptom: 안쪽에서 break 했는데 바깥 반복이 계속됩니다.
  cause: break는 가장 가까운 반복문만 종료합니다.
  fix: 메서드로 분리해 return 하거나, 플래그 변수 또는 레이블 break를 씁니다.
quiz:
- q: for (int i = 0; i < 5; i += 2) 의 본문 실행 횟수는?
  options:
  - '2'
  - '3'
  - '5'
  - '6'
  answer: 1
  why: i가 0, 2, 4일 때 실행되고 6에서 끝납니다.
- q: 조건이 처음부터 거짓일 때 do-while 본문은?
  options:
  - 실행 안 됨
  - 한 번 실행
  - 무한 실행
  - 컴파일 오류
  answer: 1
  why: do-while은 본문을 먼저 실행하고 나서 조건을 검사합니다.
- q: continue를 만나면 for문에서 다음에 실행되는 것은?
  options:
  - 초기식
  - 증감식
  - 반복문 다음 문장
  - 본문의 처음
  answer: 1
  why: 남은 본문을 건너뛰고 증감식을 거쳐 조건을 다시 검사합니다.
checks:
- 'for 순서: 초기식(1회) → 조건 → 본문 → 증감 → 조건 …'
- 'while은 조건 먼저, do-while은 본문을 최소 1회 실행'
- 'break는 가장 가까운 반복문 종료, continue는 이번 회차만 건너뜀'
- '중첩 반복: 안쪽이 끝나야 바깥이 한 칸 진행, 실행 횟수는 곱'
- '경계값(<, <=)과 종료 조건을 첫 값·마지막 값으로 검산'
---

> **짧은 답변 가이드**  
> for문은 초기식을 한 번 실행한 뒤 조건 검사 → 본문 → 증감을 조건이 거짓이 될 때까지 되풀이합니다. while은 조건을 먼저 검사해 한 번도 실행하지 않을 수 있고, do-while은 본문을 최소 한 번 실행합니다. 횟수가 정해져 있으면 for, 조건이 중심이면 while을 씁니다.

이 장은 『김영한의 자바 입문』 5장(반복문)의 주제를 따라 직접 다시 정리했습니다.

## 반복문의 네 가지 요소

같은 코드를 여러 번 실행하려면 **어디서 시작할지(초기식), 언제 멈출지(조건), 무엇을 할지(본문), 어떻게 다음으로 갈지(증감)**가 필요합니다. while은 이 요소들을 코드 곳곳에 흩어 쓰고, for는 한 줄에 모아 씁니다.

```java
int i = 1;                 // 초기식
while (i <= 3) {           // 조건
    System.out.println(i); // 본문
    i++;                   // 증감
}

for (int j = 1; j <= 3; j++) {
    System.out.println(j);
}
```

for문에서 증감식은 괄호 안 앞쪽에 적혀 있지만 실행은 본문 **다음**입니다. 실행 순서를 한 단계씩 따라가 보세요.

::lab(w:order)

## 조건 하나가 결과를 바꾼다

반복문에서 가장 흔한 실수는 경계값입니다. `<`와 `<=` 한 글자 차이로 마지막 값이 빠지거나 한 번 더 실행됩니다. 조건을 바꿔 가며 i와 sum이 어떻게 바뀌는지 확인해 보세요.

::lab(case)

## while, do-while, for 고르기

for는 반복 횟수가 정해져 있고 카운터 변수를 반복 안에서만 쓸 때 가장 깔끔합니다. while은 "잔액이 남아 있는 동안"처럼 횟수보다 조건이 중요할 때, do-while은 사용자 입력처럼 본문을 먼저 한 번 실행해야 조건을 판단할 수 있을 때 어울립니다. 종료 시점이 본문 한가운데서 정해지면 `while (true)`와 `break`를 함께 씁니다.

::lab(w:kinds)

## break와 continue

`break`는 반복문을 즉시 빠져나오고, `continue`는 이번 회차의 남은 본문만 건너뛴 뒤 다음 회차로 갑니다. for문에서 continue 뒤에는 증감식이 실행되지만, while문에서 증감을 본문 끝에 두었다면 continue가 증감을 건너뛰어 무한 반복이 될 수 있으니 주의합니다.

::lab(review)

## 중첩 반복

반복문 안에 반복문을 넣으면 바깥 반복 한 회차마다 안쪽 반복이 처음부터 끝까지 실행됩니다. 구구단이나 2차원 표처럼 행과 열을 함께 다룰 때 쓰며, 실행 횟수는 두 반복 횟수의 곱이 됩니다. 안쪽 변수(j)는 바깥 회차가 바뀔 때마다 다시 초기화됩니다.

::lab(w:nested)

## 꼬리질문과 해설

### for문의 i를 반복문 밖에서 쓸 수 없는 이유는?

for 괄호 안에서 선언한 변수는 그 반복문 블록이 스코프입니다. 반복이 끝나면 사라지므로 밖에서 쓰려면 반복문 앞에서 선언해야 합니다. 자세한 규칙은 [변수는 어디까지 살아 있을까?](/articles/java-scope)에서 다룹니다.

### 무한 루프는 언제 일부러 쓸까?

서버가 요청을 계속 기다리거나, 사용자가 종료를 입력할 때까지 메뉴를 반복하는 경우입니다. 이때도 반드시 break나 return 같은 종료 경로를 둡니다.
