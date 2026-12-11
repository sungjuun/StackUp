---
slug: "java-generic-bounds-wildcard"
title: "<T extends Animal>와 <? extends Animal>은 무엇이 다를까?"
category: "Java"
summary: "제네릭 T에 아무 타입이나 들어오는 문제를 상한 제한으로 막고, 메서드 단위로 타입을 정하는 제네릭 메서드와 타입 추론, 이미 만들어진 제네릭 타입을 받기만 하는 와일드카드(?, extends, super), 컴파일 후 타입 정보가 지워지는 타입 이레이저까지 단계별로 확인합니다."
minutes: 13
date: "2026-12-11"
published: true
tags: ["제네릭", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["The Java Tutorials - Bounded Type Parameters", "https://docs.oracle.com/javase/tutorial/java/generics/bounded.html"], ["The Java Tutorials - Wildcards", "https://docs.oracle.com/javase/tutorial/java/generics/wildcards.html"], ["The Java Tutorials - Type Erasure", "https://docs.oracle.com/javase/tutorial/java/generics/erasure.html"]]
section: ["java-mid2", "제네릭 - Generic2", 10]
exercise:
  title: 동물 병원에 환자를 받기
  input: 'Shelter<T> 에 checkIn(T), heavier(T) 를 구현'
  labels:
  - T의 범위
  - getWeight() 호출
  - Integer 넣기
  scenarios:
  - option: 'class Shelter<T>'
    stages:
    - action: 선언
      why: T에 어떤 타입이든 올 수 있으므로 컴파일러는 T를 Object로만 압니다.
      values:
      - 모든 타입
      - '-'
      - '-'
    - action: 'animal.getWeight()'
      why: Object에는 getWeight가 없으니 컴파일 오류입니다. Object의 메서드만 쓸 수 있습니다.
      values:
      - 모든 타입
      - 컴파일 오류
      - '-'
    - action: 'new Shelter<Integer>()'
      why: 동물 병원에 숫자가 들어오는 말이 안 되는 코드도 막지 못합니다.
      values:
      - 모든 타입
      - 컴파일 오류
      - 허용됨
  - option: 'class Shelter<T extends Animal>'
    stages:
    - action: 선언
      why: T의 상한을 Animal로 제한합니다. T에는 Animal이나 그 자식만 올 수 있습니다.
      values:
      - Animal과 자식
      - '-'
      - '-'
    - action: 'animal.getWeight()'
      why: 컴파일러가 T는 최소한 Animal이라는 것을 알기 때문에 Animal의 메서드를 호출할 수 있습니다.
      values:
      - Animal과 자식
      - 가능
      - '-'
    - action: 'new Shelter<Integer>()'
      why: Integer는 Animal의 자식이 아니라서 컴파일 오류입니다. 재사용과 타입 안전성을 모두 얻었습니다.
      values:
      - Animal과 자식
      - 가능
      - 컴파일 오류
review:
  title: 와일드카드와 제네릭 메서드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 제네릭 타입은 상속 관계가 아니다
    input: |-
      Box<Animal> a = new Box<Dog>();
    output: 컴파일 오류
    explanation: Dog가 Animal의 자식이어도 Box<Dog>는 Box<Animal>의 자식이 아닙니다. 이를 받고 싶다면 Box<? extends Animal>을 씁니다.
  - condition: 상한 와일드카드에 넣기
    input: |-
      Box<? extends Animal> box = new Box<Dog>();
      box.set(new Cat("나비", 20));
    output: 컴파일 오류
    explanation: box의 실제 타입이 Box<Dog>일 수도 있으므로 어떤 동물도 안전하게 넣을 수 없습니다. extends는 꺼내기(읽기) 전용입니다.
  - condition: 하한 와일드카드에 넣기
    input: |-
      Box<? super Dog> box = new Box<Animal>();
      box.set(new Dog("바둑이", 30));
      Object o = box.get();
    output: 'set은 가능, get은 Object로만'
    explanation: 실제 타입은 Dog이거나 그 부모이므로 Dog를 넣는 것은 항상 안전합니다. 대신 꺼낼 때는 무엇인지 확정할 수 없어 Object입니다.
  - condition: 타입 추론
    input: |-
      static <T extends Comparable<T>> T max(T a, T b) {...}
      String s = max("apple", "banana");
    output: 's = "banana"'
    explanation: 인자가 String이니 컴파일러가 T를 String으로 추론합니다. 명시하려면 Util.<String>max(...)처럼 씁니다.
  - condition: instanceof와 이레이저
    input: 'if (obj instanceof Box<Dog>) {...}'
    output: 컴파일 오류 (Box<?>는 가능)
    explanation: 실행 중에는 타입 인자 정보가 지워져 Box<Dog>와 Box<Cat>을 구분할 수 없습니다.
