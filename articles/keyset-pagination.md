---
slug: "keyset-pagination"
title: "뒤 페이지로 갈수록 목록 조회가 왜 느려질까?"
category: "데이터베이스"
summary: "OFFSET은 건너뛸 행을 모두 읽은 뒤 버립니다. 마지막으로 본 키에서 이어 읽는 커서(keyset) 페이지네이션과 비교합니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["페이지네이션(Offset vs Cursor)", "데이터베이스"]
cover: "topic"
sources: [["Why Most Programmers Get Pagination Wrong (jOOQ)", "https://blog.jooq.org/why-most-programmers-get-pagination-wrong/"], ["Paginating large datasets in production (Sentry)", "https://blog.sentry.io/paginating-large-datasets-in-production-why-offset-fails-and-cursors-win"]]
section: ["database", "조회 성능과 캐시", 10]
exercise:
  title: 깊은 페이지 조회 실습
  input: 페이지네이션 방식
  labels:
  - 읽은 행 수
  - 응답 행 수
  scenarios:
  - option: OFFSET
    stages:
    - action: 1페이지 조회
      why: OFFSET 0이라 20행만 읽습니다.
      values:
      - '20'
      - '20'
    - action: 501페이지 조회
      why: 앞의 10,000행을 읽고 버립니다.
      values:
      - 10,020
      - '20'
  - option: 커서
    stages:
    - action: 1페이지 조회
      why: 정렬 인덱스의 처음에서 20행을 읽습니다.
      values:
      - '20'
      - '20'
    - action: 501페이지 위치 조회
      why: 마지막 키에서 시작 위치를 바로 찾습니다.
      values:
      - '20'
      - '20'
review:
  title: 조회 중 새 글이 추가된 피드
  requestLabel: 3페이지 요청
  resultLabel: 받은 목록
  examples:
  - condition: OFFSET 방식
    input: 'GET /posts?page=3&size=20

      (2페이지 조회 후 새 글 3개 추가)'
    output: 2페이지 마지막 3개가 다시 포함
    explanation: 새 글이 앞에 생겨 모든 행이 3칸씩 밀렸으므로 같은 OFFSET이 이미 본 행을 가리킵니다.
  - condition: 커서 방식
    input: 'GET /posts?cursor=eyJ0IjoiMjAyNi0xMi0wOSIsImlkIjo5ODEyfQ

      (2페이지 마지막 키 기준)'
    output: 중복 없이 다음 20개
    explanation: 커서가 가리키는 키보다 뒤인 행만 조회하므로 앞쪽 추가와 무관합니다.
