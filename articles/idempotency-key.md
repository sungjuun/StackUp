---
slug: "idempotency-key"
title: "결제 버튼을 두 번 누르면 왜 두 번 결제될까?"
category: "설계"
summary: "네트워크 타임아웃 뒤 재시도는 같은 요청을 두 번 실행할 수 있습니다. 멱등성 키로 서버가 중복 요청을 알아보고 첫 결과를 돌려주는 방법을 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["멱등성 키(Idempotency Key)", "설계"]
cover: "topic"
sources: [["Implementing Stripe-like Idempotency Keys (brandur.org)", "https://brandur.org/idempotency-keys"], ["The Idempotency-Key HTTP Header Field (IETF draft)", "https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/"]]
section: ["design", "분산 서비스", 50]
exercise:
  title: 응답 유실 결제 재시도 실습
  input: 멱등성 키
  labels:
  - 결제 건수
  - 클라이언트가 받은 응답
  scenarios:
  - option: 키 없음
    stages:
    - action: 첫 요청 처리 후 응답 유실
      why: 결제는 저장됐지만 응답이 사라졌습니다.
      values:
      - '1'
      - 타임아웃
    - action: 같은 요청 재시도
      why: 서버는 새 결제로 처리합니다.
      values:
      - '2'
      - 201 Created
  - option: 키 사용
    stages:
    - action: 첫 요청 처리 후 응답 유실
      why: 키와 응답이 함께 저장됐습니다.
      values:
      - '1'
      - 타임아웃
    - action: 같은 키로 재시도
      why: 저장된 응답을 그대로 돌려줍니다.
      values:
      - '1'
      - 201 Created (재현)
review:
  title: 같은 키의 두 번째 요청
  requestLabel: 키 상태
  resultLabel: 서버 응답
  examples:
  - condition: 첫 요청 처리 완료
    input: 'Idempotency-Key: a1b2 (완료, 201 저장됨)

      같은 본문으로 재시도'
    output: 저장된 201과 본문 반환
    explanation: 다시 실행하지 않고 첫 결과를 재현합니다.
  - condition: 첫 요청 아직 처리 중
    input: 'Idempotency-Key: a1b2 (처리 중)

      동시에 재시도 도착'
    output: 409 Conflict
    explanation: 동시에 두 번 실행되지 않게 거절하고 잠시 뒤 재시도하게 합니다.
  - condition: 같은 키에 다른 본문
    input: 'Idempotency-Key: a1b2 (금액 10,000원으로 저장)

      금액 20,000원으로 요청'
    output: 422 Unprocessable Content
    explanation: 키 재사용 실수를 요청 해시 비교로 잡아냅니다.
