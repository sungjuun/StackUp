---
slug: "java-generic-basics"
title: "IntegerBox, StringBox를 따로 만들지 않고 Box<T> 하나로 끝내는 방법은?"
category: "Java"
summary: "타입마다 클래스를 복사하면 재사용이 안 되고, Object로 받으면 꺼낼 때 캐스팅 실수가 런타임에야 드러납니다. 제네릭은 타입을 생성 시점으로 미뤄 두 문제를 함께 풉니다. 타입 매개변수와 타입 인자, 다이아몬드, 명명 관례, 로 타입의 위험을 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["제네릭", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["The Java Tutorials - Generics", "https://docs.oracle.com/javase/tutorial/java/generics/index.html"], ["JLS 4.8 Raw Types", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.8"]]
section: ["java-mid2", "제네릭 - Generic1", 10]
exercise:
  title: 보관함에 넣고 꺼내기
  input: 숫자 보관함에 실수로 문자열을 넣는 코드
  labels:
  - 컴파일
  - 실행
  - 결과
  scenarios:
  - option: ObjectBox (Object로 보관)
    stages:
    - action: 'ObjectBox box = new ObjectBox();'
      why: 무엇이든 받을 수 있는 보관함입니다. 의도는 숫자 전용이지만 타입에 그 의도가 드러나지 않습니다.
      values:
      - 통과
      - '-'
      - '-'
    - action: 'box.set("열 개");'
      why: String도 Object이므로 컴파일러가 막을 근거가 없습니다.
      values:
      - 통과
      - 저장됨
      - '-'
    - action: 'Integer n = (Integer) box.get();'
      why: 꺼낼 때 개발자가 직접 캐스팅합니다. 실제 객체는 String이라 실행 중에 실패합니다.
      values:
      - 통과
      - ClassCastException
      - 장애
  - option: GenericBox<Integer>
    stages:
    - action: 'GenericBox<Integer> box = new GenericBox<>();'
      why: 생성하는 순간 T가 Integer로 정해집니다. set(T)는 set(Integer)처럼, get()은 Integer를 돌려주는 것처럼 검사됩니다.
      values:
      - 통과
      - '-'
      - '-'
    - action: 'box.set("열 개");'
      why: Integer 자리에 String을 넣으려 하므로 컴파일 오류입니다. 실수가 실행 전에 드러납니다.
      values:
      - 오류
      - 실행 안 됨
      - 수정 후 재컴파일
    - action: 'Integer n = box.get();'
      why: 캐스팅을 직접 쓰지 않아도 되고, 잘못된 값이 들어올 경로가 없습니다.
      values:
      - 통과
      - 정상
      - 안전
review:
  title: 제네릭 코드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 기본형 타입 인자
    input: 'GenericBox<int> box = new GenericBox<>();'
    output: 컴파일 오류
    explanation: 타입 인자에는 참조형만 올 수 있습니다. GenericBox<Integer>로 쓰고 오토 박싱에 맡깁니다.
  - condition: 다이아몬드
    input: 'GenericBox<String> box = new GenericBox<>();'
    output: 'T = String으로 생성'
    explanation: 왼쪽 변수 선언에서 타입을 알 수 있으니 오른쪽 <>는 비워도 컴파일러가 추론합니다.
  - condition: 로 타입
    input: |-
      GenericBox raw = new GenericBox();
      raw.set(10);
      raw.set("ten");
    output: 둘 다 컴파일 통과 (경고만)
    explanation: 타입 인자를 생략하면 T가 사실상 Object로 취급되어 제네릭의 검사가 사라집니다. 옛 코드 호환용이니 새 코드에서는 쓰지 않습니다.
  - condition: 타입 매개변수 여러 개
    input: |-
      Pair<String, Integer> p = new Pair<>("age", 30);
      Integer v = p.second();
    output: 'v = 30'
    explanation: 타입 매개변수는 여러 개 선언할 수 있고, 각 자리마다 따로 타입이 정해집니다.
