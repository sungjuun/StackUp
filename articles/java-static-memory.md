---
slug: "java-static-memory"
title: "static 변수는 왜 모든 객체가 같은 값을 볼까?"
category: "Java"
summary: "자바 메모리는 클래스 정보가 있는 메서드 영역, 메서드 호출이 쌓이는 스택, 객체가 사는 힙으로 나뉩니다. static이 어디에 저장되어 공유되는지 봅니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["메모리 구조와 static", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["Understanding Class Members (Oracle Java Tutorials)", "https://docs.oracle.com/javase/tutorial/java/javaOO/classvars.html"]]
section: ["java", "JVM과 메모리", 30]
exercise:
  title: 생성 개수 세기 실습
  input: count 선언
  labels:
  - a가 본 count
  - c 생성 후 count
  scenarios:
  - option: int count
    stages:
    - action: new Counter() 3번
      why: 객체마다 count가 따로 생깁니다.
      values:
      - '1'
      - '1'
    - action: 개수 확인
      why: 각자 한 번씩만 증가했습니다.
      values:
      - '1'
      - 1 (실패)
  - option: static int count
    stages:
    - action: new Counter() 3번
      why: 클래스의 count 하나를 증가시킵니다.
      values:
      - '3'
      - '3'
    - action: Counter.count 확인
      why: 모든 인스턴스가 공유합니다.
      values:
      - '3'
      - 3 (성공)
review:
  title: static 메서드 컴파일
  requestLabel: 메서드 코드
  resultLabel: 컴파일 결과
  examples:
  - condition: this 사용
    input: static void reset() { this.count = 0; }
    output: 컴파일 오류
    explanation: static 메서드에는 현재 인스턴스가 없어 this를 쓸 수 없습니다.
  - condition: static 변수 사용
    input: static void reset() { Counter.count = 0; }
    output: 성공
    explanation: 클래스에 속한 변수라 인스턴스 없이 접근합니다.
widgets:
  areas:
    type: matrix
    title: 메모리 영역
    rows:
    - 메서드 영역
    - 스택
    - 힙
    cols:
    - 저장하는 것
    - 생명 주기
    - 공유
    cells:
    - row: 0
      col: 0
      items:
      - 클래스 코드, static 변수, 상수
      tone: info
      note: 클래스 정보입니다.
    - row: 0
      col: 1
      items:
      - 클래스 로딩 ~ 종료
      tone: info
      note: 프로그램 내내 유지됩니다.
    - row: 0
      col: 2
      items:
      - 모든 스레드
      tone: warn
      note: 동시 수정에 주의합니다.
    - row: 1
      col: 0
      items:
      - 지역 변수, 매개변수
      tone: info
      note: 스택 프레임 단위.
    - row: 1
      col: 1
      items:
      - 메서드 호출 ~ 종료
      tone: info
      note: 끝나면 바로 제거됩니다.
    - row: 1
      col: 2
      items:
      - 스레드별
      tone: ok
      note: 다른 스레드와 공유하지 않습니다.
    - row: 2
      col: 0
      items:
      - 객체, 배열
      tone: info
      note: new로 생성합니다.
    - row: 2
      col: 1
      items:
      - 참조가 없어질 때까지
      tone: info
      note: GC가 정리합니다.
    - row: 2
      col: 2
      items:
      - 모든 스레드
      tone: warn
      note: 참조를 가진 곳에서 접근합니다.
  stack:
    type: sequence
    title: 호출 스택
    actors:
    - main 프레임
    - method1 프레임
    - method2 프레임
    variants:
    - label: 쌓이고 사라짐
      steps:
      - from: 0
        to: 1
        label: method1(10) 호출
        note: 프레임이 쌓이고 매개변수가 생깁니다.
      - from: 1
        to: 2
        label: method2() 호출
        note: 가장 위에 쌓입니다.
      - from: 2
        to: 1
        label: method2 종료
        tone: info
        note: 가장 나중 프레임부터 제거됩니다.
      - from: 1
        to: 0
        label: method1 종료
        tone: ok
        note: 지역 변수도 함께 사라집니다.
  shared:
    type: sequence
    title: 객체 3개 생성 후 count
    actors:
    - Counter 클래스
    - 인스턴스 a
    - 인스턴스 b
    - 인스턴스 c
    variants:
    - label: 인스턴스 변수
      steps:
      - from: 1
        to: 1
        label: a.count = 1
        note: a만의 변수입니다.
      - from: 2
        to: 2
        label: b.count = 1
        note: b는 새 변수 0에서 시작합니다.
      - from: 3
        to: 3
        label: c.count = 1
        tone: bad
        note: 생성 개수를 셀 수 없습니다.
    - label: static 변수
      steps:
      - from: 1
        to: 0
        label: Counter.count = 1
        note: 클래스에 하나뿐인 변수입니다.
      - from: 2
        to: 0
        label: Counter.count = 2
        note: 같은 변수를 증가시킵니다.
      - from: 3
        to: 0
        label: Counter.count = 3
        tone: ok
        note: 모든 인스턴스가 공유합니다.
  staticmethod:
    type: choice
    title: static 메서드 안에서
    options:
    - label: static 멤버 사용
      tone: ok
      code: 'static int count;

        static void print() { System.out.println(count); }'
      note: 클래스에 하나뿐인 멤버라 접근할 수 있습니다.
    - label: 인스턴스 변수 사용
      tone: bad
      code: 'int value;

        static void print() { System.out.println(value); }

        // non-static variable cannot be referenced'
      note: 어느 인스턴스의 value인지 알 수 없습니다.
    - label: 매개변수로 인스턴스 전달
      tone: ok
      code: static void print(Data d) { System.out.println(d.value); }
      note: 참조를 받으면 그 인스턴스의 멤버를 쓸 수 있습니다.
