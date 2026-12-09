---
slug: "hash-table-collision"
title: "서로 다른 키가 같은 버킷에 오면 무슨 일이 생길까?"
category: "자료구조"
summary: "해시 테이블은 키의 해시에서 버킷을 정하고 버킷 안에서 실제 키를 비교합니다. 충돌은 서로 다른 키가 같은 위치에 대응하는 경우입니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["해시 테이블 충돌","자료구조"]
cover: "index"
checks: ["해시가 같으면 Map이 새 값으로 기존 항목을 덮어쓸까 설명하기","버킷 상태과 두 번째 키의 조회의 단계별 변화 비교하기"]
sources: [["Java HashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],["Java Object hashCode·equals 계약","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"]]
section: ["systems","자료구조",20]
exercise:
  title: 해시 테이블 충돌 실습
  input: 비교 조건
  labels:
    - 버킷 상태
    - 두 번째 키의 조회
  scenarios:
    - option: 5와 9
      stages:
        - action: 두 키 삽입
          why: 둘 다 4로 나눈 나머지가 1입니다.
          values:
            - '1번: 5 → 9'
            - 대기
        - action: 9 조회
          why: 버킷 안에서 5를 지나 9와 일치합니다.
          values:
            - 같은 버킷 순회
            - 키 비교 2회
    - option: 5와 6
      stages:
        - action: 두 키 삽입
          why: 버킷 번호가 각각 1과 2입니다.
          values:
            - '1번: 5 · 2번: 6'
            - 대기
        - action: 6 조회
          why: 2번 버킷의 첫 항목과 일치합니다.
          values:
            - 별도 버킷 접근
            - 키 비교 1회
review:
  title: 충돌한 키를 어디에서 계속 찾을까?
  requestLabel: 해시 결과와 충돌 방식
  resultLabel: 조회 경로
  examples:
    - condition: 체이닝
      input: |-
        h(6)=1, h(11)=1 
        둘 다 저장
      output: 1번 버킷의 6 → 11 비교
      explanation: 버킷은 하나지만 항목을 여러 개 보관합니다.
    - condition: 선형 탐사
      input: |-
        h(6)=1, h(11)=1 
        6이 1번을 차지
      output: 1번에서 불일치 확인 → 2번의 11
      explanation: 같은 배열에서 다음 위치를 검사합니다.
---

> **짧은 답변 가이드**  
> 해시 테이블은 키의 해시에서 버킷을 정하고 버킷 안에서 실제 키를 비교합니다. 충돌은 서로 다른 키가 같은 위치에 대응하는 경우입니다.

## 동작 원리

버킷이 충분히 분산되면 평균 조회 비용이 작습니다. 충돌을 해결하려면 버킷 안에서 여러 항목을 보관하거나 다른 슬롯을 찾는 방식이 필요합니다. 이 실습은 여러 항목을 버킷 목록에 보관하는 체이닝 모델입니다. 실제 Java HashMap은 내부 구조를 필요에 따라 바꿀 수 있고, 해시와 동등성에 쓰는 키 값을 저장 뒤 변경하면 조회가 어려워질 수 있습니다.

## 조건을 바꿔 비교하기

교육용 함수 h(k)=k mod 4를 사용합니다. 키 5를 저장한 뒤 두 번째 키로 9 또는 6을 넣고 조회합니다. 서로 다른 세 값이지만 같은 버킷일 때는 버킷 선택만으로 값이 결정되지 않습니다.

::lab(case)

## 실무에서 확인하기

개방 주소법은 버킷 안의 리스트 대신 같은 배열의 다른 위치를 찾습니다. 선형 탐사에서는 삭제한 자리를 일반 빈 칸으로 끝내면 그 뒤에 있는 키를 못 찾을 수 있습니다. 별도 삭제 표시를 두거나 탐사 규칙을 만족하도록 엔트리를 이동합니다.

::lab(review)

### 적재율이 높아지면 어떤 일이 생길까?

충돌 또는 탐사 길이가 커질 수 있어 범위를 확장하고 키를 다시 배치하는 정책을 둡니다.

## 꼬리질문과 해설

### 해시가 같으면 Map이 새 값으로 기존 항목을 덮어쓸까?

키 동등 비교까지 같을 때 기존 매핑을 교체합니다. 해시나 버킷이 같다는 사실만으로 서로 다른 키가 같은 것으로 처리되지는 않습니다.
