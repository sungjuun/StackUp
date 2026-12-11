---
slug: "java-nested-class"
title: "static이 붙은 중첩 클래스와 내부 클래스는 무엇이 다를까?"
category: "Java"
summary: "중첩 클래스의 네 가지 종류, 정적 중첩 클래스와 내부 클래스가 바깥 인스턴스를 참조하는지 여부, 생성 문법과 private 접근, 섀도잉과 Outer.this, 내부 클래스가 바깥 객체를 붙잡아 생기는 메모리 문제와 언제 중첩 클래스를 쓰는지를 단계별로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["중첩 클래스", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["The Java Tutorials - Nested Classes", "https://docs.oracle.com/javase/tutorial/java/javaOO/nested.html"], ["Effective Java 3/E, Item 24: Favor static member classes over nonstatic", "https://www.oreilly.com/library/view/effective-java-3rd/9780134686097/"]]
section: ["java-mid1", "중첩 클래스, 내부 클래스1", 10]
exercise:
  title: 바깥 클래스 Car 안에 Engine 두기
  input: 'class Car { private String model = "K5"; private int fuel = 50; ??? class Engine { ... } }'
  labels:
  - 선언
  - Engine 객체가 아는 것
  - model 접근
  scenarios:
  - option: static class Engine (정적 중첩)
    stages:
    - action: static class Engine 선언
      why: 바깥 클래스 안에 있지만 바깥 인스턴스와는 무관한 독립 클래스입니다.
      values:
      - static class Engine
      - '-'
      - '-'
    - action: new Car.Engine()
      why: Car 인스턴스 없이 바로 생성합니다.
      values:
      - static class Engine
      - 자기 필드만 (Car 참조 없음)
      - '-'
    - action: Engine에서 model 읽기
      why: private이어도 같은 바깥 클래스 소속이라 접근 권한은 있지만, 어떤 Car의 model인지 알 수 없어 인스턴스 필드는 직접 못 씁니다.
      values:
      - static class Engine
      - 자기 필드만
      - '오류, Car 객체를 따로 넘겨야 함'
  - option: class Engine (내부 클래스)
    stages:
    - action: class Engine 선언 (static 없음)
      why: 바깥 클래스의 인스턴스에 소속된 클래스가 됩니다.
      values:
      - class Engine
      - '-'
      - '-'
    - action: car.new Engine()
      why: 반드시 바깥 인스턴스가 있어야 하고, 생성될 때 그 Car의 참조를 숨은 필드(this$0)로 저장합니다.
      values:
      - class Engine
      - 자기 필드 + 바깥 Car 참조
      - '-'
    - action: Engine에서 model 읽기
      why: 숨은 참조를 따라가 바깥 인스턴스의 private 필드를 바로 읽습니다.
      values:
      - class Engine
      - 자기 필드 + 바깥 Car 참조
      - '"K5" 바로 접근'
review:
  title: 중첩 클래스 코드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 섀도잉
    input: |-
      class Outer {
        int value = 1;
        class Inner {
          int value = 2;
          void go() { int value = 3;
            System.out.println(value + " " + this.value + " " + Outer.this.value); }
        }
      }
    output: 3 2 1
    explanation: 가장 가까운 이름이 우선합니다. 자기 필드는 this.value, 바깥 인스턴스 필드는 Outer.this.value로 지정합니다.
  - condition: 정적 중첩 클래스 생성
    input: Outer.Nested n = new Outer.Nested();
    output: 정상
    explanation: 바깥 인스턴스 없이 생성됩니다. 바깥 클래스의 static 멤버만 직접 쓸 수 있습니다.
  - condition: 내부 클래스를 바깥 인스턴스 없이 생성
    input: Outer.Inner i = new Outer.Inner();
    output: '컴파일 오류: an enclosing instance that contains Outer.Inner is required'
    explanation: 내부 클래스는 outer.new Inner() 처럼 바깥 인스턴스로 만들어야 합니다.
  - condition: 다른 클래스에서 private 중첩 클래스 사용
    input: |-
      class Network { private static class Message { } }
      new Network.Message();   // 다른 클래스에서
    output: '컴파일 오류: Message has private access'
    explanation: 중첩 클래스는 바깥 클래스 전용 도우미로 숨길 수 있습니다. 숨기는 것이 중첩 클래스의 주요 장점입니다.