widgets:
  why:
    type: matrix
    title: 보관함을 만드는 세 가지 방법
    rows:
    - 타입마다 클래스 (IntegerBox, StringBox...)
    - Object로 받는 클래스 (ObjectBox)
    - 제네릭 클래스 (GenericBox<T>)
    cols:
    - 코드 재사용
    - 타입 안전성
    cells:
    - row: 0
      col: 0
      items:
      - 낮음
      tone: bad
      note: 타입이 하나 늘 때마다 거의 같은 클래스를 복사해야 합니다. 로직을 고치면 모든 복사본을 고쳐야 합니다.
    - row: 0
      col: 1
      items:
      - 높음
      tone: ok
      note: IntegerBox에는 Integer만 들어가므로 잘못된 값이 컴파일 단계에서 막힙니다.
    - row: 1
      col: 0
      items:
      - 높음
      tone: ok
      note: 모든 타입의 부모인 Object 덕분에 클래스 하나로 끝납니다. 다형성을 이용한 재사용입니다.
    - row: 1
      col: 1
      items:
      - 낮음
      tone: bad
      note: 넣을 때는 아무거나 들어가고, 꺼낼 때는 다운캐스팅이 필요합니다. 실수는 실행 중 ClassCastException으로 나타납니다.
    - row: 2
      col: 0
      items:
      - 높음
      tone: ok
      note: 클래스는 하나이고, 어떤 타입을 쓸지는 생성할 때 정합니다.
    - row: 2
      col: 1
      items:
      - 높음
      tone: ok
      note: 정해진 타입 외의 값은 컴파일 오류가 되고, 꺼낼 때 캐스팅도 컴파일러가 대신 맞춰 줍니다.
  terms:
    type: choice
    title: 제네릭 코드의 각 부분은 무엇이라고 부를까?
    options:
    - label: 'class Pocket<T>'
      badge: 타입 매개변수
      tone: info
      code: |-
        public class Pocket<T> {
            private T item;
            public void put(T item) { this.item = item; }
            public T take() { return item; }
        }
      note: 클래스를 선언할 때 아직 정해지지 않은 타입 자리를 T로 비워 둡니다. 메서드 매개변수가 값을 비워 두는 것과 같은 발상인데, 비워 두는 대상이 타입입니다.
    - label: 'new Pocket<String>()'
      badge: 타입 인자
      tone: ok
      code: |-
        Pocket<String> p = new Pocket<String>();
        // 컴파일러는 이 p에 대해 T를 String으로 보고 검사합니다
        p.put("열쇠");
        String key = p.take();   // 캐스팅 없음
      note: 사용하는 쪽이 T 자리에 실제 타입을 넘깁니다. 메서드 호출 때 인자를 넘기는 것과 같습니다.
    - label: 'new Pocket<>()'
      badge: 다이아몬드
      tone: ok
      code: 'Pocket<String> p = new Pocket<>();'
      note: 변수 타입에서 T를 알 수 있으면 생성 쪽 타입 인자는 생략합니다.
    - label: 'class Pair<K, V>'
      badge: 여러 매개변수
      tone: info
      code: |-
        public class Pair<K, V> {
            private final K key;
            private final V value;
            // ...
        }
      note: 쉼표로 여러 개를 선언합니다. 이름은 관례상 대문자 한 글자를 쓰는데 E(Element), K(Key), V(Value), N(Number), T(Type), 두 번째 이후 S, U, V가 자주 쓰입니다.
    - label: 'Pocket p = new Pocket();'
      badge: 로 타입
      tone: bad
      code: |-
        Pocket p = new Pocket();   // 타입 인자 생략
        p.put(1);
        p.put("하나");              // 검사 없음
      note: 제네릭 이전 코드와 호환하려고 남겨 둔 형태입니다. 정말 아무 타입이나 다뤄야 한다면 Pocket<Object>라고 명시합니다.
  zoo:
    type: choice
    title: 동물 보관함에 무엇을 넣을 수 있을까?
    prompt: Dog와 Cat은 Animal을 상속합니다. 보관함 타입에 따라 가능한 일이 달라집니다.
    options:
    - label: 'Pocket<Dog>'
      tone: ok
      code: |-
        Pocket<Dog> dogs = new Pocket<>();
        dogs.put(new Dog("바둑이", 30));
        Dog d = dogs.take();
      note: Dog만 넣을 수 있고, 꺼낸 값도 바로 Dog입니다.
    - label: 'Pocket<Animal>'
      tone: info
      code: |-
        Pocket<Animal> any = new Pocket<>();
        any.put(new Dog("바둑이", 30));
        any.put(new Cat("나비", 20));
        Animal a = any.take();
      note: 타입 인자가 Animal이면 자식인 Dog, Cat도 들어갑니다. 꺼낸 값은 Animal 타입이라 Dog 전용 메서드는 바로 호출할 수 없습니다.
    - label: 'Pocket<Dog>에 Cat 넣기'
      tone: bad
      code: 'dogs.put(new Cat("나비", 20));   // 컴파일 오류'
      note: T가 Dog로 정해졌으니 Cat은 들어갈 수 없습니다.
