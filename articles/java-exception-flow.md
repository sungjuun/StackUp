---
slug: "java-exception-flow"
title: "반환값 대신 예외를 던지면 무엇이 달라질까?"
category: "Java"
summary: "오류를 반환 코드로 알릴 때 정상 흐름과 오류 처리가 뒤섞이는 문제, 예외 객체가 호출 스택을 거슬러 올라가는 전파 과정, 잡거나 던져야 하는 기본 규칙, Throwable·Error·Exception 계층과 부모 타입 catch의 범위를 단계별로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["예외 처리", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["The Java Tutorials - Exceptions", "https://docs.oracle.com/javase/tutorial/essential/exceptions/index.html"], ["JLS 11 Exceptions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html"]]
section: ["java-mid1", "예외 처리1 - 이론", 10]
exercise:
  title: 'main → service.order() → client.send() 중 send에서 연결 실패'
  input: 연결 실패
  labels:
  - 실패 정보 위치
  - 실행 중인 코드
  - 최종 결과
  scenarios:
  - option: 반환 코드 ("connectError")
    stages:
    - action: send()가 "connectError" 반환
      why: 오류를 일반 값으로 돌려주므로 호출한 쪽이 직접 확인해야 합니다.
      values:
      - send의 반환값
      - order()로 복귀
      - '-'
    - action: order()가 반환값 확인을 빠뜨림
      why: 컴파일러는 반환값을 확인했는지 검사하지 않습니다.
      values:
      - 버려짐
      - order()의 다음 줄 계속
      - '-'
    - action: 이후 로직 계속 실행
      why: 실패했는데도 '주문 완료' 처리까지 진행합니다.
      values:
      - 사라짐
      - main 정상 종료
      - 조용한 실패
  - option: 예외 (throw new ConnectException)
    stages:
    - action: send()가 예외를 던짐
      why: send의 나머지 코드는 실행되지 않고 예외 객체가 호출한 쪽으로 넘어갑니다.
      values:
      - 예외 객체 (메시지, 스택 트레이스)
      - send 중단
      - '-'
    - action: order()에 catch가 없음
      why: 잡지 않으면 order도 즉시 중단되고 예외는 다시 위로 올라갑니다.
      values:
      - 예외 객체
      - order 중단
      - '-'
    - action: main의 catch가 처리
      why: 예외를 잡은 곳에서 사용자 안내, 로그 같은 처리를 하고 정상 흐름으로 돌아옵니다. 잡지 않았다면 스택 트레이스를 출력하고 프로그램이 종료됩니다.
      values:
      - catch(e)
      - main의 catch 블록
      - 실패를 알리고 안전하게 처리
review:
  title: catch 범위와 흐름 예측
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: 부모 타입으로 잡기
    input: |-
      try { throw new IllegalStateException("x"); }
      catch (RuntimeException e) { System.out.print("A"); }
    output: A
    explanation: catch는 지정한 타입과 그 자식을 모두 잡습니다. IllegalStateException은 RuntimeException의 자식입니다.
  - condition: catch 순서
    input: |-
      try { ... }
      catch (Exception e) { }
      catch (IOException e) { }
    output: '컴파일 오류: exception IOException has already been caught'
    explanation: 위에서부터 검사하므로 부모 타입이 먼저 오면 아래 자식 catch에 도달할 수 없습니다. 구체적인 타입을 먼저 씁니다.
  - condition: 예외 후 코드
    input: |-
      try { System.out.print(1); int x = 10 / 0; System.out.print(2); }
      catch (ArithmeticException e) { System.out.print(3); }
      System.out.print(4);
    output: '134'
    explanation: 예외가 난 줄 이후 try 블록은 건너뛰고 catch로 이동한 뒤, 처리가 끝나면 try 문 다음부터 정상 흐름이 이어집니다.
  - condition: 아무도 잡지 않음
    input: |-
      public static void main(String[] a) { new Service().order(); }
      // order 안에서 RuntimeException 발생
    output: Exception in thread "main" java.lang.RuntimeException ... 스택 트레이스 후 종료
    explanation: main 밖으로 나간 예외는 JVM이 받아 스택 트레이스를 출력하고 스레드를 종료합니다.