widgets:
  offset:
    type: sequence
    title: OFFSET 10000 LIMIT 20
    actors:
    - 쿼리
    - 인덱스 (created_at)
    - 결과
    variants:
    - label: 실행 과정
      steps:
      - from: 0
        to: 1
        label: 가장 최신 키부터 순회
        note: 정렬 순서대로 읽기 시작합니다.
      - from: 1
        to: 1
        label: 10,000행 읽고 버림
        tone: bad
        note: 건너뛸 위치를 계산할 수 없어 하나씩 셉니다.
      - from: 1
        to: 2
        label: 다음 20행 반환
        tone: warn
        note: 실제로 쓰는 것은 20행뿐입니다.
      - from: 0
        to: 0
        label: 총 10,020행 접근
        tone: bad
        note: 페이지 번호가 커질수록 선형으로 늘어납니다.
  keyset:
    type: choice
    title: 커서 쿼리 작성
    options:
    - label: 첫 페이지
      code: 'SELECT id, title, created_at FROM post

        ORDER BY created_at DESC, id DESC

        LIMIT 20;

        → 마지막 행 (2026-12-09 10:03, id 9812)'
      note: 마지막 행의 정렬 키를 커서로 돌려줍니다.
    - label: 다음 페이지
      tone: ok
      code: 'SELECT id, title, created_at FROM post

        WHERE (created_at, id) < (''2026-12-09 10:03'', 9812)

        ORDER BY created_at DESC, id DESC

        LIMIT 20;

        -- INDEX (created_at DESC, id DESC)'
      note: 인덱스에서 시작 위치를 바로 찾아 20행만 읽습니다.
    - label: 정렬 키만 사용
      tone: bad
      code: WHERE created_at < '2026-12-09 10:03'
      note: 같은 시각의 글이 여러 개면 일부를 건너뜁니다. 고유 키를 함께 써야 합니다.
  drift:
    type: sequence
    title: 조회 중 새 글 3개 추가
    actors:
    - 사용자
    - OFFSET 방식
    - 커서 방식
    variants:
    - label: 3페이지 요청
      steps:
      - from: 0
        to: 0
        label: 2페이지(21~40번째)까지 봄
        note: 그 사이 맨 앞에 새 글 3개가 생깁니다.
      - from: 0
        to: 1
        label: OFFSET 40 LIMIT 20
        tone: bad
        note: 모두 3칸씩 밀려 이미 본 3개가 다시 나옵니다.
      - from: 0
        to: 2
        label: 마지막 키 이후 20개
        tone: ok
        note: 본 글 다음부터 정확히 이어집니다.
  choose:
    type: matrix
    title: 방식 비교
    rows:
    - OFFSET
    - 커서(keyset)
    cols:
    - 깊은 페이지 비용
    - 임의 페이지 이동
    - 데이터 변경 시
    - 적합한 곳
    cells:
    - row: 0
      col: 0
      items:
      - 페이지 번호에 비례
      tone: bad
      note: 건너뛸 행을 모두 읽습니다.
    - row: 0
      col: 1
      items:
      - 가능
      tone: ok
      note: page=37로 바로 이동합니다.
    - row: 0
      col: 2
      items:
      - 중복·누락
      tone: warn
      note: 행이 밀리거나 당겨집니다.
    - row: 0
      col: 3
      items:
      - 관리자 표, 소규모
      tone: info
      note: 페이지 번호 UI.
    - row: 1
      col: 0
      items:
      - 일정
      tone: ok
      note: 인덱스로 시작 위치를 찾습니다.
    - row: 1
      col: 1
      items:
      - 불가
      tone: bad
      note: 다음·이전으로만 이동합니다.
    - row: 1
      col: 2
      items:
      - 안정
      tone: ok
      note: 키 기준으로 이어집니다.
    - row: 1
      col: 3
      items:
      - 피드, 무한 스크롤, 공개 API
      tone: ok
      note: 대용량 순회 배치에도 씁니다.
pitfalls:
- title: 목록 API가 뒤 페이지에서만 타임아웃
  symptom: 크롤러나 배치가 깊은 페이지를 요청하면 느려집니다.
  cause: OFFSET이 건너뛸 행을 모두 읽습니다.
  fix: 커서 방식으로 바꾸거나 최대 페이지 깊이를 제한합니다.
- title: 커서 방식에서 일부 글이 누락됨
  symptom: 같은 시각에 작성된 글 중 일부가 보이지 않습니다.
  cause: 정렬 키(created_at)만 커서로 써서 동률 행을 건너뛰었습니다.
  fix: 고유 키(id)를 정렬과 커서에 함께 넣습니다.
- title: 매 페이지 COUNT(*)로 DB 부하
  symptom: 목록보다 전체 개수 쿼리가 더 오래 걸립니다.
  cause: 페이지 번호 UI를 위해 매번 전체 개수를 셉니다.
  fix: Slice(다음 페이지 여부만)로 바꾸거나 개수를 캐시·근사치로 표시합니다.
quiz:
- q: LIMIT 20 OFFSET 10000이 읽는 행 수는 대략?
  options:
  - '20'
  - 10,000
  - 전체 행
  - 10,020
  answer: 3
  why: 건너뛸 행과 반환할 행을 모두 읽습니다.
- q: 커서 페이지네이션에서 정렬 키와 함께 id를 넣는 이유는?
  options:
  - 보안
  - 캐시 키로 쓰려고
  - 동률 정렬 키에서 순서를 확정하려고
  - COUNT를 줄이려고
  answer: 2
  why: 같은 값이 여러 행이면 순서가 확정되지 않아 누락·중복이 생깁니다.
- q: 커서 방식이 어려운 기능은?
  options:
  - 다음 페이지
  - 37페이지로 바로 이동
  - 무한 스크롤
  - 대량 순회
  answer: 1
  why: 이전 페이지들의 마지막 키를 모르면 임의 페이지로 갈 수 없습니다.
