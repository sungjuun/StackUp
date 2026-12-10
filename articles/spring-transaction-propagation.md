---
slug: "spring-transaction-propagation"
title: "트랜잭션 안에서 다른 서비스를 부르면 무슨 일이 생길까?"
category: "Spring"
summary: "REQUIRED는 기존 물리 트랜잭션에 참여합니다. REQUIRES_NEW는 별도 물리 트랜잭션을 열고, NESTED는 지원되는 경우 같은 트랜잭션의 저장점을 이용합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["Spring 트랜잭션 전파","Spring"]
cover: "topic"
sources: [["Spring 전파 의미","https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html"]]
section: ["spring","트랜잭션 경계",10]
exercise:
  title: Spring 트랜잭션 전파 실습
  input: 비교 조건
  labels:
    - 내부 변경
    - 외부 커밋 결과
  scenarios:
    - option: REQUIRED
      stages:
        - action: 내부 실패
          why: 같은 물리 트랜잭션을 롤백 전용으로 표시합니다.
          values:
            - 롤백 전용
            - 커밋 시도 전
        - action: 외부 커밋 시도
          why: 공유 트랜잭션은 확정할 수 없습니다.
          values:
            - 취소
            - UnexpectedRollbackException
    - option: REQUIRES_NEW
      stages:
        - action: 내부 실패
          why: 별도 트랜잭션에서 쿠폰 변경을 되돌립니다.
          values:
            - 내부만 롤백
            - 외부 재개
        - action: 외부 커밋
          why: 외부가 예외를 처리했다는 조건에서 주문을 확정합니다.
          values:
            - 쿠폰 없음
            - 주문 저장
    - option: NESTED
      stages:
        - action: 내부 실패
          why: 같은 트랜잭션의 저장점으로 되돌립니다.
          values:
            - 저장점 이후 취소
            - 외부 변경 유지
        - action: 외부 커밋
          why: 남아 있는 주문 변경만 확정합니다.
          values:
            - 쿠폰 없음
            - 주문 저장
review:
  title: 기존 트랜잭션 유무에 따라 실행 가능 여부
  requestLabel: 호출 조건과 전파 속성
  resultLabel: 작업 안의 트랜잭션
  examples:
    - condition: 외부 경계 없음 + MANDATORY
      input: |-
        worker() → audit() 
        현재 트랜잭션 없음
      output: |-
        진입 거부 
        기존 트랜잭션 필요
      explanation: 내부에서 자동으로 새 트랜잭션을 여는 규칙이 아닙니다.
    - condition: 외부 경계 있음 + NOT_SUPPORTED
      input: T1 활성 상태에서 조회 호출
      output: |-
        T1 일시 중단 
        내부 작업은 트랜잭션 밖
      explanation: 내부 작업이 끝나면 원래 경계를 재개합니다.
    - condition: 외부 경계 있음 + NEVER
      input: T1 활성 상태에서 진입
      output: |-
        진입 거부 
        활성 트랜잭션과 계약 충돌
      explanation: 트랜잭션 없이 동작해야 하는 메서드 정책을 명시합니다.
