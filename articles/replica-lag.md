---
slug: "replica-lag"
title: "방금 저장한 글이 목록에 안 보이는 이유는?"
category: "데이터베이스"
summary: "읽기를 복제본으로 보내면 복제 지연 동안 오래된 값이 보입니다. 쓴 사람이 자기 쓰기를 읽게 하는 방법을 비교합니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["복제 지연과 Read-Your-Writes", "데이터베이스"]
cover: "topic"
sources: [["Read-Your-Writes Consistency (Arpit Bhayani)", "https://arpitbhayani.me/blogs/read-your-write-consistency"], ["Replication Lag and Read-Your-Writes", "https://jepemo.github.io/lessons/consistency-and-replication/010.html"]]
section: ["database", "조회 성능과 캐시", 20]
exercise:
  title: 저장 직후 목록 조회 실습
  input: 읽기 대상
  labels:
  - 주 DB
  - 읽은 목록
  scenarios:
  - option: 복제본
    stages:
    - action: 글 저장 커밋
      why: 주 DB에 새 글이 들어갔습니다.
      values:
      - 새 글 있음
      - 대기
    - action: 50ms 뒤 복제본 조회
      why: 복제 지연 200ms라 아직 반영 전입니다.
      values:
      - 새 글 있음
      - 새 글 없음
  - option: 주 DB
    stages:
    - action: 글 저장 커밋
      why: 주 DB에 새 글이 들어갔습니다.
      values:
      - 새 글 있음
      - 대기
    - action: 50ms 뒤 주 DB 조회
      why: 쓴 곳에서 바로 읽습니다.
      values:
      - 새 글 있음
      - 새 글 포함
review:
  title: 프로필 수정 직후 조회
  requestLabel: 읽기 라우팅 규칙
  resultLabel: 사용자가 보는 값
  examples:
  - condition: readOnly면 항상 복제본
    input: 'PUT /profile (주 DB)

      GET /profile (readOnly → 복제본, 지연 300ms)'
    output: 수정 전 이름이 보임
    explanation: 쓰기와 읽기가 다른 트랜잭션이고 읽기가 복제본으로 가서 아직 반영되지 않은 값을 봅니다.
  - condition: 쓰기 후 5초간 주 DB
    input: 'PUT /profile → 세션에 lastWriteAt 기록

      GET /profile (5초 이내 → 주 DB)'
    output: 수정한 이름이 보임
    explanation: 쓴 사용자의 직후 읽기만 주 DB로 보내므로 다른 사용자의 읽기 분산 효과는 유지됩니다.
