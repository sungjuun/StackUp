---
slug: "java-access-modifier"
title: "필드를 왜 private으로 숨겨야 할까?"
category: "Java"
summary: "패키지로 클래스를 묶고 접근 제어자로 외부에서 건드릴 수 있는 범위를 정합니다. 네 가지 접근 범위와 캡슐화가 잘못된 상태를 막는 원리를 봅니다."
minutes: 11
date: "2026-12-10"
published: true
tags: ["패키지와 접근 제어자", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["Controlling Access to Members of a Class (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html"]]
section: ["java", "객체 지향 기본", 20]
exercise:
  title: 다른 패키지에서 필드 접근 실습
  input: 필드의 접근 제어자
  labels:
  - 같은 패키지에서
  - 다른 패키지에서
  scenarios:
  - option: public
    stages:
    - action: 같은 패키지 코드에서 접근
      why: public은 어디서나 됩니다.
      values:
      - 허용
      - '-'
    - action: 다른 패키지 코드에서 접근
      why: import 후 접근할 수 있습니다.
      values:
      - 허용
      - 허용
  - option: default
    stages:
    - action: 같은 패키지 코드에서 접근
      why: 같은 패키지까지 허용합니다.
      values:
      - 허용
      - '-'
    - action: 다른 패키지 코드에서 접근
      why: 패키지 밖에서는 보이지 않습니다.
      values:
      - 허용
      - 컴파일 오류
  - option: private
    stages:
    - action: 같은 패키지 코드에서 접근
      why: 같은 클래스 밖이라 불가합니다.
      values:
      - 컴파일 오류
      - '-'
    - action: 다른 패키지 코드에서 접근
      why: 당연히 불가합니다.
      values:
      - 컴파일 오류
      - 컴파일 오류
review:
  title: 계좌 잔액 변경
  requestLabel: 요청 코드
  resultLabel: 처리 결과
  examples:
  - condition: public balance 필드
    input: account.balance = -5000;
    output: 잔액 -5000원으로 저장
    explanation: 검증할 기회 없이 필드가 바로 바뀝니다.
  - condition: private balance + withdraw()
    input: account.withdraw(5000);   // 잔액 3000
    output: 출금 거절 (잔액 부족)
    explanation: withdraw 안에서 잔액을 검사하고 외부는 필드에 직접 접근할 수 없습니다.
