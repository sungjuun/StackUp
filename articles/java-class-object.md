---
slug: "java-class-object"
title: "클래스는 왜 필요하고 객체는 어디에 만들어질까?"
category: "Java"
summary: "흩어진 변수와 병렬 배열로 관리하던 데이터를 클래스라는 사용자 정의 타입으로 묶습니다. new가 힙에 인스턴스를 만들고 변수에는 참조값이 담기는 과정, 클래스·객체·인스턴스의 차이, 객체 배열의 동작을 단계별로 봅니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["클래스와 객체", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["The Java Tutorials - Classes and Objects", "https://docs.oracle.com/javase/tutorial/java/javaOO/index.html"], ["JLS 15.9 Class Instance Creation Expressions", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.9"]]
section: ["java-basic", "클래스와 데이터", 10]
exercise:
  title: new 한 줄이 메모리에 남기는 것
  input: 실행 코드
  labels:
  - 스택 변수
  - 힙 인스턴스
  - 필드 상태
  scenarios:
  - option: 상품 하나 만들기
    stages:
    - action: Product p;
      why: 변수만 선언했습니다. 아직 어떤 객체도 가리키지 않아 사용하면 컴파일 오류가 납니다.
      values:
      - p = (초기화 전)
      - '-'
      - '-'
    - action: new Product()
      why: 힙에 Product 인스턴스가 하나 생기고 필드가 기본값으로 채워집니다. 결과로 참조값(예 x001)이 나옵니다.
      values:
      - p = (초기화 전)
      - x001
      - name=null, price=0, stock=0
    - action: p = (참조값 x001)
      why: 변수에는 인스턴스 자체가 아니라 인스턴스를 찾아갈 참조값이 대입됩니다.
      values:
      - p = x001
      - x001
      - name=null, price=0, stock=0
    - action: p.name = "키보드"; p.price = 30000;
      why: 점(.)은 참조값을 따라가 그 인스턴스의 필드에 접근합니다.
      values:
      - p = x001
      - x001
      - name=키보드, price=30000, stock=0
  - option: 객체 배열에 담기
    stages:
    - action: Product[] items = new Product[2];
      why: 배열 인스턴스가 힙에 생기지만 칸에는 Product가 없습니다. 참조형 배열의 기본값은 null입니다.
      values:
      - items = x010
      - x010 배열
      - '[null, null]'
    - action: items[0] = new Product();
      why: 상품 인스턴스 x011을 만들고 그 참조값을 0번 칸에 복사합니다.
      values:
      - items = x010
      - x010 배열, x011
      - '[x011, null]'
    - action: items[1] = items[0];
      why: 인스턴스가 복사되지 않습니다. 참조값만 복사되어 두 칸이 같은 상품을 가리킵니다.
      values:
      - items = x010
      - x010 배열, x011
      - '[x011, x011]'
    - action: items[1] = new Product();
      why: 새 인스턴스 x012를 만들어야 서로 다른 상품이 됩니다.
      values:
      - items = x010
      - x010 배열, x011, x012
      - '[x011, x012]'
review:
  title: 객체를 다룰 때의 실행 결과
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 참조형 변수를 그대로 출력
    input: |-
      Product p = new Product();
      System.out.println(p);
    output: 'Product@1b6d3586 같은 문자열'
    explanation: 변수에 든 것은 참조값입니다. toString을 재정의하지 않으면 클래스 이름과 해시 값이 출력됩니다.
  - condition: 채우지 않은 배열 칸 사용
    input: |-
      Product[] items = new Product[3];
      System.out.println(items[0].name);
    output: NullPointerException
    explanation: 배열만 만들었을 뿐 칸마다 new Product()를 하지 않아 items[0]은 null입니다.
  - condition: 향상된 for문으로 순회
    input: |-
      Product a = new Product(); a.name = "마우스";
      Product b = new Product(); b.name = "모니터";
      Product[] items = {a, b};
      for (Product it : items) System.out.println(it.name);
    output: |-
      마우스
      모니터
    explanation: 배열 초기화 블록에 참조값을 나열하고, 반복 변수 it이 칸의 참조값을 차례로 받아 필드에 접근합니다.
