---
slug: "java-concurrent-maps"
title: "동시에 맵을 갱신할 때 어떤 연산을 써야 할까?"
category: "Java"
summary: "ConcurrentHashMap을 써도 get과 put을 따로 호출한 복합 연산은 원자적이지 않습니다. 같은 키의 원자적 갱신에는 merge나 compute와 같은 연산을 선택합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Java 동시 맵 갱신","Java"]
cover: "index"
checks: ["compute 내부에서 다른 키를 마음대로 갱신해도 될까 설명하기","요청이 계산한 값과 최종 카운트의 단계별 변화 비교하기"]
sources: [["HashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],["ConcurrentHashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html"]]
section: ["java","컬렉션과 동시성",10]
exercise:
  title: Java 동시 맵 갱신 실습
  input: 비교 조건
  labels:
    - 요청이 계산한 값
    - 최종 카운트
  scenarios:
    - option: get 후 put
      stages:
        - action: 두 요청 읽기
          why: 서로 갱신을 보기 전에 둘 다 0을 읽습니다.
          values:
            - 'A: 1, B: 1'
            - '0'
        - action: 두 요청 쓰기
          why: 같은 1로 덮어써 증가 하나가 사라집니다.
          values:
            - 'A: 1, B: 1'
            - '1'
    - option: merge로 증가
      stages:
        - action: 첫 갱신
          why: 한 키의 갱신이 원자적으로 반영됩니다.
          values:
            - 'A: 1'
            - '1'
        - action: 두 번째 갱신
          why: 두 번째 연산은 반영된 값에 1을 더합니다.
          values:
            - 'B: 2'
            - '2'
review:
  title: 캐시 초기화 작업이 몇 번 실행될까?
  requestLabel: 두 요청의 코드 경로
  resultLabel: 로더 호출
  examples:
    - condition: get과 put 분리
      input: A·B가 작업 완료 전에 모두 null 조회
      output: 로더 2회 가능
      explanation: 둘 다 캐시에 값이 없다고 판단합니다.
    - condition: computeIfAbsent
      input: |-
        A·B가 같은 키 요청 
        함수는 정상 non-null 반환
      output: 예제 키 초기화 1회
      explanation: 성공 결과가 저장된 뒤 다른 요청이 같은 값을 사용할 수 있습니다.
---

> **짧은 답변 가이드**  
> ConcurrentHashMap을 써도 get과 put을 따로 호출한 복합 연산은 원자적이지 않습니다. 같은 키의 원자적 갱신에는 merge나 compute와 같은 연산을 선택합니다.

## 동작 원리

일반 HashMap은 변경을 동반한 동시 접근에 외부 동기화가 필요합니다. ConcurrentHashMap은 동시 접근을 지원하지만 여러 호출의 조합까지 자동으로 한 번에 보호하지는 않습니다. 맵 전체나 서로 다른 키 사이의 불변식은 한 키에 대한 원자적 메서드만으로 해결되지 않을 수 있습니다.

## 조건을 바꿔 비교하기

조회수를 0에서 두 요청이 각각 1씩 증가시킵니다. 기본 맵 대신 ConcurrentHashMap을 사용하더라도 분리한 읽기·쓰기는 갱신 하나를 잃을 수 있습니다. 두 요청에게 같은 시작 값을 보여 주는 순서를 모델링했습니다.

::lab(case)

## 실무에서 확인하기

get 뒤 null이면 로드하고 put하는 작업은 여러 호출의 조합입니다. ConcurrentHashMap.computeIfAbsent는 키가 비었을 때 계산하는 동작을 그 키의 갱신 단위에서 처리합니다. 함수가 null을 돌려주거나 예외가 나면 결과가 저장되지 않을 수 있습니다.

::lab(review)

### 시간이 오래 걸리는 I/O를 함수 안에 넣어도 될까?

다른 갱신이 대기할 수 있으므로 비용과 동시성 정책을 검토합니다. 이미 필요한 비동기 캐시나 별도 로딩 경계를 쓰는 선택도 있습니다.

## 꼬리질문과 해설

### compute 내부에서 다른 키를 마음대로 갱신해도 될까?

맵 구현의 연산 계약을 따라야 합니다. ConcurrentHashMap에서 계산 함수는 짧고 단순하게 두고, 여러 키가 함께 변경되는 업무는 별도 동기화 또는 트랜잭션으로 표현합니다.