widgets:
  duplicate:
    type: sequence
    title: 응답 유실 후 재시도
    actors:
    - 클라이언트
    - 결제 API
    - DB
    variants:
    - label: 키 없음
      steps:
      - from: 0
        to: 1
        label: POST /payments 10,000원
        note: 첫 요청입니다.
      - from: 1
        to: 2
        label: '결제 #1 저장'
        tone: ok
        note: 처리는 성공했습니다.
      - from: 1
        to: 0
        label: 응답 유실 (타임아웃)
        tone: bad
        note: 클라이언트는 결과를 모릅니다.
      - from: 0
        to: 1
        label: 같은 요청 재시도
        tone: warn
        note: 서버는 새 요청으로 봅니다.
      - from: 1
        to: 2
        label: '결제 #2 저장'
        tone: bad
        note: 2만 원이 결제됩니다.
  flow:
    type: sequence
    title: Idempotency-Key 처리
    actors:
    - 클라이언트
    - 결제 API
    - 키 저장소
    variants:
    - label: 첫 요청
      steps:
      - from: 0
        to: 1
        label: 'POST + Idempotency-Key: a1b2'
        note: 동작 하나에 키 하나.
      - from: 1
        to: 2
        label: INSERT key a1b2 (처리 중)
        tone: ok
        note: 유일 제약으로 선점합니다.
      - from: 1
        to: 1
        label: 결제 실행
        note: 실제 비즈니스 로직입니다.
      - from: 1
        to: 2
        label: 응답 201 + 본문 저장
        tone: ok
        note: 재시도에 돌려줄 결과입니다.
    - label: 재시도
      steps:
      - from: 0
        to: 1
        label: 'POST + Idempotency-Key: a1b2'
        tone: warn
        note: 같은 키로 다시 보냅니다.
      - from: 1
        to: 2
        label: 키 조회 → 완료됨
        tone: info
        note: 이미 처리된 요청입니다.
      - from: 1
        to: 0
        label: 저장된 201 응답 반환
        tone: ok
        note: 결제를 다시 실행하지 않습니다.
  atomic:
    type: choice
    title: 키와 처리를 묶는 방법
    options:
    - label: 한 트랜잭션
      tone: ok
      code: 'BEGIN;

        INSERT INTO idem_keys(user_id, key, req_hash) VALUES (...);

        INSERT INTO payments ...;

        UPDATE idem_keys SET status=200, body=... ;

        COMMIT;'
      note: 모두 커밋되거나 모두 롤백되어 중간 상태가 없습니다.
    - label: 따로 커밋
      tone: bad
      code: 'saveKey(key);        // 커밋

        pay();               // 여기서 장애

        saveResponse(key);'
      note: 키는 있는데 결제는 없는 상태가 남아 재시도가 막힙니다.
    - label: 외부 호출 포함
      tone: info
      code: 'key.recoveryPoint = "CHARGE_REQUESTED"

        pg.charge(amount, idempotencyKey = key)

        key.recoveryPoint = "FINISHED"'
      note: 끝난 단계를 기록하고 외부 API에도 같은 키를 넘깁니다.
  patterns:
    type: matrix
    title: 중복 방지 방법
    rows:
    - Idempotency-Key
    - 자연 키 유일 제약
    - 처리한 메시지 ID 저장
    - 조건부 상태 전이
    cols:
    - 적용 위치
    - 장점
    cells:
    - row: 0
      col: 0
      items:
      - 외부 공개 POST API
      tone: info
      note: 결제, 주문 생성.
    - row: 0
      col: 1
      items:
      - 첫 응답을 그대로 재현
      tone: ok
      note: 클라이언트 재시도에 안전합니다.
    - row: 1
      col: 0
      items:
      - 주문 번호, 요청 번호
      tone: info
      note: 업무 고유 값.
    - row: 1
      col: 1
      items:
      - 추가 테이블 없음
      tone: ok
      note: 중복 INSERT가 실패합니다.
    - row: 2
      col: 0
      items:
      - 큐 컨슈머
      tone: info
      note: 최소 한 번 전달 대비.
    - row: 2
      col: 1
      items:
      - 재전달 무시
      tone: ok
      note: 처리와 같은 트랜잭션에 저장합니다.
    - row: 3
      col: 0
      items:
      - 상태 변경 UPDATE
      tone: info
      note: WHERE status = 'PENDING'.
    - row: 3
      col: 1
      items:
      - 여러 번 실행해도 같은 결과
      tone: ok
      note: 두 번째는 0행 갱신입니다.
pitfalls:
- title: 재시도마다 새 키를 생성
  symptom: 키를 도입했는데도 중복 결제가 생깁니다.
  cause: 클라이언트가 재시도할 때 UUID를 다시 만듭니다.
  fix: 사용자 동작 하나에 키를 한 번 만들고 재시도에서는 같은 키를 씁니다.
- title: 동시 재시도로 두 번 실행
  symptom: 더블 클릭 시 가끔 두 건이 생깁니다.
  cause: 키 존재 확인과 저장 사이에 경쟁이 있습니다.
  fix: 조회 대신 유일 제약 INSERT로 선점해 하나만 성공하게 합니다.
- title: 컨슈머 재시작 후 같은 메일 재발송
  symptom: 배포 후 알림이 두 번 발송됩니다.
  cause: 처리 후 오프셋 커밋 전에 종료되어 메시지가 재전달됐습니다.
  fix: 처리한 메시지 ID를 저장하고 중복은 건너뜁니다.
quiz:
- q: 타임아웃 후 클라이언트가 알 수 없는 것은?
  options:
  - 요청을 보냈는지
  - 자기 키 값
  - URL
  - 서버가 처리를 끝냈는지
  answer: 3
  why: 응답만 사라졌을 수도 있어 처리 여부를 구분할 수 없습니다.
- q: 같은 키로 완료된 요청이 다시 오면 서버는?
  options:
  - 다시 실행
  - 500 반환
  - 키 삭제
  - 저장된 첫 응답 반환
  answer: 3
  why: 결과를 재현해 클라이언트가 안전하게 재시도할 수 있게 합니다.
- q: 키 선점에 유일 제약 INSERT를 쓰는 이유는?
  options:
  - 속도
  - 암호화
  - 동시 요청 중 하나만 성공하게
  - 로그 남기기
  answer: 2
  why: 조회 후 저장은 경쟁 조건이 있습니다.
