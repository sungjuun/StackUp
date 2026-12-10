---
slug: "locking-strategies"
title: "동시에 예약을 수정하면 누가 기다릴까?"
category: "데이터베이스"
summary: "비관적 락은 갱신 전에 충돌 대상을 잠그고, 낙관적 락은 쓰는 순간 버전이 달라졌는지 확인합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["비관적 락과 낙관적 락","데이터베이스"]
cover: "index"
sources: [["PostgreSQL 행 잠금","https://www.postgresql.org/docs/current/explicit-locking.html"],["Jakarta Persistence 잠금과 버전","https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2"]]
section: ["database","트랜잭션",30]
exercise:
  title: 비관적 락과 낙관적 락 실습
  input: 비교 조건
  labels:
    - 요청 A
    - 요청 B
  scenarios:
    - option: 행 잠금
      stages:
        - action: A가 행 잠금 획득
          why: B가 같은 행에 쓰려면 트랜잭션 종료까지 대기합니다.
          values:
            - 갱신 중
            - 락 대기
        - action: A가 커밋
          why: B는 새 행 상태를 읽고 이미 예약된 좌석을 확인합니다.
          values:
            - 예약 확정
            - 다른 좌석 안내
    - option: 버전 확인
      stages:
        - action: 둘 다 버전 3을 읽음
          why: 읽기 시점에는 아직 충돌을 막지 않습니다.
          values:
            - 버전 3 보유
            - 버전 3 보유
        - action: A가 버전 4로 갱신
          why: B의 같은 버전 조건은 더 이상 맞지 않습니다.
          values:
            - 예약 확정 · v4
            - UPDATE 0행 · 재조회
review:
  title: 예약 충돌에서 두 요청의 대기 비용
  requestLabel: 충돌 처리 정책
  resultLabel: 두 번째 호출의 관찰
  examples:
    - condition: 짧은 행 잠금
      input: |-
        SELECT ... FOR UPDATE 
        상태 읽기·변경만 트랜잭션에서
      output: 대기 후 최신 예약 상태를 재검사
      explanation: 잠금이 풀렸다는 사실이 좌석이 비었다는 뜻은 아닙니다.
    - condition: 버전 조건과 제한된 재시도
      input: |-
        UPDATE ... WHERE version=3 
        갱신 0행이면 최신 값 조회
      output: 충돌 즉시 반환 또는 정책에 맞춰 재시도
      explanation: 잠금을 기다리지 않는 모델이어도 충돌을 판단하는 후속 비용이 생깁니다.
widgets:
  lost:
    type: sequence
    title: 갱신 손실
    actors:
    - 요청 A
    - 좌석 행
    - 요청 B
    variants:
    - label: 보호 없음
      steps:
      - from: 0
        to: 1
        label: SELECT remain=1
        note: A가 남은 좌석 1을 읽습니다.
      - from: 2
        to: 1
        label: SELECT remain=1
        note: 둘 다 남은 좌석이 있다고 봅니다.
      - from: 0
        to: 1
        label: UPDATE remain=0
        tone: ok
        note: A 예약 성공.
      - from: 2
        to: 1
        label: UPDATE remain=0
        tone: bad
        note: B도 성공. 좌석 하나에 예약 두 건입니다.
  pessimistic:
    type: sequence
    title: SELECT FOR UPDATE
    actors:
    - 요청 A
    - 좌석 행 (잠금)
    - 요청 B
    variants:
    - label: 대기 후 처리
      steps:
      - from: 0
        to: 1
        label: SELECT … FOR UPDATE
        tone: ok
        note: A가 배타 잠금을 얻습니다.
      - from: 2
        to: 1
        label: SELECT … FOR UPDATE
        tone: warn
        note: B는 잠금이 풀릴 때까지 기다립니다.
      - from: 0
        to: 1
        label: remain=0, COMMIT
        tone: ok
        note: 잠금 해제.
      - from: 1
        to: 2
        label: remain=0 읽음
        tone: ok
        note: B는 최신 값을 보고 매진으로 처리합니다.
    - label: 대기 시간 초과
      steps:
      - from: 0
        to: 1
        label: FOR UPDATE + 외부 결제 호출 10초
        tone: bad
        note: 잠금 안에서 긴 작업을 합니다.
      - from: 2
        to: 1
        label: 대기
        tone: warn
        note: A가 결제를 마칠 때까지 기다립니다.
      - from: 1
        to: 2
        label: Lock wait timeout
        tone: bad
        note: innodb_lock_wait_timeout(기본 50초) 또는 NOWAIT로 실패합니다.
  optimistic:
    type: choice
    title: 버전 검사
    options:
    - label: 엔티티
      code: "@Entity class Seat {\n  @Id Long id;\n  int remain;\n  @Version long version;   // 저장 시 자동 비교·증가\n}"
      note: JPA가 UPDATE에 version 조건을 붙입니다.
    - label: 먼저 저장 (A)
      tone: ok
      code: "UPDATE seat SET remain = 0, version = 4\n WHERE id = 7 AND version = 3;   -- 1 row"
      note: 읽었던 버전 그대로라 성공합니다.
    - label: 나중 저장 (B)
      tone: bad
      code: "UPDATE seat SET remain = 0, version = 4\n WHERE id = 7 AND version = 3;   -- 0 rows\n→ OptimisticLockException"
      note: 버전이 이미 4라 충돌을 감지합니다. 다시 읽어 재시도하거나 실패를 알립니다.
  choose:
    type: matrix
    title: 상황별 선택
    rows:
    - 충돌 드묾 (게시글 수정)
    - 충돌 잦음 (인기 좌석)
    - 긴 사용자 편집
    cols:
    - 비관적 락
    - 낙관적 락
    cells:
    - row: 0
      col: 0
      items:
      - 불필요한 대기
      tone: warn
      note: 거의 없는 충돌을 위해 매번 잠급니다.
    - row: 0
      col: 1
      items:
      - 적합
      tone: ok
      note: 대부분 한 번에 성공합니다.
    - row: 1
      col: 0
      items:
      - 적합
      tone: ok
      note: 순서대로 처리돼 실패가 적습니다.
    - row: 1
      col: 1
      items:
      - 재시도 폭증
      tone: bad
      note: 대부분 실패하고 재시도가 부하를 키웁니다.
    - row: 2
      col: 0
      items:
      - 부적합
      tone: bad
      note: 편집 화면이 열린 동안 잠글 수 없습니다.
    - row: 2
      col: 1
      items:
      - 적합
      tone: ok
      note: 저장 시 버전으로 충돌을 알립니다.