widgets:
  why:
    type: choice
    title: 내부 호출을 어떻게 묶을까
    options:
    - label: 합류해야 하는 경우
      tone: ok
      code: "@Transactional\nplaceOrder() {\n  orderRepo.save(order);\n  pointService.earn(user, 100);   // 주문 실패 시 적립도 취소\n}"
      note: 주문과 적립은 하나의 업무 단위입니다. REQUIRED로 같은 트랜잭션에 묶습니다.
    - label: 분리해야 하는 경우
      tone: warn
      code: "@Transactional\npay() {\n  auditService.record(\"결제 시도\");   // 결제 실패해도 남아야 함\n  pg.charge(card);                     // 실패 → 롤백\n}"
      note: 감사 기록은 결제 결과와 독립적이어야 합니다. REQUIRES_NEW로 따로 커밋합니다.
  seven:
    type: matrix
    title: 전파 속성 동작표
    rows:
    - REQUIRED
    - REQUIRES_NEW
    - SUPPORTS
    - MANDATORY
    - NOT_SUPPORTED
    - NEVER
    - NESTED
    cols:
    - 기존 트랜잭션 있음
    - 기존 트랜잭션 없음
    cells:
    - row: 0
      col: 0
      items:
      - 합류
      tone: ok
      note: 같은 물리 트랜잭션을 씁니다(기본값).
    - row: 0
      col: 1
      items:
      - 새로 시작
      tone: ok
      note: 자기가 바깥 경계가 됩니다.
    - row: 1
      col: 0
      items:
      - 보류 + 새로 시작
      tone: info
      note: 기존 것은 잠시 멈추고 독립 트랜잭션으로 커밋합니다.
    - row: 1
      col: 1
      items:
      - 새로 시작
      tone: info
      note: REQUIRED와 같습니다.
    - row: 2
      col: 0
      items:
      - 합류
      tone: ok
      note: 있으면 씁니다.
    - row: 2
      col: 1
      items:
      - 트랜잭션 없이
      tone: warn
      note: 조회 전용 보조 메서드에 씁니다.
    - row: 3
      col: 0
      items:
      - 합류
      tone: ok
      note: 바깥 트랜잭션을 요구합니다.
    - row: 3
      col: 1
      items:
      - 예외
      tone: bad
      note: IllegalTransactionStateException.
    - row: 4
      col: 0
      items:
      - 보류 + 없이 실행
      tone: warn
      note: 긴 외부 호출을 트랜잭션 밖에서 할 때 씁니다.
    - row: 4
      col: 1
      items:
      - 없이 실행
      tone: warn
      note: 그대로 실행합니다.
    - row: 5
      col: 0
      items:
      - 예외
      tone: bad
      note: 트랜잭션 안에서 불리면 안 되는 메서드입니다.
    - row: 5
      col: 1
      items:
      - 없이 실행
      tone: ok
      note: 정상 실행입니다.
    - row: 6
      col: 0
      items:
      - 세이브포인트
      tone: info
      note: 같은 커넥션 안에서 부분 롤백 지점을 만듭니다.
    - row: 6
      col: 1
      items:
      - 새로 시작
      tone: info
      note: REQUIRED처럼 동작합니다.
  rollbackonly:
    type: sequence
    title: 잡은 예외인데 왜 롤백될까
    actors:
    - OrderService (REQUIRED)
    - PointService (REQUIRED)
    - 트랜잭션 매니저
    variants:
    - label: 내부 REQUIRED 실패
      steps:
      - from: 0
        to: 2
        label: 트랜잭션 시작
        note: 바깥이 물리 트랜잭션을 엽니다.
      - from: 0
        to: 1
        label: earn()
        note: 내부는 같은 트랜잭션에 합류합니다.
      - from: 1
        to: 2
        label: RuntimeException
        tone: bad
        note: 내부 경계를 빠져나가며 rollback-only 표시가 남습니다.
      - from: 0
        to: 0
        label: catch (e) { log }
        tone: warn
        note: 바깥은 예외를 잡고 계속 진행합니다.
      - from: 0
        to: 2
        label: commit 요청
        note: 바깥 메서드가 정상 종료합니다.
      - from: 2
        to: 0
        label: UnexpectedRollbackException
        tone: bad
        note: rollback-only 표시 때문에 전체를 롤백하고 예외를 던집니다.
  reqnew:
    type: sequence
    title: 감사 기록은 남기기
    actors:
    - PaymentService
    - 커넥션 1
    - AuditService (REQUIRES_NEW)
    - 커넥션 2
    variants:
    - label: 결제 실패
      steps:
      - from: 0
        to: 1
        label: 트랜잭션 A 시작
        note: 결제 트랜잭션이 커넥션 1을 잡습니다.
      - from: 0
        to: 2
        label: record()
        note: 감사 기록을 요청합니다.
      - from: 2
        to: 3
        label: 트랜잭션 B 시작·커밋
        tone: ok
        note: A를 보류하고 커넥션 2로 독립 커밋합니다.
      - from: 0
        to: 1
        label: PG 실패 → 롤백 A
        tone: bad
        note: 결제는 롤백됩니다.
      - from: 3
        to: 3
        label: 감사 기록 유지
        tone: ok
        note: B는 이미 커밋됐으므로 남습니다.
    - label: 커넥션 풀 고갈
      steps:
      - from: 0
        to: 1
        label: 요청 10개가 커넥션 10개 점유
        note: 풀 크기 10, 동시 요청 10.
      - from: 2
        to: 3
        label: 새 커넥션 대기
        tone: bad
        note: 모두가 바깥 커넥션을 쥔 채 두 번째 커넥션을 기다립니다.
      - from: 0
        to: 0
        label: 타임아웃
        tone: bad
        note: 누구도 진행하지 못합니다. 풀 크기를 늘리거나 구조를 바꿔야 합니다.
  nested:
    type: matrix
    title: NESTED vs REQUIRES_NEW
    rows:
    - NESTED
    - REQUIRES_NEW
    cols:
    - 물리 트랜잭션
    - 내부 실패
    - 바깥 롤백 시 내부
    cells:
    - row: 0
      col: 0
      items:
      - 1개 (세이브포인트)
      tone: ok
      note: 커넥션 하나로 처리합니다.
    - row: 0
      col: 1
      items:
      - 세이브포인트까지 롤백
      tone: ok
      note: 바깥은 계속 진행할 수 있습니다.
    - row: 0
      col: 2
      items:
      - 함께 롤백
      tone: warn
      note: 아직 바깥 트랜잭션의 일부이기 때문입니다.
    - row: 1
      col: 0
      items:
      - 2개
      tone: warn
      note: 커넥션을 하나 더 씁니다.
    - row: 1
      col: 1
      items:
      - 내부만 롤백
      tone: ok
      note: 바깥에는 예외만 전달됩니다.
    - row: 1
      col: 2
      items:
      - 유지
      tone: info
      note: 이미 독립적으로 커밋됐습니다.
