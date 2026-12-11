---
slug: "java-local-anonymous-class"
title: "지역 클래스는 끝난 메서드의 변수를 어떻게 기억할까?"
category: "Java"
summary: "메서드 안에 선언하는 지역 클래스, 스택 프레임이 사라진 뒤에도 지역 변수를 쓰기 위한 변수 캡처와 사실상 final 규칙, 이름 없이 선언과 생성을 한 번에 하는 익명 클래스, 코드 조각을 전달하는 문제를 람다로 줄이는 과정을 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["지역·익명 클래스", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["The Java Tutorials - Local Classes", "https://docs.oracle.com/javase/tutorial/java/javaOO/localclasses.html"], ["The Java Tutorials - Anonymous Classes", "https://docs.oracle.com/javase/tutorial/java/javaOO/anonymousclasses.html"], ["JLS 15.27.2 Lambda Body (effectively final)", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.27.2"]]
section: ["java-mid1", "중첩 클래스, 내부 클래스2", 10]
exercise:
  title: makeGreeter("민지")가 반환한 객체를 나중에 호출
  input: 'Greeter makeGreeter(String name) { class Hello implements Greeter { public String greet() { return "안녕, " + name; } } return new Hello(); }'
  labels:
  - 스택 (makeGreeter 프레임)
  - 힙 (Hello 인스턴스)
  - greet() 결과
  scenarios:
  - option: 캡처 덕분에 동작
    stages:
    - action: makeGreeter("민지") 호출
      why: 매개변수 name은 이 메서드의 스택 프레임에 있습니다.
      values:
      - name = "민지"
      - '-'
      - '-'
    - action: new Hello()
      why: 지역 클래스가 쓰는 지역 변수 name을 생성 시점에 인스턴스 안의 숨은 필드로 복사(캡처)합니다.
      values:
      - name = "민지"
      - 캡처 name = "민지"
      - '-'
    - action: 메서드 반환
      why: 스택 프레임과 원래 name 변수는 사라지지만 Hello 인스턴스는 힙에 남습니다.
      values:
      - 프레임 제거
      - 캡처 name = "민지"
      - '-'
    - action: greeter.greet()
      why: 스택이 아니라 인스턴스 안의 캡처된 복사본을 읽으므로 정상 동작합니다.
      values:
      - 프레임 제거
      - 캡처 name = "민지"
      - 안녕, 민지
  - option: 캡처 후 원본을 바꾼다면
    stages:
    - action: new Hello() 직후 name = "준호" 대입 시도
      why: 캡처는 복사본이라 원본을 바꾸면 둘이 달라집니다.
      values:
      - name = "준호"?
      - 캡처 name = "민지"
      - '-'
    - action: 컴파일
      why: 이런 혼란을 막기 위해 캡처되는 지역 변수는 사실상 final이어야 합니다.
      values:
      - 변경 불가
      - 캡처 name = "민지"
      - '컴파일 오류: must be final or effectively final'
review:
  title: 캡처와 익명 클래스 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 캡처한 변수를 나중에 증가
    input: |-
      int count = 0;
      Runnable r = new Runnable() { public void run() { System.out.println(count); } };
      count++;
    output: '컴파일 오류: local variables referenced from an inner class must be final or effectively final'
    explanation: 한 번도 재대입하지 않아야 캡처할 수 있습니다. 바뀌는 값이 필요하면 필드나 AtomicInteger 같은 객체를 씁니다.
  - condition: 캡처한 참조의 내부 변경
    input: |-
      List<String> log = new ArrayList<>();
      Runnable r = () -> log.add("실행");
      r.run();
      System.out.println(log);
    output: '[실행]'
    explanation: 변수 log 자체는 재대입하지 않았으므로 사실상 final입니다. 가리키는 리스트의 내용 변경은 막지 않습니다.
  - condition: 익명 클래스로 인터페이스 구현
    input: |-
      Comparator<String> byLen = new Comparator<>() {
        public int compare(String a, String b) { return a.length() - b.length(); }
      };
    output: 이름 없는 Comparator 구현 객체 1개
    explanation: 클래스 선언과 생성을 한 번에 합니다. 한 번만 쓰는 구현에 적합합니다.
  - condition: 같은 코드를 람다로
    input: 'Comparator<String> byLen = (a, b) -> a.length() - b.length();'
    output: 위와 같은 동작
    explanation: 메서드가 하나뿐인 인터페이스(함수형 인터페이스)는 람다로 구현을 바로 전달할 수 있습니다.