checks:
- '갱신 손실: 읽기-계산-쓰기 사이에 다른 트랜잭션이 끼어 나중 쓰기가 덮어씀'
- '비관적 락: SELECT FOR UPDATE로 미리 잠금, 충돌 차단 대신 대기·데드락 위험'
- '낙관적 락: version 컬럼으로 저장 시 검증, 0 rows면 충돌, 재시도 필요'
- '선택 기준: 충돌 드물면 낙관적, 잦으면 비관적'
- '주의: 잠금 안에서 외부 호출 금지, 재시도 횟수 제한'
---

> **짧은 답변 가이드**  
> 비관적 락은 갱신 전에 충돌 대상을 잠그고, 낙관적 락은 쓰는 순간 버전이 달라졌는지 확인합니다.

## 동시성 문제 — 왜 락이 필요한가

두 요청이 같은 좌석(버전 3, 남은 수 1)을 동시에 읽고 각자 1을 빼서 저장하면, 둘 다 예약에 성공했는데 남은 수는 0으로 한 번만 줄어듭니다. 나중 쓰기가 앞선 쓰기를 덮어쓰는 갱신 손실(Lost Update)입니다. 읽고 계산하고 쓰는 사이에 다른 트랜잭션이 끼어들 수 있기 때문에, 이 구간을 보호할 장치가 필요합니다.

::lab(w:lost)

## 비관적 락 — 먼저 막고 작업한다

비관적 락은 충돌이 날 것이라 보고 읽는 시점에 행을 잠급니다. `SELECT … FOR UPDATE`로 읽은 행은 트랜잭션이 끝날 때까지 다른 트랜잭션이 수정하거나 잠글 수 없고, 뒤에 온 요청은 기다립니다. 갱신 손실은 원천 차단되지만 대기 시간이 생기고, 잠금 순서가 엇갈리면 데드락이 날 수 있습니다. JPA에서는 `@Lock(PESSIMISTIC_WRITE)`로 씁니다.

::lab(w:pessimistic)

좌석 버전 3을 두 요청이 동시에 편집할 때 두 번째 요청이 어느 단계에서 기다리거나 실패하는지 비교해 보세요.

::lab(case)

## 낙관적 락 — 작업 후 충돌을 검증한다

낙관적 락은 잠그지 않고 읽은 뒤, 저장할 때 읽었던 버전이 그대로인지 확인합니다. `UPDATE … SET version = 4 WHERE id = ? AND version = 3`의 영향 행이 0이면 누군가 먼저 바꾼 것이므로 실패로 처리합니다. 대기가 없어 처리량이 좋지만, 충돌 시 재시도나 사용자 안내가 필요합니다. JPA는 `@Version` 필드로 지원하고 충돌 시 `OptimisticLockException`을 던집니다.

::lab(w:optimistic)

## 무엇을 선택할까 — 기준은 충돌률

충돌이 드물면 낙관적 락이 유리합니다. 대부분 한 번에 성공하고 잠금 대기가 없습니다. 같은 자원에 요청이 몰려 충돌이 잦으면 낙관적 방식은 실패와 재시도가 연쇄적으로 쌓이므로 비관적 락이 낫습니다. 어느 쪽이든 잠금 안에 외부 API 호출 같은 긴 작업을 넣지 말고, 재시도는 횟수를 제한해야 합니다.

::lab(w:choose)

충돌이 잦을 때 두 방식의 부하가 어떻게 달라지는지 확인해 보세요.

::lab(review)

### 충돌장애 때 무조건 방식을 바꾸어야 할까?

락 점유 시간과 대상의 범위를 줄이거나 예약 작업의 멱등 키로 반복 요청을 합치는 조정도 있습니다.

## 꼬리질문과 해설

### 충돌이 적어도 버전 검사 후 무한 재시도를 해도 될까?

재시도 한도와 시간 제한을 둡니다. 최신 데이터에 기존 의도를 적용해도 되는지 검토하고, 중복되면 안 되는 외부 작업은 별도 키로 관리합니다.
