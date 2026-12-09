---
slug: "collection-invariants"
title: "목록을 객체로 감싸면 어떤 규칙을 맡길 수 있을까?"
category: "설계"
summary: "컬렉션을 업무 개념으로 묶으면 추가·삭제·합계 계산 규칙을 그 객체에 모을 수 있습니다. 내부 목록의 가변 참조를 바깥에 노출하지 않아야 이 경계를 지킬 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["컬렉션과 도메인 규칙","설계"]
cover: "topic"
checks: ["컬렉션을 감싼 클래스가 모든 동시성 문제도 해결할까 설명하기","보관한 문서과 두 번째 추가 결과의 단계별 변화 비교하기"]
sources:
  - - 도메인 모델의 불변식
    - >-
      https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-model-layer-validations
  - - Java List의 수정 불가능한 복사본
    - >-
      https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)
  - - Java Collections.unmodifiableList
    - >-
      https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html
section: ["design","애플리케이션 설계",10]
exercise:
  title: 컬렉션과 도메인 규칙 실습
  input: 비교 조건
  labels:
    - 보관한 문서
    - 두 번째 추가 결과
  scenarios:
    - option: 가변 리스트를 반환
      stages:
        - action: 첫 문서 추가
          why: 호출자가 받은 리스트에 직접 D7을 넣습니다.
          values:
            - D7
            - 대기
        - action: 같은 문서 추가
          why: 다른 호출자가 검사 없이 같은 항목을 넣습니다.
          values:
            - 'D7, D7'
            - 중복 저장
    - option: 업무 객체를 통해 변경
      stages:
        - action: 첫 문서 추가
          why: Bundle.add가 기존 문서와 최대 개수를 확인합니다.
          values:
            - D7
            - 대기
        - action: 같은 문서 추가
          why: 객체가 중복을 거부해 상태를 유지합니다.
          values:
            - D7
            - 문서가 이미 있음
review:
  title: 돌려준 목록은 언제 값을 바꿔 보일까?
  requestLabel: 목록 반환 방식과 이후 변경
  resultLabel: 호출자가 보는 값
  examples:
    - condition: 수정 불가능한 뷰
      input: |-
        Collections.unmodifiableList(items) 반환 
        내부에서 D8 추가
      output: '호출자 읽기: [D7, D8]'
      explanation: 원본의 현재 내용을 뷰로 보여 줍니다.
    - condition: 복사본
      input: |-
        List.copyOf(items) 반환 
        같은 내부 변경
      output: '호출자 읽기: [D7]'
      explanation: 반환 뒤 원본 목록의 구조 변경을 공유하지 않습니다.
---

> **짧은 답변 가이드**  
> 컬렉션을 업무 개념으로 묶으면 추가·삭제·합계 계산 규칙을 그 객체에 모을 수 있습니다. 내부 목록의 가변 참조를 바깥에 노출하지 않아야 이 경계를 지킬 수 있습니다.

## 동작 원리

문서 묶음에서 같은 문서는 한 번만 포함되고 묶음 크기는 최대 10개라는 규칙을 생각해 봅시다. 호출자가 리스트를 직접 수정하면 각 호출 지점이 같은 규칙을 알아야 합니다. 묶음 객체가 추가와 제거 API를 제공하면 규칙을 한곳에 적용할 수 있습니다. 수정 불가능한 리스트 복사본도 요소 객체 자체까지 불변으로 바꾸지는 않습니다.

## 조건을 바꿔 비교하기

같은 문서 ID D7을 두 단계에서 추가합니다. 한 조건은 호출자가 받아 온 원본 리스트를 수정하고, 다른 조건은 Bundle.add를 거칩니다. 저장 목록과 업무 결과가 언제 달라지는지 확인하세요.

::lab(case)

## 실무에서 확인하기

수정 불가능한 뷰는 호출자가 add하지 못하게 해도 원본 목록의 변경을 보여 줄 수 있습니다. 복사본은 그 시점에 들어 있던 항목을 보존합니다. 어느 방식도 요소 자체까지 불변으로 만들지는 않습니다.

::lab(review)

### 언제 스냅숏을 반환하는 편이 좋을까?

호출자가 이후 내부 변경과 독립적으로 같은 결과를 사용해야 할 때입니다. 값 객체처럼 요소도 불변이면 계약을 설명하기 쉬워집니다.

## 꼬리질문과 해설

### 컬렉션을 감싼 클래스가 모든 동시성 문제도 해결할까?

경계가 드러나지만 스레드나 프로세스 간 공유 규칙은 별개입니다. 저장 계층의 고유 제약이나 트랜잭션을 함께 사용해야 동시에 두 요청이 규칙을 깨는 일을 막을 수 있습니다.
