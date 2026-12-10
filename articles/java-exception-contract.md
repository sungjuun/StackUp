---
slug: "java-exception-contract"
title: "어떤 예외는 반드시 선언하거나 처리해야 할까?"
category: "Java"
summary: "검사 예외가 호출자에게 전파될 수 있으면 컴파일러가 처리 또는 throws 선언을 요구합니다. RuntimeException과 Error 계열은 그 강제 규칙이 적용되지 않습니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Java 검사 예외","Java"]
cover: "index"
sources: [["JLS 예외와 컴파일 시 검사","https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html"]]
section: ["java","객체와 값",20]
exercise:
  title: Java 검사 예외 실습
  input: 비교 조건
  labels:
    - 컴파일 단계
    - 실행 단계
  scenarios:
    - option: IOException 전파 가능
      stages:
        - action: 처리 없는 호출
          why: 검사 예외가 밖으로 나갈 수 있습니다.
          values:
            - 오류 · catch 또는 throws 필요
            - 실행 전
        - action: throws 선언
          why: 이 호출자는 처리 의무를 다음 호출자에게 넘깁니다.
          values:
            - 호출 허용
            - 파일 오류 시 전파
    - option: IllegalArgumentException
      stages:
        - action: 처리 없는 호출
          why: 비검사 예외는 선언이 필수는 아닙니다.
          values:
            - 호출 허용
            - 실행 전
        - action: 잘못된 인수
          why: 메서드가 실행되다 입력 검증에서 실패합니다.
          values:
            - 추가 선언 없음
            - 예외 전파
review:
  title: 예외를 외부 계약으로 바꾸는 위치
  requestLabel: 내부 실패 경로
  resultLabel: 외부 응답
  examples:
    - condition: 문서 ID 형식 오류
      input: 입력 검증에서 InvalidDocumentId
      output: |-
        400 
        공개 메시지: 유효한 문서 번호가 필요함
      explanation: 호출자가 입력을 수정할 수 있습니다.
    - condition: 저장소 I/O 오류
      input: |-
        읽는 중 IOException 
        내부에 원인 기록
      output: |-
        500 예시 
        업무에 필요한 일반 오류 안내
      explanation: 같은 HTTP 요청도 서버 내부 실패일 수 있습니다.
widgets:
  tree:
    type: choice
    title: 예외 계층
    options:
    - label: Throwable
      badge: 루트
      tone: info
      note: throw와 catch가 가능한 모든 타입의 조상입니다.
    - label: Error
      badge: 비검사
      tone: bad
      facts:
      - - 예
        - OutOfMemoryError, StackOverflowError
      - - 처리
        - 보통 잡지 않음
      note: 애플리케이션이 복구하기 어려운 시스템 수준 문제입니다.
    - label: Exception (RuntimeException 제외)
      badge: 검사
      tone: warn
      facts:
      - - 예
        - IOException, SQLException, InterruptedException
      - - 처리
        - catch 또는 throws 필수
      note: 컴파일러가 처리를 강제합니다.
    - label: RuntimeException
      badge: 비검사
      tone: ok
      facts:
      - - 예
        - IllegalArgumentException, NullPointerException, IllegalStateException
      - - 처리
        - 선택
      note: 주로 프로그래밍 오류나 계약 위반을 나타냅니다.
  diff:
    type: choice
    title: 컴파일러가 요구하는 것
    options:
    - label: 검사 예외
      tone: warn
      code: 'List<Row> load(Path p) throws IOException { … }


        loader.load(path);            // 컴파일 오류: unreported exception IOException

        // 해결: try { … } catch (IOException e) { … }  또는  throws IOException'
      note: 메서드 시그니처가 실패 가능성을 호출자에게 알립니다.
    - label: 비검사 예외
      tone: ok
      code: "List<Row> load(Path p) {\n  if (p == null) throw new IllegalArgumentException(\"path required\");\n  …\n}\nloader.load(null);            // 컴파일 통과, 실행 시 예외"
      note: 처리 강제가 없고 호출자가 계약을 지켜야 합니다.
    - label: 롤백 규칙
      tone: info
      facts:
      - - RuntimeException·Error
        - 롤백
      - - 검사 예외
        - 커밋 (rollbackFor로 변경)
      note: Spring @Transactional의 기본 규칙입니다.
  decide:
    type: matrix
    title: 상황별 선택
    rows:
    - 파일·네트워크 실패
    - 잘못된 인수·null
    - 도메인 규칙 위반
    - 외부 라이브러리 검사 예외
    cols:
    - 권장
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 검사 예외 또는 감싸기
      tone: warn
      note: 호출자가 재시도·대체 경로로 복구할 수 있습니다.
    - row: 0
      col: 1
      items:
      - 복구 가능
      tone: info
      note: 계층 경계에서 의미 있는 예외로 바꿉니다.
    - row: 1
      col: 0
      items:
      - IllegalArgumentException
      tone: ok
      note: 호출자의 버그입니다.
    - row: 1
      col: 1
      items:
      - 프로그래밍 오류
      tone: info
      note: 선언을 강제하면 코드만 지저분해집니다.
    - row: 2
      col: 0
      items:
      - 커스텀 RuntimeException
      tone: ok
      note: OutOfStockException 등.
    - row: 2
      col: 1
      items:
      - 전역 핸들러로 변환
      tone: info
      note: HTTP 409·422 등으로 매핑합니다.
    - row: 3
      col: 0
      items:
      - cause 보존해 감싸기
      tone: ok
      note: throw new ExportFailed(e);
    - row: 3
      col: 1
      items:
      - 원인 추적 유지
      tone: info
      note: 원인을 버리면 디버깅이 불가능합니다.
  spring:
    type: choice
    title: 예외 처리 계층
    options:
    - label: 도메인 예외
      code: "public class OrderNotFoundException extends RuntimeException {\n  public OrderNotFoundException(long id) { super(\"order \" + id); }\n}"
      note: 비검사 예외로 도메인 의미를 이름에 담습니다.
    - label: 검사 예외 감싸기
      tone: ok
      code: "try { return csv.read(path); }\ncatch (IOException e) {\n  throw new ImportFailedException(\"CSV 읽기 실패\", e);   // cause 보존\n}"
      note: 원인을 보존해 로그에서 추적할 수 있게 합니다.
    - label: 전역 변환
      tone: ok
      code: "@RestControllerAdvice\nclass ApiErrors {\n  @ExceptionHandler(OrderNotFoundException.class)\n  ProblemDetail notFound(OrderNotFoundException e) {\n    return ProblemDetail.forStatusAndDetail(NOT_FOUND, \"주문을 찾을 수 없습니다\");\n  }\n}"
      note: 응답에는 사용자용 메시지만 담고 스택 트레이스는 로그에 남깁니다.
    - label: 예외 삼키기
      tone: bad
      code: 'catch (IOException e) { }               // 아무 것도 안 함

        catch (Exception e) { throw new RuntimeException("실패"); }  // 원인 버림'
      note: 실패가 숨거나 원인을 잃습니다.