widgets:
  packages:
    type: choice
    title: 다른 패키지 클래스 사용
    options:
    - label: import 사용
      tone: ok
      code: 'package com.shop.app;

        import com.shop.order.Order;


        Order o = new Order();'
      note: 클래스 이름만으로 사용할 수 있습니다.
    - label: 전체 이름
      tone: info
      code: com.shop.order.Order o = new com.shop.order.Order();
      note: 이름이 같은 두 클래스를 함께 쓸 때 사용합니다.
    - label: import 누락
      tone: bad
      code: 'package com.shop.app;

        Order o = new Order();   // cannot find symbol'
      note: 다른 패키지의 클래스를 찾지 못합니다.
  scope:
    type: matrix
    title: 접근 가능 범위
    rows:
    - private
    - default
    - protected
    - public
    cols:
    - 같은 클래스
    - 같은 패키지
    - 다른 패키지 자식
    - 다른 패키지
    cells:
    - row: 0
      col: 0
      items:
      - O
      tone: ok
      note: 클래스 안에서만.
    - row: 0
      col: 1
      items:
      - X
      tone: bad
      note: 같은 패키지도 불가.
    - row: 0
      col: 2
      items:
      - X
      tone: bad
      note: 자식도 불가.
    - row: 0
      col: 3
      items:
      - X
      tone: bad
      note: 불가.
    - row: 1
      col: 0
      items:
      - O
      tone: ok
      note: 가능.
    - row: 1
      col: 1
      items:
      - O
      tone: ok
      note: package-private.
    - row: 1
      col: 2
      items:
      - X
      tone: bad
      note: 다른 패키지면 자식도 불가.
    - row: 1
      col: 3
      items:
      - X
      tone: bad
      note: 불가.
    - row: 2
      col: 0
      items:
      - O
      tone: ok
      note: 가능.
    - row: 2
      col: 1
      items:
      - O
      tone: ok
      note: 가능.
    - row: 2
      col: 2
      items:
      - O
      tone: ok
      note: 상속 관계면 허용.
    - row: 2
      col: 3
      items:
      - X
      tone: bad
      note: 불가.
    - row: 3
      col: 0
      items:
      - O
      tone: ok
      note: 가능.
    - row: 3
      col: 1
      items:
      - O
      tone: ok
      note: 가능.
    - row: 3
      col: 2
      items:
      - O
      tone: ok
      note: 가능.
    - row: 3
      col: 3
      items:
      - O
      tone: ok
      note: 어디서나.
  encapsulation:
    type: sequence
    title: 스피커 볼륨 변경
    actors:
    - 외부 코드
    - Speaker
    - volume 필드
    variants:
    - label: public 필드
      steps:
      - from: 0
        to: 2
        label: speaker.volume = 300
        tone: bad
        note: 검증 없이 바로 대입됩니다.
      - from: 2
        to: 2
        label: volume 300 (최대 100 위반)
        tone: bad
        note: 객체가 잘못된 상태입니다.
    - label: private + 메서드
      steps:
      - from: 0
        to: 2
        label: speaker.volume = 300
        tone: bad
        note: 컴파일 오류로 막힙니다.
      - from: 0
        to: 1
        label: speaker.volumeUp()
        note: 공개된 메서드만 쓸 수 있습니다.
      - from: 1
        to: 2
        label: 100 이하일 때만 +10
        tone: ok
        note: 규칙을 메서드 안에서 지킵니다.
  minimize:
    type: choice
    title: 공개 범위 정하기
    options:
    - label: 외부 기능
      tone: ok
      facts:
      - - 접근 제어자
        - public
      - - 예
        - deposit(), withdraw(), getBalance()
      note: 꼭 필요한 동작만 엽니다.
    - label: 내부 계산
      tone: ok
      facts:
      - - 접근 제어자
        - private
      - - 예
        - validateAmount(), calcFee()
      note: 자유롭게 바꿀 수 있습니다.
    - label: 패키지 내부 협력
      tone: info
      facts:
      - - 접근 제어자
        - default
      - - 예
        - 같은 패키지의 OrderValidator
      note: 패키지 밖에는 숨깁니다.
pitfalls:
- title: 외부에서 객체 상태가 깨짐
  symptom: 재고가 음수인 상품이 생깁니다.
  cause: 필드가 public이라 어디서든 바로 바꿀 수 있습니다.
  fix: 필드를 private으로 하고 검증하는 메서드로만 바꾸게 합니다.
- title: 모든 필드에 setter 생성
  symptom: 객체가 어디서 어떻게 바뀌는지 추적하기 어렵습니다.
  cause: 습관적으로 setter를 열어 캡슐화가 사라졌습니다.
  fix: 의미 있는 동작 메서드(changeAddress, cancel)만 공개합니다.
- title: 다른 패키지에서 protected 메서드 호출 실패
  symptom: 자식 클래스가 아닌 곳에서 protected 메서드를 쓸 수 없습니다.
  cause: protected는 다른 패키지에서는 자식 클래스에만 열립니다.
  fix: 공개가 필요하면 public으로, 아니면 상속 구조 안에서만 사용합니다.
quiz:
- q: 아무 접근 제어자도 쓰지 않은 필드의 접근 범위는?
  options:
  - 클래스 안
  - 어디서나
  - 자식 클래스만
  - 같은 패키지
  answer: 3
  why: default(package-private)입니다.
- q: 다른 패키지의 자식 클래스가 접근할 수 있는 가장 좁은 제어자는?
  options:
  - private
  - default
  - public
  - protected
  answer: 3
  why: protected는 다른 패키지의 자식에게 열립니다.
- q: 캡슐화의 주된 목적은?
  options:
  - 실행 속도
  - 메모리 절약
  - 상속 금지
  - 객체 상태를 잘못 바꾸지 못하게 보호
  answer: 3
  why: 검증된 메서드로만 상태를 바꾸게 합니다.