widgets:
  flow:
    type: sequence
    title: 쓰기 후 바로 읽기
    actors:
    - 사용자
    - 애플리케이션
    - 주 DB
    - 복제본
    variants:
    - label: 복제본에서 읽기
      steps:
      - from: 0
        to: 1
        label: 글 저장
        note: 쓰기는 주 DB로 갑니다.
      - from: 1
        to: 2
        label: INSERT + COMMIT
        tone: ok
        note: 주 DB에는 반영됐습니다.
      - from: 0
        to: 1
        label: 목록 새로고침 (50ms 뒤)
        note: 읽기는 복제본으로 갑니다.
      - from: 1
        to: 3
        label: SELECT 목록
        tone: bad
        note: 복제 지연 200ms라 새 글이 아직 없습니다.
      - from: 2
        to: 3
        label: binlog 적용 (200ms 뒤)
        tone: info
        note: 이제야 복제본에도 보입니다.
    - label: 주 DB에서 읽기
      steps:
      - from: 1
        to: 2
        label: INSERT + COMMIT
        tone: ok
        note: 커밋 완료.
      - from: 1
        to: 2
        label: SELECT 목록
        tone: ok
        note: 쓴 직후 읽기를 주 DB로 보내 새 글이 보입니다.
  anomalies:
    type: choice
    title: 사용자가 겪는 현상
    options:
    - label: 자기 쓰기 안 보임
      tone: bad
      facts:
      - - 예
        - 저장 후 프로필이 예전 값
      - - 보장 이름
        - Read-Your-Writes
      note: 가장 체감이 큰 문제입니다.
    - label: 값이 앞뒤로 바뀜
      tone: warn
      facts:
      - - 예
        - 새로고침마다 댓글 수 10 → 12 → 10
      - - 보장 이름
        - Monotonic Reads
      note: 요청마다 지연이 다른 복제본으로 가서 생깁니다.
    - label: 다른 사람 글이 늦게 보임
      tone: ok
      facts:
      - - 예
        - 친구 글이 1초 뒤에 보임
      - - 판단
        - 대부분 허용 가능
      note: 최종적 일관성으로 충분한 경우입니다.
  fixes:
    type: choice
    title: 읽기 라우팅 전략
    options:
    - label: 쓰기 후 일정 시간 주 DB
      tone: ok
      code: '// 쓰기 성공 시

        session.lastWriteAt = now

        // 읽기 시

        useReplica = now - session.lastWriteAt > 5s'
      note: 구현이 쉽고 대부분의 경우를 막습니다. 지연이 5초를 넘으면 여전히 깨질 수 있습니다.
    - label: 로그 위치 대기
      tone: ok
      code: '-- 쓰기 후 주 DB

        SELECT @@GLOBAL.gtid_executed;            -- 위치 기록

        -- 복제본에서 읽기 전

        SELECT WAIT_FOR_EXECUTED_GTID_SET(:gtid, 1);   -- 최대 1초 대기'
      note: 정확히 그 쓰기까지 반영됐는지 확인합니다. 시간 초과면 주 DB로 보냅니다.
    - label: 모든 읽기를 복제본
      tone: bad
      code: '@Transactional(readOnly = true)  → 항상 replica

        save() 직후 같은 요청에서 findById() 호출'
      note: 쓰기 직후 조회가 다른 트랜잭션이면 복제본에서 읽어 값이 없을 수 있습니다.
  measure:
    type: matrix
    title: 지연 원인과 대응
    rows:
    - 대량 UPDATE 1건
    - 긴 트랜잭션
    - 복제본 과부하
    cols:
    - 지연 양상
    - 대응
    cells:
    - row: 0
      col: 0
      items:
      - 수십 초 급증
      tone: bad
      note: 복제본도 같은 작업을 다시 실행합니다.
    - row: 0
      col: 1
      items:
      - 작은 배치로 분할
      tone: ok
      note: 1천 행씩 나눠 커밋합니다.
    - row: 1
      col: 0
      items:
      - 커밋 순간 몰림
      tone: warn
      note: 커밋돼야 로그가 전달됩니다.
    - row: 1
      col: 1
      items:
      - 트랜잭션 짧게
      tone: ok
      note: 외부 호출을 트랜잭션 밖으로 뺍니다.
    - row: 2
      col: 0
      items:
      - 지속적 증가
      tone: bad
      note: 적용 속도가 쓰기 속도를 못 따라갑니다.
    - row: 2
      col: 1
      items:
      - 임계값 초과 시 읽기 제외
      tone: ok
      note: Seconds_Behind_Source·replay_lag를 감시합니다.
pitfalls:
- title: 저장 후 리다이렉트한 화면에 값이 없음
  symptom: 간헐적으로 "저장했는데 안 바뀌었다"는 문의가 옵니다.
  cause: 저장 직후 조회가 복제본으로 라우팅됩니다.
  fix: 쓴 사용자의 직후 읽기를 주 DB로 보내거나 저장 응답에 결과를 담아 바로 그립니다.
- title: 회원가입 직후 로그인 실패
  symptom: 가입 직후 "사용자를 찾을 수 없음" 오류가 납니다.
  cause: 인증 조회가 아직 반영되지 않은 복제본에서 실행됐습니다.
  fix: 인증·결제처럼 정확성이 중요한 조회는 주 DB를 사용합니다.
- title: 배치 작업 시간에 화면 데이터가 몇 분씩 늦음
  symptom: 야간 정산 중 조회 결과가 오래된 값입니다.
  cause: 대량 UPDATE가 복제본 적용을 지연시켰습니다.
  fix: 배치를 작은 트랜잭션으로 나누고 지연이 크면 해당 복제본을 읽기에서 제외합니다.
quiz:
- q: 비동기 복제에서 주 DB 커밋 응답 시점에 복제본 상태는?
  options:
  - 항상 같은 값
  - 롤백된다
  - 잠겨 있다
  - 아직 반영 전일 수 있다
  answer: 3
  why: 변경 로그 전달과 적용은 커밋 이후 비동기로 일어납니다.
- q: 사용자가 자기가 쓴 값을 항상 보게 하는 보장의 이름은?
  options:
  - Monotonic Reads
  - Serializable
  - Strong Eventual
  - Read-Your-Writes
  answer: 3
  why: 쓴 사람에게는 자기 쓰기가 보여야 한다는 세션 보장입니다.
- q: 복제 지연을 크게 늘리는 작업은?
  options:
  - 작은 SELECT
  - 대량 UPDATE 한 번
  - 인덱스 조회
  - 커넥션 풀 증가
  answer: 1
  why: 복제본도 같은 큰 작업을 다시 적용해야 합니다.
