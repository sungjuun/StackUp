---
slug: "java-array"
title: "배열 변수에는 무엇이 들어 있을까?"
category: "Java"
summary: "배열은 같은 타입 값을 연속으로 담는 객체이고, 배열 변수에는 그 위치를 가리키는 참조값이 들어 있습니다. 생성과 기본값, 인덱스와 length, 2차원 배열, 향상된 for문을 메모리 상태로 봅니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["배열", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The Java Tutorials - Arrays", "https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html"], ["JLS Chapter 10 Arrays", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-10.html"]]
section: ["java-start", "배열", 10]
exercise:
  title: 배열 생성과 공유
  input: 코드 흐름
  labels:
  - scores 변수
  - copy 변수
  - 힙의 배열
  scenarios:
  - option: 생성 후 대입
    stages:
    - action: int[] scores;
      why: 배열을 가리킬 변수만 선언했습니다. 아직 배열은 없습니다.
      values:
      - (초기화 전)
      - '-'
      - '-'
    - action: scores = new int[3];
      why: 힙에 int 3칸짜리 배열을 만들고 기본값 0으로 채운 뒤 그 참조값을 저장합니다.
      values:
      - '@x01'
      - '-'
      - '@x01 [0, 0, 0]'
    - action: scores[0] = 90; scores[2] = 70;
      why: 참조값을 따라가 인덱스 위치의 칸을 바꿉니다.
      values:
      - '@x01'
      - '-'
      - '@x01 [90, 0, 70]'
  - option: 다른 변수에 대입
    stages:
    - action: int[] scores = {90, 80, 70};
      why: 생성과 초기화를 한 번에 합니다. 길이는 값 개수로 정해집니다.
      values:
      - '@x01'
      - '-'
      - '@x01 [90, 80, 70]'
    - action: int[] copy = scores;
      why: 배열이 복사되는 것이 아니라 참조값 @x01만 복사됩니다.
      values:
      - '@x01'
      - '@x01'
      - '@x01 [90, 80, 70]'
    - action: copy[0] = 0;
      why: 두 변수가 같은 배열을 가리키므로 scores[0]도 0으로 보입니다.
      values:
      - '@x01'
      - '@x01'
      - '@x01 [0, 80, 70]'
review:
  title: 배열 코드 실행 결과
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 마지막 인덱스 다음
    input: |-
      int[] arr = new int[3];
      arr[3] = 10;
    output: ArrayIndexOutOfBoundsException
    explanation: 길이가 3이면 인덱스는 0, 1, 2입니다. 실행 중 예외가 발생합니다.
  - condition: 배열을 바로 출력
    input: |-
      int[] arr = {1, 2, 3};
      System.out.println(arr);
    output: '[I@1b6d3586 같은 값'
    explanation: 배열 객체의 참조 정보가 출력됩니다. 내용은 Arrays.toString(arr)로 봅니다.
  - condition: 향상된 for문에서 값 변경
    input: |-
      int[] arr = {1, 2, 3};
      for (int v : arr) v = v * 10;
      System.out.println(Arrays.toString(arr));
    output: '[1, 2, 3]'
    explanation: v는 요소 값을 복사한 지역 변수라 배열은 바뀌지 않습니다.
widgets:
  defaults:
    type: matrix
    title: new로 만든 배열의 기본값
    rows:
    - int[], long[]
    - double[]
    - boolean[]
    - String[]
    cols:
    - 기본값
    - 의미
    cells:
    - row: 0
      col: 0
      items:
      - '0'
      tone: info
      note: 정수형 배열은 0으로 채워집니다.
    - row: 0
      col: 1
      items:
      - 값이 아직 없음이 아니라 0
      tone: warn
      note: 실제 0과 입력 안 함을 구분해야 한다면 별도 처리가 필요합니다.
    - row: 1
      col: 0
      items:
      - '0.0'
      tone: info
      note: 실수형은 0.0입니다.
    - row: 1
      col: 1
      items:
      - 숫자 0
      note: 정수형과 같은 의미입니다.
    - row: 2
      col: 0
      items:
      - 'false'
      tone: info
      note: 논리형은 false입니다.
    - row: 2
      col: 1
      items:
      - 아직 참이 아님
      note: 체크 표시 배열 등에 그대로 쓸 수 있습니다.
    - row: 3
      col: 0
      items:
      - 'null'
      tone: warn
      note: 참조형 배열은 객체가 아니라 빈 참조 null로 채워집니다.
    - row: 3
      col: 1
      items:
      - 가리키는 객체 없음
      tone: bad
      note: 값을 넣지 않고 메서드를 호출하면 NullPointerException이 납니다.
  grid:
    type: matrix
    title: 2차원 배열 int[2][3] — arr[행][열]
    rows:
    - arr[0]
    - arr[1]
    cols:
    - '[0]'
    - '[1]'
    - '[2]'
    cells:
    - row: 0
      col: 0
      items:
      - arr[0][0] = 1
      tone: info
      note: 첫 번째 행 배열의 첫 칸입니다.
    - row: 0
      col: 1
      items:
      - arr[0][1] = 2
      note: arr[0]은 그 자체로 길이 3인 1차원 배열입니다.
    - row: 0
      col: 2
      items:
      - arr[0][2] = 3
      note: arr[0].length는 3입니다.
    - row: 1
      col: 0
      items:
      - arr[1][0] = 4
      tone: info
      note: 두 번째 행 배열입니다. arr.length는 행 개수 2입니다.
    - row: 1
      col: 1
      items:
      - arr[1][1] = 5
      note: 행과 열을 바꿔 쓰면 다른 칸을 가리킵니다.
    - row: 1
      col: 2
      items:
      - arr[1][2] = 6
      tone: ok
      note: 바깥 for는 행(arr.length), 안쪽 for는 열(arr[i].length)을 돕니다.
  loops:
    type: choice
    title: 배열 순회 방법
    options:
    - label: 인덱스 for문
      tone: ok
      code: |-
        for (int i = 0; i < scores.length; i++) {
          scores[i] += 5;
        }
      note: 인덱스가 필요하거나 요소를 바꿀 때 씁니다. 길이는 숫자 대신 length로 적습니다.
    - label: 향상된 for문
      tone: ok
      code: |-
        int total = 0;
        for (int score : scores) {
          total += score;
        }
      note: 처음부터 끝까지 읽기만 할 때 간결합니다. 인덱스가 없고 요소를 바꿀 수 없습니다.
    - label: 길이를 숫자로 고정
      tone: bad
      code: |-
        for (int i = 0; i < 5; i++) {
          System.out.println(scores[i]);
        }
      note: 배열 크기가 바뀌면 예외가 나거나 일부를 빠뜨립니다.
pitfalls:
- title: 마지막 칸 다음을 접근
  symptom: ArrayIndexOutOfBoundsException이 발생합니다.
  cause: i <= arr.length처럼 길이와 같은 인덱스까지 돌았습니다.
  fix: 인덱스는 0부터 length - 1까지이므로 조건을 i < arr.length로 씁니다.
- title: 복사본을 고쳤는데 원본도 바뀜
  symptom: 정렬용으로 대입한 배열을 바꿨더니 원래 배열도 바뀝니다.
  cause: 대입은 참조값만 복사해 두 변수가 같은 배열을 가리킵니다.
  fix: arr.clone()이나 Arrays.copyOf(arr, arr.length)로 새 배열을 만듭니다.
- title: 배열 크기를 늘릴 수 없음
  symptom: 값을 하나 더 넣으려니 공간이 없습니다.
  cause: 배열은 생성할 때 길이가 고정됩니다.
  fix: 더 큰 배열을 만들어 복사하거나, 크기가 변하는 데이터는 ArrayList를 씁니다.
quiz:
- q: new String[3]의 각 칸 초기값은?
  options:
  - 빈 문자열 ""
  - 'null'
  - '0'
  - 초기화 안 됨 (컴파일 오류)
  answer: 1
  why: 참조형 배열은 null로 채워집니다.
- q: int[][] arr = new int[3][4]; 에서 arr.length와 arr[0].length는?
  options:
  - 3과 4
  - 4와 3
  - 12와 4
  - 3과 3
  answer: 0
  why: arr.length는 행 수, arr[0].length는 첫 행의 열 수입니다.
- q: int[] b = a; b[0] = 9; 후 a[0]은?
  options:
  - 원래 값 그대로
  - '9'
  - '0'
  - 컴파일 오류
  answer: 1
  why: a와 b가 같은 배열을 가리킵니다.
checks:
- '배열 = 같은 타입 값의 고정 길이 묶음, 변수에는 참조값 저장'
- 'new로 생성 시 기본값(0, 0.0, false, null), {}로 생성과 초기화 동시에'
- '인덱스 0 ~ length - 1, 벗어나면 ArrayIndexOutOfBoundsException'
- '2차원 배열 = 배열의 배열, arr[행][열], arr.length는 행 수'
- '향상된 for: 읽기 전용 순회, 인덱스·수정이 필요하면 일반 for'
---

> **짧은 답변 가이드**  
> 배열은 같은 타입 값을 고정된 길이로 묶은 객체이고, 배열 변수에는 배열 자체가 아니라 힙에 만들어진 배열을 가리키는 참조값이 들어 있습니다. 그래서 배열 변수를 다른 변수에 대입하면 같은 배열을 공유하게 됩니다. 요소는 0부터 length - 1까지의 인덱스로 접근하며 범위를 벗어나면 예외가 발생합니다.

이 장은 『김영한의 자바 입문』 8장(배열)의 주제를 따라 직접 다시 정리했습니다.

## 왜 배열이 필요할까

학생 다섯 명의 점수를 `score1`부터 `score5`까지 변수로 만들면, 합계를 구할 때도 다섯 번 적어야 하고 학생이 늘어나면 코드도 늘어납니다. 배열은 같은 타입의 값을 하나의 이름으로 묶고 **인덱스**로 구분하므로 반복문과 함께 몇 명이든 같은 코드로 처리할 수 있습니다.

## 배열 생성과 참조값

```java
int[] scores = new int[3];   // 길이 3, 모두 0
int[] prices = {1000, 2500}; // 생성과 초기화를 동시에
```

`new int[3]`은 힙 메모리에 int 3칸을 연속으로 만들고 기본값으로 채운 뒤, 그 배열의 위치(참조값)를 돌려줍니다. 변수 `scores`에는 이 참조값이 저장됩니다. 대입하면 참조값만 복사되므로 두 변수가 같은 배열을 함께 보게 됩니다. 기본형과 참조형의 차이는 [변수를 복사했는데 왜 원본까지 바뀔까?](/articles/java-primitive-reference)에서 더 자세히 다룹니다.

::lab(case)

new로 만든 배열은 타입에 따라 정해진 기본값으로 채워집니다. 참조형 배열의 기본값이 null이라는 점을 특히 기억해 두세요.

::lab(w:defaults)

## 인덱스와 length로 순회하기

인덱스는 0부터 시작하므로 길이가 n이면 마지막 인덱스는 n - 1입니다. 반복 조건에 숫자를 직접 쓰는 대신 `arr.length`를 쓰면 배열 크기가 바뀌어도 코드를 고칠 필요가 없습니다. 끝까지 값을 읽기만 한다면 자바 5부터 지원하는 향상된 for문(`for (int v : arr)`)이 더 간결합니다.

::lab(w:loops)

::lab(review)

## 2차원 배열은 배열의 배열

`int[][] arr = new int[2][3]`은 길이 2인 배열을 만들고, 각 칸에 길이 3인 int 배열의 참조를 넣은 구조입니다. `arr[i]`가 하나의 행 배열이고 `arr[i][j]`가 그 행의 j번째 칸입니다. 그래서 `arr.length`는 행 수, `arr[i].length`는 그 행의 열 수이며, 행마다 길이가 다른 배열도 만들 수 있습니다.

::lab(w:grid)

## 꼬리질문과 해설

### 배열의 길이는 왜 바꿀 수 없을까?

배열은 생성 시점에 연속된 메모리를 한 번에 할당하기 때문입니다. 크기를 늘리려면 더 큰 배열을 새로 만들어 값을 복사해야 하며, 이 과정을 자동으로 해 주는 것이 ArrayList입니다.

### 배열을 메서드에 넘기면 메서드 안에서 바꾼 값이 남을까?

남습니다. 메서드에는 참조값이 복사되어 넘어가므로 메서드와 호출한 쪽이 같은 배열을 가리킵니다. 자세한 원리는 [메서드에서 바꾼 값이 호출한 쪽에는 왜 안 바뀔까?](/articles/java-pass-by-value)에서 이어집니다.