widgets:
  method:
    type: choice
    title: 제네릭 타입과 제네릭 메서드
    prompt: 타입 매개변수를 어디에 선언하느냐에 따라 타입이 정해지는 시점이 달라집니다.
    options:
    - label: 제네릭 타입
      badge: 클래스에 선언
      tone: info
      code: |-
        class Shelter<T extends Animal> {
            void checkIn(T animal) {...}
        }
        Shelter<Dog> s = new Shelter<>();   // 객체 생성 시점에 T 결정
      note: 클래스 전체가 같은 T를 공유합니다. 객체를 만들 때 한 번 정해지고 그 객체의 모든 인스턴스 메서드가 같은 타입을 씁니다.
    - label: 제네릭 메서드
      badge: 메서드에 선언
      tone: ok
      code: |-
        class Util {
            static <T extends Animal> T heavier(T a, T b) {
                return a.getWeight() >= b.getWeight() ? a : b;
            }
        }
        Dog big = Util.heavier(dog1, dog2);   // 호출 시점에 T 결정
      note: 반환 타입 앞에 <T>를 선언합니다. 메서드를 호출할 때마다 타입이 정해지며 static 메서드에도 쓸 수 있습니다. 대부분 인자에서 타입이 추론되어 따로 적지 않습니다.
    - label: static 메서드에 클래스의 T
      badge: 불가
      tone: bad
      code: |-
        class Shelter<T> {
            static T last;              // 컴파일 오류
            static void log(T t) {...}  // 컴파일 오류
        }
      note: 클래스의 T는 객체를 만들 때 정해지는데 static은 객체와 상관없이 존재하므로 쓸 수 없습니다. static에서 제네릭이 필요하면 제네릭 메서드로 만듭니다.
    - label: 이름이 겹칠 때
      badge: 메서드 우선
      tone: warn
      code: |-
        class Shelter<T extends Animal> {
            <T> T echo(T t) { return t; }   // 바깥 T와 별개
        }
      note: 클래스와 메서드에 같은 이름을 쓰면 메서드 쪽 T가 가려 버립니다. 헷갈리니 Z처럼 다른 이름을 씁니다.
  wildcard:
    type: matrix
    title: 와일드카드별로 받을 수 있는 것과 할 수 있는 것
    rows:
    - 'Box<?>'
    - 'Box<? extends Animal>'
    - 'Box<? super Animal>'
    cols:
    - 받을 수 있는 인자
    - 꺼내기 (get)
    - 넣기 (set)
    cells:
    - row: 0
      col: 0
      items:
      - Box<무엇이든>
      tone: ok
      note: 비제한 와일드카드입니다. Box<Dog>, Box<Integer> 무엇이든 받습니다.
    - row: 0
      col: 1
      items:
      - Object
      tone: warn
      note: 무엇이 들어 있는지 모르니 Object로만 꺼낼 수 있습니다.
    - row: 0
      col: 2
      items:
      - null만
      tone: bad
      note: 실제 타입을 모르니 아무것도 안전하게 넣을 수 없습니다.
    - row: 1
      col: 0
      items:
      - Box<Animal>
      - Box<Dog>
      - Box<Cat>
      tone: ok
      note: 상한 와일드카드입니다. Animal과 그 자식 타입의 Box를 받습니다.
    - row: 1
      col: 1
      items:
      - Animal
      tone: ok
      note: 무엇이 들었든 최소한 Animal이므로 Animal로 꺼내 getWeight 같은 메서드를 호출할 수 있습니다.
    - row: 1
      col: 2
      items:
      - 불가
      tone: bad
      note: 실제로 Box<Cat>이 넘어왔을 수 있으니 Dog도 Animal도 넣을 수 없습니다. 읽기 전용(생산자)입니다.
    - row: 2
      col: 0
      items:
      - Box<Animal>
      - Box<Object>
      tone: ok
      note: 하한 와일드카드입니다. Animal과 그 부모 타입의 Box만 받고 Box<Dog>는 받지 않습니다.
    - row: 2
      col: 1
      items:
      - Object
      tone: warn
      note: Box<Object>일 수도 있으니 Object로만 꺼낼 수 있습니다.
    - row: 2
      col: 2
      items:
      - Animal과 자식
      tone: ok
      note: 실제 타입이 Animal 이상이므로 Animal, Dog, Cat 모두 안전하게 넣을 수 있습니다. 쓰기 전용(소비자)입니다.
  erasure:
    type: sequence
    title: 타입 이레이저 - 컴파일 전후에 무엇이 바뀔까?
    actors:
    - 소스 코드
    - 컴파일러
    - .class 파일
    - 실행 (JVM)
    variants:
    - label: 'Box<T extends Animal>'
      steps:
      - from: 0
        to: 1
        label: 'Box<Dog> box; Dog d = box.get();'
        note: 소스에는 타입 인자가 있고, 컴파일러는 이를 이용해 넣는 값과 꺼내는 값을 검사합니다.
      - from: 1
        to: 2
        label: 'T → Animal 로 치환'
        note: 검사가 끝나면 T를 상한 타입인 Animal로 바꿉니다. 상한이 없으면 Object로 바꿉니다.
      - from: 1
        to: 2
        label: 'Dog d = (Dog) box.get();'
        note: 꺼내는 자리에는 컴파일러가 캐스팅을 대신 넣습니다. 이미 검사했으니 이 캐스팅은 실패하지 않습니다.
      - from: 2
        to: 3
        label: 'Box<Dog>와 Box<Cat>은 같은 Box'
        note: 실행 중에는 타입 인자 정보가 없습니다. 그래서 new T(), T.class, instanceof Box<Dog> 같은 코드는 쓸 수 없습니다.
        tone: warn
