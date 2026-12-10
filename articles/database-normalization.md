---
slug: "database-normalization"
title: "같은 데이터가 여러 행에 있을 때 어떤 문제가 생길까?"
category: "데이터베이스"
summary: "키가 결정하는 속성을 같은 의미의 테이블에 모으면 한 사실을 여러 곳에서 수정할 필요가 줄어듭니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["정규화와 함수 종속","데이터베이스"]
cover: "index"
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
widgets:
  anomaly:
    type: choice
    title: 세 가지 이상 현상
    options:
    - label: 수정 이상
      tone: bad
      code: '학생 | 강의   | 강의실

        김   | DB101  | 301

        이   | DB101  | 301   ← 502로 바꾸는 걸 빠뜨림

        박   | DB101  | 502'
      note: 같은 사실을 여러 행에서 고쳐야 하고, 일부만 바뀌면 모순이 생깁니다.
    - label: 삽입 이상
      tone: bad
      code: INSERT (학생=NULL, 강의=OS201, 강의실=405)  -- 키 일부가 NULL
      note: 수강생이 없으면 강의의 강의실을 기록할 수 없습니다.
    - label: 삭제 이상
      tone: bad
      code: 'DELETE WHERE 학생=''최'' AND 강의=''NET301''   -- 마지막 수강생

        → NET301의 강의실 정보도 함께 사라짐'
      note: 다른 사실까지 같이 지워집니다.
  forms:
    type: sequence
    title: 단계별 분해
    actors:
    - 원본 테이블
    - 1NF
    - 2NF
    - 3NF
    variants:
    - label: 분해 과정
      steps:
      - from: 0
        to: 1
        label: 과목='DB, OS' → 행 분리
        note: 한 칸에 하나의 값만 둡니다.
      - from: 1
        to: 2
        label: 강의 → 강의실 분리
        tone: ok
        note: 키 (학생, 강의)의 일부에만 종속된 부분 종속을 제거합니다.
      - from: 2
        to: 3
        label: 교수 → 연구실 분리
        tone: ok
        note: 강의 → 교수 → 연구실 이행 종속을 제거합니다.
      - from: 3
        to: 3
        label: 수강(학생, 강의) · 강의(강의, 강의실, 교수) · 교수(교수, 연구실)
        tone: ok
        note: 각 사실이 한 곳에만 저장됩니다.
  fd:
    type: choice
    title: 결정자 찾기
    options:
    - label: 2NF 위반
      tone: warn
      code: '키: (학생, 강의)

        (학생, 강의) → 출석

        강의 → 강의실      ← 키의 일부가 결정'
      note: 강의실을 강의 테이블로 옮깁니다.
    - label: 3NF 위반
      tone: warn
      code: '키: 강의

        강의 → 교수

        교수 → 연구실      ← 키가 아닌 컬럼이 결정'
      note: 연구실을 교수 테이블로 옮깁니다.
    - label: BCNF 위반
      tone: bad
      code: '키: (학생, 과목)

        (학생, 과목) → 강사

        강사 → 과목        ← 결정자가 후보 키가 아님'
      note: (강사, 과목)과 (학생, 강사)로 나눕니다.
  tradeoff:
    type: matrix
    title: 정규화와 역정규화 비교
    rows:
    - 정규화
    - 역정규화
    cols:
    - 쓰기
    - 읽기
    - 정합성
    cells:
    - row: 0
      col: 0
      items:
      - 한 곳만 수정
      tone: ok
      note: 갱신이 단순합니다.
    - row: 0
      col: 1
      items:
      - JOIN 증가
      tone: warn
      note: 조회가 복잡하고 느려질 수 있습니다.
    - row: 0
      col: 2
      items:
      - 높음
      tone: ok
      note: 중복이 없어 모순이 없습니다.
    - row: 1
      col: 0
      items:
      - 사본까지 갱신
      tone: warn
      note: 트리거·이벤트·배치로 동기화합니다.
    - row: 1
      col: 1
      items:
      - JOIN 감소
      tone: ok
      note: 조회 병목이 측정된 경우에만 적용합니다.
    - row: 1
      col: 2
      items:
      - 어긋날 위험
      tone: bad
      note: 재계산 경로를 마련해야 합니다.
