---
slug: "strategy-pattern"
title: "조건을 바꿀 때 계산 규칙을 어떻게 교체할까?"
category: "설계"
summary: "전략은 같은 목적의 여러 계산 규칙을 공통 계약으로 받는 방식입니다. 호출 흐름을 유지하면서 규칙 구현만 교체할 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["전략 패턴","설계"]
cover: "topic"
checks: ["전략이 상태를 내부에 저장해도 될까 설명하기","비교 계약과 문서 순서의 단계별 변화 비교하기"]
sources: [["Java Comparator API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html"]]
section: ["design","애플리케이션 설계",20]
exercise:
  title: 전략 패턴 실습
  input: 비교 조건
  labels:
    - 비교 계약
    - 문서 순서
  scenarios:
    - option: 이름 순
      stages:
        - action: 전략 선택
          why: 호출자는 비교자를 인수로 받습니다.
          values:
            - 문서 제목 비교
            - C · A · B
        - action: 정렬 완료
          why: 제목 기준 비교 결과를 사용합니다.
          values:
            - 제목 오름차순
            - A · B · C
    - option: 최신 수정 순
      stages:
        - action: 전략 선택
          why: 같은 정렬 요청에 수정일 비교자를 넘깁니다.
          values:
            - 수정일 비교
            - C · A · B
        - action: 정렬 완료
          why: 최신 항목부터 결과에 놓습니다.
          values:
            - 수정일 내림차순
            - B · C · A
review:
  title: 조건을 한곳에서 규칙으로 연결
  requestLabel: 정책 선택 계약
  resultLabel: 업무 흐름
  examples:
    - condition: 정책 키가 등록됨
      input: |-
        조회 policy="recent" 
        registry에 recent 비교 전략
      output: 공통 검색 → 수정일 정렬 → 결과 반환
      explanation: 전용 계산을 전략에 위임합니다.
    - condition: 알 수 없는 정책
      input: |-
        조회 policy="unknown" 
        검색 입력 검증
      output: 업무에 정한 잘못된 정책 응답
      explanation: 기본값을 묵시적으로 사용하는지 명시적으로 거절하는지 계약을 둡니다.
---

> **짧은 답변 가이드**  
> 전략은 같은 목적의 여러 계산 규칙을 공통 계약으로 받는 방식입니다. 호출 흐름을 유지하면서 규칙 구현만 교체할 수 있습니다.

## 동작 원리

예를 들어 정렬 호출자는 비교 규칙을 Comparator로 받습니다. 목록 준비, 비교 호출, 결과 반환 흐름은 같고 날짜 우선인지 이름 우선인지는 전략이 결정합니다. 단순한 선택 분기는 지역 조건 하나로 유지하는 편이 명확할 수 있습니다. 규칙이 독립적으로 변하거나 테스트할 필요가 있으면 전략을 분리할 가치가 생깁니다.

## 조건을 바꿔 비교하기

세 편의 작업 문서를 이름 또는 수정일로 정렬합니다. 모델에서 이름 순은 A·B·C, 최신순은 B·C·A입니다. 같은 입력을 두 조건에 넣고 달라지는 책임이 무엇인지 확인하세요.

::lab(case)

## 실무에서 확인하기

선택 분기 자체는 여전히 필요할 수 있습니다. 문자열이나 유형에 따라 공통 인터페이스의 전략을 찾아 넘기면 업무 서비스는 준비·적용·반환 흐름을 맡고, 선택 코드는 유효하지 않은 정책을 한곳에서 처리합니다. Spring에서 타입별 구현을 DI로 받을 경우 실제 빈 이름과 업무 키가 같은 의미라고 가정하지 않습니다.

::lab(review)

### 상태 패턴과 같은 클래스 모양이면 목적도 같을까?

전략 교체는 작업의 계산 규칙을 바꾸고, 상태 패턴에서는 객체의 현재 상태가 다음 동작과 전이에 자료를 제공합니다.

## 꼬리질문과 해설

### 전략이 상태를 내부에 저장해도 될까?

가능하지만 여러 호출이 같은 인스턴스를 공유한다면 상태가 결과에 끼치는 영향을 고려해야 합니다. 정렬 비교는 일관된 순서를 제공해야 하므로 변경 가능한 외부 상태에 무분별하게 의존하지 않습니다.