pitfalls:
- title: Object 보관 후 캐스팅
  symptom: 테스트에서 잘 돌던 코드가 특정 입력에서 ClassCastException을 냅니다.
  cause: 컴파일러가 보관 대상 타입을 모르므로 잘못된 값이 들어와도 막지 못합니다.
  fix: 제네릭 타입으로 선언해 넣는 순간에 검사받게 합니다.
- title: 경고를 무시한 로 타입
  symptom: unchecked 경고가 쌓여 있고, 엉뚱한 타입이 리스트에 섞여 있습니다.
  cause: List처럼 타입 인자를 빼면 검사가 꺼집니다.
  fix: List<String>처럼 항상 타입 인자를 적고, 여러 타입이 섞이는 게 맞다면 List<Object>로 의도를 드러냅니다.
quiz:
- q: 'GenericBox<T>에서 T의 실제 타입은 언제 정해질까?'
  options:
  - 클래스를 선언할 때
  - 객체를 생성하거나 변수를 선언할 때
  - 메서드를 호출해 값을 넣을 때
  answer: 1
  why: '선언 시점에는 비워 두고, 사용하는 쪽이 new GenericBox<Integer>()처럼 타입 인자를 넘길 때 정해집니다.'
- q: 다음 중 타입 인자로 쓸 수 없는 것은?
  options:
  - Integer
  - String
  - int
  - Animal
  answer: 2
  why: 타입 인자는 참조형만 가능합니다. 기본형은 래퍼 클래스로 씁니다.
checks:
- '제네릭은 코드 재사용과 타입 안전성을 함께 얻는 방법'
- '타입 매개변수(T)는 선언, 타입 인자(Integer)는 사용 시점에 전달'
- '다이아몬드 <>로 생성 쪽 타입 인자 생략'
- '타입 인자는 참조형만, 이름은 E·K·V·T 관례'
- '로 타입은 검사가 꺼지므로 쓰지 않기'
---

> **짧은 답변 가이드**  
> 타입마다 클래스를 만들면 재사용이 안 되고, `Object`로 받으면 꺼낼 때 캐스팅이 필요해서 실수가 실행 중에야 터집니다. 제네릭은 클래스 안의 타입을 `T`로 비워 두고, **사용하는 쪽이 생성할 때 타입을 정하게** 합니다. 그 결과 클래스는 하나로 재사용하면서도 잘못된 타입은 컴파일 단계에서 막힙니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 1장(제네릭 - Generic1)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 제네릭이 필요한 이유