checks:
- '전파 속성: 진행 중인 트랜잭션이 있을 때 합류·분리·거부 중 무엇을 할지 정함'
- 'REQUIRED: 기존 트랜잭션에 합류, 없으면 새로 시작(기본값)'
- 'rollback-only: 합류한 내부에서 런타임 예외가 나면 바깥이 잡아도 커밋 시 UnexpectedRollbackException'
- 'REQUIRES_NEW: 독립 커밋으로 감사 로그 등에 사용, 커넥션 추가 사용과 풀 고갈 주의'
- 'NESTED: 세이브포인트로 부분 롤백, 바깥 롤백 시 함께 취소, JDBC 세이브포인트 필요'
- '기타: MANDATORY(없으면 예외), NEVER(있으면 예외), SUPPORTS·NOT_SUPPORTED(트랜잭션 없이 허용)'
---

> **짧은 답변 가이드**  
> REQUIRED는 기존 물리 트랜잭션에 참여합니다. REQUIRES_NEW는 별도 물리 트랜잭션을 열고, NESTED는 지원되는 경우 같은 트랜잭션의 저장점을 이용합니다.

## 왜 전파 속성이 필요한가

`@Transactional`이 붙은 주문 서비스가 역시 `@Transactional`이 붙은 포인트 서비스를 부르면, 포인트 적립은 주문 트랜잭션에 합류해야 할까요, 따로 커밋해야 할까요? 주문이 실패하면 적립도 취소돼야 한다면 합류가, 주문 성공과 상관없이 감사 로그는 남아야 한다면 분리가 맞습니다.

전파 속성은 "이미 진행 중인 트랜잭션이 있을 때 이 메서드는 어떻게 행동할지"를 정하는 규칙입니다. Spring은 논리 트랜잭션(각 `@Transactional` 메서드)과 물리 트랜잭션(실제 DB 커넥션의 commit·rollback)을 구분해서 관리합니다.

