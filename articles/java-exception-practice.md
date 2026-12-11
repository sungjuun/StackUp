---
slug: "java-exception-practice"
title: "예외가 나도 연결은 반드시 닫으려면 어떻게 할까?"
category: "Java"
summary: "예외 때문에 자원 반환 코드가 건너뛰어지는 문제, finally와 try-with-resources로 정리를 보장하는 법, 예외 계층을 직접 설계해 부모로 한 번에 잡거나 자식으로 골라 잡는 법, 복구할 수 없는 예외를 언체크로 바꾸고 원인을 연결해 공통 처리하는 실무 패턴을 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["예외 처리 실습", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["The Java Tutorials - The try-with-resources Statement", "https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html"], ["JLS 14.20.3 try-with-resources", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-14.html#jls-14.20.3"], ["Effective Java 3/E, Item 9: Prefer try-with-resources to try-finally", "https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/"]]
section: ["java-mid1", "예외 처리2 - 실습", 10]
exercise:
  title: 'connect() → send() → disconnect() 중 send에서 예외'
  input: client.send(data)에서 SendException
  labels:
  - 실행된 단계
  - 연결 상태
  - 예외 처리
  scenarios:
  - option: try 안에 disconnect
    stages:
    - action: connect() 성공
      why: 외부 서버와 연결을 엽니다.
      values:
      - connect
      - 열림
      - '-'
    - action: send()에서 예외
      why: try 블록의 나머지 줄은 실행되지 않고 catch로 이동합니다.
      values:
      - connect, send(실패)
      - 열림
      - catch로 이동
    - action: catch 처리 후 종료
      why: try 안의 disconnect()는 건너뛰어졌습니다. 반복되면 서버의 연결이 고갈됩니다.
      values:
      - connect, send(실패)
      - 열림 (누수)
      - 처리 완료
  - option: finally에서 disconnect
    stages:
    - action: connect() 성공
      why: 연결을 엽니다.
      values:
      - connect
      - 열림
      - '-'
    - action: send()에서 예외
      why: catch로 이동합니다. catch가 없거나 catch에서 다시 예외가 나도 마찬가지입니다.
      values:
      - connect, send(실패)
      - 열림
      - catch로 이동
    - action: finally { disconnect() }
      why: finally는 정상 종료, 예외, return 어느 경우에도 마지막에 실행됩니다.
      values:
      - connect, send(실패), disconnect
      - 닫힘
      - 처리 완료
review:
  title: finally와 try-with-resources 결과 예측
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: catch 없이 finally만
    input: |-
      try { System.out.print("A"); throw new RuntimeException(); }
      finally { System.out.print("B"); }
    output: AB 후 예외가 호출자로 전파
    explanation: 잡지 않아도 finally는 실행되고, 그 다음 예외가 계속 위로 올라갑니다.
  - condition: try-with-resources 닫는 순서
    input: |-
      try (Res a = new Res("a"); Res b = new Res("b")) {
        System.out.print("body ");
      }
      // close()는 "close " + name 출력
    output: body close b close a
    explanation: 선언 순서의 역순으로 닫힙니다. 나중에 연 자원이 먼저 연 자원에 의존할 수 있기 때문입니다.
  - condition: 본문과 close 모두 예외
    input: |-
      try (Res r = new Res()) { throw new IllegalStateException("본문"); }
      // close()도 예외를 던짐
    output: IllegalStateException("본문"), close 예외는 getSuppressed()에
    explanation: 핵심 예외가 가려지지 않도록 close 예외는 억제된 예외로 붙습니다. try-finally로 직접 쓰면 close 예외가 본문 예외를 덮어씁니다.
  - condition: 자식 예외 골라 잡기
    input: |-
      try { client.send(); }   // ConnectException extends NetworkException
      catch (ConnectException e) { print("연결 재시도"); }
      catch (NetworkException e) { print("네트워크 오류"); }
    output: 연결 재시도 (ConnectException일 때)
    explanation: 특별히 다룰 예외는 자식 타입으로 먼저 잡고, 나머지는 부모 타입으로 한 번에 처리합니다.