checks:
- '예외 계층: Throwable → Error / Exception, RuntimeException 하위는 비검사'
- 'Checked: 컴파일러가 catch 또는 throws를 강제, 복구 가능한 상황에 사용'
- 'Unchecked: 강제 없음, 잘못된 인수·상태 같은 프로그래밍 오류에 사용'
- '감싸기: 검사 예외를 도메인 예외로 바꿀 때 cause를 보존'
- 'Spring 패턴: 비검사 도메인 예외 + @RestControllerAdvice로 HTTP 응답 변환'
---

> **짧은 답변 가이드**  
> 검사 예외가 호출자에게 전파될 수 있으면 컴파일러가 처리 또는 throws 선언을 요구합니다. RuntimeException과 Error 계열은 그 강제 규칙이 적용되지 않습니다.

## Java 예외 계층 구조

모든 예외와 오류의 조상은 `Throwable`입니다. 그 아래 `Error`는 `OutOfMemoryError`처럼 애플리케이션이 복구하기 어려운 JVM 수준 문제를 나타냅니다. `Exception` 아래에서 `RuntimeException`과 그 하위 클래스는 비검사(unchecked) 예외이고, 나머지 `Exception` 하위 클래스는 검사(checked) 예외입니다. 이 구분은 런타임 동작이 아니라 컴파일러가 호출 코드에 무엇을 요구하는지를 결정합니다.

::lab(w:tree)

## 핵심 차이 — Checked vs Unchecked

검사 예외를 던질 수 있는 메서드를 호출하면 컴파일러가 `try-catch`로 처리하거나 `throws`로 다시 선언하라고 요구합니다. 비검사 예외는 이런 강제가 없습니다. 둘 다 `catch`로 잡을 수 있고, 트랜잭션 롤백 같은 프레임워크 동작은 별도 규칙(Spring은 기본적으로 비검사만 롤백)을 따릅니다.

::lab(w:diff)

CSV 로더 호출에서 파일 없음과 필수 인수 누락을 catch 없이 호출할 때 컴파일러가 무엇을 요구하는지 비교해 보세요.

::lab(case)

## 언제 무엇을 써야 하나 — 판단 기준

호출자가 합리적으로 복구할 수 있는 상황이면 검사 예외가 계약을 명확히 드러냅니다. 파일이 없으면 다른 경로를 묻거나, 네트워크가 끊기면 재시도하는 경우입니다. 호출자가 잘못 사용한 프로그래밍 오류(잘못된 인수, null, 잘못된 상태)는 비검사 예외가 맞습니다. 최근 Java 생태계와 Spring은 대부분 비검사 예외를 쓰고, 검사 예외는 경계에서 의미 있는 비검사 예외로 감싸 던지는 편을 선호합니다.

::lab(w:decide)

## Spring Boot 실전 패턴

서비스 계층은 `OrderNotFoundException extends RuntimeException`처럼 도메인 의미를 가진 비검사 예외를 던지고, `@RestControllerAdvice`의 `@ExceptionHandler`가 이를 HTTP 상태와 오류 본문으로 변환합니다. 외부 라이브러리의 검사 예외는 잡아서 원인(cause)을 보존한 채 도메인 예외로 감쌉니다. 응답 본문에는 내부 경로나 스택 트레이스를 노출하지 않습니다.

::lab(w:spring)

검사 예외를 도메인 예외로 감싸 HTTP 응답으로 바꾸는 경계를 확인해 보세요.

::lab(review)

### 예외를 감싸면 원인을 버려도 될까?

경계를 넘어서는 추적이 필요하므로 새 예외의 cause로 보존하되 HTTP 본문에는 내부 파일 경로나 스택을 그대로 내보내지 않습니다.

## 꼬리질문과 해설

### 비검사 예외라면 try-catch로 잡을 수 없을까?

잡을 수 있습니다. 컴파일러가 강제하지 않을 뿐입니다. HTTP 경계에서 입력 오류를 변환하거나 자원 정리 후 다시 던지는 상황처럼 처리 책임이 있을 때 잡습니다.
