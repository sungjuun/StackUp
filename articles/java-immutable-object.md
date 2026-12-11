---
slug: "java-immutable-object"
title: "참조를 공유해도 안전하려면 객체를 어떻게 만들까?"
category: "Java"
summary: "두 변수가 같은 객체를 공유할 때 생기는 사이드 이펙트, 공유를 막는 대신 변경을 막는 불변 객체 설계, 값을 바꾸고 싶을 때 새 객체를 돌려주는 withXxx 메서드와 반환값을 버리는 실수를 단계별로 확인합니다."
minutes: 9
date: "2026-12-11"
published: true
tags: ["불변 객체", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["Effective Java 3/E, Item 17: Minimize mutability", "https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/"], ["The Java Tutorials - Immutable Objects", "https://docs.oracle.com/javase/tutorial/essential/concurrency/immutable.html"]]
section: ["java-mid1", "불변 객체", 10]
exercise:
  title: 두 주문이 같은 배송지 객체를 공유할 때
  input: 'Address home = new Address("서울"); orderA.addr = home; orderB.addr = home;'
  labels:
  - orderA 배송지
  - orderB 배송지
  - 힙의 Address 객체
  scenarios:
  - option: 가변 Address (setCity 있음)
    stages:
    - action: 두 주문이 같은 참조 x001을 가짐
      why: 참조형 대입은 객체가 아니라 참조값을 복사합니다.
      values:
      - 서울 (x001)
      - 서울 (x001)
      - 'x001: 서울'
    - action: orderB.addr.setCity("부산")
      why: B만 바꾸려 했지만 x001 객체 자체를 고쳤습니다.
      values:
      - 부산 (x001)
      - 부산 (x001)
      - 'x001: 부산'
    - action: 결과
      why: A의 배송지까지 바뀌는 사이드 이펙트가 생겼습니다.
      values:
      - 부산, 의도하지 않음
      - 부산
      - 'x001: 부산'
  - option: 불변 Address (final 필드, setter 없음)
    stages:
    - action: 두 주문이 같은 참조 x001을 가짐
      why: 공유 자체는 그대로입니다.
      values:
      - 서울 (x001)
      - 서울 (x001)
      - 'x001: 서울'
    - action: orderB.addr.setCity("부산") 시도
      why: 바꾸는 메서드가 없으므로 컴파일 오류가 납니다.
      values:
      - 서울 (x001)
      - 서울 (x001)
      - 'x001: 서울'
    - action: orderB.addr = new Address("부산")
      why: 값을 바꾸려면 새 객체를 만들어 B의 참조만 교체합니다.
      values:
      - 서울 (x001)
      - 부산 (x002)
      - 'x001: 서울, x002: 부산'
review:
  title: 불변 객체 사용 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: withXxx 반환값 무시
    input: |-
      Money m = new Money(1000);
      m.plus(500);
      System.out.println(m.amount());
    output: '1000'
    explanation: plus는 새 Money를 반환할 뿐 m을 바꾸지 않습니다. m = m.plus(500); 처럼 받아야 합니다.
  - condition: 반환값을 받음
    input: |-
      Money m = new Money(1000);
      m = m.plus(500);
    output: '1500'
    explanation: 새 객체 1500을 만들고 m이 그 객체를 가리키도록 바꿨습니다. 원래 1000 객체는 그대로입니다.
  - condition: final 필드지만 내부가 가변 리스트
    input: |-
      final class Team { private final List<String> names; ... getNames() { return names; } }
      team.getNames().add("침입자");
    output: 팀 명단이 바뀜
    explanation: final은 참조만 고정합니다. 생성자에서 List.copyOf로 복사하고 수정 불가 리스트를 돌려줘야 진짜 불변입니다.
  - condition: String
    input: |-
      String s = "java";
      s.toUpperCase();
      System.out.println(s);
    output: java
    explanation: String도 불변 객체라 변경 메서드가 새 문자열을 돌려줍니다.
