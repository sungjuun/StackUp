---
slug: "java-oop-procedural"
title: "절차 지향 코드를 객체 지향으로 바꾸면 무엇이 달라질까?"
category: "Java"
summary: "변수와 메서드가 흩어진 절차 지향 코드를 데이터 묶기, 메서드 추출, 데이터와 기능 합치기 순서로 리팩터링합니다. 인스턴스 메서드가 자기 필드를 찾는 원리와 변경이 한 곳에 모이는 효과를 시각화로 확인합니다."
minutes: 10
date: "2026-12-11"
published: true
tags: ["객체 지향 프로그래밍", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 기본편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EA%B8%B0%EB%B3%B8%ED%8E%B8"], ["The Java Tutorials - Object-Oriented Programming Concepts", "https://docs.oracle.com/javase/tutorial/java/concepts/index.html"], ["JLS 8.4.3.2 static Methods", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.3.2"]]
section: ["java-basic", "객체 지향 프로그래밍", 10]
exercise:
  title: '요구사항 변경: 최대 온도 30도 제한'
  input: 코드 구조
  labels:
  - 수정한 위치
  - main 변경
  - 빠뜨릴 위험
  scenarios:
  - option: 절차 지향 (main에 모든 로직)
    stages:
    - action: 온도 올리는 코드 검색
      why: targetTemp += 1 이 main 곳곳에 복사되어 있어 모든 위치를 찾아야 합니다.
      values:
      - main 3곳
      - 직접 수정
      - 높음
    - action: 각 위치에 if (targetTemp < 30) 추가
      why: 같은 검사를 세 번 반복해 붙입니다. 나중에 한 곳만 고치는 일이 생기기 쉽습니다.
      values:
      - main 3곳
      - 직접 수정
      - 높음
  - option: 메서드 추출 (static 메서드 + 데이터 클래스)
    stages:
    - action: raise(ThermostatData d) 수정
      why: 로직이 한 메서드에 모여 한 곳만 고치면 됩니다.
      values:
      - raise 메서드 1곳
      - 없음
      - 낮음
    - action: 하지만 d.targetTemp += 5 같은 직접 수정이 남아 있음
      why: 데이터가 외부에 열려 있어 메서드를 거치지 않는 코드는 제한을 우회합니다.
      values:
      - raise 메서드 1곳
      - 없음
      - 중간
  - option: 객체 지향 (Thermostat 클래스)
    stages:
    - action: Thermostat.raise() 수정
      why: 데이터와 그 데이터를 바꾸는 기능이 같은 클래스에 있어 변경 지점이 자연스럽게 하나입니다.
      values:
      - Thermostat 1곳
      - 없음
      - 낮음
    - action: 필드를 private으로 막으면 우회 불가
      why: 6장 접근 제어자로 필드를 숨기면 외부는 raise()로만 온도를 바꿀 수 있습니다.
      values:
      - Thermostat 1곳
      - 없음
      - 거의 없음
review:
  title: static 메서드와 인스턴스 메서드 호출
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 인스턴스 메서드를 클래스 이름으로 호출
    input: |-
      class Thermostat {
          int targetTemp = 20;
          void raise() { targetTemp++; }
      }
      Thermostat.raise();
    output: '컴파일 오류: non-static method cannot be referenced from a static context'
    explanation: raise()는 어떤 인스턴스의 targetTemp를 올릴지 알아야 하므로 반드시 객체를 통해 호출해야 합니다.
  - condition: 두 객체에 각각 호출
    input: |-
      Thermostat living = new Thermostat();
      Thermostat bed = new Thermostat();
      living.raise(); living.raise();
      bed.raise();
      System.out.println(living.targetTemp + " " + bed.targetTemp);
    output: 22 21
    explanation: 메서드 코드는 하나지만 호출한 객체의 필드만 바뀝니다.
  - condition: static 메서드에 데이터를 넘김
    input: |-
      static void raise(ThermostatData d) { d.targetTemp++; }
      ThermostatData data = new ThermostatData();
      raise(data);
      System.out.println(data.targetTemp);
    output: '21'
    explanation: 참조값이 전달되어 같은 인스턴스의 필드가 바뀝니다. 동작하지만 데이터와 기능이 서로 다른 곳에 있습니다.
widgets:
  steps:
    type: choice
    title: 리팩터링 네 단계
    prompt: 같은 온도 조절기 프로그램을 단계별로 바꿔 봅니다.
    options:
    - label: 1. 변수와 main
      badge: 절차 지향
      tone: bad
      code: |-
        boolean power = false;
        int targetTemp = 20;
        power = true;
        targetTemp += 1;
        System.out.println("설정 온도: " + targetTemp);
      note: 상태도 동작도 main에 흩어져 있습니다. 같은 동작이 필요하면 코드를 복사하게 됩니다.
    - label: 2. 데이터 묶기
      badge: 데이터 클래스
      tone: warn
      code: |-
        class ThermostatData {
            boolean power;
            int targetTemp = 20;
        }
        ThermostatData d = new ThermostatData();
        d.targetTemp += 1;
      note: 관련 변수를 하나의 타입으로 묶었습니다. 하지만 동작은 여전히 main에 있습니다.
    - label: 3. 메서드 추출
      badge: static 메서드
      tone: warn
      code: |-
        static void turnOn(ThermostatData d) { d.power = true; }
        static void raise(ThermostatData d) { d.targetTemp++; }
        turnOn(d);
        raise(d);
      note: 동작에 이름이 붙고 중복이 사라졌습니다. 다만 데이터와 기능이 다른 클래스에 있어 데이터 구조가 바뀌면 두 곳을 함께 고쳐야 합니다.
    - label: 4. 데이터와 기능 합치기
      badge: 객체 지향
      tone: ok
      code: |-
        class Thermostat {
            boolean power;
            int targetTemp = 20;
            void turnOn() { power = true; }
            void raise() { targetTemp++; }
        }
        Thermostat t = new Thermostat();
        t.turnOn();
        t.raise();
      note: 온도 조절기가 스스로 켜고 온도를 올립니다. main은 무엇을 할지만 말하고 어떻게 하는지는 몰라도 됩니다.
  self:
    type: sequence
    title: 인스턴스 메서드는 자기 필드를 어떻게 찾을까
    actors:
    - main
    - 변수 living
    - Thermostat 코드
    - 힙 인스턴스 x001
    variants:
    - label: living.raise()
      steps:
      - from: 0
        to: 1
        label: living 읽기
        note: 참조값 x001을 꺼냅니다.
      - from: 1
        to: 2
        label: raise() 호출 + 참조값 x001 전달
        note: 메서드 코드는 클래스에 하나뿐입니다. 호출할 때 어떤 객체인지(this)가 함께 넘어갑니다.
      - from: 2
        to: 3
        label: this.targetTemp++
        tone: ok
        note: 본문의 targetTemp는 this.targetTemp입니다. x001의 필드만 21이 됩니다.
    - label: Thermostat.raise()
      steps:
      - from: 0
        to: 2
        label: 클래스 이름으로 호출
        note: 넘길 참조값이 없습니다.
      - from: 2
        to: 2
        label: this가 없음
        tone: bad
        note: 어떤 인스턴스의 필드를 바꿀지 알 수 없어 컴파일러가 막습니다.
  compare:
    type: matrix
    title: 절차 지향과 객체 지향
    rows:
    - 절차 지향
    - 객체 지향
    cols:
    - 관심사
    - 데이터와 기능
    - 변경 영향
    cells:
    - row: 0
      col: 0
      items:
      - 어떤 순서로 실행할까
      note: 처리 흐름을 위에서 아래로 나열하는 데 집중합니다.
    - row: 0
      col: 1
      items:
      - 분리
      tone: warn
      note: 데이터는 변수나 데이터 클래스에, 기능은 별도 함수에 있습니다.
    - row: 0
      col: 2
      items:
      - 데이터 구조가 바뀌면 여러 함수 수정
      tone: bad
      note: 데이터를 쓰는 함수가 흩어져 있으면 영향 범위를 찾기 어렵습니다.
    - row: 1
      col: 0
      items:
      - 무엇이 책임질까
      note: 프로그램을 역할을 가진 객체들의 협력으로 봅니다.
    - row: 1
      col: 1
      items:
      - 한 클래스에 함께
      tone: ok
      note: 자기 데이터를 다루는 기능은 그 데이터를 가진 객체가 제공합니다.
    - row: 1
      col: 2
      items:
      - 해당 클래스 안에서 끝남
      tone: ok
      note: 사용하는 쪽은 메서드 이름만 알면 되므로 내부를 바꿔도 영향이 적습니다.
pitfalls:
- title: 모든 메서드에 static을 붙임
  symptom: 클래스는 만들었지만 static 메서드에 데이터 객체를 계속 넘기고 있습니다.
  cause: 입문 단계의 main 중심 습관이 남아 데이터와 기능이 분리된 상태입니다.
  fix: 특정 객체의 상태를 쓰는 메서드라면 그 클래스의 인스턴스 메서드로 옮깁니다.
- title: 외부에서 필드를 직접 수정
  symptom: raise()에 넣은 30도 제한이 어떤 코드에서는 지켜지지 않습니다.
  cause: t.targetTemp = 50 처럼 메서드를 거치지 않고 필드를 바꾸는 코드가 있습니다.
  fix: 필드를 private으로 막고 메서드로만 상태를 바꾸게 합니다(캡슐화).
- title: 객체 지향과 절차 지향을 대립으로 이해
  symptom: 객체 지향 코드에는 순서가 없다고 생각합니다.
  cause: 메서드 안의 코드는 여전히 위에서 아래로 실행됩니다.
  fix: 차이는 실행 방식이 아니라 코드를 무엇을 중심으로 나누는가에 있다고 이해합니다.
quiz:
- q: 인스턴스 메서드 안에서 필드 이름만 쓰면 실제로 어떤 필드에 접근하나?
  options:
  - 가장 먼저 만든 객체의 필드
  - 메서드를 호출한 객체(this)의 필드
  - 모든 객체의 필드
  - static 필드
  answer: 1
  why: 호출할 때 넘어간 참조값이 this가 되고, 필드 이름은 this.필드로 해석됩니다.
- q: 데이터와 그 데이터를 다루는 기능을 한 클래스에 두면 얻는 가장 큰 이점은?
  options:
  - 실행 속도가 빨라진다
  - 메모리를 덜 쓴다
  - 변경이 한 곳에 모이고 사용하는 쪽이 내부를 몰라도 된다
  - static을 쓸 수 없게 된다
  answer: 2
  why: 관련 변경이 클래스 안에서 끝나고, 외부는 메서드 이름으로만 소통합니다.
- q: 메서드 코드는 객체를 만들 때마다 복사될까?
  options:
  - 예, 객체마다 따로 있다
  - 아니요, 클래스에 한 벌만 있다
  answer: 1
  why: 필드는 인스턴스마다 있지만 메서드 코드는 메서드 영역에 한 벌만 있고, 호출 시 this로 대상을 구분합니다.
checks:
- '절차 지향: 실행 순서 중심 / 객체 지향: 책임을 가진 객체 중심'
- '데이터 묶기 → 메서드 추출 → 데이터와 기능 합치기 순으로 리팩터링'
- '인스턴스 메서드는 호출한 객체의 참조값(this)을 받아 그 필드를 다룬다'
- '메서드 코드는 클래스에 한 벌, 필드는 인스턴스마다'
- '사용하는 쪽은 메서드 이름만 알면 되고 내부 변경의 영향을 덜 받는다'
---

> **짧은 답변 가이드**  
> 절차 지향은 "어떤 순서로 처리할까"를 중심으로 코드를 나누고, 객체 지향은 "누가 이 일을 책임질까"를 중심으로 나눕니다. 데이터와 그 데이터를 다루는 기능을 한 클래스에 두면 인스턴스 메서드가 호출한 객체(this)의 필드를 직접 다루고, 요구사항이 바뀌어도 그 클래스 안에서 수정이 끝납니다. 사용하는 쪽은 메서드 이름만 알면 됩니다.

이 장은 『김영한의 실전 자바 - 기본편』 3장(객체 지향 프로그래밍)의 흐름을 따라, 다른 예제(온도 조절기)로 직접 다시 정리했습니다. 앞 장의 [클래스와 객체](/articles/java-class-object)에서 데이터를 묶는 방법을 봤다면, 이번에는 기능까지 함께 묶습니다.

## 절차 지향으로 시작하기

전원과 설정 온도를 가진 온도 조절기를 만든다고 해 봅시다. 처음에는 `power`, `targetTemp` 변수를 main에 두고 켜기, 온도 올리기, 상태 출력 코드를 순서대로 씁니다. 동작이 단순할 때는 문제없지만 같은 동작이 여러 번 필요해지면 코드가 복사되고, 거실과 침실처럼 조절기가 둘이 되면 변수도 두 벌이 됩니다.

이 코드를 네 단계에 걸쳐 바꿔 봅니다. 각 단계를 눌러 코드와 남은 문제를 비교해 보세요.

::lab(w:steps)

## 데이터 묶기와 메서드 추출

2단계에서 관련 변수를 `ThermostatData`로 묶으면 조절기가 늘어나도 객체만 하나 더 만들면 됩니다. 3단계에서 켜기와 온도 올리기를 `turnOn(d)`, `raise(d)`라는 메서드로 뽑으면 중복이 사라지고 코드에 이름이 붙습니다. 참조값이 넘어가므로 메서드 안에서 바꾼 필드는 호출한 쪽에서도 보입니다([참조형과 메서드 호출](/articles/java-primitive-reference) 참고).

그래도 아직 데이터는 `ThermostatData`에, 기능은 main이 있는 클래스에 따로 있습니다. 필드 이름이 바뀌면 두 클래스를 같이 고쳐야 하고, 누군가 `d.targetTemp += 5`처럼 메서드를 거치지 않고 데이터를 바꿀 수도 있습니다.

## 데이터와 기능을 한 클래스로

4단계에서는 기능을 데이터가 있는 클래스 안으로 옮기고 `static`을 뺍니다.

```java
public class Thermostat {
    boolean power;
    int targetTemp = 20;

    void turnOn() { power = true; }
    void raise() { targetTemp++; }
    void show() { System.out.println((power ? "ON " : "OFF ") + targetTemp + "도"); }
}
```

`static`이 없는 메서드를 **인스턴스 메서드**라고 합니다. 메서드 코드는 클래스에 한 벌뿐인데, `living.raise()`처럼 객체를 통해 호출하면 그 객체의 참조값이 함께 넘어가 `this`가 됩니다. 본문의 `targetTemp`는 사실 `this.targetTemp`입니다. 반대로 클래스 이름으로 호출하면 대상 객체가 없어 컴파일러가 막습니다.

::lab(w:self)

아래 예제의 출력을 예상해 보세요. 같은 메서드 코드라도 호출한 객체의 필드만 바뀝니다.

::lab(review)

## 변경이 한 곳에 모이는 효과

이제 "설정 온도는 30도를 넘을 수 없다"는 요구사항이 추가되었다고 합시다. 세 가지 구조에서 어디를 고쳐야 하고 무엇을 빠뜨릴 위험이 있는지 따라가 보세요.

::lab(case)

객체 지향 구조에서는 수정이 `Thermostat` 안에서 끝납니다. 남은 구멍은 외부에서 필드를 직접 바꾸는 코드인데, 이것은 6장 [접근 제어자와 캡슐화](/articles/java-access-modifier)에서 `private`으로 막습니다.

## 절차 지향과 객체 지향 비교

두 방식은 대립하는 것이 아니라 코드를 나누는 기준이 다릅니다. 객체 지향 코드도 메서드 안에서는 위에서 아래로 실행됩니다. 칸을 눌러 차이를 정리해 보세요.

::lab(w:compare)

## 꼬리질문과 해설

### 그럼 static 메서드는 언제 쓰나?

인스턴스의 상태가 필요 없는 기능, 예를 들어 `Math.max`처럼 입력만으로 결과가 정해지는 유틸리티 메서드에 씁니다. 자세한 기준은 7장 [static 변수와 메서드](/articles/java-static-memory)에서 다룹니다.

### 객체를 만들 때마다 기본 온도를 다르게 주려면?

필드 초기값 대신 객체를 만드는 순간 값을 받는 생성자를 씁니다. 다음 장 [생성자와 this](/articles/java-constructor-this)로 이어집니다.