pitfalls:
- title: 모든 사용자의 데이터가 섞임
  symptom: 한 사용자의 장바구니가 다른 사용자에게 보입니다.
  cause: 요청마다 달라야 할 데이터를 static 변수에 저장했습니다.
  fix: 인스턴스 변수나 지역 변수로 옮기고 static은 공유 상수 위주로 씁니다.
- title: static 메서드에서 컴파일 오류
  symptom: non-static variable cannot be referenced 오류가 납니다.
  cause: static 메서드에서 인스턴스 멤버에 접근했습니다.
  fix: 인스턴스를 매개변수로 받거나 인스턴스 메서드로 바꿉니다.
- title: StackOverflowError
  symptom: 재귀 호출 중 프로그램이 오류로 종료됩니다.
  cause: 종료 조건이 없어 스택 프레임이 끝없이 쌓였습니다.
  fix: 종료 조건을 확인하고 깊은 재귀는 반복문으로 바꿉니다.
quiz:
- q: new로 만든 객체가 저장되는 영역은?
  options:
  - 스택
  - 메서드 영역
  - 힙
  - 레지스터
  answer: 2
  why: 객체와 배열은 힙에 저장됩니다.
- q: static 변수의 특징은?
  options:
  - 클래스에 하나, 모든 인스턴스 공유
  - 객체마다 하나
  - 메서드 종료 시 사라짐
  - 스레드마다 하나
  answer: 0
  why: 메서드 영역에 하나만 있습니다.
- q: static 메서드에서 사용할 수 없는 것은?
  options:
  - static 변수
  - 매개변수
  - this
  - 다른 static 메서드
  answer: 2
  why: 호출 대상 인스턴스가 없습니다.
checks:
- '메서드 영역: 클래스 정보·static 변수, 프로그램 내내 공유'
- '스택: 메서드 호출마다 프레임, 지역 변수·매개변수, 후입선출'
- '힙: new로 만든 객체·배열, 참조가 없으면 GC'
- 'static 변수: 클래스에 하나, 클래스 이름으로 접근'
- 'static 메서드: 인스턴스 없이 호출, 인스턴스 멤버·this 사용 불가'
---