숫자 하나를 담는 보관함과 문자열 하나를 담는 보관함이 필요하다고 해 봅시다. 가장 단순한 방법은 `IntegerBox`, `StringBox`를 따로 만드는 것이고, 다음으로 떠오르는 방법은 `Object`를 받는 보관함 하나를 만드는 것입니다. 두 방법은 서로 반대쪽 장점만 가집니다. 표의 칸을 눌러 비교해 보세요.

::lab(w:why)

`Object`로 받는 방법이 왜 위험한지는 실제로 잘못된 값을 넣어 보면 분명해집니다. 두 보관함에서 같은 실수를 따라가 보세요.

::lab(case)

핵심은 실수가 **언제** 드러나느냐입니다. `ObjectBox`는 실행해 봐야 알고, 제네릭 보관함은 컴파일할 때 바로 알려 줍니다. 컴파일 오류는 배포 전에 반드시 고치게 되지만, 런타임 예외는 운이 나쁘면 운영 중에 처음 발견됩니다.

## 타입 매개변수와 타입 인자

제네릭은 메서드의 매개변수와 비슷한 구조입니다. 메서드는 **값**을 비워 두고 호출할 때 채우고, 제네릭 클래스는 **타입**을 비워 두고 사용할 때 채웁니다. 각 부분의 이름과 쓰임을 눌러 확인해 보세요.

::lab(w:terms)

### 이름 짓기 관례

타입 매개변수 이름은 아무거나 지어도 컴파일되지만, 대문자 한 글자를 쓰는 관례가 거의 표준입니다. 컬렉션 원소는 `E`, 맵의 키와 값은 `K`와 `V`, 일반적인 타입은 `T`를 씁니다. 이 관례를 따르면 자바 표준 라이브러리 코드도 훨씬 읽기 쉬워집니다.

### 제네릭은 메서드에도 붙일 수 있다

이 장에서는 클래스에 붙는 제네릭만 다루었지만, 메서드 하나에만 타입 매개변수를 선언할 수도 있습니다. 그리고 `T`에 아무 타입이나 들어오는 것을 막고 싶을 때가 생깁니다. 이 두 가지는 [제네릭 메서드와 와일드카드](/articles/java-generic-bounds-wildcard)에서 이어서 다룹니다.

## 결과 예측과 로 타입

자주 헷갈리는 제네릭 코드의 결과를 예측해 보세요. 특히 마지막 로 타입은 컴파일이 되기 때문에 더 위험합니다.

::lab(review)

## 활용 예제: 동물 보관함

`Animal`을 부모로 두고 `Dog`, `Cat`이 상속하는 구조에서 제네릭 보관함을 써 봅니다. 타입 인자에 부모 타입을 넣으면 다형성 규칙대로 자식 객체도 담을 수 있습니다. 다만 꺼낸 값의 타입은 타입 인자 그대로입니다.

::lab(w:zoo)

`Pocket<Animal>`에 강아지만 넣고 싶어도 고양이가 섞이는 것을 막을 수 없고, 반대로 `T`에 `Integer` 같은 전혀 다른 타입이 들어와도 막을 방법이 아직 없습니다. 이 한계가 다음 장의 출발점입니다.

## 꼬리질문과 해설

### 왜 기본형은 타입 인자가 될 수 없나?

제네릭의 타입 정보는 컴파일 후 지워지고 내부적으로는 `Object`처럼 다뤄집니다. 그래서 `Object`의 자식인 참조형만 들어갈 수 있습니다. 이 동작을 타입 이레이저라고 부르며 다음 장에서 자세히 봅니다.

### 로 타입은 왜 아직 허용될까?

제네릭은 자바 5에 들어왔고, 그 이전에 작성된 수많은 코드가 타입 인자 없이 `List`, `Map`을 쓰고 있었습니다. 이 코드들이 계속 컴파일되도록 남겨 둔 호환 장치일 뿐이라, 새 코드에서 쓸 이유는 없습니다.