widgets:
  storage:
    type: matrix
    title: 상품 데이터를 담는 세 가지 방법
    rows:
    - 상품별 변수 (name1, price1, ...)
    - 병렬 배열 (names[], prices[])
    - Product 클래스 + 배열
    cols:
    - 상품 추가
    - 상품 삭제
    - 실수 위험
    cells:
    - row: 0
      col: 0
      items:
      - 변수 3개 + 출력 코드 추가
      tone: bad
      note: 상품이 늘 때마다 선언과 출력 코드를 모두 손으로 늘려야 합니다.
    - row: 0
      col: 1
      items:
      - 관련 변수와 코드 삭제
      tone: bad
      note: 어디서 쓰이는지 찾아 모두 지워야 합니다.
    - row: 0
      col: 2
      items:
      - 이름이 비슷해 혼동
      tone: warn
      note: price1을 price2로 잘못 써도 컴파일러가 알 수 없습니다.
    - row: 1
      col: 0
      items:
      - 배열 3개에 값 추가
      tone: warn
      note: 반복문은 그대로 쓸 수 있지만 세 배열의 길이와 순서를 함께 맞춰야 합니다.
    - row: 1
      col: 1
      items:
      - 배열 3개에서 같은 인덱스 삭제
      tone: bad
      note: 한 배열만 빠뜨려도 다른 상품의 가격이 엉뚱한 이름에 붙습니다.
    - row: 1
      col: 2
      items:
      - 인덱스 어긋남
      tone: bad
      note: 한 상품의 데이터가 세 곳에 흩어져 있다는 것이 근본 원인입니다.
    - row: 2
      col: 0
      items:
      - new Product() 하나 추가
      tone: ok
      note: 한 상품의 데이터가 한 인스턴스에 묶여 있어 추가가 한 번에 끝납니다.
    - row: 2
      col: 1
      items:
      - 배열 칸 하나 제거
      tone: ok
      note: 이름과 가격이 함께 움직이므로 어긋날 수 없습니다.
    - row: 2
      col: 2
      items:
      - 낮음
      tone: ok
      note: 사람이 다루는 개념(상품) 단위로 코드가 짜여 읽기도 쉽습니다.
  terms:
    type: choice
    title: 클래스, 객체, 인스턴스, 참조값
    prompt: 'Product p = new Product();'
    options:
    - label: Product (클래스)
      badge: 설계도
      tone: info
      code: |-
        class Product {
            String name;
            int price;
            int stock;
        }
      note: 어떤 필드를 가진 객체를 만들지 정의한 틀입니다. 클래스 자체는 값이 없으며, int나 String처럼 변수의 타입으로 쓸 수 있는 사용자 정의 타입입니다.
    - label: new Product() (객체)
      badge: 실체
      tone: ok
      note: 설계도대로 메모리에 만든 실체입니다. 객체마다 필드 값을 따로 가지므로 키보드 상품과 마우스 상품이 서로 영향을 주지 않습니다.
    - label: 인스턴스
      badge: 관계 강조
      tone: ok
      note: 객체와 같은 대상을 가리키지만 "어떤 클래스에서 나왔는지"를 강조할 때 씁니다. p는 Product의 인스턴스입니다.
    - label: p (참조값)
      badge: 주소표
      tone: warn
      facts:
      - - 변수 타입
        - Product
      - - 변수에 든 값
        - x001 같은 참조값
      note: p는 객체 그 자체가 아니라 힙에 있는 객체를 찾아가는 값을 들고 있습니다. 그래서 p2 = p는 객체를 복사하지 않습니다.
  dot:
    type: sequence
    title: p.price = 30000이 실행되는 순서
    actors:
    - main
    - 변수 p
    - 힙의 Product
    variants:
    - label: 필드에 값 쓰기
      steps:
      - from: 0
        to: 1
        label: p 읽기
        note: 변수 p에 든 참조값 x001을 꺼냅니다.
      - from: 1
        to: 2
        label: x001로 이동
        note: 참조값을 따라 힙의 인스턴스를 찾아갑니다.
      - from: 0
        to: 2
        label: price = 30000
        tone: ok
        note: 찾은 인스턴스의 price 필드에 값을 씁니다. 다른 Product 인스턴스는 영향이 없습니다.
    - label: null 상태에서 접근
      steps:
      - from: 0
        to: 1
        label: p 읽기
        note: p에 null이 들어 있습니다.
      - from: 1
        to: 2
        label: 찾아갈 곳 없음
        tone: bad
        note: 가리키는 인스턴스가 없어 NullPointerException이 발생합니다.