widgets:
  share:
    type: matrix
    title: 공유와 변경 조합
    rows:
    - 공유하지 않음
    - 공유함
    cols:
    - 가변 객체
    - 불변 객체
    cells:
    - row: 0
      col: 0
      items:
      - 안전, 복사 비용
      tone: info
      note: 대입할 때마다 new로 복사해야 합니다. 누가 실수로 참조를 대입하면 막을 방법이 없습니다.
    - row: 0
      col: 1
      items:
      - 안전
      tone: ok
      note: 굳이 복사할 이유가 없습니다.
    - row: 1
      col: 0
      items:
      - 사이드 이펙트
      tone: bad
      note: 한쪽에서 고친 값이 다른 쪽에도 보입니다. 참조 대입은 문법적으로 막을 수 없습니다.
    - row: 1
      col: 1
      items:
      - 안전, 메모리 절약
      tone: ok
      note: 아무도 내용을 바꿀 수 없으니 공유해도 문제가 없습니다. 같은 객체를 여러 곳에서 써서 메모리도 아낍니다.
  design:
    type: choice
    title: 불변 클래스를 만드는 규칙
    options:
    - label: 필드를 private final로
      tone: ok
      code: |-
        public final class Money {
            private final long amount;
            public Money(long amount) { this.amount = amount; }
            public long amount() { return amount; }
        }
      note: 생성자에서 한 번만 값을 정하고 setter를 만들지 않습니다.
    - label: 변경 대신 새 객체 반환
      tone: ok
      code: |-
        public Money plus(long more) {
            return new Money(amount + more);
        }
      note: 값을 바꾼 결과가 필요하면 새 객체를 돌려줍니다. 이름은 plus, withCity처럼 짓습니다.
    - label: 가변 필드는 방어적 복사
      tone: warn
      code: |-
        this.names = List.copyOf(names);   // 생성자
        public List<String> names() { return names; } // copyOf는 수정 불가
      note: 리스트, 배열, Date 같은 가변 객체를 그대로 받거나 돌려주면 바깥에서 내부를 바꿀 수 있습니다.
    - label: record 사용
      badge: Java 16+
      tone: info
      code: 'public record Money(long amount) { public Money plus(long m) { return new Money(amount + m); } }'
      note: private final 필드, 생성자, 접근자, equals/hashCode/toString을 자동으로 만들어 줍니다.
pitfalls:
- title: 반환값을 버림
  symptom: plus, withCity를 불렀는데 값이 그대로입니다.
  cause: 불변 객체의 변경 메서드는 자신을 바꾸지 않고 새 객체를 돌려줍니다.
  fix: 결과를 변수에 다시 대입합니다. IDE의 "결과 무시" 경고를 켜 두면 좋습니다.
- title: final만 붙이고 불변이라고 착각
  symptom: final 필드인데 내부 리스트가 바뀝니다.
  cause: final은 참조 재대입만 막습니다.
  fix: 가변 필드는 생성자와 getter에서 복사하거나 수정 불가 컬렉션으로 감쌉니다.
quiz:
- q: 사이드 이펙트를 근본적으로 막는 방법은?
  options:
  - 참조 대입을 금지한다
  - 공유되는 객체를 바꿀 수 없게 만든다
  - 모든 변수를 static으로 만든다
  answer: 1
  why: 자바에서 참조 대입 자체는 막을 수 없습니다. 대신 객체를 불변으로 만들면 공유해도 안전합니다.
- q: 불변 객체의 값을 바꾸고 싶을 때는?
  options:
  - 리플렉션으로 필드를 수정
  - 새 값을 가진 객체를 만들어 참조를 바꾼다
  - final을 지운다
  answer: 1
  why: withXxx 같은 메서드로 새 객체를 받아 대입합니다.