pitfalls:
- title: 'List<Animal> 매개변수에 List<Dog> 넘기기'
  symptom: 'Dog가 Animal의 자식인데 List<Dog>를 넘기면 컴파일 오류가 납니다.'
  cause: '제네릭 타입끼리는 타입 인자의 상속 관계를 따르지 않습니다(불공변).'
  fix: '읽기만 한다면 List<? extends Animal>로 받습니다.'
- title: 와일드카드로 받고 값을 넣으려 함
  symptom: '? extends 로 받은 리스트에 add가 안 됩니다.'
  cause: 실제 원소 타입을 확정할 수 없어 컴파일러가 막습니다.
  fix: 넣어야 한다면 ? super 로 받거나, 타입이 필요하면 제네릭 메서드 <T>로 바꿉니다.
quiz:
- q: '꺼낸 값의 구체 타입(Dog)을 그대로 돌려줘야 한다면 어떤 선언이 맞을까?'
  options:
  - 'static Animal pick(Box<? extends Animal> box)'
  - 'static <T extends Animal> T pick(Box<T> box)'
  - 'static Object pick(Box<?> box)'
  answer: 1
  why: 와일드카드는 타입을 결정하지 않으므로 반환 타입이 Animal에 머뭅니다. 호출 시점의 타입을 그대로 돌려주려면 제네릭 메서드가 필요합니다.
- q: 'Collections.copy(List<? super T> dest, List<? extends T> src) 에서 src가 extends인 이유는?'
  options:
  - src에서 값을 꺼내기(읽기)만 하므로
  - src에 값을 넣어야 하므로
  - 성능 때문에
  answer: 0
  why: 꺼내는 쪽(생산자)은 extends, 넣는 쪽(소비자)은 super를 씁니다.
checks:
- '<T extends 상한>으로 타입 제한 → 상한의 메서드 사용 가능'
- '제네릭 메서드는 반환 타입 앞에 <T>, 호출 시점에 추론'
- '와일드카드는 이미 정해진 제네릭 타입을 받기만 하는 도구'
- '? extends는 꺼내기, ? super는 넣기'
- '타입 이레이저: 컴파일 후 T는 상한(없으면 Object)으로, 캐스팅 자동 삽입'
---

> **짧은 답변 가이드**  
> `<T extends Animal>`은 **타입 매개변수를 선언**하면서 상한을 거는 것이고, 호출하거나 생성할 때 `T`가 구체 타입으로 정해집니다. `<? extends Animal>`은 **이미 만들어진 제네릭 타입을 받는 자리**에 쓰는 와일드카드로, 타입을 결정하지 않고 "Animal이나 그 자식 무엇이든"을 받아들입니다. 구체 타입을 돌려주거나 여러 매개변수의 타입을 맞춰야 하면 제네릭 메서드를, 단순히 받아서 읽기만 하면 와일드카드를 씁니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 2장(제네릭 - Generic2)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 기본 문법은 [제네릭 기초](/articles/java-generic-basics)를 먼저 보세요.