checks:
- '복제 지연: 비동기 복제라 커밋 후 복제본 반영까지 시간 차이'
- 'Read-Your-Writes: 쓴 사람에게는 자기 쓰기가 보여야 함'
- '해결: 쓰기 직후 일정 시간 주 DB 라우팅, 또는 GTID·LSN 위치까지 대기'
- '단조 읽기: 요청마다 다른 복제본으로 가면 값이 앞뒤로 바뀔 수 있음'
- '운영: 지연 지표 감시, 대량 작업 분할, 임계값 초과 복제본 제외'
---

> **짧은 답변 가이드**  
> 주 DB에 커밋된 변경은 복제본에 비동기로 전달되므로 잠시 늦게 보입니다. 사용자가 방금 쓴 데이터를 읽는 요청은 주 DB로 보내거나, 복제본이 그 쓰기 위치까지 따라왔는지 확인한 뒤 읽게 해야 합니다.

## 읽기 복제본과 복제 지연

읽기 요청이 쓰기보다 훨씬 많은 서비스는 주(primary) DB 하나에 쓰기를 모으고, 변경 로그(MySQL binlog, PostgreSQL WAL)를 받아 따라가는 복제본(replica)을 여러 개 두어 읽기를 나눕니다. 대부분의 복제는 비동기라서 주 DB가 커밋을 응답한 뒤 복제본에 반영되기까지 보통 수 밀리초, 부하가 크거나 긴 트랜잭션이 있으면 수 초 이상 걸립니다. 이 차이를 복제 지연(replication lag)이라고 합니다.

::lab(w:flow)

글을 저장한 직후 목록을 복제본에서 읽을 때와 주 DB에서 읽을 때 결과를 비교해 보세요.

::lab(case)

## 자기 쓰기 읽기(Read-Your-Writes)가 깨지는 순간

사용자가 프로필을 수정하고 저장 버튼을 누른 뒤 곧바로 프로필 화면으로 이동했는데 예전 값이 보이면 사용자는 저장이 실패했다고 생각합니다. 다른 사람의 글이 1초 늦게 보이는 것은 문제가 안 되지만, 자기가 쓴 내용이 안 보이는 것은 버그로 느껴집니다. 그래서 최소한 "쓴 사람에게는 자기 쓰기가 보인다"는 보장을 따로 설계해야 합니다. 같은 사용자가 새로고침할 때 값이 앞뒤로 바뀌어 보이는 문제(단조 읽기 위반)도 복제본이 여러 개일 때 생깁니다.

::lab(w:anomalies)

## 해결 방법 — 라우팅과 위치 기반 대기

가장 단순한 방법은 쓰기 직후 일정 시간(예를 들어 5초) 동안 그 사용자의 읽기를 주 DB로 보내는 것입니다. 쿠키나 세션에 마지막 쓰기 시각을 기록해 라우팅에 씁니다. 더 정확한 방법은 쓰기 후 주 DB의 로그 위치(MySQL GTID, PostgreSQL LSN)를 받아 두고, 읽을 때 복제본이 그 위치까지 따라왔는지 확인해 모자라면 기다리거나 주 DB로 보내는 것입니다. Spring에서는 `AbstractRoutingDataSource`와 `@Transactional(readOnly = true)`로 읽기를 복제본에 보내는 구성이 흔하므로, 쓰기 직후 조회는 쓰기 트랜잭션 안에서 처리하는지 확인해야 합니다.

::lab(w:fixes)

프로필 수정 직후 조회 요청을 라우팅 규칙별로 비교해 보세요.

::lab(review)

## 지연을 측정하고 대비하기

MySQL은 `SHOW REPLICA STATUS`의 `Seconds_Behind_Source`, PostgreSQL은 `pg_stat_replication`의 `replay_lag`로 지연을 확인합니다. 대량 UPDATE·DELETE나 긴 트랜잭션은 복제본에서도 같은 시간이 걸려 지연을 크게 만듭니다. 지연이 임계값을 넘으면 해당 복제본을 읽기 대상에서 빼고, 큰 배치 작업은 작은 단위로 나눠 실행합니다.

::lab(w:measure)

## 꼬리질문과 해설

### 동기 복제로 바꾸면 해결되지 않을까?

커밋마다 복제본 응답을 기다리므로 쓰기 지연이 늘고 복제본 장애가 쓰기 장애로 번집니다. 반동기(semi-sync)는 로그 수신까지만 기다려 유실은 줄이지만 적용 지연은 남습니다.

### 캐시를 쓰면 복제 지연 문제와 무엇이 비슷할까?

캐시도 원본보다 늦은 사본입니다. 쓰기 후 캐시 무효화가 늦거나 실패하면 같은 형태로 오래된 값을 읽게 되므로, 쓴 사용자에게는 원본을 읽히는 같은 전략이 쓰입니다.
