---
slug: "spring-transactional-proxy"
title: "같은 빈의 내부 호출에서 트랜잭션 경계는 어디일까?"
category: "Spring"
summary: "기본 프록시 모드에서 @Transactional은 프록시를 통과하는 외부 메서드 호출에 트랜잭션 경계를 적용합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring @Transactional 프록시","Spring"]
cover: "topic"
sources:
  - - Spring 선언적 트랜잭션 애너테이션
    - >-
      https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html
  - - Spring 선언적 롤백 규칙
    - >-
      https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html
section: ["spring","트랜잭션 경계",20]
exercise:
  title: Spring @Transactional 프록시 실습
  input: 비교 조건
  labels:
    - 호출 경로
    - 트랜잭션 상태
  scenarios:
    - option: 같은 빈의 this 호출
      stages:
        - action: 정산 진입
          why: 외부 진입 메서드에는 트랜잭션 속성이 없습니다.
          values:
            - 타깃 정산 메서드
            - 외부 트랜잭션 없음
        - action: 기록 호출
          why: 타깃 내부에서 메서드를 직접 부릅니다.
          values:
            - this.record
            - 기록 메서드 속성 미적용
    - option: 별도 빈 프록시 호출
      stages:
        - action: 정산 진입
          why: 기록 책임이 다른 빈에 있습니다.
          values:
            - 정산 → 기록 프록시
            - 외부 트랜잭션 없음
        - action: 기록 호출
          why: 프록시가 트랜잭션을 시작한 후 타깃을 호출합니다.
          values:
            - 프록시 → record
            - 새 트랜잭션
review:
  title: 예외 타입이 바뀌면 DB 변경은?
  requestLabel: 프록시 경계와 예외
  resultLabel: 기본 트랜잭션 결과
  examples:
    - condition: RuntimeException 전파
      input: |-
        외부에서 @Transactional 호출 
        DB 쓰기 뒤 예외 전파
      output: 기본 정책에서 롤백
      explanation: 프록시가 분류 기준에 해당하는 예외를 봅니다.
    - condition: IOException 전파
      input: |-
        같은 외부 호출 
        별도 rollbackFor 없음
      output: 기본 정책에서는 커밋 시도 가능
      explanation: 체크 예외를 던졌다는 사실만으로 기본 롤백을 항상 요청하지 않습니다.
    - condition: IOException을 롤백 정책에 지정
      input: '@Transactional(rollbackFor=IOException.class)'
      output: 롤백
      explanation: 메서드 계약의 실패 분류가 실제 저장 결과로 이어집니다.