widgets:
  evolve:
    type: sequence
    title: 실행할 코드 조각 전달하기 (시간 측정 hello(작업))
    actors:
    - 호출하는 쪽
    - 측정 메서드
    - 전달된 코드
    variants:
    - label: 지역 클래스
      steps:
      - from: 0
        to: 2
        label: 'class Dice implements Process { ... } 선언'
        note: 메서드 안에 이름 있는 클래스를 선언합니다. 여러 번 생성할 때 유리합니다.
      - from: 0
        to: 1
        label: measure(new Dice())
        tone: info
        note: 인스턴스를 넘깁니다. 측정 메서드는 Process 타입만 압니다.
      - from: 1
        to: 2
        label: process.run() 호출
        tone: ok
        note: 측정 코드 사이에서 전달된 동작이 실행됩니다.
    - label: 익명 클래스
      steps:
      - from: 0
        to: 1
        label: 'measure(new Process() { public void run() { ... } })'
        tone: info
        note: 이름 없이 선언과 생성을 동시에 하고 바로 인자로 넘깁니다. 한 번만 쓰는 구현에 적합합니다.
      - from: 1
        to: 2
        label: process.run() 호출
        tone: ok
        note: 동작은 지역 클래스와 같습니다.
    - label: 람다
      steps:
      - from: 0
        to: 1
        label: 'measure(() -> { ... })'
        tone: ok
        note: 메서드가 하나뿐인 인터페이스라면 메서드 본문만 넘깁니다. 클래스 선언의 군더더기가 사라집니다.
      - from: 1
        to: 2
        label: process.run() 호출
        tone: ok
        note: 측정 메서드 코드는 바뀌지 않습니다. 값 대신 코드 조각을 매개변수로 넘기는 것이 핵심입니다.
  compare:
    type: matrix
    title: 지역 클래스, 익명 클래스, 람다 비교
    rows:
    - 지역 클래스
    - 익명 클래스
    - 람다
    cols:
    - 이름
    - 구현 대상
    - this의 의미
    cells:
    - row: 0
      col: 0
      items:
      - 있음
      note: 같은 메서드 안에서 여러 번 new 할 수 있고 생성자도 둘 수 있습니다.
    - row: 0
      col: 1
      items:
      - 클래스 상속, 인터페이스 여러 개
      tone: ok
      note: 일반 클래스처럼 자유롭습니다.
    - row: 0
      col: 2
      items:
      - 지역 클래스 인스턴스
      note: 자신의 인스턴스입니다.
    - row: 1
      col: 0
      items:
      - 없음
      note: 선언하는 곳에서 단 한 번 생성됩니다. 생성자를 만들 수 없습니다.
    - row: 1
      col: 1
      items:
      - 부모 클래스 하나 또는 인터페이스 하나
      tone: info
      note: new 뒤에 쓴 타입 하나만 상속하거나 구현합니다.
    - row: 1
      col: 2
      items:
      - 익명 클래스 인스턴스
      tone: warn
      note: 바깥 객체를 가리키려면 Outer.this를 써야 합니다.
    - row: 2
      col: 0
      items:
      - 없음
      note: 객체라기보다 함수처럼 다룹니다.
    - row: 2
      col: 1
      items:
      - 추상 메서드 1개짜리 인터페이스
      tone: warn
      note: 함수형 인터페이스만 가능합니다. 메서드가 둘 이상이면 익명 클래스를 씁니다.
    - row: 2
      col: 2
      items:
      - 바깥 클래스 인스턴스
      tone: ok
      note: 람다는 새 스코프를 만들지 않아 this가 둘러싼 객체를 가리킵니다.
pitfalls:
- title: 캡처할 변수에 재대입
  symptom: 익명 클래스나 람다 안에서 바깥 지역 변수를 쓰자 컴파일 오류가 납니다.
  cause: 캡처는 복사본이라 원본이 바뀌면 값이 어긋나므로 사실상 final만 허용합니다.
  fix: 값을 바꾸지 않도록 새 변수에 담아 넘기거나, 상태가 필요하면 필드나 객체로 관리합니다.
- title: 익명 클래스 안의 this 혼동
  symptom: this.name이 바깥 객체의 이름이 아니라 오류가 납니다.
  cause: 익명 클래스의 this는 익명 클래스 인스턴스입니다.
  fix: Outer.this.name으로 쓰거나 람다로 바꿉니다.
quiz:
- q: 지역 클래스가 지역 변수를 캡처하는 이유는?
  options:
  - 성능을 높이려고
  - 메서드가 끝나 스택 프레임이 사라진 뒤에도 인스턴스가 값을 써야 해서
  - 변수를 static으로 만들려고
  answer: 1
  why: 인스턴스는 힙에 남고 지역 변수는 스택과 함께 사라지므로 값을 복사해 둡니다.
- q: 람다로 바꿀 수 있는 익명 클래스는?
  options:
  - 추상 메서드가 하나인 인터페이스 구현
  - 추상 클래스 상속
  - 필드가 있는 구현
  answer: 0
  why: 람다는 함수형 인터페이스의 구현만 표현합니다.