checks:
- '패키지: 클래스 묶음, 폴더 구조와 일치, 다른 패키지는 import'
- '접근 범위: private < default < protected < public'
- 'protected: 같은 패키지 + 다른 패키지의 자식 클래스'
- '캡슐화: 필드는 private, 검증하는 메서드로만 상태 변경'
- '공개 최소화: 꼭 필요한 기능만 public, 내부 계산은 private'
---

> **짧은 답변 가이드**  
> 접근 제어자는 private(클래스 안), default(같은 패키지), protected(같은 패키지 + 자식 클래스), public(어디서나) 순으로 공개 범위를 넓힙니다. 필드를 private으로 숨기고 검증이 들어간 메서드로만 상태를 바꾸게 하면, 외부 코드가 객체를 잘못된 상태로 만드는 것을 컴파일 단계에서 막을 수 있습니다.

## 패키지와 import

패키지는 클래스를 폴더처럼 묶는 단위로, 파일 첫 줄의 `package com.shop.order;`가 소속을 정하고 실제 폴더 구조와 일치해야 합니다. 이름이 같은 클래스도 패키지가 다르면 구분되며, 전체 이름은 `com.shop.order.Order`처럼 패키지를 포함합니다. 다른 패키지의 클래스를 쓰려면 `import`를 선언하고, `java.lang`(String, Math 등)은 자동으로 import됩니다. 패키지 이름은 보통 도메인을 뒤집어 씁니다.

::lab(w:packages)

## 네 가지 접근 제어자

접근 제어자는 클래스, 필드, 메서드, 생성자 앞에 붙어 외부에서 접근할 수 있는 범위를 정합니다. `private`은 같은 클래스 안, 아무것도 안 쓴 `default`(package-private)는 같은 패키지 안, `protected`는 같은 패키지와 다른 패키지의 자식 클래스, `public`은 모든 곳에서 접근할 수 있습니다. 최상위 클래스에는 public과 default만 쓸 수 있고, public 클래스는 파일 이름과 같아야 하며 파일당 하나입니다.

::lab(w:scope)

다른 패키지의 코드가 접근 제어자별로 필드에 접근할 때의 결과를 비교해 보세요.

::lab(case)

## 캡슐화 — 상태를 보호하기

스피커 볼륨이 0~100이어야 하는데 필드가 public이면 누구나 `speaker.volume = 300`을 넣을 수 있습니다. 필드를 private으로 바꾸고 `volumeUp()`처럼 규칙을 검사하는 메서드만 공개하면 잘못된 값이 들어갈 길이 사라집니다. 은행 계좌의 잔액도 `deposit`, `withdraw`로만 바꾸게 해 음수 입금이나 잔액 초과 출금을 막습니다. 무조건 getter·setter를 모두 여는 것은 필드를 public으로 둔 것과 크게 다르지 않습니다.

::lab(w:encapsulation)

계좌 잔액을 바꾸는 방법에 따라 잘못된 요청이 어떻게 처리되는지 확인해 보세요.

::lab(review)

## 공개 범위는 최소로

외부에 공개한 필드·메서드는 다른 코드가 의존하므로 나중에 바꾸기 어렵습니다. 내부 계산용 메서드는 private으로 두고, 꼭 필요한 기능만 public으로 엽니다. 같은 패키지 안에서만 협력하는 클래스는 default로 두어 패키지 밖에 노출하지 않을 수 있습니다. 공개 범위가 좁을수록 내부 구현을 자유롭게 바꿀 수 있습니다.

::lab(w:minimize)

## 꼬리질문과 해설

### getter와 setter는 언제 만들어야 할까?

외부에서 정말 읽어야 하는 값만 getter를 만들고, setter 대신 changeAddress처럼 의도가 드러나는 메서드를 둡니다. 불변 객체라면 setter가 없습니다.

### 최상위 클래스에 private을 쓸 수 없는 이유는?

최상위 클래스는 패키지에 속하므로 같은 패키지(default) 또는 전체(public) 공개만 의미가 있습니다. 중첩 클래스는 private으로 선언할 수 있습니다.