widgets:
  resource:
    type: choice
    title: 자원 정리 코드 세 가지
    options:
    - label: try 안에서 정리
      tone: bad
      code: |-
        try {
            client.connect();
            client.send(data);
            client.disconnect();   // 예외 시 실행 안 됨
        } catch (NetworkException e) { log(e); }
      note: 예외가 나면 정리 코드가 건너뛰어집니다. catch에서도 정리하면 코드가 중복되고, 잡지 않은 예외에서는 여전히 빠집니다.
    - label: finally
      tone: info
      code: |-
        try {
            client.connect();
            client.send(data);
        } catch (NetworkException e) {
            log(e);
        } finally {
            client.disconnect();
        }
      note: 어떤 경우에도 실행됩니다. 자바 7 이전의 표준 방식이지만 자원이 여러 개면 중첩되고, close 예외가 본문 예외를 덮을 수 있습니다.
    - label: try-with-resources
      badge: 권장
      tone: ok
      code: |-
        // class NetworkClient implements AutoCloseable { public void close() { disconnect(); } }
        try (NetworkClient client = new NetworkClient(addr)) {
            client.connect();
            client.send(data);
        }   // 블록을 나가는 순간 close() 자동 호출
      note: AutoCloseable 구현 객체는 try 블록을 벗어날 때 자동으로 닫힙니다. 자원의 범위가 블록으로 한정되고, 역순 닫기와 억제된 예외 처리도 알아서 해 줍니다.
  hierarchy:
    type: matrix
    title: 직접 설계한 예외 계층과 catch 전략
    rows:
    - NetworkException (부모)
    - ConnectException (자식)
    - SendException (자식)
    cols:
    - 담는 정보
    - 잡는 쪽 전략
    cells:
    - row: 0
      col: 0
      items:
      - 메시지, 원인(cause)
      note: 네트워크 관련 예외를 묶는 부모입니다.
    - row: 0
      col: 1
      items:
      - catch 하나로 모두 처리
      tone: ok
      note: 종류와 상관없이 "네트워크 오류"로 안내하면 충분할 때 부모만 잡습니다.
    - row: 1
      col: 0
      items:
      - 접속하려던 주소
      note: 예외에 필요한 정보를 필드로 추가할 수 있습니다.
    - row: 1
      col: 1
      items:
      - 먼저 골라서 재시도
      tone: info
      note: 특정 예외만 다르게 처리해야 하면 자식 타입 catch를 부모보다 위에 둡니다.
    - row: 2
      col: 0
      items:
      - 전송하려던 데이터
      note: 어떤 데이터가 실패했는지 남겨 디버깅을 돕습니다.
    - row: 2
      col: 1
      items:
      - 부모 catch에 맡김
      tone: ok
      note: 별도 처리가 없으면 부모 catch가 받습니다. 새 자식 예외를 추가해도 호출 코드는 바뀌지 않습니다.
  practice:
    type: sequence
    title: 실무 패턴 - 언체크 예외 + 공통 처리
    actors:
    - 데이터 접근 계층
    - 서비스 계층
    - 공통 예외 처리
    - 사용자·로그
    variants:
    - label: 복구할 수 없는 예외
      steps:
      - from: 0
        to: 0
        label: SQLException 발생
        tone: bad
        note: DB가 내려간 상황입니다. 이 계층에서도 서비스 계층에서도 복구할 수 없습니다.
      - from: 0
        to: 1
        label: throw new DataAccessFailure(e)
        tone: warn
        note: RuntimeException을 상속한 예외로 감싸 던집니다. 원인 e를 꼭 넘겨야 스택 트레이스에 Caused by로 남습니다.
      - from: 1
        to: 2
        label: throws 선언 없이 통과
        tone: ok
        note: 언체크 예외라 중간 계층이 처리하지 못하는 예외에 의존하지 않습니다.
      - from: 2
        to: 3
        label: 사용자 안내 + 스택 트레이스 로그
        tone: ok
        note: 한 곳에서 일관된 오류 화면과 로그를 남깁니다. 개발자는 로그로 원인을 찾습니다.
    - label: 복구할 수 있는 예외
      steps:
      - from: 0
        to: 1
        label: ConnectException
        tone: warn
        note: 잠시 후 재시도하면 성공할 수 있는 상황입니다.
      - from: 1
        to: 1
        label: catch 후 재시도·대체 처리
        tone: ok
        note: 복구할 수 있는 곳에서만 골라 잡습니다. 나머지는 공통 처리로 흘려보냅니다.
pitfalls:
- title: 원인 예외를 버리고 감싸기
  symptom: 로그에 "저장 실패"만 있고 진짜 원인이 없습니다.
  cause: 'throw new MyException("저장 실패"); 처럼 cause를 넘기지 않았습니다.'
  fix: 'new MyException("저장 실패", e)로 원인을 연결합니다.'
- title: finally 안에서 return
  symptom: 던진 예외가 사라지고 정상 값이 반환됩니다.
  cause: finally의 return은 진행 중인 예외를 버립니다.
  fix: finally에는 정리 코드만 두고 return이나 throw를 넣지 않습니다.
- title: 로그를 System.out과 e.printStackTrace로만 남김
  symptom: 운영 서버에서 오류 로그를 찾을 수 없습니다.
  cause: 표준 출력은 수집·보관 정책에서 빠지기 쉽습니다.
  fix: 'log.error("메시지", e)처럼 로깅 라이브러리에 예외 객체를 넘깁니다.'