> **짧은 답변 가이드**  
> 인스턴스 변수는 new로 만든 객체마다 힙에 따로 생기지만, static 변수는 클래스에 하나만 있어 모든 인스턴스가 같은 값을 공유합니다. 메서드가 호출되면 지역 변수와 매개변수가 스택 프레임에 쌓였다가 끝나면 사라지고, static 메서드는 인스턴스 없이 호출되므로 인스턴스 변수와 this를 쓸 수 없습니다.

## 세 가지 메모리 영역

자바 프로그램이 실행되면 메모리는 크게 세 영역으로 나뉩니다. 메서드 영역에는 클래스의 코드, 상수, static 변수 같은 클래스 정보가 프로그램 전체에서 공유되도록 올라갑니다. 스택 영역은 스레드마다 하나씩 있고 메서드를 호출할 때마다 지역 변수와 매개변수를 담은 스택 프레임이 쌓였다가 메서드가 끝나면 제거됩니다. 힙 영역에는 new로 만든 객체와 배열이 저장되고, 더 이상 참조되지 않으면 GC가 정리합니다.

::lab(w:areas)

## 스택 프레임과 메서드 호출

main이 method1을, method1이 method2를 호출하면 스택에 main → method1 → method2 프레임이 차례로 쌓입니다. method2가 끝나면 그 프레임이 먼저 사라지고(후입선출), 그 안의 지역 변수도 함께 사라집니다. 지역 변수가 객체를 가리키고 있었다면 프레임이 사라져도 객체는 힙에 남지만, 다른 참조가 없으면 GC 대상이 됩니다. 재귀가 끝나지 않으면 프레임이 계속 쌓여 `StackOverflowError`가 납니다.

::lab(w:stack)

## static 변수 — 클래스에 하나

객체를 몇 개 만들었는지 세려고 인스턴스 변수 `count`를 생성자에서 증가시키면 객체마다 자기 count를 가져 항상 1이 됩니다. `static int count`로 선언하면 메서드 영역에 하나만 있어 모든 인스턴스가 같은 변수를 증가시킵니다. static 변수는 `Counter.count`처럼 클래스 이름으로 접근하며, 클래스가 로딩될 때 생겨 프로그램이 끝날 때까지 유지됩니다.

::lab(w:shared)

객체 3개를 만들면서 count를 인스턴스 변수와 static 변수로 선언했을 때를 비교해 보세요.

::lab(case)

## static 메서드의 제약과 용도

static 메서드는 객체 없이 `Math.max(a, b)`처럼 클래스 이름으로 호출합니다. 호출할 때 어떤 인스턴스인지 정해지지 않으므로 인스턴스 변수, 인스턴스 메서드, this를 쓸 수 없고 static 멤버와 매개변수만 사용할 수 있습니다. 상태 없이 입력만으로 결과를 내는 유틸리티 기능에 적합합니다. `main`이 static인 이유도 객체를 만들기 전에 프로그램을 시작해야 하기 때문입니다.

::lab(w:staticmethod)

static 메서드 안에서 어떤 멤버를 쓸 수 있는지 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### static final 상수는 언제 쓸까?

모든 인스턴스가 같은 값을 쓰고 바뀌지 않는 값, 예를 들어 최대 접속자 수에 씁니다. 객체마다 복사본을 둘 필요가 없어 static으로 하나만 두고, 이름은 MAX_USERS처럼 대문자와 밑줄로 씁니다.

### 스택 프레임의 지역 변수가 가리키던 객체는 언제 정리될까?

프레임이 사라져도 객체는 힙에 남습니다. 다른 변수나 필드가 그 객체를 참조하지 않으면 GC가 적절한 시점에 회수합니다.
