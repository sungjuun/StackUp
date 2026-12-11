---
slug: "java-package"
title: "패키지는 같은 이름의 클래스를 어떻게 구분할까?"
category: "Java"
summary: "패키지 선언과 폴더 구조, 전체 클래스 이름, import가 이름을 찾는 순서, 이름이 겹칠 때의 처리, 하위 패키지가 별개라는 규칙과 패키지 구조를 잡는 방법을 단계별로 확인합니다."
minutes: 9
date: "2026-12-11"
published: true
tags: ["패키지와 import", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["The Java Tutorials - Packages", "https://docs.oracle.com/javase/tutorial/java/package/index.html"], ["JLS 7 Packages and Modules", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-7.html"]]
section: ["java-basic", "패키지", 10]
exercise:
  title: 파일 위치와 package 선언
  input: 파일 배치
  labels:
  - 파일 경로
  - package 선언
  - 컴파일 결과
  scenarios:
  - option: 폴더와 선언이 일치
    stages:
    - action: src/com/mystore/order/Order.java 생성
      why: 소스 루트(src) 아래 폴더 경로가 패키지 이름이 됩니다.
      values:
      - com/mystore/order/Order.java
      - '-'
      - '-'
    - action: 첫 줄에 package com.mystore.order;
      why: 파일 첫 문장(주석 제외)에 소속 패키지를 선언합니다.
      values:
      - com/mystore/order/Order.java
      - com.mystore.order
      - '-'
    - action: 컴파일
      why: 전체 이름 com.mystore.order.Order로 등록되어 다른 패키지에서 import할 수 있습니다.
      values:
      - com/mystore/order/Order.java
      - com.mystore.order
      - 정상, FQCN com.mystore.order.Order
  - option: 폴더와 선언이 다름
    stages:
    - action: src/com/mystore/order/Order.java 생성
      why: 같은 위치에 파일을 둡니다.
      values:
      - com/mystore/order/Order.java
      - '-'
      - '-'
    - action: package com.mystore.orders; 로 오타
      why: 선언한 패키지와 실제 폴더가 다릅니다.
      values:
      - com/mystore/order/Order.java
      - com.mystore.orders
      - '-'
    - action: IDE·빌드 도구로 컴파일
      why: 클래스를 com/mystore/orders에서 찾으므로 다른 클래스가 찾지 못하고, IDE는 선언 불일치 오류를 표시합니다.
      values:
      - com/mystore/order/Order.java
      - com.mystore.orders
      - 오류, 패키지 불일치
review:
  title: import 결과 예측
  requestLabel: 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: 이름이 같은 클래스 두 개
    input: |-
      import com.mystore.order.Item;
      import com.mystore.product.Item;
    output: '컴파일 오류: Item is already defined in a single-type import'
    explanation: 같은 단순 이름을 두 번 import할 수 없습니다. 하나만 import하고 다른 하나는 com.mystore.product.Item처럼 전체 이름으로 씁니다.
  - condition: 와일드카드 두 개에 같은 이름
    input: |-
      import java.util.*;
      import java.sql.*;
      Date d = null;
    output: '컴파일 오류: reference to Date is ambiguous'
    explanation: import 자체는 허용되지만 실제로 Date를 쓰는 순간 어느 쪽인지 정할 수 없습니다. 단일 import import java.util.Date; 를 추가하면 그것이 우선합니다.
  - condition: 상위 패키지만 와일드카드
    input: |-
      import com.mystore.*;   // Order는 com.mystore.order에 있음
      Order o = new Order();
    output: '컴파일 오류: cannot find symbol Order'
    explanation: com.mystore.* 는 com.mystore 바로 아래 클래스만 가져옵니다. 하위 패키지 com.mystore.order는 별개 패키지라 따로 import해야 합니다.
  - condition: String, Math 사용
    input: |-
      package com.mystore.app;
      String s = String.valueOf(Math.max(1, 2));
    output: 정상
    explanation: java.lang 패키지는 모든 파일에 자동으로 import됩니다.
widgets:
  lookup:
    type: sequence
    title: 컴파일러가 단순 이름 Order를 찾는 순서
    actors:
    - 소스 코드
    - 단일 import
    - 같은 패키지
    - 와일드카드·java.lang
    variants:
    - label: import com.mystore.order.Order; 가 있을 때
      steps:
      - from: 0
        to: 1
        label: Order 단일 import 확인
        tone: ok
        note: 같은 파일에 선언한 클래스와 단일 import가 가장 먼저 쓰입니다. 같은 패키지에 Order가 있어도 가려집니다.
    - label: 단일 import 없음
      steps:
      - from: 0
        to: 1
        label: 단일 import에 없음
        note: 다음 후보로 넘어갑니다.
      - from: 1
        to: 2
        label: 같은 패키지 검색
        tone: ok
        note: 같은 패키지 클래스는 import 없이 쓸 수 있습니다. 찾으면 여기서 끝납니다.
    - label: 같은 패키지에도 없음
      steps:
      - from: 0
        to: 2
        label: 같은 패키지에 없음
        note: 마지막 후보로 넘어갑니다.
      - from: 2
        to: 3
        label: import x.* 와 java.lang 검색
        tone: warn
        note: 여러 곳에서 같은 이름이 나오면 ambiguous 오류, 아무 데도 없으면 cannot find symbol입니다.
  names:
    type: matrix
    title: 패키지 이름 후보 판정
    rows:
    - com.mystore.order
    - com.myStore.Order
    - com.my-store.order
    - kr.co.mystore.order2
    cols:
    - 문법
    - 관례
    cells:
    - row: 0
      col: 0
      items:
      - 가능
      tone: ok
      note: 점으로 구분한 식별자입니다.
    - row: 0
      col: 1
      items:
      - 권장
      tone: ok
      note: 소문자, 도메인을 뒤집은 접두사로 전 세계에서 겹치지 않게 합니다.
    - row: 1
      col: 0
      items:
      - 가능
      tone: ok
      note: 대문자도 식별자로는 유효합니다.
    - row: 1
      col: 1
      items:
      - 비권장
      tone: warn
      note: 패키지는 소문자가 관례이고 대문자로 시작하면 클래스 이름과 헷갈립니다.
    - row: 2
      col: 0
      items:
      - 불가
      tone: bad
      note: 하이픈은 식별자에 쓸 수 없습니다. 도메인에 하이픈이 있으면 밑줄로 바꿉니다(my_store).
    - row: 2
      col: 1
      items:
      - '-'
      note: 컴파일되지 않습니다.
    - row: 3
      col: 0
      items:
      - 가능
      tone: ok
      note: 숫자는 첫 글자만 아니면 됩니다.
    - row: 3
      col: 1
      items:
      - 가능
      tone: ok
      note: 국내 도메인(mystore.co.kr)을 뒤집은 형태입니다.
  layout:
    type: choice
    title: 패키지 구조를 나누는 두 가지 방법
    prompt: 회원, 상품, 주문 기능이 있는 쇼핑몰
    options:
    - label: 기능(도메인)별
      badge: 권장 출발점
      tone: ok
      code: |-
        com.mystore
         ├─ member   Member, MemberService, MemberRepository
         ├─ product  Product, ProductService, ProductRepository
         └─ order    Order, OrderService, OrderRepository
         Main
      note: 주문 기능을 고칠 때 order 패키지 안에서 대부분 끝납니다. 같은 패키지끼리는 default 접근으로 내부 구현을 숨길 수 있습니다.
    - label: 계층별
      badge: 작은 프로젝트
      tone: info
      code: |-
        com.mystore
         ├─ domain      Member, Product, Order
         ├─ service     MemberService, ProductService, OrderService
         └─ repository  MemberRepository, ...
      note: 구조를 처음 볼 때 이해하기 쉽지만, 기능 하나를 고치려면 여러 패키지를 오가야 하고 대부분을 public으로 열어야 합니다.
pitfalls:
- title: 하위 패키지를 와일드카드로 가져온다고 착각
  symptom: import com.mystore.*; 를 했는데 com.mystore.order.Order를 못 찾습니다.
  cause: 패키지는 계층처럼 보이지만 서로 독립적입니다. 와일드카드는 그 패키지 바로 아래 클래스만 가져옵니다.
  fix: import com.mystore.order.Order; 처럼 필요한 패키지를 따로 import합니다.
- title: 이름이 같은 클래스 충돌
  symptom: 두 패키지의 Item을 모두 import하면 컴파일 오류가 납니다.
  cause: 단순 이름 하나가 두 클래스를 가리킬 수 없습니다.
  fix: 자주 쓰는 쪽만 import하고 다른 쪽은 전체 이름(FQCN)으로 씁니다.
- title: 기본 패키지(default package) 사용
  symptom: package 선언 없는 클래스를 다른 패키지에서 import할 수 없습니다.
  cause: 이름 없는 패키지의 클래스는 import 문으로 가리킬 방법이 없습니다.
  fix: 연습 코드라도 패키지를 선언해 두는 습관을 들입니다.
quiz:
- q: 다음 중 import 없이 쓸 수 있는 클래스는?
  options:
  - java.util.List
  - java.lang.String
  - java.time.LocalDate
  - java.io.File
  answer: 1
  why: java.lang 패키지만 자동으로 import됩니다.
- q: 같은 패키지에 Order가 있고 import com.other.Order; 도 있다면 Order는?
  options:
  - 같은 패키지의 Order
  - com.other.Order
  - ambiguous 오류
  answer: 1
  why: 단일 import가 같은 패키지 클래스를 가립니다.
- q: com.mystore와 com.mystore.order의 관계로 옳은 것은?
  options:
  - order는 mystore의 일부라 자동으로 접근 가능
  - 폴더만 중첩될 뿐 서로 다른 패키지
  - 같은 패키지
  answer: 1
  why: 이름이 이어져 있어도 별개 패키지입니다. default 접근도 공유되지 않습니다.
checks:
- 'package 선언은 파일 첫 문장, 소스 루트 아래 폴더 경로와 일치'
- '전체 이름(FQCN) = 패키지 + 클래스 이름, 같은 단순 이름도 패키지로 구분'
- '이름 찾는 순서: 단일 import → 같은 패키지 → 와일드카드·java.lang'
- '이름 충돌 시 하나는 import, 다른 하나는 FQCN'
- '하위 패키지는 별개 패키지, 이름은 소문자 + 도메인 역순'
---

> **짧은 답변 가이드**  
> 패키지는 클래스를 폴더처럼 묶는 이름 공간입니다. 파일 첫 줄의 `package` 선언과 폴더 경로가 일치해야 하고, 클래스의 진짜 이름은 `com.mystore.order.Order`처럼 패키지를 포함한 전체 이름입니다. 단순 이름은 단일 import, 같은 패키지, 와일드카드와 java.lang 순서로 찾으며, 이름이 겹치면 하나는 import하고 나머지는 전체 이름으로 씁니다.

이 장은 『김영한의 실전 자바 - 기본편』 5장(패키지)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 패키지 단위로 공개 범위를 정하는 default 접근은 다음 장 [접근 제어자](/articles/java-access-modifier)에서 이어집니다.

## 패키지가 필요한 이유

쇼핑몰 코드가 커지면 클래스가 수십, 수백 개로 늘어납니다. 주문 항목도 `Item`, 상품 옵션도 `Item`이라고 부르고 싶을 수 있습니다. 컴퓨터 파일을 폴더로 나누듯 클래스를 **패키지**로 나누면 관련 클래스끼리 모이고, 이름이 같아도 소속으로 구분할 수 있습니다.

## 패키지 선언과 폴더 구조

```java
package com.mystore.order;   // 파일의 첫 문장

public class Order { ... }
```

`package` 선언은 주석을 제외한 파일의 첫 문장이어야 하고, 소스 루트 아래 실제 폴더 경로(`com/mystore/order`)와 같아야 합니다. 이렇게 만든 클래스의 전체 이름(Fully Qualified Class Name)은 `com.mystore.order.Order`입니다. 선언과 폴더가 어긋나면 어떻게 되는지 따라가 보세요.

::lab(case)

## import와 이름 찾는 순서

다른 패키지의 클래스는 매번 전체 이름으로 쓸 수 있지만 길고 불편합니다. 파일 위쪽에 `import com.mystore.order.Order;`를 적으면 이후로는 `Order`만 써도 됩니다. 패키지 안의 모든 클래스를 쓰고 싶다면 `import com.mystore.order.*;`도 가능합니다. 어느 쪽이든 import는 **이름을 줄여 쓰게 해 줄 뿐** 코드를 복사하거나 실행 성능에 영향을 주지 않습니다.

그렇다면 같은 이름이 여러 곳에 있을 때 컴파일러는 어느 것을 고를까요? 단계별로 확인해 보세요.

::lab(w:lookup)

## 이름이 겹칠 때와 하위 패키지

두 패키지의 `Item`을 모두 단일 import하면 오류입니다. 자주 쓰는 쪽을 import하고 다른 쪽은 전체 이름으로 씁니다.

```java
import com.mystore.order.Item;

Item line = new Item();
com.mystore.product.Item option = new com.mystore.product.Item();
```

또 하나 자주 틀리는 규칙이 있습니다. `com.mystore`와 `com.mystore.order`는 폴더가 중첩되어 보일 뿐 **서로 별개 패키지**입니다. 상위 패키지를 와일드카드로 import해도 하위 패키지 클래스는 들어오지 않고, 같은 패키지끼리만 허용되는 default 접근도 공유되지 않습니다. 아래 예제의 결과를 예상해 보세요.

::lab(review)

## 패키지 이름 규칙

패키지 이름은 소문자로 쓰고, 전 세계 라이브러리와 겹치지 않도록 회사 도메인을 뒤집어 앞에 붙이는 것이 관례입니다(`mystore.com` → `com.mystore`). 하이픈 같은 식별자에 쓸 수 없는 문자는 들어갈 수 없습니다. 후보 이름을 눌러 판정해 보세요.

::lab(w:names)

## 패키지 구조 잡기

실제 프로젝트에서는 최상위 패키지(`com.mystore`) 아래를 어떻게 나눌지 정해야 합니다. 기능별로 나누면 한 기능을 고칠 때 한 패키지 안에서 끝나고, 패키지 내부 구현을 default 접근으로 숨길 수 있습니다. 두 방식을 눌러 비교해 보세요.

::lab(w:layout)

## 꼬리질문과 해설

### import를 많이 하면 프로그램이 느려질까?

아닙니다. import는 컴파일할 때 단순 이름을 전체 이름으로 바꾸는 표기 편의일 뿐이고, 컴파일된 클래스 파일에는 전체 이름만 남습니다. 다만 와일드카드는 어떤 클래스를 쓰는지 드러나지 않고 이름 충돌이 늦게 발견될 수 있어 IDE는 보통 단일 import로 정리합니다.

### static 메서드도 import할 수 있나?

`import static java.lang.Math.max;`처럼 정적 import를 쓰면 클래스 이름 없이 `max(1, 2)`로 호출할 수 있습니다. static 멤버는 7장 [static 변수와 메서드](/articles/java-static-memory)에서 다룹니다.
