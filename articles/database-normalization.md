---
slug: "database-normalization"
title: "같은 데이터가 여러 행에 있을 때 어떤 문제가 생길까?"
category: "데이터베이스"
summary: "키가 결정하는 속성을 같은 의미의 테이블에 모으면 한 사실을 여러 곳에서 수정할 필요가 줄어듭니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["정규화와 함수 종속","데이터베이스"]
cover: "index"
checks: ["조회가 느리면 정규화를 모두 되돌려야 할까 설명하기","강의실이 저장된 곳과 A·B 학생이 보는 방의 단계별 변화 비교하기"]
sources: [["IBM 데이터베이스 정규화","https://www.ibm.com/think/topics/database-normalization"],["PostgreSQL 키와 참조 제약","https://www.postgresql.org/docs/current/ddl-constraints.html"]]
section: ["database","스키마 설계",10]
exercise:
  title: 정규화와 함수 종속 실습
  input: 비교 조건
  labels:
    - 강의실이 저장된 곳
    - A·B 학생이 보는 방
  scenarios:
    - option: 수강 행에 복제
      stages:
        - action: 변경 전
          why: 두 학생의 행에 같은 강의실이 저장돼 있습니다.
          values:
            - 수강 행 2개
            - 101호 / 101호
        - action: 한 행만 수정
          why: 두 번째 수강 행을 빠뜨려 수정 이상이 발생합니다.
          values:
            - 수강 행 불일치
            - 204호 / 101호
    - option: 강의 테이블 분리
      stages:
        - action: 변경 전
          why: 두 수강 행은 같은 강의 ID를 참조합니다.
          values:
            - 강의 행 1개
            - 101호 / 101호
        - action: 강의 한 행 수정
          why: 조인할 때 양쪽 모두 같은 이름의 강의실을 읽습니다.
          values:
            - 강의 행 1개
            - 204호 / 204호
review:
  title: 등록 기록에서 누구의 사실인지 찾기
  requestLabel: 함수 종속과 데이터
  resultLabel: 수정할 위치
  examples:
    - condition: 중복 컬럼
      input: |-
        Enrollment(student, course, room, present) 
        course → room
      output: 강의실 변경 시 등록 행 전체 수정
      explanation: 복합 키의 일부만으로 결정되는 값을 등록 행에 복제합니다.
    - condition: 참조로 분리
      input: |-
        Course(course, room) 
        Enrollment(student, course, present)
      output: |-
        Course 한 행 수정 
        등록 목록에서 course로 조인
      explanation: 함수 종속이 원본 저장 경계에 드러납니다.
---

> **짧은 답변 가이드**  
> 키가 결정하는 속성을 같은 의미의 테이블에 모으면 한 사실을 여러 곳에서 수정할 필요가 줄어듭니다.

## 동작 원리

1NF는 다루는 도메인의 필드 값을 정돈하고 반복 집합을 별도 행으로 다루는 출발점입니다. 2NF는 복합 후보 키의 일부에만 종속되는 비키 속성을 조사합니다. 3NF는 키가 아닌 값을 통해 또 다른 비키 값이 결정되는 의존성을 점검합니다. BCNF는 모든 비자명한 함수 종속의 결정자가 슈퍼키여야 한다는 더 엄격한 제약을 둡니다. 분해할 때는 조인으로 원래 정보를 되찾을 수 있어야 합니다.

## 조건을 바꿔 비교하기

수강 기록의 키가 학생 ID와 강의 ID인데 강의실은 강의 ID만으로 결정된다고 가정합니다. 강의실을 옮겨야 할 때 같은 사실이 몇 곳에 있나 비교해 보세요. 원본 분리 후 강의 ID를 외래 키로 유지합니다.

::lab(case)

## 실무에서 확인하기

강의실은 강의를 기준으로 결정되고 출석 여부는 학생과 강의 조합에 속합니다. 이런 결정자별 분해는 같은 사실이 여러 행에 나타나 생기는 수정 이상을 줄입니다. 읽기 전용 요약을 둘 때는 원본이 어느 테이블인지와 사본의 지연 허용 범위를 적어 둡니다.

::lab(review)

### JOIN을 없애기 위해 강의실을 수강 기록에 복제할 수 있을까?

조회 병목이 측정된 경우 사본을 만들 수 있습니다. 언제 갱신하는지, 값이 어긋났을 때 어디서 다시 만드는지 정해야 합니다.

## 꼬리질문과 해설

### 조회가 느리면 정규화를 모두 되돌려야 할까?

측정으로 병목을 먼저 정합니다. 정규화한 원본을 유지하고 읽기 전용 요약을 만들 수도 있습니다. 사본을 추가한다면 갱신 책임과 지연을 정해야 합니다.