widgets:
  kinds:
    type: matrix
    title: 중첩 클래스 네 가지
    rows:
    - 정적 중첩 클래스
    - 내부 클래스
    - 지역 클래스
    - 익명 클래스
    cols:
    - 선언 위치
    - 바깥 인스턴스 참조
    cells:
    - row: 0
      col: 0
      items:
      - 멤버 위치, static
      note: 바깥 클래스의 static 필드와 같은 자리입니다.
    - row: 0
      col: 1
      items:
      - 없음
      tone: ok
      note: 바깥 클래스와 이름 공간과 접근 권한만 공유하는 독립 클래스입니다.
    - row: 1
      col: 0
      items:
      - 멤버 위치, static 없음
      note: 바깥 클래스의 인스턴스 필드와 같은 자리입니다.
    - row: 1
      col: 1
      items:
      - 있음
      tone: warn
      note: 바깥 인스턴스에 소속되어 그 필드와 메서드를 바로 씁니다.
    - row: 2
      col: 0
      items:
      - 메서드 안
      note: 지역 변수처럼 메서드 안에서만 쓸 수 있는 클래스입니다. 다음 장에서 다룹니다.
    - row: 2
      col: 1
      items:
      - 있음 + 지역 변수 캡처
      tone: warn
      note: 인스턴스 메서드 안이라면 바깥 인스턴스를 알고, 지역 변수도 복사해 둡니다.
    - row: 3
      col: 0
      items:
      - 식 안, 이름 없음
      note: 선언과 생성을 한 번에 하는 지역 클래스입니다. 다음 장에서 다룹니다.
    - row: 3
      col: 1
      items:
      - 지역 클래스와 같음
      tone: warn
      note: 이름만 없을 뿐 지역 클래스의 특성을 그대로 가집니다.
  when:
    type: choice
    title: 언제 중첩 클래스를 쓸까?
    options:
    - label: 한 클래스에서만 쓰는 도우미
      tone: ok
      code: |-
        public class Order {
            private final List<Line> lines = new ArrayList<>();
            private static class Line { String item; int qty; }
        }
      note: Line이 Order 바깥에 공개될 필요가 없다면 안쪽에 private으로 숨겨 패키지를 깔끔하게 유지합니다.
    - label: 바깥의 private 상태를 함께 써야 할 때
      tone: info
      code: |-
        public class Playlist implements Iterable<Song> {
            private Song[] songs; private int size;
            public Iterator<Song> iterator() { return new Itr(); }
            private class Itr implements Iterator<Song> {
                int cursor;
                public boolean hasNext() { return cursor < size; }
                public Song next() { return songs[cursor++]; }
            }
        }
      note: 반복자는 Playlist의 private 배열을 그대로 읽어야 하므로 내부 클래스가 자연스럽습니다. ArrayList의 Itr도 같은 구조입니다.
    - label: 바깥 데이터가 필요 없을 때
      badge: 기본 선택
      tone: ok
      code: 'private static class Node<T> { T value; Node<T> next; }'
      note: 바깥 인스턴스를 쓰지 않는다면 static을 붙입니다. 숨은 참조가 없어 메모리가 적고 누수 위험도 없습니다.
pitfalls:
- title: 불필요한 내부 클래스로 메모리 누수
  symptom: 바깥 객체를 다 썼는데도 GC가 수거하지 않습니다.
  cause: 오래 살아남는 내부 클래스 인스턴스(캐시, 리스너 등)가 숨은 참조로 바깥 객체를 붙잡고 있습니다.
  fix: 바깥 인스턴스를 쓰지 않는 중첩 클래스는 항상 static으로 선언합니다.
- title: 중첩 클래스를 범용으로 노출
  symptom: 여러 클래스가 Outer.Inner를 가져다 씁니다.
  cause: 특정 클래스 전용이 아닌데 안쪽에 둔 것입니다.
  fix: 여러 곳에서 쓴다면 별도 최상위 클래스로 꺼냅니다.
quiz:
- q: 내부 클래스(static 없음) 인스턴스를 만들 때 반드시 필요한 것은?
  options:
  - 아무것도 필요 없음
  - 바깥 클래스의 인스턴스
  - 바깥 클래스의 static 메서드
  answer: 1
  why: outer.new Inner()처럼 바깥 인스턴스에 소속되어 생성됩니다.
- q: 바깥 인스턴스의 필드를 쓰지 않는 중첩 클래스는?
  options:
  - 내부 클래스로 선언한다
  - 정적 중첩 클래스로 선언한다
  - 반드시 별도 파일로 뺀다
  answer: 1
  why: 숨은 참조를 없애 메모리와 누수 위험을 줄입니다.