quiz:
- q: try-with-resources로 관리하려면 자원 클래스가 구현해야 하는 것은?
  options:
  - Serializable
  - AutoCloseable
  - Runnable
  answer: 1
  why: AutoCloseable의 close()가 블록을 벗어날 때 자동으로 호출됩니다.
- q: 복구할 수 없는 체크 예외를 다루는 실무 방식으로 알맞은 것은?
  options:
  - 모든 메서드에 throws Exception 선언
  - 런타임 예외로 감싸 원인과 함께 던지고 공통 지점에서 처리
  - catch 후 무시
  answer: 1
  why: 중간 계층이 처리할 수 없는 예외에 의존하지 않게 하고, 한 곳에서 일관되게 처리합니다.
checks:
- '예외 시 try 안의 정리 코드는 건너뜀, finally는 항상 실행'
- 'AutoCloseable + try-with-resources: 자동 close, 역순, 억제된 예외'
- '예외 계층: 부모로 묶어 잡고, 특별한 자식은 먼저 골라 잡기'
- '복구 불가 예외는 언체크로 감싸고 cause를 연결'
- '처리할 수 없는 예외는 공통 처리 지점에서 안내와 로그'
---

> **짧은 답변 가이드**  
> 예외가 나면 `try` 블록의 나머지 코드는 실행되지 않으므로, 연결 해제 같은 정리 코드를 거기에 두면 자원이 샙니다. `finally`는 어떤 경우에도 실행되고, 자바 7의 **try-with-resources**는 `AutoCloseable` 자원을 블록이 끝날 때 자동으로 닫아 줍니다. 실무에서는 예외 계층을 설계해 필요한 것만 골라 잡고, 복구할 수 없는 예외는 원인을 담은 언체크 예외로 감싸 공통 지점에서 처리합니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 10장(예외 처리2 - 실습)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 예외의 전파와 기본 규칙은 [앞 장](/articles/java-exception-flow)에서 다뤘습니다.

## 자원 반환 문제

외부 서버에 연결하고(connect), 데이터를 보내고(send), 연결을 끊는(disconnect) 클라이언트를 생각해 봅시다. 전송이 실패해도 연결은 반드시 끊어야 합니다. 정리 코드를 어디에 두느냐에 따라 결과가 어떻게 달라지는지 따라가 보세요.

::lab(case)

## finally와 try-with-resources

`finally`로 문제는 해결되지만, 자원을 쓰는 곳마다 같은 모양의 정리 코드를 반복해야 합니다. 자원 쪽이 `AutoCloseable`을 구현해 "나를 어떻게 닫는지"를 스스로 정의하면, 사용하는 쪽은 `try (...)` 안에 선언만 하면 됩니다. 세 방식을 비교해 보세요.

::lab(w:resource)

## 예외 계층 설계

`String` 오류 코드 대신 예외 클래스를 직접 만들면, 오류마다 필요한 정보(주소, 전송 데이터)를 필드로 담을 수 있고 상속으로 묶을 수 있습니다.

```java
public class NetworkException extends RuntimeException {
    public NetworkException(String message, Throwable cause) { super(message, cause); }
}
public class ConnectException extends NetworkException {
    private final String address;
    public ConnectException(String address, String message) {
        super(message, null);
        this.address = address;
    }
    public String address() { return address; }
}
```

잡는 쪽은 부모 하나로 모두 처리하거나, 특별히 다룰 자식만 먼저 골라 잡습니다. 여러 예외를 같은 방식으로 처리한다면 `catch (ConnectException | SendException e)`처럼 한 줄로 묶을 수도 있습니다.

::lab(w:hierarchy)

## 실무 예외 처리 방안

처리할 수 없는 체크 예외를 계속 `throws`로 올리면, 서비스와 컨트롤러가 `SQLException` 같은 하위 기술에 의존하게 되고 결국 `throws Exception`으로 뭉개 버리게 됩니다. 대부분의 예외는 어차피 복구할 수 없으므로 언체크 예외로 감싸 위로 흘려보내고, 애플리케이션 경계의 공통 처리 지점에서 사용자 안내와 로그를 한 번에 처리합니다. 단계별로 확인해 보세요.

::lab(w:practice)

결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### 언체크 예외는 문서화를 어떻게 하나?

컴파일러가 강제하지 않으므로 놓치기 쉽습니다. 중요한 예외는 메서드의 Javadoc `@throws`나 `throws` 절에 적어 호출자가 알 수 있게 합니다. 언체크 예외도 `throws`에 쓸 수 있고, 강제되지 않을 뿐입니다.

### 스프링에서는 공통 처리를 어디에서 하나?

웹 요청이라면 `@RestControllerAdvice`와 `@ExceptionHandler`가 공통 처리 지점입니다. 자세한 흐름은 [MVC 예외 처리](/articles/mvc-error-handling) 글에서 이어집니다.
