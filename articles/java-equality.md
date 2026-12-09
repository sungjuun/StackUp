---
slug: "java-equality"
title: "주소와 값은 언제 같다고 판단할까?"
category: "Java"
summary: "참조형의 ==는 같은 객체를 가리키는지 비교합니다. equals는 타입이 정한 값의 동등성 규칙을 적용합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Java 동일성·동등성","Java"]
cover: "index"
checks: ["같은 글자의 문자열에서 ==가 참이 나올 때도 있는 이유는 설명하기","객체 참조과 비교 결과의 단계별 변화 비교하기"]
sources: [["JLS 참조 동등 연산","https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.21.3"],["Java Object equals·hashCode","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"]]
section: ["java","객체와 값",10]
exercise:
  title: Java 동일성·동등성 실습
  input: 비교 조건
  labels:
    - 객체 참조
    - 비교 결과
  scenarios:
    - option: 한 객체를 공유
      stages:
        - action: 참조를 복사
          why: 두 변수는 같은 객체를 가리킵니다.
          values:
            - A → O1 · B → O1
            - 비교 전
        - action: 두 연산 비교
          why: 동일한 참조이면서 내용도 같습니다.
          values:
            - O1 하나
            - '== 참 · equals 참'
    - option: 같은 값의 별도 객체
      stages:
        - action: 두 인스턴스 생성
          why: 각각 같은 코드 값을 저장합니다.
          values:
            - A → O1 · B → O2
            - 비교 전
        - action: 두 연산 비교
          why: 값 기반 equals가 참이어도 참조는 다릅니다.
          values:
            - 객체 두 개
            - '== 거짓 · equals 참'
review:
  title: Map에 넣은 뒤 키를 고치면?
  requestLabel: 키의 동등성 정의와 작업
  resultLabel: 후속 조회
  examples:
    - condition: 불변 키 레코드
      input: |-
        record DeskKey(int floor, int desk) 
        put(new DeskKey(2, 17), "reserved")
      output: '다른 인스턴스 new DeskKey(2,17)로 조회 가능'
      explanation: 동등성과 해시가 동일한 불변 필드를 사용합니다.
    - condition: 삽입 뒤 달라지는 키
      input: 키 해시에 쓰는 floor 2 → 3 변경
      output: 같은 객체로도 조회 실패 가능
      explanation: 해시 위치가 바뀌었지만 Map이 저장된 키를 다시 배치하지 않습니다.
---

> **짧은 답변 가이드**  
> 참조형의 ==는 같은 객체를 가리키는지 비교합니다. equals는 타입이 정한 값의 동등성 규칙을 적용합니다.

## 동작 원리

Object의 기본 equals는 동일성에 맞춰 동작합니다. String처럼 값의 동등성을 정의한 클래스는 서로 다른 객체여도 equals가 참이 될 수 있습니다. equals를 재정의하는 타입은 같은 값에 같은 해시 코드를 반환해야 하며, 해시 코드가 같다고 값까지 같다는 뜻은 아닙니다. 참조가 없을 수 있으면 Objects.equals로 null 처리까지 표현할 수 있습니다.

## 조건을 바꿔 비교하기

택배 라벨의 값이 같은 고객 코드 객체를 비교합니다. 모델에서 별도로 생성한 코드 객체는 값 기반 equals를 구현했다고 가정합니다. 실제 Java 참조 숫자나 주소를 표시하지 않습니다.

::lab(case)

## 실무에서 확인하기

equals와 hashCode가 사용하는 값은 키가 맵에 들어 있는 동안 안정적이어야 합니다. 가변 주소명을 키 일부로 쓰면 키가 원래 버킷에 남지만 새 해시로 조회할 때 다른 위치를 찾을 수 있습니다. 값 객체의 참조 동일성과 값 동등성을 직접 분리해 확인하세요.

::lab(review)

### 같은 hashCode가 나오면 equals 호출이 필요 없을까?

해시가 같은 서로 다른 상태가 존재하므로 실제 키의 동등성을 따로 비교합니다.

## 꼬리질문과 해설

### 같은 글자의 문자열에서 ==가 참이 나올 때도 있는 이유는?

컴파일 시점 상수 문자열은 공유될 수 있습니다. 참조 공유 여부로 문자열 내용을 판단하지 말고 값 비교를 사용합니다.
