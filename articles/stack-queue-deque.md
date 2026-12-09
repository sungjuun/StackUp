---
slug: "stack-queue-deque"
title: "꺼낼 위치를 바꾸면 같은 데이터도 어떻게 처리될까?"
category: "자료구조"
summary: "스택은 최근에 넣은 값을 먼저 꺼내고, 큐는 먼저 넣은 값을 먼저 꺼냅니다. 덱은 양쪽 끝에서 삽입과 제거를 허용합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["스택·큐·덱","자료구조"]
cover: "index"
checks: ["우선순위 큐도 들어온 순서를 유지할까 설명하기","앞 → 뒤과 꺼낸 순서의 단계별 변화 비교하기"]
sources: [["Java Deque API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Deque.html"]]
section: ["systems","자료구조",10]
exercise:
  title: 스택·큐·덱 실습
  input: 비교 조건
  labels:
    - 앞 → 뒤
    - 꺼낸 순서
  scenarios:
    - option: 스택
      stages:
        - action: 세 항목 추가
          why: 뒤쪽을 스택의 꼭대기로 둡니다.
          values:
            - A B C
            - 없음
        - action: 뒤에서 제거
          why: 최근 항목 C가 먼저 나옵니다.
          values:
            - A B
            - C
    - option: FIFO 큐
      stages:
        - action: 세 항목 추가
          why: 도착 항목이 뒤에 붙습니다.
          values:
            - A B C
            - 없음
        - action: 앞에서 제거
          why: 처음 도착한 A가 먼저 나옵니다.
          values:
            - B C
            - A
    - option: 덱에서 양 끝 사용
      stages:
        - action: 앞에서 제거
          why: 한쪽 끝의 A를 제거합니다.
          values:
            - B C
            - A
        - action: 뒤에서 제거
          why: 반대쪽 끝의 C를 제거합니다.
          values:
            - B
            - A → C
review:
  title: 슬라이딩 윈도우에서 후보를 줄이는 덱
  requestLabel: 값이 들어오는 순서
  resultLabel: 덱에 남는 최대 후보
  examples:
    - condition: 새 값이 더 큼
      input: |-
        입력 4, 2를 처리한 뒤 5 도착 
        현재 창 크기 3
      output: |-
        덱에 5만 남음 
        최대 5
      explanation: 4와 2는 새 5가 창에 있는 동안 최대가 될 수 없습니다.
    - condition: 맨 앞이 범위 밖
      input: |-
        이전 덱에 5와 3 
        5의 인덱스가 창 밖으로 이동
      output: |-
        5 제거 
        남은 3이 최대
      explanation: 값이 커도 현재 창에 속해야 합니다.
---

> **짧은 답변 가이드**  
> 스택은 최근에 넣은 값을 먼저 꺼내고, 큐는 먼저 넣은 값을 먼저 꺼냅니다. 덱은 양쪽 끝에서 삽입과 제거를 허용합니다.

## 동작 원리

스택은 되돌리기나 함수 호출의 중첩을 표현하기 좋습니다. FIFO 큐는 도착 순서를 보존합니다. 덱은 앞과 뒤를 선택할 수 있어 두 사용법을 한 자료구조로 표현합니다. 동시 사용, 최대 크기, 원소가 비었을 때의 동작은 자료구조 이름에서 자동으로 결정되지는 않습니다.

## 조건을 바꿔 비교하기

서로 다른 세 요청 A·B·C를 뒤에 넣은 직후 같은 자료로 비교합니다. 첫 번째 제거 위치를 바꾸면 다음 원소도 어떻게 달라지는지 확인하세요. 덱 조건은 양 끝을 차례로 사용합니다.

::lab(case)

## 실무에서 확인하기

슬라이딩 최대값용 단조 덱에는 값 자체보다 인덱스를 보관하면 만료 시점을 확인할 수 있습니다. 새 값보다 작은 뒤쪽 원소는 새 값이 살아 있는 동안 최대가 될 수 없기 때문에 제거합니다. 범위를 벗어난 인덱스는 앞에서 버립니다.

::lab(review)

### 같은 값이 두 번 나오면 무조건 둘 다 버릴까?

동일 값을 어떻게 처리할지 정해도 최대값은 유지할 수 있습니다. 어느 원소가 언제 만료되는지 판단할 인덱스는 보존합니다.

## 꼬리질문과 해설

### 우선순위 큐도 들어온 순서를 유지할까?

우선순위 큐는 우선순위 기준으로 제거합니다. 같은 우선순위에서 도착 순서를 유지하려면 구현의 보장 또는 명시적 보조 정렬 기준을 확인해야 합니다.