## 타입 매개변수 제한

동물 보호소 클래스를 제네릭으로 만들어 강아지 전용, 고양이 전용 보호소를 하나의 코드로 만들고 싶다고 해 봅시다. 그냥 `<T>`로 선언하면 두 가지 문제가 생깁니다. 컴파일러가 `T`를 `Object`로만 알아서 동물의 메서드를 호출할 수 없고, `Integer` 같은 엉뚱한 타입도 들어옵니다. 상한을 걸면 두 문제가 함께 풀립니다.

::lab(case)

정리하면 `extends`로 상한을 거는 것은 컴파일러에게 "이 타입은 최소한 Animal이다"라는 정보를 주는 일입니다. 정보가 생기니 쓸 수 있는 메서드가 늘고, 범위 밖 타입은 막을 수 있습니다. 상한으로 인터페이스도 쓸 수 있고, `<T extends Animal & Comparable<T>>`처럼 여러 개를 함께 걸 수도 있습니다.

## 제네릭 메서드와 타입 추론

타입 매개변수는 클래스뿐 아니라 메서드 하나에도 선언할 수 있습니다. 둘의 차이는 **타입이 정해지는 시점**입니다. 눌러서 비교해 보세요.

::lab(w:method)

제네릭 메서드를 호출할 때 `Util.<Dog>heavier(a, b)`처럼 타입 인자를 적을 수 있지만, 대부분은 인자 타입을 보고 컴파일러가 알아서 추론하므로 생략합니다.

## 와일드카드

와일드카드 `?`는 새로운 타입 매개변수를 만드는 것이 아니라, 이미 `Box<Dog>`, `Box<Cat>`처럼 타입이 정해진 제네릭 타입을 **매개변수로 받을 때** 쓰는 표기입니다. 먼저 알아 둘 점은 `Box<Dog>`가 `Box<Animal>`의 자식이 아니라는 것입니다. 만약 자식이라면 `Box<Animal>`로 받은 뒤 `Cat`을 넣어 강아지 상자를 오염시킬 수 있기 때문입니다.

그래서 "동물 상자라면 뭐든 받고 싶다"는 요구를 와일드카드로 표현합니다. 세 가지 형태가 각각 무엇을 받고, 무엇을 꺼내고 넣을 수 있는지 표에서 확인해 보세요.

::lab(w:wildcard)

외우기 쉬운 규칙은 **꺼내는 쪽은 extends, 넣는 쪽은 super**입니다(PECS: Producer-Extends, Consumer-Super). 그리고 꼭 필요한 경우가 아니라면 제네릭 메서드보다 와일드카드가 더 단순하므로, 타입을 돌려줄 필요가 없으면 와일드카드를 먼저 고려합니다.

## 타입 이레이저

제네릭은 컴파일러가 검사하는 기능입니다. 검사가 끝나면 타입 인자 정보는 `.class` 파일에서 지워지고, 필요한 곳에 캐스팅이 들어갑니다. 단계별로 따라가 보세요.

::lab(w:erasure)

이 덕분에 제네릭 이전의 라이브러리와 바이트코드 수준에서 호환되지만, 실행 중에 `T`가 무엇인지 알 수 없다는 제약이 생깁니다. 결과를 예측하며 정리해 보세요.

::lab(review)

## 꼬리질문과 해설

### 제네릭 메서드와 와일드카드 중 무엇을 써야 할까?

반환 타입이나 다른 매개변수와 타입을 연결해야 하면 제네릭 메서드, 그렇지 않고 받은 값을 읽기만 하면 와일드카드가 낫습니다. 예를 들어 상자 안 동물을 출력만 하는 메서드는 `Box<? extends Animal>`로 충분하고, 상자 안 동물을 그대로 꺼내 `Dog`로 돌려주는 메서드는 `<T extends Animal> T`가 필요합니다.

### new T()가 안 되면 객체는 어떻게 만들까?

실행 중에는 `T`가 무엇인지 모르므로 직접 만들 수 없습니다. 생성자 쪽에서 `Class<T>`를 받거나 `Supplier<T>` 같은 생성 함수를 받아 위임하는 방식을 씁니다.