checks:
- '이상 현상: 중복 저장으로 생기는 수정·삽입·삭제 이상'
- '1NF: 원자값, 2NF: 부분 종속 제거, 3NF: 이행 종속 제거'
- 'BCNF: 모든 결정자가 후보 키여야 함'
- '함수 종속: 결정자별로 테이블을 나누는 것이 정규화의 기준'
- '역정규화: 측정된 조회 병목에만 적용하고 사본 갱신·재계산 경로를 정함'
---

> **짧은 답변 가이드**  
> 키가 결정하는 속성을 같은 의미의 테이블에 모으면 한 사실을 여러 곳에서 수정할 필요가 줄어듭니다.

## 이상 현상 — 중복 저장의 대가

수강 기록 테이블에 (학생, 강의, 강의실)을 함께 저장한다고 해 봅시다. 강의실은 강의에 따라 정해지는데 수강생 수만큼 반복 저장됩니다. 강의실을 옮기면 모든 행을 고쳐야 하고 일부만 고치면 값이 어긋납니다(수정 이상). 수강생이 없는 강의는 강의실을 기록할 수 없고(삽입 이상), 마지막 수강생이 취소하면 강의실 정보도 사라집니다(삭제 이상).

::lab(w:anomaly)

강의실을 옮겨야 할 때 같은 사실이 몇 곳에 저장돼 있는지 비교해 보세요.

::lab(case)

## 정규화 단계 — 1NF, 2NF, 3NF

1NF는 모든 칸에 하나의 원자값만 두는 것입니다. "자바, 스프링"처럼 여러 값을 한 칸에 넣지 않습니다. 2NF는 복합 키의 일부에만 종속된 컬럼을 떼어 냅니다. (학생, 강의)가 키인데 강의실은 강의만으로 정해지므로 강의 테이블로 옮깁니다. 3NF는 키가 아닌 컬럼을 거쳐 결정되는 이행 종속을 없앱니다. 강의 → 교수 → 교수 연구실이라면 연구실은 교수 테이블로 옮깁니다.

::lab(w:forms)

## 함수 종속과 BCNF

X의 값이 정해지면 Y가 하나로 정해질 때 X → Y(함수 종속)라고 씁니다. 정규화는 각 결정자(X)마다 테이블을 나누는 작업입니다. BCNF는 3NF보다 한 단계 엄격해서 "모든 결정자가 후보 키여야 한다"고 요구합니다. 예를 들어 (학생, 과목) → 강사이고 강사 → 과목이라면, 강사는 후보 키가 아닌데 과목을 결정하므로 BCNF 위반입니다.

::lab(w:fd)

강의실은 강의가, 출석은 학생과 강의 조합이 결정할 때 결정자별로 테이블을 나눠 보세요.

::lab(review)

### JOIN을 없애기 위해 강의실을 수강 기록에 복제할 수 있을까?

조회 병목이 측정된 경우 사본을 만들 수 있습니다. 언제 갱신하는지, 값이 어긋났을 때 어디서 다시 만드는지 정해야 합니다.

## 정규화 vs 역정규화

정규화하면 중복과 이상 현상이 사라지지만 조회할 때 JOIN이 늘어납니다. 측정해 보니 특정 조회가 병목이라면 일부러 중복을 두는 역정규화를 고려합니다. 주문 테이블에 상품명을 복사하거나, 게시글에 댓글 수를 저장하는 식입니다. 이때는 원본이 바뀔 때 사본을 언제 갱신할지, 어긋나면 어디서 다시 계산할지 정해야 합니다.

::lab(w:tradeoff)

## 꼬리질문과 해설

### 조회가 느리면 정규화를 모두 되돌려야 할까?

측정으로 병목을 먼저 정합니다. 정규화한 원본을 유지하고 읽기 전용 요약을 만들 수도 있습니다. 사본을 추가한다면 갱신 책임과 지연을 정해야 합니다.