widgets:
  wrap:
    type: sequence
    title: 트랜잭션 프록시의 동작
    actors:
    - 호출자
    - 프록시(TransactionInterceptor)
    - 트랜잭션 매니저
    - 원본 메서드
    variants:
    - label: 정상 커밋
      steps:
      - from: 0
        to: 1
        label: transfer()
        note: 프록시가 호출을 받습니다.
      - from: 1
        to: 2
        label: getTransaction(속성)
        note: 커넥션을 얻어 autoCommit=false로 바꾸고 스레드에 묶습니다.
      - from: 1
        to: 3
        label: proceed
        note: 원본이 같은 커넥션으로 UPDATE 두 번을 실행합니다.
      - from: 3
        to: 1
        label: 정상 반환
        tone: ok
        note: 예외가 없습니다.
      - from: 1
        to: 2
        label: commit
        tone: ok
        note: 커밋하고 커넥션을 반납합니다.
    - label: 런타임 예외
      steps:
      - from: 1
        to: 2
        label: getTransaction
        note: 트랜잭션 시작.
      - from: 1
        to: 3
        label: proceed
        note: 첫 UPDATE 후 예외.
      - from: 3
        to: 1
        label: IllegalStateException
        tone: bad
        note: 런타임 예외입니다.
      - from: 1
        to: 2
        label: rollback
        tone: warn
        note: 첫 UPDATE까지 되돌리고 예외를 호출자에게 다시 던집니다.
  self:
    type: choice
    title: 트랜잭션이 적용되는가
    options:
    - label: 외부에서 직접
      tone: ok
      code: 'controller → orderService.saveAll(list)   // 프록시 경유

        @Transactional public void saveAll(…) { … }'
      note: 프록시가 트랜잭션을 시작합니다.
    - label: 내부 this 호출
      tone: bad
      code: "public void importFile(File f) {          // @Transactional 없음\n  List<Order> list = parse(f);\n  this.saveAll(list);                     // 프록시 우회\n}\n@Transactional public void saveAll(…) { … }"
      note: saveAll의 어노테이션이 무시되어 행마다 자동 커밋됩니다. 중간 실패 시 일부만 저장됩니다.
    - label: 빈 분리
      tone: ok
      code: "class OrderImporter {\n  private final OrderWriter writer;       // 별도 빈\n  public void importFile(File f) { writer.saveAll(parse(f)); }\n}"
      note: 다른 빈의 프록시를 통해 호출하므로 트랜잭션이 적용됩니다.
  visibility:
    type: matrix
    title: 메서드 종류별 적용 여부
    rows:
    - public
    - protected·package
    - private
    - final
    - 자기 호출
    cols:
    - 적용
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 적용
      tone: ok
      note: 프록시가 오버라이드·위임할 수 있습니다.
    - row: 0
      col: 1
      items:
      - 외부 호출 가능
      tone: ok
      note: 권장하는 위치입니다.
    - row: 1
      col: 0
      items:
      - Spring 6+ 클래스 프록시만
      tone: warn
      note: JDK 프록시에서는 인터페이스 메서드만 해당합니다.
    - row: 1
      col: 1
      items:
      - 버전·방식 의존
      tone: warn
      note: 이식성을 위해 public을 권장합니다.
    - row: 2
      col: 0
      items:
      - 미적용
      tone: bad
      note: 외부에서 부를 수 없고 오버라이드도 불가합니다.
    - row: 2
      col: 1
      items:
      - 프록시가 볼 수 없음
      tone: bad
      note: 어노테이션이 조용히 무시됩니다.
    - row: 3
      col: 0
      items:
      - 미적용
      tone: bad
      note: CGLIB이 오버라이드할 수 없습니다.
    - row: 3
      col: 1
      items:
      - 상속 불가
      tone: bad
      note: Kotlin은 기본이 final이라 all-open 플러그인이 필요합니다.
    - row: 4
      col: 0
      items:
      - 미적용
      tone: bad
      note: this는 원본 객체입니다.
    - row: 4
      col: 1
      items:
      - 프록시 우회
      tone: bad
      note: 빈을 분리합니다.
  rollback:
    type: choice
    title: 예외 종류와 롤백
    options:
    - label: RuntimeException
      tone: ok
      code: '@Transactional

        void pay() { repo.save(p); throw new PaymentFailed(); }  // unchecked

        → 롤백'
      note: 기본 롤백 대상입니다.
    - label: IOException
      tone: bad
      code: '@Transactional

        void export() throws IOException { repo.save(log); throw new IOException(); }

        → 커밋! (log 행 저장됨)'
      note: 검사 예외는 기본적으로 커밋합니다.
    - label: rollbackFor 지정
      tone: ok
      code: '@Transactional(rollbackFor = Exception.class)

        void export() throws IOException { … }

        → 롤백'
      note: 검사 예외에서도 롤백하려면 명시합니다.
    - label: 예외를 삼킴
      tone: bad
      code: "@Transactional\nvoid pay() {\n  try { repo.save(p); pg.charge(); }\n  catch (Exception e) { log.warn(\"fail\", e); }   // 프록시는 정상 반환으로 봄\n}\n→ 커밋"
      note: 롤백이 필요하면 다시 던지거나 setRollbackOnly()를 호출합니다.
pitfalls:
- title: '@Transactional이 붙었는데 일부 데이터만 저장됨'
  symptom: 대량 저장 중 실패했는데 앞쪽 행이 남아 있습니다.
  cause: 같은 클래스 내부 this 호출로 트랜잭션 메서드를 불러 프록시를 거치지 않았습니다.
  fix: 트랜잭션 메서드를 다른 빈으로 분리해 주입받아 호출합니다.
- title: 파일 처리 실패에도 DB 변경이 커밋됨
  symptom: IOException이 났는데 롤백되지 않습니다.
  cause: 검사 예외는 기본 롤백 대상이 아닙니다.
  fix: rollbackFor를 지정하거나 런타임 예외로 감싸 던집니다.
- title: private 메서드의 @Transactional이 동작하지 않음
  symptom: 트랜잭션 로그가 찍히지 않습니다.
  cause: 프록시가 private 메서드를 가로챌 수 없습니다.
  fix: public으로 바꾸고 외부 빈에서 호출합니다.
quiz:
- q: 같은 클래스의 @Transactional 메서드를 this로 호출하면?
  options:
  - 새 트랜잭션이 시작된다
  - 프록시를 거치지 않아 어노테이션이 무시된다
  - 기존 트랜잭션에 합류한다
  - 컴파일 오류
  answer: 1
  why: 트랜잭션은 프록시가 시작하므로 내부 호출에는 적용되지 않습니다.
- q: '@Transactional 메서드에서 IOException이 던져지면 기본 동작은?'
  options:
  - 롤백
  - 커밋
  - 재시도
  - 트랜잭션 보류
  answer: 1
  why: 기본 롤백 대상은 RuntimeException과 Error뿐입니다.