checks:
- 'OFFSET 비용: 건너뛸 행까지 모두 읽어 깊은 페이지일수록 느림'
- '커서 방식: 마지막 키 이후를 WHERE로 조회, 정렬 인덱스로 일정한 비용'
- '커서 키: 정렬 키 + 고유 id로 순서 확정'
- '일관성: 조회 중 추가·삭제 시 OFFSET은 중복·누락, 커서는 안정'
- '선택: 페이지 번호 이동은 OFFSET, 대용량·피드·공개 API는 커서'
---

> **짧은 답변 가이드**  
> OFFSET 10000 LIMIT 20은 앞의 1만 행을 정렬 순서대로 읽고 버린 뒤 20행을 돌려주므로 페이지가 뒤로 갈수록 느려집니다. 커서 방식은 마지막으로 본 정렬 키보다 뒤인 행을 인덱스로 바로 찾아 페이지 위치와 무관하게 일정한 비용을 냅니다.

## OFFSET 페이지네이션의 동작

`ORDER BY created_at DESC LIMIT 20 OFFSET 10000`을 실행하면 데이터베이스는 정렬 순서대로 10,020행을 만든 뒤 앞의 10,000행을 버립니다. 인덱스가 있어도 건너뛸 위치를 바로 계산할 수 없어 하나씩 세며 지나가야 합니다. 1페이지는 20행만 읽지만 500페이지는 1만 행을 읽으므로 비용이 페이지 번호에 비례합니다. 전체 페이지 수를 보여 주려고 매번 `COUNT(*)`를 실행하면 비용이 더 커집니다.

::lab(w:offset)

1페이지와 501페이지를 OFFSET과 커서 방식으로 조회할 때 읽는 행 수를 비교해 보세요.

::lab(case)

## 커서(keyset) 페이지네이션

커서 방식은 "마지막으로 본 행의 정렬 키보다 뒤"를 조건으로 씁니다. `WHERE (created_at, id) < (:lastCreatedAt, :lastId) ORDER BY created_at DESC, id DESC LIMIT 20`처럼 쓰면 `(created_at, id)` 인덱스에서 시작 위치를 바로 찾아 20행만 읽습니다. 정렬 키가 겹칠 수 있으므로 고유한 `id`를 함께 넣어 순서를 확정해야 합니다. API는 마지막 키를 인코딩한 `nextCursor`를 응답에 담아 다음 요청에서 받습니다.

::lab(w:keyset)

## 데이터가 바뀌는 동안의 일관성

사용자가 2페이지를 보는 사이 새 글 3개가 추가되면 OFFSET 방식의 3페이지는 앞 페이지에서 본 글 3개를 다시 보여 줍니다. 반대로 삭제되면 일부 글을 건너뜁니다. 커서 방식은 "이 키보다 뒤"를 기준으로 하므로 새 글이 앞에 추가돼도 중복이나 누락 없이 이어집니다. 무한 스크롤과 피드에 커서 방식이 쓰이는 이유입니다.

::lab(w:drift)

2페이지를 본 뒤 새 글이 추가됐을 때 두 방식의 3페이지 결과를 비교해 보세요.

::lab(review)

## 무엇을 선택할까

관리자 화면처럼 페이지 번호로 임의 이동이 필요하고 데이터가 많지 않으면 OFFSET이 단순합니다. 대용량 목록, 무한 스크롤, 외부 공개 API, 배치로 전체를 순회하는 작업에는 커서 방식이 맞습니다. 커서 방식은 임의 페이지로 바로 갈 수 없고 정렬 조건마다 맞는 인덱스가 필요하다는 제약이 있습니다. Spring Data는 `Slice`와 `ScrollPosition`(`KeysetScrollPosition`)으로 커서 방식을 지원합니다.

::lab(w:choose)

## 꼬리질문과 해설

### 커서 값을 그대로 노출해도 될까?

정렬 키를 Base64 등으로 인코딩한 불투명 문자열로 주는 것이 일반적입니다. 클라이언트가 내부 구조에 의존하지 않게 하고, 정렬 기준이 바뀌어도 API 계약을 유지할 수 있습니다.

### 이전 페이지는 어떻게 구현할까?

첫 번째 행의 키보다 앞인 행을 역순 정렬로 조회한 뒤 결과를 다시 뒤집습니다. 응답에 prevCursor와 nextCursor를 모두 담습니다.