widgets:
  tree:
    type: choice
    title: 예외 계층 눌러 보기
    prompt: Object → Throwable → Error / Exception → RuntimeException
    options:
    - label: Throwable
      badge: 최상위
      tone: info
      note: 던질 수 있는 모든 것의 부모입니다. 메시지, 원인(cause), 스택 트레이스를 담습니다. 직접 catch하면 Error까지 잡히므로 쓰지 않습니다.
    - label: Error
      badge: 복구 불가
      tone: bad
      code: OutOfMemoryError, StackOverflowError
      note: JVM 수준의 심각한 문제라 애플리케이션이 잡아서 복구할 수 없습니다. 잡지 않습니다.
    - label: Exception
      badge: 체크 예외
      tone: warn
      code: IOException, SQLException, 직접 만든 extends Exception
      note: 애플리케이션이 다뤄야 할 예외의 부모입니다. RuntimeException 계열을 제외하면 컴파일러가 잡거나 던지기를 강제합니다.
    - label: RuntimeException
      badge: 언체크 예외
      tone: ok
      code: IllegalArgumentException, NullPointerException, IllegalStateException
      note: Exception의 자식이지만 컴파일러가 처리를 강제하지 않습니다. 선언하지 않아도 자동으로 위로 던져집니다.
  stack:
    type: sequence
    title: 예외가 호출 스택을 거슬러 올라가는 과정
    actors:
    - main
    - Service.order
    - Client.connect
    - JVM
    variants:
    - label: main에서 잡음
      steps:
      - from: 0
        to: 1
        label: order() 호출
        note: 스택에 order 프레임이 쌓입니다.
      - from: 1
        to: 2
        label: connect() 호출
        note: 스택 맨 위에 connect 프레임이 쌓입니다.
      - from: 2
        to: 1
        label: throw ConnectException
        tone: bad
        note: connect 프레임이 즉시 정리되고 예외가 호출자로 전달됩니다.
      - from: 1
        to: 0
        label: catch 없음, 다시 던짐
        tone: warn
        note: order도 중단되고 프레임이 정리됩니다.
      - from: 0
        to: 0
        label: catch (ConnectException e)
        tone: ok
        note: 처리 후 main의 다음 코드가 정상 실행됩니다.
    - label: 아무도 잡지 않음
      steps:
      - from: 2
        to: 1
        label: throw
        tone: bad
        note: 예외 발생.
      - from: 1
        to: 0
        label: 전파
        tone: warn
        note: 처리되지 않았습니다.
      - from: 0
        to: 3
        label: main 밖으로 전파
        tone: bad
        note: JVM이 스택 트레이스를 출력하고 프로그램(스레드)을 종료합니다.
pitfalls:
- title: 예외를 잡고 아무것도 하지 않음
  symptom: 기능이 안 되는데 로그에 아무것도 없습니다.
  cause: 'catch (Exception e) { } 처럼 예외를 삼켰습니다.'
  fix: 처리할 수 없다면 잡지 말고 던지고, 잡았다면 최소한 로그를 남기거나 의미 있는 예외로 바꿔 던집니다.
- title: Throwable이나 Exception을 습관적으로 잡음
  symptom: 예상하지 못한 버그까지 정상 처리된 것처럼 숨겨집니다.
  cause: 부모 타입 catch는 모든 자식 예외를 잡습니다.
  fix: 복구할 수 있는 구체적인 예외만 잡고, 나머지는 공통 처리 지점에서 한 번에 다룹니다.
quiz:
- q: 예외를 잡지 않은 메서드에서 예외가 발생하면?
  options:
  - 그 줄을 건너뛰고 계속 실행
  - 메서드가 즉시 중단되고 호출한 쪽으로 예외가 전달
  - 프로그램이 바로 종료
  answer: 1
  why: 잡을 때까지 호출 스택을 따라 위로 올라가고, main 밖까지 나가면 그때 종료됩니다.