checks:
- '지역 클래스: 메서드 안에 선언, 바깥 인스턴스와 지역 변수 접근'
- '인스턴스는 힙에 남고 스택은 사라지므로 지역 변수를 캡처(복사)'
- '캡처되는 지역 변수는 final 또는 사실상 final'
- '익명 클래스: 이름 없이 선언과 생성을 동시에, 한 번만 쓰는 구현'
- '코드 조각 전달은 지역 → 익명 → 람다로 간결해진다'
---

> **짧은 답변 가이드**  
> 메서드 안에 선언한 **지역 클래스**는 그 메서드의 지역 변수를 쓸 수 있습니다. 그런데 인스턴스는 힙에 남고 지역 변수는 메서드가 끝나면 스택에서 사라지므로, 인스턴스를 만들 때 쓰는 지역 변수를 **복사(캡처)** 해 둡니다. 복사본과 원본이 어긋나지 않도록 캡처되는 변수는 사실상 final이어야 합니다. **익명 클래스**는 이름 없는 지역 클래스이고, 메서드가 하나뿐인 인터페이스라면 람다로 더 짧게 쓸 수 있습니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 8장(중첩 클래스, 내부 클래스2)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 멤버 위치의 중첩 클래스는 [앞 장](/articles/java-nested-class)에서 다뤘습니다.

## 지역 클래스

```java
public Greeter makeGreeter(String name) {
    class Hello implements Greeter {          // 메서드 안에 선언
        public String greet() { return "안녕, " + name; }
    }
    return new Hello();
}
```

지역 클래스는 지역 변수처럼 선언된 메서드 안에서만 이름을 쓸 수 있고, 접근 제어자를 붙일 수 없습니다. 인스턴스 메서드 안이라면 내부 클래스처럼 바깥 인스턴스의 필드도 쓸 수 있고, 여기에 더해 **지역 변수와 매개변수**까지 쓸 수 있습니다.

## 변수 캡처: 끝난 메서드의 변수를 어떻게 쓸까

`makeGreeter`가 반환된 뒤 `greet()`를 부르면 `name`은 이미 스택에서 사라졌습니다. 그런데도 정상 동작하는 이유와, 캡처한 변수를 바꾸지 못하는 이유를 따라가 보세요.

::lab(case)

자바는 인스턴스를 만드는 순간 지역 클래스가 사용하는 지역 변수만 골라 인스턴스 안에 복사합니다. 복사 이후 원본이나 복사본이 바뀌면 서로 다른 값을 보게 되고, 멀티스레드 환경에서는 더 복잡한 동기화 문제가 생깁니다. 그래서 언어 차원에서 **final이거나 한 번도 재대입하지 않은(사실상 final)** 지역 변수만 캡처를 허용합니다.

## 익명 클래스

지역 클래스를 한 번만 생성한다면 이름조차 필요 없습니다. 익명 클래스는 `new 인터페이스() { 구현 }` 형태로 선언과 생성을 한 번에 합니다.

```java
Greeter g = new Greeter() {
    public String greet() { return "반가워요"; }
};
```

부모 클래스 하나나 인터페이스 하나만 상속·구현할 수 있고 생성자를 만들 수 없다는 제약 외에는 지역 클래스와 같습니다. 세 방식을 비교해 보세요.

::lab(w:compare)

## 코드 조각 전달하기: 지역 → 익명 → 람다

"어떤 작업이든 실행 시간을 재 주는 메서드"를 만든다고 해 봅시다. 측정 앞뒤 코드는 같고 가운데 작업만 다릅니다. 값이 아니라 **실행할 코드**를 매개변수로 넘겨야 하는데, 자바 8 이전에는 코드를 담은 객체(인터페이스 구현체)를 넘기는 수밖에 없었습니다.

```java
void measure(Process process) {
    long start = System.nanoTime();
    process.run();                          // 변하는 부분
    System.out.println(System.nanoTime() - start + "ns");
}
```

같은 일을 세 방식으로 넘기는 과정을 비교해 보세요.

::lab(w:evolve)

결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### 람다도 변수를 캡처하나?

네. 람다도 바깥 지역 변수를 캡처하며 사실상 final 규칙도 같습니다. 다만 람다는 익명 클래스처럼 새 클래스 스코프를 만들지 않아 `this`가 둘러싼 객체를 가리키고, 바깥과 같은 이름의 지역 변수를 다시 선언할 수 없습니다.

### 익명 클래스는 이제 쓸 일이 없나?

추상 메서드가 둘 이상인 인터페이스, 추상 클래스 상속, 상태(필드)가 필요한 구현은 람다로 표현할 수 없어 여전히 익명 클래스나 지역 클래스를 씁니다.