pitfalls:
- title: 배열만 만들고 객체를 안 만듦
  symptom: new Product[3] 다음 items[0].name에서 NullPointerException이 납니다.
  cause: 참조형 배열은 칸마다 null로 채워질 뿐 객체를 자동으로 만들지 않습니다.
  fix: 칸마다 new로 인스턴스를 만들어 넣거나, {a, b, c} 초기화 블록을 씁니다.
- title: 같은 객체를 두 칸에 넣음
  symptom: items[1]을 고쳤는데 items[0]도 바뀝니다.
  cause: 대입은 참조값만 복사하므로 두 칸이 같은 인스턴스를 가리킵니다.
  fix: 서로 다른 데이터가 필요하면 new로 별도 인스턴스를 만듭니다.
- title: 클래스 이름 관례 무시
  symptom: product p = new product(); 처럼 변수와 타입이 구분되지 않습니다.
  cause: 클래스는 대문자로 시작하는 낙타 표기법이 관례입니다.
  fix: Product, OrderItem처럼 대문자로 시작하고 변수는 소문자로 시작합니다.
quiz:
- q: Product p = new Product(); 에서 변수 p에 저장되는 것은?
  options:
  - Product 객체 전체
  - 객체의 첫 번째 필드 값
  - 힙에 있는 객체를 가리키는 참조값
  - 클래스 이름
  answer: 2
  why: 참조형 변수에는 인스턴스를 찾아갈 참조값이 담깁니다.
- q: new Product[2]를 실행한 직후 Product 인스턴스는 몇 개인가?
  options:
  - '0개'
  - '1개'
  - '2개'
  - '3개'
  answer: 0
  why: 배열 인스턴스 하나만 생기고 두 칸은 null입니다. Product는 new Product()를 해야 생깁니다.
- q: 클래스에 선언한 변수를 부르는 이름이 아닌 것은?
  options:
  - 필드
  - 멤버 변수
  - 지역 변수
  answer: 2
  why: 지역 변수는 메서드 안에서 선언한 변수입니다. 클래스에 소속된 변수는 필드 또는 멤버 변수입니다.
checks:
- '클래스 = 관련 데이터를 묶은 사용자 정의 타입(설계도), 객체 = 그 실체'
- 'new는 힙에 인스턴스를 만들고 필드를 기본값으로 채운 뒤 참조값을 돌려준다'
- '참조형 변수에는 객체가 아니라 참조값이 들어 있다'
- '점(.)은 참조값을 따라가 인스턴스의 필드에 접근한다'
- '참조형 배열은 null로 채워지고, 칸마다 객체를 따로 만들어야 한다'
---

> **짧은 답변 가이드**  
> 클래스는 이름, 가격, 재고처럼 함께 움직이는 데이터를 한 단위로 묶은 사용자 정의 타입입니다. `new Product()`를 실행하면 힙에 인스턴스가 만들어지고 필드는 기본값으로 채워지며, 변수에는 그 인스턴스를 찾아가는 참조값이 담깁니다. 점(.)으로 필드에 접근할 때마다 참조값을 따라가 해당 인스턴스를 읽거나 씁니다.

이 장은 『김영한의 실전 자바 - 기본편』 1장(클래스와 데이터)의 주제를 따라 예제와 설명을 직접 다시 정리했습니다. 참조값이 대입과 메서드 호출에서 어떻게 움직이는지는 2장 [변수를 복사했는데 왜 원본까지 바뀔까?](/articles/java-primitive-reference)에서 이어집니다.

## 흩어진 데이터의 문제

