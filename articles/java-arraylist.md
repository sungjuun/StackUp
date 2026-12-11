---
slug: "java-arraylist"
title: "크기가 고정된 배열로 어떻게 계속 늘어나는 리스트를 만들까?"
category: "Java"
summary: "배열은 인덱스 조회가 O(1)이지만 크기가 고정되고 중간 삽입·삭제 때 원소를 밀고 당겨야 합니다. 빅오 표기법으로 연산 비용을 읽는 법, 배열 리스트를 직접 만들며 용량 확장과 원소 이동이 어떻게 일어나는지, 제네릭을 적용해 타입 안전한 리스트로 바꾸는 과정을 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["컬렉션", "ArrayList", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - ArrayList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"], ["Java SE 21 API - Arrays.copyOf", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html#copyOf(T%5B%5D,int)"]]
section: ["java-mid2", "컬렉션 프레임워크 - ArrayList", 10]
exercise:
  title: 'SimpleList (용량 2)에 원소 추가하기'
  input: '내부 배열 Object[] items, 크기 size'
  labels:
  - 내부 배열
  - size
  - 이번 연산 비용
  scenarios:
  - option: 끝에 계속 추가 (용량 초과)
    stages:
    - action: 'add("A")'
      why: 'items[size]에 넣고 size를 하나 늘립니다. 다른 원소를 건드리지 않으니 O(1)입니다.'
      values:
      - '[A, _]'
      - '1'
      - O(1)
    - action: 'add("B")'
      why: 빈 칸이 하나 남아 있어 바로 넣습니다.
      values:
      - '[A, B]'
      - '2'
      - O(1)
    - action: 'add("C")'
      why: 'size == 배열 길이라 자리가 없습니다. 두 배 크기 새 배열을 만들어 기존 값을 복사(Arrays.copyOf)한 뒤 넣습니다.'
      values:
      - '[A, B, C, _]'
      - '3'
      - 'O(n) 복사 1번'
    - action: 'add("D")'
      why: 넉넉하게 늘려 둔 덕분에 다시 O(1)입니다. 가끔 생기는 복사 비용을 여러 번에 나누면 평균은 O(1)로 봅니다.
      values:
      - '[A, B, C, D]'
      - '4'
      - O(1)
  - option: 앞쪽에 추가
    stages:
    - action: '시작 상태'
      why: '[A, B, C]가 들어 있고 용량은 4입니다.'
      values:
      - '[A, B, C, _]'
      - '3'
      - '-'
    - action: 'add(0, "Z") - 밀기'
      why: '0번 칸을 비우려면 뒤에서부터 C→3, B→2, A→1로 한 칸씩 밀어야 합니다. 원소 수만큼 이동합니다.'
      values:
      - '[_, A, B, C]'
      - '3'
      - 'O(n) 이동 3번'
    - action: 'add(0, "Z") - 넣기'
      why: 빈 0번 칸에 넣고 size를 늘립니다.
      values:
      - '[Z, A, B, C]'
      - '4'
      - O(n)
    - action: 'remove(0)'
      why: 'Z를 꺼낸 뒤 빈칸을 메우려고 나머지를 앞으로 당기고, 마지막 칸은 null로 비워 GC가 회수할 수 있게 합니다.'
      values:
      - '[A, B, C, null]'
      - '3'
      - 'O(n) 이동 3번'
review:
  title: 배열 리스트 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: size와 용량
    input: |-
      List<String> list = new ArrayList<>(100);
      System.out.println(list.size());
    output: '0'
    explanation: 생성자의 숫자는 내부 배열 용량(capacity)일 뿐, 들어 있는 원소 수(size)가 아닙니다.
  - condition: 범위 밖 인덱스
    input: |-
      List<String> list = new ArrayList<>(100);
      list.set(5, "X");
    output: IndexOutOfBoundsException
    explanation: 용량이 남아도 size 밖의 인덱스는 접근할 수 없습니다. 아직 존재하지 않는 원소이기 때문입니다.
  - condition: 'remove(int)와 remove(Object)'
    input: |-
      List<Integer> list = new ArrayList<>(List.of(10, 20, 30));
      list.remove(1);
      list.remove(Integer.valueOf(10));
    output: '[30]'
    explanation: 'int를 넘기면 인덱스로, 객체를 넘기면 equals로 찾아 지웁니다. 첫 줄은 20을, 둘째 줄은 10을 지웁니다.'
  - condition: indexOf
    input: |-
      List<String> list = new ArrayList<>(List.of("a", "b", "a"));
      list.indexOf("a"); list.indexOf("z");
    output: '0, -1'
    explanation: 앞에서부터 equals로 비교하는 순차 검색이라 O(n)이고, 없으면 -1입니다.
widgets:
  bigo:
    type: matrix
    title: 빅오로 읽는 연산 비용
    rows:
    - O(1)
    - O(log n)
    - O(n)
    - O(n²)
    cols:
    - 예시
    - n이 100배가 되면
    cells:
    - row: 0
      col: 0
      items:
      - '배열 인덱스 조회 arr[i]'
      tone: ok
      note: '시작 주소 + i × 원소 크기로 위치를 바로 계산합니다. 원소가 몇 개든 한 번이면 됩니다.'
    - row: 0
      col: 1
      items:
      - 그대로
      tone: ok
      note: 데이터 양과 무관한 상수 시간입니다.
    - row: 1
      col: 0
      items:
      - 정렬된 배열의 이진 탐색
      tone: ok
      note: 매번 후보를 절반으로 줄입니다. 100만 개도 약 20번 비교로 찾습니다.
    - row: 1
      col: 1
      items:
      - 약 7번 더
      tone: ok
      note: 'log₂100 ≈ 6.6이라 비교 횟수가 몇 번만 늘어납니다.'
    - row: 2
      col: 0
      items:
      - 값으로 검색
      - 중간 삽입·삭제
      tone: warn
      note: 처음부터 하나씩 확인하거나 원소를 한 칸씩 이동해야 합니다.
    - row: 2
      col: 1
      items:
      - 약 100배
      tone: warn
      note: 데이터 양에 비례해 느려집니다.
    - row: 3
      col: 0
      items:
      - 이중 반복문 비교 (버블 정렬)
      tone: bad
      note: 모든 쌍을 비교합니다.
    - row: 3
      col: 1
      items:
      - 약 10,000배
      tone: bad
      note: 데이터가 조금만 많아져도 급격히 느려집니다.
  generic:
    type: choice
    title: 직접 만든 리스트를 다듬는 과정
    options:
    - label: 'V1: Object[] 고정 크기'
      tone: bad
      code: |-
        public class SimpleList {
            private Object[] items = new Object[5];
            private int size;
            public void add(Object e) { items[size++] = e; }
        }
      note: 다섯 개를 넘게 넣으면 ArrayIndexOutOfBoundsException이 납니다. 배열과 다를 바 없습니다.
    - label: 'V2: 용량 자동 확장'
      tone: ok
      code: |-
        public void add(Object e) {
            if (size == items.length) {
                items = Arrays.copyOf(items, items.length * 2);
            }
            items[size++] = e;
        }
      note: 가득 차면 두 배로 늘립니다. 매번 1씩 늘리면 추가할 때마다 전체 복사가 일어나니 배수로 늘리는 것이 핵심입니다. 자바 ArrayList는 약 1.5배씩 늘립니다.
    - label: 'V3: 중간 삽입·삭제'
      tone: warn
      code: |-
        public void add(int index, Object e) {
            grow();
            for (int i = size; i > index; i--) items[i] = items[i - 1];
            items[index] = e;
            size++;
        }
      note: 뒤에서부터 밀어야 덮어쓰기가 생기지 않습니다. 삭제는 반대로 앞으로 당기고 마지막 칸을 null로 만듭니다.
    - label: 'V4: 제네릭 적용'
      tone: ok
      code: |-
        public class SimpleList<E> {
            private Object[] items = new Object[5];   // new E[5]는 불가
            @SuppressWarnings("unchecked")
            public E get(int index) { return (E) items[index]; }
            public void add(E e) {...}
        }
      note: '타입 이레이저 때문에 new E[]는 만들 수 없어 내부는 Object[]로 두고 꺼낼 때 E로 캐스팅합니다. add(E)로만 넣으므로 이 캐스팅은 안전합니다.'
pitfalls:
- title: 반복문 안에서 앞쪽 삽입·삭제
  symptom: 데이터가 늘수록 처리 시간이 제곱으로 늘어납니다.
  cause: 'add(0, x), remove(0)은 매번 모든 원소를 이동하는 O(n)입니다. 반복하면 O(n²)이 됩니다.'
  fix: 앞쪽 작업이 많으면 ArrayDeque를 쓰거나, 끝에 추가한 뒤 한 번에 뒤집습니다.
- title: 크기를 알면서 기본 용량으로 생성
  symptom: 대량 적재 중 배열 복사가 여러 번 일어납니다.
  cause: 기본 용량에서 시작해 차례로 늘어납니다.
  fix: '대략적인 크기를 알면 new ArrayList<>(expectedSize)로 만듭니다.'
quiz:
- q: 배열 리스트에서 끝에 추가하는 add(e)의 평균 시간 복잡도는?
  options:
  - O(1)
  - O(log n)
  - O(n)
  answer: 0
  why: 용량이 찰 때 가끔 O(n) 복사가 일어나지만 배수로 늘리므로 여러 번에 나누면 평균 O(1)입니다.
- q: 배열 리스트의 get(index)가 빠른 이유는?
  options:
  - 원소를 정렬해 두기 때문
  - 내부 배열이라 주소를 계산해 바로 접근하기 때문
  - 해시를 쓰기 때문
  answer: 1
  why: '연속된 메모리에 같은 크기로 저장되어 있어 시작 위치 + 인덱스 × 크기로 바로 갑니다.'
checks:
- '배열: 인덱스 조회 O(1), 크기 고정, 중간 삽입·삭제 O(n)'
- '빅오는 데이터가 늘 때 비용이 늘어나는 추세(최악 기준)'
- '배열 리스트 = 내부 배열 + size, 가득 차면 배수로 확장'
- '끝 추가·삭제 O(1), 앞·중간 O(n), 값 검색 O(n)'
- '제네릭 리스트 내부는 Object[] + 꺼낼 때 캐스팅'
---

> **짧은 답변 가이드**  
> 배열 리스트는 내부에 배열을 하나 두고 실제 원소 수를 `size`로 따로 관리합니다. 배열이 가득 차면 **더 큰 배열을 새로 만들어 복사**하는 방식으로 크기 제한을 숨깁니다. 그래서 인덱스 조회와 끝에 추가는 O(1)로 빠르지만, 앞이나 중간에 넣고 빼면 뒤 원소를 모두 밀고 당겨야 해서 O(n)입니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 3장(컬렉션 프레임워크 - ArrayList)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 배열 문법은 [배열](/articles/java-array)에서 볼 수 있습니다.

## 배열의 특징과 빅오 표기법

배열은 같은 타입의 값이 메모리에 연속으로 놓여 있어서 `arr[i]` 위치를 계산 한 번으로 찾습니다. 반면 크기를 생성할 때 정해야 하고, 특정 값을 찾으려면 처음부터 확인해야 합니다.

이런 비용을 비교할 때 쓰는 것이 **빅오(O) 표기법**입니다. 정확한 실행 시간이 아니라, 데이터가 늘어날 때 비용이 어떤 추세로 늘어나는지를 나타냅니다. 상수와 작은 항은 버리고, 보통 최악의 경우를 기준으로 말합니다.

::lab(w:bigo)

## 배열 리스트 직접 만들기

자바의 `ArrayList`가 어떻게 동작하는지 이해하는 가장 좋은 방법은 비슷한 것을 직접 만들어 보는 것입니다. 기능을 하나씩 더하며 다듬은 과정을 눌러 보세요.

::lab(w:generic)

## 추가와 삭제를 따라가 보기

용량이 2인 리스트에 계속 추가할 때와, 앞쪽에 넣고 뺄 때 내부 배열이 어떻게 바뀌는지 단계별로 확인해 보세요. 비용이 어디서 생기는지가 보입니다.

::lab(case)

| 연산 | 비용 | 이유 |
|---|---|---|
| `get(i)`, `set(i, e)` | O(1) | 인덱스로 바로 접근 |
| `add(e)` (끝) | 평균 O(1) | 가끔 용량 확장 복사 |
| `add(0, e)`, `remove(0)` | O(n) | 모든 원소 이동 |
| `add(i, e)`, `remove(i)` | O(n) | i 뒤 원소 이동 |
| `indexOf(e)`, `contains(e)` | O(n) | 처음부터 순차 비교 |

## 결과 예측

용량과 크기의 차이, 두 가지 `remove`처럼 자주 헷갈리는 부분을 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 왜 1씩이 아니라 배수로 늘릴까?

1씩 늘리면 원소를 추가할 때마다 전체를 복사하므로 n개를 넣는 데 O(n²)이 됩니다. 배수로 늘리면 복사 횟수가 log n 번으로 줄고, 전체 복사량의 합이 n에 비례하므로 추가 한 번당 평균 O(1)이 됩니다. 대신 남는 공간이 생기는데, 메모리와 속도를 맞바꾸는 선택입니다.

### 삭제 후 마지막 칸을 null로 비우는 이유는?

`size`를 줄여도 배열 칸에 이전 참조가 남아 있으면 그 객체는 GC 대상이 되지 않습니다. 쓰지 않는 참조를 끊어 메모리 누수를 막는 것입니다.

### 앞쪽 추가가 느린 문제는 어떻게 해결할까?

노드를 참조로 연결해 이동 없이 끼워 넣는 구조가 있습니다. 다음 장 [연결 리스트](/articles/java-linkedlist)에서 직접 만들어 봅니다.