- q: 예외를 catch로 잡고 로그만 남기면?
  options:
  - 커밋된다
  - 롤백된다
  - UnexpectedRollbackException
  - 트랜잭션이 열린 채 남는다
  answer: 0
  why: 프록시는 정상 반환으로 보고 커밋합니다.
checks:
- '동작 원리: 프록시의 TransactionInterceptor가 시작·커밋·롤백, 커넥션은 스레드에 바인딩'
- '자기 호출: `this.method()`는 프록시를 우회해 @Transactional 무시, 빈 분리로 해결'
- '가시성: public 외부 호출에 적용, private·final은 미적용'
- '롤백 규칙: RuntimeException·Error만 기본 롤백, 검사 예외는 `rollbackFor`로 지정'
- '예외 삼킴: catch 후 정상 반환하면 커밋되므로 다시 던지거나 setRollbackOnly'
---

> **짧은 답변 가이드**  
> 기본 프록시 모드에서 @Transactional은 프록시를 통과하는 외부 메서드 호출에 트랜잭션 경계를 적용합니다.

## 프록시가 트랜잭션을 어떻게 감싸는가

`@Transactional`이 붙은 빈은 컨테이너에 프록시로 등록됩니다. 호출이 프록시에 들어오면 `TransactionInterceptor`가 트랜잭션 속성(전파, 격리, 읽기 전용, 롤백 규칙)을 읽고 `PlatformTransactionManager`에 트랜잭션 시작을 요청합니다. 커넥션은 현재 스레드에 묶이고, 실제 메서드가 이 커넥션으로 쿼리를 실행합니다. 메서드가 정상 반환하면 커밋, 롤백 대상 예외가 나면 롤백한 뒤 커넥션을 반납합니다.

::lab(w:wrap)

## self-invocation — 가장 자주 빠지는 함정

트랜잭션은 프록시가 시작합니다. 같은 클래스 안의 `@Transactional`이 없는 메서드에서 `this.saveAll()`을 부르면 호출이 프록시를 거치지 않으므로 `saveAll()`의 어노테이션은 아무 효과가 없습니다. 중간에 예외가 나도 앞서 저장한 행이 그대로 커밋(자동 커밋)됩니다.

해결책은 트랜잭션 경계가 필요한 메서드를 다른 빈으로 분리하는 것이 가장 깔끔합니다. 자기 자신의 프록시를 주입받는 방법도 있지만 구조가 꼬이기 쉽습니다.

::lab(w:self)

같은 빈의 this 호출과 별도 빈의 프록시 호출에서 트랜잭션 상태가 어떻게 다른지 확인해 보세요.

::lab(case)

## public 메서드 제약 — 왜 private에는 안 되는가

프록시는 바깥에서 부를 수 있는 메서드만 가로챌 수 있습니다. private 메서드는 외부 호출이 불가능하고 CGLIB이 오버라이드할 수도 없습니다. Spring 6부터는 클래스 기반 프록시에서 protected와 package-private 메서드도 지원하지만, 여전히 private과 final 메서드, 그리고 자기 호출은 적용되지 않습니다. 트랜잭션이 필요한 메서드는 public으로 두고 외부에서 호출하는 것이 원칙입니다.

::lab(w:visibility)

## checked vs unchecked 예외 롤백 차이

Spring은 기본적으로 `RuntimeException`과 `Error`에서만 롤백하고, `IOException` 같은 검사 예외에서는 커밋합니다. 검사 예외는 호출자가 복구할 수 있는 업무 상황이라는 EJB 시절의 관례를 따른 것입니다. 검사 예외에서도 롤백하려면 `@Transactional(rollbackFor = IOException.class)`처럼 지정합니다. 또 예외를 메서드 안에서 잡아 삼키면 프록시는 예외를 보지 못하므로 커밋합니다.

::lab(w:rollback)

RuntimeException, IOException, 그리고 IOException을 롤백 정책에 지정한 경우 DB 변경이 어떻게 되는지 비교해 보세요.

::lab(review)

### 같은 빈 내부 호출에서 rollbackFor를 붙이면 적용될까?

해당 메서드를 프록시 경계로 진입하지 않으면 그 선언은 이번 호출에서 새로운 규칙으로 처리되지 않습니다.

## 꼬리질문과 해설

### 자기 호출을 잡으려면 자기 프록시를 찾아야 할까?

트랜잭션 단위를 별도 서비스 책임으로 분리하면 일반 생성자 의존성을 통해 경계가 드러납니다. 명시적 TransactionTemplate이 더 읽기 쉬운 작업도 있습니다.