::lab(w:why)

## 7가지 전파 속성

기본값인 REQUIRED는 있으면 합류하고 없으면 새로 만듭니다. REQUIRES_NEW는 항상 새 물리 트랜잭션을 만들고 기존 것은 잠시 멈춥니다. SUPPORTS는 있으면 합류하고 없으면 트랜잭션 없이 실행합니다. MANDATORY는 반드시 기존 트랜잭션이 있어야 하고 없으면 예외입니다. NOT_SUPPORTED는 기존 것을 멈추고 트랜잭션 없이, NEVER는 기존 것이 있으면 예외입니다. NESTED는 기존 트랜잭션 안에 세이브포인트를 만듭니다.

::lab(w:seven)

바깥 트랜잭션이 있는지 없는지에 따라 MANDATORY, NOT_SUPPORTED, NEVER가 어떻게 동작하는지 비교해 보세요.

::lab(review)

### NOT_SUPPORTED와 REQUIRES_NEW의 차이는?

둘 다 기존 트랜잭션을 잠시 중단할 수 있지만, 새 범위에서 전자는 트랜잭션 없이 실행하고 후자는 새 트랜잭션을 시도합니다.

## REQUIRED의 함정 — rollbackOnly와 UnexpectedRollbackException

REQUIRED로 합류한 내부 메서드에서 런타임 예외가 나면, Spring은 물리 트랜잭션 전체에 "롤백만 가능(rollback-only)" 표시를 남깁니다. 바깥 메서드가 그 예외를 try-catch로 잡고 정상 종료해도 커밋 시점에 표시를 확인하고 롤백한 뒤 `UnexpectedRollbackException`을 던집니다.

"예외를 잡았으니 나머지는 커밋되겠지"라는 기대가 깨지는 지점입니다. 내부 실패를 무시하고 바깥을 커밋하고 싶다면 내부를 REQUIRES_NEW나 NESTED로 분리해야 합니다.

::lab(w:rollbackonly)

## REQUIRES_NEW 실전 패턴

REQUIRES_NEW는 바깥 트랜잭션 결과와 무관하게 반드시 남겨야 하는 기록에 씁니다. 결제 시도 이력, 감사 로그, 알림 발송 기록이 대표적입니다. 내부가 먼저 커밋되므로 바깥이 롤백돼도 남습니다.

대신 커넥션을 하나 더 씁니다. 바깥이 커넥션을 쥔 채 내부가 새 커넥션을 기다리므로, 풀 크기보다 동시 요청이 많으면 서로 커넥션을 기다리다 멈출 수 있습니다. 또 같은 행을 바깥이 잠근 상태에서 내부가 수정하려 하면 스스로 교착됩니다.

::lab(w:reqnew)

내부 메서드가 실패했을 때 REQUIRED, REQUIRES_NEW, NESTED 각각에서 내부 변경과 바깥 커밋 결과가 어떻게 되는지 비교해 보세요.

::lab(case)

## NESTED vs REQUIRES_NEW

NESTED는 같은 물리 트랜잭션 안에 세이브포인트를 만들고, 내부가 실패하면 세이브포인트까지만 되돌립니다. 바깥은 계속 진행할 수 있고, 바깥이 롤백되면 내부 결과도 함께 사라집니다. 커넥션은 하나만 씁니다. JDBC 세이브포인트를 지원하는 DataSourceTransactionManager에서만 쓸 수 있고, JPA의 JpaTransactionManager에서는 기본적으로 지원되지 않습니다.

::lab(w:nested)

## 꼬리질문과 해설

### REQUIRES_NEW가 언제나 더 안전할까?

내부 성공 결과가 외부 실패 뒤에도 남을 수 있습니다. 주문과 선택 부가 작업이 함께 취소되어야 하는지 먼저 결정합니다.