- q: catch (Exception e)가 잡지 못하는 것은?
  options:
  - IOException
  - IllegalArgumentException
  - OutOfMemoryError
  answer: 2
  why: Error는 Exception이 아니라 Throwable의 다른 자식입니다.
checks:
- '반환 코드는 확인을 빠뜨려도 컴파일러가 모름, 정상·오류 흐름이 섞임'
- '예외는 잡을 때까지 호출 스택을 거슬러 전파, main 밖이면 종료'
- '기본 규칙: 잡거나(catch) 던지거나(throws)'
- 'catch는 지정 타입과 자식을 잡음, 구체 타입을 먼저'
- 'Error는 잡지 않음, Exception=체크, RuntimeException=언체크'
---

> **짧은 답변 가이드**  
> 오류를 반환값으로 알리면 호출하는 쪽이 매번 확인해야 하고, 확인을 빠뜨려도 프로그램은 아무 일 없다는 듯 진행합니다. 예외를 던지면 그 지점의 실행이 즉시 멈추고 예외 객체가 **잡힐 때까지 호출 스택을 거슬러 올라가므로** 무시할 수 없습니다. 예외는 잡아서 처리하거나 밖으로 던져야 하며, 정상 흐름과 오류 처리를 `try`와 `catch`로 나눠 쓸 수 있습니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 9장(예외 처리1 - 이론)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 체크 예외와 언체크 예외를 언제 고르는지는 [어떤 예외는 반드시 선언하거나 처리해야 할까?](/articles/java-exception-contract)에서 더 깊게 다룹니다.

## 반환 코드로 오류를 알릴 때

외부 서버에 주문 정보를 보내는 프로그램을 생각해 봅시다. `send()`가 성공하면 `"success"`, 실패하면 `"connectError"`를 돌려준다면, 호출하는 쪽은 매 단계마다 `if`로 결과를 확인해야 합니다. 정상 흐름보다 오류 확인 코드가 더 많아지고, 하나라도 빠뜨리면 실패를 놓칩니다. 예외와 비교해 보세요.

::lab(case)

## 예외의 전파

예외가 발생하면 JVM은 현재 메서드에서 맞는 `catch`를 찾고, 없으면 그 메서드를 즉시 끝내고 호출한 메서드로 넘어가 다시 찾습니다. 단계별로 확인해 보세요.

::lab(w:stack)

```java
try {
    service.order();          // 정상 흐름만 모아 둔다
    System.out.println("주문 완료");
} catch (ConnectException e) {
    System.out.println("서버에 연결할 수 없습니다: " + e.getMessage());
}
```

`try`에는 정상 흐름을, `catch`에는 오류 처리를 둡니다. 덕분에 정상 흐름 코드가 오류 확인으로 끊기지 않습니다.

## 예외 계층

예외도 객체이므로 상속 계층이 있습니다. 어디부터 잡아야 하고 어디는 잡으면 안 되는지 눌러 보세요.

::lab(w:tree)

## 기본 규칙: 잡거나 던지거나

1. 예외는 **잡아서 처리하거나 밖으로 던져야** 합니다. 체크 예외는 컴파일러가 이 규칙을 검사하고, 언체크 예외는 생략하면 자동으로 던집니다.
2. `catch`나 `throws`에 부모 타입을 쓰면 **자식 예외까지 함께** 잡거나 던집니다.
3. 아무도 잡지 않은 예외가 `main` 밖으로 나가면 스택 트레이스를 출력하고 종료합니다.

결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### 스택 트레이스는 어떻게 읽나?

맨 윗줄이 예외 타입과 메시지, 그 아래 `at` 줄이 예외가 생긴 위치부터 호출한 쪽 순서입니다. 내 코드가 처음 등장하는 줄을 찾으면 원인 지점이 보이고, `Caused by:` 아래는 원인 예외의 정보입니다.

### 예외를 던지는 비용은 크지 않나?

예외 생성 시 스택 트레이스를 채우는 비용이 있지만, 예외는 말 그대로 예외 상황에서만 발생하므로 일반적으로 문제되지 않습니다. 반복문의 정상 흐름 제어에 예외를 쓰는 것만 피하면 됩니다.