checks:
- '중첩 클래스: 정적 중첩 / 내부 / 지역 / 익명'
- '정적 중첩은 바깥 인스턴스 참조 없음, new Outer.Nested()'
- '내부 클래스는 바깥 인스턴스 참조 보유, outer.new Inner()'
- '중첩 클래스는 바깥의 private에 접근, 섀도잉은 this·Outer.this로 구분'
- '바깥 인스턴스를 안 쓰면 static, 한 곳에서만 쓰면 private으로 숨김'
---

> **짧은 답변 가이드**  
> 클래스 안에 선언한 클래스를 중첩 클래스라고 합니다. `static`이 붙은 **정적 중첩 클래스**는 바깥 클래스 안에 이름만 둔 독립 클래스이고, `static`이 없는 **내부 클래스**는 바깥 클래스의 인스턴스에 소속되어 그 인스턴스의 참조를 숨은 필드로 갖습니다. 바깥 인스턴스의 상태를 쓰지 않는다면 static을 붙이는 것이 기본입니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 7장(중첩 클래스, 내부 클래스1)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 중첩 클래스의 종류

변수를 선언 위치에 따라 static 변수, 인스턴스 변수, 지역 변수로 나누듯 중첩 클래스도 위치로 나뉩니다. 이 장은 위 두 줄(멤버 위치), 다음 장은 아래 두 줄(메서드 안)을 다룹니다.

::lab(w:kinds)

이름이 헷갈리기 쉬운데, 가장 큰 기준은 **바깥 인스턴스를 아는가**입니다. 정적 중첩 클래스만 모르고, 나머지 셋(내부, 지역, 익명)은 알고 있어 묶어서 "내부 클래스"라고 부르기도 합니다.

## 정적 중첩 vs 내부 클래스

자동차 안의 엔진을 예로 들어 봅시다. 엔진이 연료량, 모델명 같은 자동차의 상태를 알아야 한다면 내부 클래스가, 단순히 부품 정보만 담는다면 정적 중첩 클래스가 맞습니다. 두 선언을 따라가 보세요.

::lab(case)

```java
// 정적 중첩 클래스
Car.Spec spec = new Car.Spec();

// 내부 클래스
Car car = new Car("K5", 50);
Car.Engine engine = car.new Engine();   // 바깥 인스턴스가 먼저
engine.start();                         // 내부에서 car의 fuel을 바로 읽음
```

중첩 클래스는 바깥 클래스의 일부로 취급되므로, 정적이든 내부든 바깥 클래스의 `private` 멤버에 접근할 수 있습니다. 차이는 정적 중첩 클래스가 "어느 인스턴스의" 필드인지 모른다는 점뿐입니다.

## 섀도잉과 결과 예측

내부 클래스와 바깥 클래스에 같은 이름의 필드가 있으면 가까운 쪽이 우선합니다. 바깥 인스턴스의 필드는 `바깥클래스.this.필드`로 지정합니다. 처음부터 이름을 다르게 짓는 것이 가장 좋지만, 규칙을 알아 두면 기존 코드를 읽을 때 도움이 됩니다.

::lab(review)

## 언제 쓰나

중첩 클래스는 **특정 클래스 안에서만 쓰이는 도우미**를 숨기거나, **바깥의 private 상태와 긴밀하게 협력**해야 할 때 씁니다. 여러 클래스에서 함께 쓰는 클래스라면 중첩하지 말고 밖으로 꺼냅니다.

::lab(w:when)

## 꼬리질문과 해설

### 내부 클래스가 바깥 인스턴스를 붙잡으면 무엇이 문제인가?

내부 클래스 인스턴스가 살아 있는 동안 바깥 인스턴스도 [가비지 컬렉션 대상](/articles/java-gc)이 되지 못합니다. 바깥 객체가 큰 배열을 들고 있다면 엔진 하나 때문에 자동차 전체가 메모리에 남습니다. Effective Java가 "멤버 클래스는 되도록 static으로"라고 권하는 이유입니다.

### 컴파일하면 파일은 어떻게 생기나?

`Car$Engine.class`, `Car$Spec.class`처럼 `$`로 이어진 별도 클래스 파일이 생깁니다. JVM 입장에서는 각각 독립된 클래스이고, 바깥 참조나 private 접근은 컴파일러와 JVM의 nest 규칙(Java 11+)이 연결해 줍니다.