쇼핑몰 상품 두 개를 출력한다고 해 봅시다. 처음에는 `name1`, `price1`, `name2`, `price2`처럼 변수를 나눠 만듭니다. 상품이 늘 때마다 변수와 출력 코드가 함께 늘어나니, [배열](/articles/java-array)을 떠올려 `names[]`, `prices[]`, `stocks[]`로 바꿉니다. 반복문 하나로 출력할 수 있게 되었지만 이번에는 **한 상품의 데이터가 세 배열에 흩어진** 문제가 생깁니다. 상품 하나를 지우려면 세 배열에서 같은 인덱스를 정확히 지워야 하고, 하나라도 어긋나면 키보드에 마우스 가격이 붙습니다.

컴퓨터에게는 어느 방식이든 상관없지만 사람에게는 "상품"이라는 단위로 묶여 있어야 다루기 쉽습니다. 세 방식이 추가, 삭제, 실수 위험에서 어떻게 다른지 칸을 눌러 비교해 보세요.

::lab(w:storage)

## 클래스로 묶기

```java
public class Product {
    String name;
    int price;
    int stock;
}
```

`class` 키워드로 상품이라는 개념을 정의했습니다. 클래스 안에 선언한 변수를 **필드(field)** 또는 **멤버 변수**라고 부릅니다. 이제 `Product`는 `int`, `String`과 같은 자리에 쓸 수 있는 타입이 됩니다. 언어가 기본으로 주는 타입이 아니라 개발자가 만든 타입이라 **사용자 정의 타입**이라고 합니다. 클래스 이름은 대문자로 시작하는 낙타 표기법(`Product`, `OrderItem`)이 관례입니다.

용어가 헷갈리기 쉬우니 각 항목을 눌러 역할을 구분해 두세요.

::lab(w:terms)

## new와 참조값

```java
Product p = new Product();
p.name = "키보드";
p.price = 30000;
```

`new Product()`는 클래스 정보를 바탕으로 힙 메모리에 인스턴스를 만들고, 필드를 타입별 기본값(참조형 null, 숫자 0, boolean false)으로 채운 뒤 **참조값**을 돌려줍니다. `=`는 이 참조값을 변수 `p`에 복사합니다. 즉 `p`에는 상품 자체가 아니라 상품을 찾아가는 주소표가 들어 있습니다.

아래에서 한 줄씩 실행하며 스택 변수, 힙 인스턴스, 필드 상태가 어떻게 바뀌는지 따라가 보세요. 객체 배열 시나리오에서는 대입이 인스턴스를 복사하지 않는다는 점도 확인할 수 있습니다.

::lab(case)

## 점(.)으로 필드에 접근하기

`p.price = 30000`은 세 단계로 실행됩니다. 변수 `p`에서 참조값을 꺼내고, 그 참조값으로 힙의 인스턴스를 찾고, 그 인스턴스의 `price` 필드에 값을 씁니다. 그래서 `p`가 null이면 두 번째 단계에서 찾아갈 곳이 없어 `NullPointerException`이 납니다.

::lab(w:dot)

## 객체를 배열로 관리하기

상품이 여러 개라면 `Product[]`를 만들면 됩니다. 주의할 점은 `new Product[3]`이 **칸 세 개짜리 배열**만 만든다는 것입니다. 각 칸은 참조형 기본값인 null이고, 상품 인스턴스는 칸마다 직접 만들어 넣어야 합니다. 상품을 미리 만들어 두었다면 `Product[] items = {keyboard, mouse};`처럼 초기화 블록에 참조값을 나열할 수 있고, 순회는 `for (Product it : items)`처럼 향상된 for문이 가장 읽기 쉽습니다.

아래 예제에서 출력 결과를 예상한 뒤 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 클래스와 객체는 메모리 어디에 있을까?

`new`로 만든 인스턴스와 그 필드는 힙에 있고, 인스턴스를 가리키는 지역 변수는 스택 프레임에 있습니다. 클래스의 구조와 메서드 코드는 메서드 영역에 한 번만 올라갑니다. 자세한 구분은 7장 [static 변수는 왜 모든 객체가 같은 값을 볼까?](/articles/java-static-memory)에서 다룹니다.

### 필드 값을 매번 대입하기 번거로운데?

객체를 만든 뒤 필드를 하나씩 채우면 빠뜨리기 쉽습니다. 생성 시점에 필요한 값을 강제로 받는 방법이 4장 [생성자](/articles/java-constructor-this)입니다.