checks:
- '참조형 대입은 참조값 복사, 같은 객체를 공유하면 사이드 이펙트'
- '참조 공유는 막을 수 없으니 객체의 변경을 막는다'
- '불변: private final 필드 + setter 없음 + 가변 필드 방어적 복사'
- '값 변경이 필요하면 새 객체를 반환하고 결과를 대입'
- 'String, 래퍼 클래스, java.time 타입이 대표적인 불변 객체'
---

> **짧은 답변 가이드**  
> 참조형 변수끼리 대입하면 같은 객체를 함께 가리키게 되고, 한쪽에서 객체를 고치면 다른 쪽도 바뀝니다. 자바 문법으로는 이 공유를 막을 수 없으므로 대신 **객체의 상태가 바뀌지 않도록** 만듭니다. 불변 객체는 필드를 `final`로 두고 변경 메서드 대신 새 객체를 돌려주며, 호출하는 쪽은 그 반환값을 받아 써야 합니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 2장(불변 객체)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 참조값이 복사되는 원리는 [변수를 복사했는데 왜 원본까지 바뀔까?](/articles/java-primitive-reference)에서, `final` 키워드 자체는 [final을 붙이면 무엇이 바뀌지 않을까?](/articles/java-final)에서 다룹니다.

## 기본형과 참조형의 공유 차이

`int a = 10; int b = a;` 후 `b = 20`으로 바꿔도 `a`는 10입니다. 값을 복사했기 때문입니다. 그런데 객체는 다릅니다.

```java
Address home = new Address("서울");
Order orderA = new Order(home);
Order orderB = new Order(home);    // 같은 Address를 공유
orderB.address().setCity("부산");  // B만 바꾸려 했다
System.out.println(orderA.address().city());  // 부산!
```

두 주문이 같은 `Address` 객체(x001)를 가리키고 있어서, B를 고친 결과가 A에도 보입니다. 가변일 때와 불변일 때를 비교해 보세요.

::lab(case)

## 공유를 막을 수 없다면 변경을 막는다

`orderB = new Order(home)`처럼 참조를 넘기는 코드는 문법적으로 전혀 문제가 없습니다. 개발자가 매번 `new Address(...)`로 복사하도록 주의하는 방법도 있지만 한 번만 놓쳐도 버그가 됩니다. 그래서 발상을 뒤집어 "공유되더라도 아무도 못 바꾸게" 만듭니다. 조합별 결과를 눌러 보세요.

::lab(w:share)

## 불변 객체 만드는 법

규칙을 하나씩 눌러 보세요. 핵심은 생성 시점에 모든 값을 정하고 이후에는 읽기만 허용하는 것입니다.

::lab(w:design)

## 값을 바꾸고 싶을 때: 새 객체 반환

불변 객체에도 "1000원에 500원을 더한 금액"처럼 계산 결과가 필요합니다. 이때는 자신을 고치지 않고 결과를 담은 새 객체를 돌려줍니다.

```java
Money price = new Money(1000);
Money total = price.plus(500);   // price는 여전히 1000
```

가장 흔한 실수는 반환값을 받지 않는 것입니다. 결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### 객체를 매번 새로 만들면 느리지 않을까?

작은 값 객체는 생성 비용이 매우 작고, 수명이 짧은 객체는 GC가 효율적으로 치웁니다. 공유해도 안전하므로 오히려 방어적 복사를 줄이고, 스레드 간 동기화 없이 공유할 수 있다는 장점이 큽니다. 문자열을 반복해서 이어 붙이는 것처럼 대량으로 만들 때만 [StringBuilder](/articles/java-string) 같은 가변 도구를 씁니다.

### 모든 클래스를 불변으로 만들어야 할까?

회원, 주문처럼 상태가 계속 바뀌는 엔티티는 가변이 자연스럽습니다. 금액, 주소, 기간처럼 "값" 자체를 표현하는 객체를 불변으로 만드는 것이 일반적인 출발점입니다.