checks:
- '재시도 중복: 응답 유실 시 클라이언트는 처리 여부를 모르고 재시도'
- 'Idempotency-Key: 동작마다 고유 키, 재시도에도 같은 키'
- '서버 처리: 유일 제약으로 선점, 완료면 저장된 응답, 처리 중이면 409'
- '요청 해시: 같은 키에 다른 본문은 422로 거절'
- '원자성: 키·비즈니스·응답 저장을 한 트랜잭션, 외부 호출은 단계 기록'
- '메시지 소비: 처리한 ID 저장, 자연 키 유일 제약, 조건부 상태 전이'
---

> **짧은 답변 가이드**  
> 클라이언트는 응답을 못 받으면 요청이 처리됐는지 알 수 없어 재시도합니다. 클라이언트가 요청마다 고유한 Idempotency-Key를 보내고 서버가 키별로 처리 상태와 결과를 저장해 두면, 같은 키의 재시도에는 다시 실행하지 않고 저장된 첫 결과를 돌려줄 수 있습니다.

## 재시도가 중복을 만드는 이유

클라이언트가 결제 요청을 보냈는데 응답 전에 타임아웃이 나면 세 가지 경우가 있습니다. 요청이 서버에 닿지 않았거나, 처리 중이거나, 처리는 끝났는데 응답만 사라졌을 수 있습니다. 클라이언트는 이를 구분할 수 없어 재시도하고, 마지막 경우라면 결제가 두 번 일어납니다. 사용자가 버튼을 두 번 누르거나 게이트웨이·SDK가 자동 재시도해도 같은 문제가 생깁니다. GET·PUT·DELETE는 HTTP 의미상 멱등이지만 POST로 자원을 만들거나 돈을 옮기는 요청은 멱등하지 않습니다.

::lab(w:duplicate)

응답이 유실된 결제 요청을 재시도할 때 멱등성 키 유무에 따른 결제 건수를 비교해 보세요.

::lab(case)

## 멱등성 키의 동작

클라이언트는 사용자 동작 하나에 UUID 하나를 만들어 `Idempotency-Key` 헤더에 담고, 재시도할 때도 같은 키를 씁니다. 서버는 처리 전에 `(사용자, 키)`를 유일 제약이 있는 테이블에 넣어 선점합니다. 이미 완료된 키라면 저장된 상태 코드와 본문을 그대로 돌려주고, 아직 처리 중이면 409 Conflict로 잠시 뒤 재시도하게 합니다. 키와 함께 요청 본문의 해시를 저장해, 같은 키로 다른 내용이 오면 422로 거절합니다. 키는 보통 24시간 정도 보관한 뒤 지웁니다.

::lab(w:flow)

## 원자성 — 키 저장과 비즈니스 처리

키를 저장하는 일과 실제 결제·주문 생성이 따로 커밋되면 그 사이 장애에서 "키는 있는데 결제는 없음" 또는 반대 상태가 생깁니다. 같은 DB라면 키 선점, 비즈니스 쓰기, 응답 저장을 하나의 트랜잭션으로 묶습니다. 외부 결제사 호출처럼 트랜잭션에 넣을 수 없는 단계가 있으면 처리 단계를 키 레코드에 기록(recovery point)해 재시도 때 끝난 단계는 건너뛰고, 외부 API에도 같은 키를 전달해 그쪽에서도 중복을 막게 합니다.

::lab(w:atomic)

같은 키로 들어온 두 번째 요청을 상황별로 서버가 어떻게 응답하는지 확인해 보세요.

::lab(review)

## 메시지 소비와 자연 키

멱등성은 HTTP뿐 아니라 메시지 소비에도 필요합니다. Kafka·SQS 같은 큐는 최소 한 번 전달이 기본이라 같은 메시지가 다시 올 수 있으므로, 처리한 메시지 ID를 저장하고 이미 처리한 ID는 건너뜁니다. 별도 키 대신 업무에 이미 있는 고유 값(주문 번호, 송금 요청 번호)에 유일 제약을 걸어 중복 INSERT를 막는 방법도 간단하고 효과적입니다. `UPDATE balance = balance - 100`처럼 상대적인 변경은 중복에 취약하고, `status = 'PAID' WHERE status = 'PENDING'`처럼 조건부 상태 전이는 여러 번 실행해도 결과가 같습니다.

::lab(w:patterns)

## 꼬리질문과 해설

### 키는 클라이언트가 만들까 서버가 만들까?

재시도 주체인 클라이언트가 만듭니다. 서버가 발급하려면 요청 전에 키를 받아 오는 단계가 하나 더 필요하고, 그 단계 자체도 유실될 수 있습니다.

### 키는 얼마나 보관해야 할까?

클라이언트가 재시도할 수 있는 최대 기간보다 길게 둡니다. Stripe처럼 24시간이 흔하며, 만료 후 같은 키가 오면 새 요청으로 처리됩니다.
