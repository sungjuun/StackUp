---
slug: "java-object-class"
title: "모든 클래스의 부모 Object는 무엇을 해 줄까?"
category: "Java"
summary: "extends를 쓰지 않아도 Object를 상속하는 이유, Object 타입 변수와 Object 배열이 가능한 다형성의 범위와 한계, toString 오버라이딩과 println이 Object를 받는 구조를 단계별로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["Object 클래스", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["Java SE 21 API - java.lang.Object", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"], ["JLS 8.1.4 Superclasses and Subclasses", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.1.4"]]
section: ["java-mid1", "Object 클래스", 10]
exercise:
  title: Object 변수로 받은 객체의 메서드 호출
  input: Object item = new Coffee("라떼");
  labels:
  - 호출 코드
  - 컴파일러가 보는 타입
  - 실행 결과
  scenarios:
  - option: Object에 있는 메서드 호출
    stages:
    - action: item.toString() 작성
      why: 컴파일러는 변수 타입 Object에 toString()이 있는지만 확인합니다.
      values:
      - item.toString()
      - Object
      - '-'
    - action: 실행
      why: 실제 객체 Coffee가 toString()을 오버라이딩했으므로 Coffee의 메서드가 실행됩니다.
      values:
      - item.toString()
      - Object
      - Coffee{name=라떼}
  - option: Coffee에만 있는 메서드 호출
    stages:
    - action: item.brew() 작성
      why: Object에는 brew()가 없습니다.
      values:
      - item.brew()
      - Object
      - '-'
    - action: 컴파일
      why: 실제 객체가 Coffee여도 변수 타입에 없는 메서드는 부를 수 없습니다.
      values:
      - item.brew()
      - Object
      - '컴파일 오류: cannot find symbol'
    - action: ((Coffee) item).brew()로 다운캐스팅
      why: 타입을 좁혀야 자식 고유 메서드를 부를 수 있습니다. 실제 객체가 다르면 ClassCastException입니다.
      values:
      - ((Coffee) item).brew()
      - Coffee
      - 라떼 추출
review:
  title: 출력 결과 예측
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: toString을 오버라이딩하지 않음
    input: |-
      class Cup { int ml = 300; }
      System.out.println(new Cup());
    output: Cup@1b6d3586 (뒤 숫자는 실행마다 다름)
    explanation: Object.toString()은 클래스 이름 + @ + 해시코드 16진수를 돌려줍니다. 객체의 내용은 보이지 않습니다.
  - condition: toString을 오버라이딩함
    input: |-
      class Cup {
        int ml = 300;
        @Override public String toString() { return "Cup{ml=" + ml + "}"; }
      }
      System.out.println(new Cup());
    output: Cup{ml=300}
    explanation: println은 Object를 받아 내부에서 String.valueOf(obj) → obj.toString()을 부르고, 오버라이딩된 메서드가 실행됩니다.
  - condition: 문자열 더하기
    input: |-
      String s = "잔: " + new Cup();
    output: '잔: Cup{ml=300}'
    explanation: 문자열과 객체를 +로 이으면 객체의 toString() 결과가 붙습니다.
  - condition: 참조값 그대로 보고 싶을 때
    input: |-
      Cup c = new Cup();
      System.out.println(Integer.toHexString(System.identityHashCode(c)));
    output: 1b6d3586 같은 16진수
    explanation: toString을 오버라이딩했어도 identityHashCode로 객체 고유의 해시값을 확인할 수 있습니다.
widgets:
  tree:
    type: sequence
    title: extends를 생략한 클래스가 Object와 연결되는 과정
    actors:
    - 소스 코드
    - 컴파일러
    - Coffee
    - Object
    variants:
    - label: class Coffee { }
      steps:
      - from: 0
        to: 1
        label: 부모 선언 없음
        note: extends가 없는 클래스를 만나면 컴파일러가 extends Object를 넣은 것처럼 처리합니다.
      - from: 1
        to: 2
        label: Coffee extends Object
        tone: info
        note: 생성자 첫 줄에도 super()가 들어가 Object 생성자가 먼저 호출됩니다.
      - from: 2
        to: 3
        label: toString, equals, hashCode, getClass 상속
        tone: ok
        note: 그래서 직접 만들지 않은 메서드도 바로 부를 수 있습니다.
    - label: class Latte extends Coffee { }
      steps:
      - from: 0
        to: 2
        label: Latte → Coffee
        note: 부모를 명시하면 그 부모를 상속합니다.
      - from: 2
        to: 3
        label: Coffee → Object
        tone: ok
        note: 계층을 끝까지 올라가면 항상 Object가 최상위에 있습니다. 자바의 모든 클래스는 Object를 조상으로 둡니다.
  methods:
    type: choice
    title: Object가 제공하는 대표 메서드
    prompt: 눌러서 기본 동작과 오버라이딩 여부를 확인하세요.
    options:
    - label: toString()
      badge: 자주 오버라이딩
      tone: ok
      code: 'public String toString() { return getClass().getName() + "@" + Integer.toHexString(hashCode()); }'
      note: 기본 구현은 객체 정보를 사람이 읽기 어렵습니다. 로그와 디버깅을 위해 필드 값을 보여 주도록 재정의합니다.
    - label: equals(Object)
      badge: 동등성 비교
      tone: info
      code: 'public boolean equals(Object obj) { return this == obj; }'
      note: 기본은 참조값이 같은지(동일성)만 봅니다. 값이 같으면 같다고 보려면 재정의해야 하며 hashCode도 함께 맞춥니다.
    - label: getClass()
      badge: final
      tone: info
      code: 'Class<?> c = item.getClass(); // class Coffee'
      note: 실행 중인 실제 객체의 클래스 정보를 돌려줍니다. 재정의할 수 없습니다.
    - label: hashCode()
      badge: equals와 짝
      tone: warn
      note: HashMap, HashSet이 버킷을 고를 때 씁니다. equals가 같다고 하는 두 객체는 hashCode도 같아야 합니다.
  poly:
    type: matrix
    title: Object 타입으로 받았을 때 가능한 것과 불가능한 것
    rows:
    - Object item = new Coffee()
    - Object[] items = {coffee, cup, "문자열"}
    cols:
    - 대입
    - Object 메서드 호출
    - 자식 고유 메서드
    cells:
    - row: 0
      col: 0
      items:
      - 가능
      tone: ok
      note: 부모 타입은 모든 자식 인스턴스를 참조할 수 있고, Object는 모든 클래스의 부모입니다.
    - row: 0
      col: 1
      items:
      - 가능, 오버라이딩 우선
      tone: ok
      note: toString, equals 등은 바로 호출되고 자식이 재정의했다면 자식 것이 실행됩니다.
    - row: 0
      col: 2
      items:
      - 캐스팅 필요
      tone: warn
      note: Object에는 brew()가 없으므로 (Coffee)로 내려야 합니다.
    - row: 1
      col: 0
      items:
      - 가능
      tone: ok
      note: 어떤 객체든 한 배열에 담을 수 있습니다. 기본형은 래퍼로 박싱되어 들어갑니다.
    - row: 1
      col: 1
      items:
      - 가능
      tone: ok
      note: 반복문으로 돌면서 toString()을 부르는 일은 타입과 상관없이 됩니다.
    - row: 1
      col: 2
      items:
      - instanceof로 분기
      tone: bad
      note: 원소마다 타입이 달라 instanceof 검사 후 캐스팅해야 합니다. 이런 분기가 많아지면 공통 인터페이스를 만드는 편이 낫습니다.
pitfalls:
- title: Object로 받아 놓고 고유 메서드 호출
  symptom: Object 변수에서 자식 메서드를 부르자 cannot find symbol 오류가 납니다.
  cause: 컴파일러는 변수 타입(Object)에 선언된 메서드만 허용합니다.
  fix: 공통 기능은 인터페이스로 뽑아 그 타입으로 받고, 어쩔 수 없을 때만 instanceof 패턴 매칭으로 캐스팅합니다.
- title: toString에 민감 정보 포함
  symptom: 로그에 비밀번호나 토큰이 그대로 찍힙니다.
  cause: IDE 자동 생성 toString은 모든 필드를 출력합니다.
  fix: 민감한 필드는 toString에서 빼거나 가려서 출력합니다.
quiz:
- q: class Pen { } 은 어떤 클래스를 상속할까?
  options:
  - 아무것도 상속하지 않는다
  - java.lang.Object
  - java.lang.Class
  answer: 1
  why: 부모를 명시하지 않으면 컴파일러가 extends Object를 넣은 것처럼 처리합니다.
- q: System.out.println(obj)가 어떤 객체든 출력할 수 있는 이유는?
  options:
  - 오버로딩이 클래스마다 있어서
  - 매개변수가 Object이고 내부에서 toString()을 호출해서
  - 리플렉션으로 필드를 읽어서
  answer: 1
  why: println(Object)은 String.valueOf로 toString()을 부르고, 다형성 덕분에 실제 객체의 재정의된 메서드가 실행됩니다.
checks:
- 'extends가 없으면 Object를 상속, 모든 클래스의 최상위 부모는 Object'
- 'Object 변수·배열은 모든 객체를 담지만 고유 메서드는 캐스팅이 필요'
- 'toString 기본값은 클래스@해시, 필드를 보여 주도록 재정의'
- 'println은 Object를 받아 toString을 호출, 다형성으로 재정의 메서드 실행'
- 'Object에 의존하면 새 클래스를 추가해도 출력 코드를 고치지 않아도 됨'
---

> **짧은 답변 가이드**  
> 자바의 모든 클래스는 `extends`를 쓰지 않아도 `java.lang.Object`를 상속합니다. 덕분에 `toString()`, `equals()`, `getClass()` 같은 공통 메서드를 어디서나 쓸 수 있고, `Object` 타입 변수나 배열에 어떤 객체든 담을 수 있습니다. 다만 담을 수 있을 뿐, 자식 고유 기능을 부르려면 캐스팅이 필요합니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 1장(Object 클래스)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 같은 장의 `equals()`와 동일성·동등성은 [주소와 값은 언제 같다고 판단할까?](/articles/java-equality)에서 이어집니다.

## 부모를 쓰지 않아도 부모가 있다

```java
public class Coffee {            // extends 없음
    private final String name;
    public Coffee(String name) { this.name = name; }
}

Coffee c = new Coffee("라떼");
c.toString();   // 만들지 않았는데 호출된다
c.getClass();
```

`Coffee`에는 `toString()`을 만든 적이 없는데도 호출됩니다. 컴파일러가 부모가 없는 클래스에 `extends Object`를 넣은 것처럼 다루기 때문입니다. 계층을 따라 올라가 보세요.

::lab(w:tree)

모든 객체가 공통으로 가져야 할 기능을 한 곳(Object)에 두면, 클래스마다 "객체를 문자열로 바꾸는 메서드" 이름이 제각각이 되는 일을 막을 수 있습니다. 대표 메서드를 눌러 기본 동작을 확인해 보세요.

::lab(w:methods)

## Object 다형성: 무엇이든 담지만 아무것이나 부를 수는 없다

Object는 모든 클래스의 부모이므로 `Object` 변수는 어떤 객체든 참조할 수 있습니다. 하지만 컴파일러는 **변수 타입**에 있는 메서드만 허용합니다. 실제 객체가 `Coffee`여도 `Object`로 받았다면 `brew()`를 바로 부를 수 없습니다.

::lab(case)

배열도 마찬가지입니다. `Object[]`에는 커피, 컵, 문자열을 섞어 담을 수 있습니다. 어떤 상황에서 편하고 어디서 막히는지 표를 눌러 확인하세요.

::lab(w:poly)

```java
static void printAll(Object[] items) {
    for (Object o : items) {
        System.out.println(o);           // 모두 가능
        if (o instanceof Coffee coffee) {
            coffee.brew();               // 타입 확인 후에만 가능
        }
    }
}
```

## toString과 println

`System.out.println(Object x)`는 내부에서 `String.valueOf(x)`를 거쳐 `x.toString()`을 부릅니다. 매개변수는 `Object`지만 실행되는 메서드는 실제 객체가 재정의한 것이므로, 클래스를 새로 만들어도 println 코드는 그대로 둔 채 출력 형태만 각 클래스가 정합니다.

```java
@Override
public String toString() {
    return "Coffee{name=" + name + "}";
}
```

오버라이딩 전후의 출력을 예측해 보세요.

::lab(review)

## Object에 의존한다는 것

`println`은 `Coffee`나 `Cup`을 전혀 모르고 오직 `Object`에만 의존합니다. 그래서 새 클래스가 아무리 늘어나도 `println` 코드는 바뀌지 않습니다. 구체 클래스 대신 추상적인 부모(역할)에 의존하면 변경에 닫혀 있게 된다는 [역할과 구현, OCP](/articles/java-ocp-role) 원칙이 자바 표준 라이브러리 안에서도 그대로 쓰이고 있는 셈입니다.

## 꼬리질문과 해설

### 그럼 매개변수를 전부 Object로 받으면 편하지 않을까?

담기는 편하지만 꺼내 쓸 때마다 캐스팅해야 하고, 잘못된 타입이 들어와도 컴파일러가 막아 주지 못합니다. 공통 기능이 있다면 인터페이스를 만들어 그 타입으로 받고, 여러 타입을 안전하게 담는 문제는 제네릭이 해결합니다.

### 인터페이스도 Object를 상속할까?

인터페이스는 클래스를 상속하지 않지만, 인터페이스 타입 변수로도 `toString()`, `equals()`를 부를 수 있습니다. 인터페이스를 구현한 객체는 결국 클래스의 인스턴스이고 그 클래스는 Object를 상속하기 때문에, 자바 명세가 인터페이스에 Object의 public 메서드가 있는 것처럼 취급합니다.
