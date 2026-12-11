---
slug: "java-enum"
title: "문자열 상수 대신 enum을 쓰면 무엇이 막힐까?"
category: "Java"
summary: "문자열과 int 상수로 등급을 표현할 때 생기는 오타·범위 문제, 타입 안전 열거형 패턴이 enum으로 발전한 과정, values·valueOf·ordinal 같은 주요 메서드, 필드와 메서드를 enum 안으로 옮겨 if 분기를 없애는 리팩토링을 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["열거형 ENUM", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["The Java Tutorials - Enum Types", "https://docs.oracle.com/javase/tutorial/java/javaOO/enum.html"], ["JLS 8.9 Enum Classes", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.9"]]
section: ["java-mid1", "열거형 - ENUM", 10]
exercise:
  title: 등급별 할인 계산 discount(grade, 10000)
  input: 등급 BASIC 5%, GOLD 10%, VIP 20%
  labels:
  - 넘긴 등급 값
  - 컴파일러 검사
  - 결과
  scenarios:
  - option: String 상수
    stages:
    - action: discount("GOLD", 10000)
      why: 정해진 문자열이면 정상 동작합니다.
      values:
      - '"GOLD"'
      - 통과 (String이면 무엇이든)
      - '1000'
    - action: discount("gold", 10000)
      why: 대소문자 오타도 String이라 컴파일러는 막지 못합니다.
      values:
      - '"gold"'
      - 통과
      - 0 (조용한 버그)
    - action: discount("DIAMOND", 10000)
      why: 존재하지 않는 등급도 그대로 들어옵니다.
      values:
      - '"DIAMOND"'
      - 통과
      - 0 또는 예외 처리 필요
  - option: enum Grade
    stages:
    - action: discount(Grade.GOLD, 10000)
      why: 매개변수 타입이 Grade라 정의된 상수만 넘길 수 있습니다.
      values:
      - Grade.GOLD
      - 통과
      - '1000'
    - action: discount(Grade.gold, 10000)
      why: 없는 상수는 컴파일 단계에서 막힙니다.
      values:
      - Grade.gold
      - cannot find symbol
      - 실행 전 차단
    - action: discount("GOLD", 10000)
      why: 문자열은 Grade 타입이 아니므로 넘길 수 없습니다.
      values:
      - '"GOLD"'
      - incompatible types
      - 실행 전 차단
review:
  title: enum 메서드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: values와 ordinal
    input: |-
      enum Grade { BASIC, GOLD, VIP }
      for (Grade g : Grade.values()) System.out.print(g + ":" + g.ordinal() + " ");
    output: 'BASIC:0 GOLD:1 VIP:2 '
    explanation: values()는 선언 순서대로 배열을 돌려주고 ordinal()은 0부터 시작하는 선언 순서입니다.
  - condition: valueOf 오타
    input: Grade.valueOf("Gold")
    output: IllegalArgumentException
    explanation: 이름이 정확히 같아야 합니다. 외부 입력을 변환할 때는 대소문자를 맞추고 예외를 처리합니다.
  - condition: enum 비교
    input: |-
      Grade a = Grade.valueOf("VIP");
      System.out.println(a == Grade.VIP);
    output: 'true'
    explanation: 각 상수는 JVM에 하나만 존재하는 싱글톤이라 ==로 비교해도 안전합니다.
  - condition: switch
    input: |-
      String label = switch (g) {
        case BASIC -> "일반"; case GOLD -> "골드"; case VIP -> "VIP";
      };
    output: g에 맞는 라벨
    explanation: 모든 상수를 다루면 default가 필요 없고, 상수를 추가하면 컴파일러가 빠진 case를 알려 줍니다.
widgets:
  evolve:
    type: sequence
    title: 상수가 enum이 되기까지
    actors:
    - 호출 코드
    - String 상수
    - 타입 안전 열거형 클래스
    - enum
    variants:
    - label: 단계별 개선
      steps:
      - from: 0
        to: 1
        label: 'static final String GOLD = "GOLD"'
        tone: bad
        note: 오타는 줄지만 매개변수가 String이라 상수를 안 쓰고 아무 문자열이나 넘겨도 막지 못합니다.
      - from: 1
        to: 2
        label: 'class Grade { static final Grade GOLD = new Grade(); private Grade() {} }'
        tone: warn
        note: 등급을 클래스 타입으로 만들고 생성자를 막아 미리 만든 인스턴스만 쓰게 합니다. 타입 안전하지만 코드가 길고 반복됩니다.
      - from: 2
        to: 3
        label: 'enum Grade { BASIC, GOLD, VIP }'
        tone: ok
        note: 같은 패턴을 언어가 문법으로 제공합니다. 각 상수는 Grade 인스턴스이고 생성자는 자동으로 private입니다.
  refactor:
    type: choice
    title: 할인 로직을 어디에 둘까?
    options:
    - label: 서비스에서 if 분기
      tone: bad
      code: |-
        int discount(Grade g, int price) {
            int pct;
            if (g == Grade.BASIC) pct = 5;
            else if (g == Grade.GOLD) pct = 10;
            else if (g == Grade.VIP) pct = 20;
            else pct = 0;
            return price * pct / 100;
        }
      note: 등급이 늘 때마다 이 메서드를 찾아 고쳐야 하고, 빠뜨려도 컴파일러가 알려 주지 않습니다.
    - label: enum에 필드 추가
      tone: info
      code: |-
        enum Grade {
            BASIC(5), GOLD(10), VIP(20);
            private final int pct;
            Grade(int pct) { this.pct = pct; }
            int pct() { return pct; }
        }
        // 서비스: price * g.pct() / 100
      note: 할인율 데이터가 등급 옆에 붙어 if가 사라집니다.
    - label: enum에 메서드까지 이동
      badge: 권장
      tone: ok
      code: |-
        enum Grade {
            BASIC(5), GOLD(10), VIP(20);
            private final int pct;
            Grade(int pct) { this.pct = pct; }
            int discount(int price) { return price * pct / 100; }
        }
        // 호출: Grade.VIP.discount(10000)
      note: 데이터를 가진 쪽이 계산까지 맡습니다. 새 등급은 상수 한 줄만 추가하면 됩니다.
  methods:
    type: matrix
    title: enum이 기본으로 제공하는 기능
    rows:
    - values()
    - valueOf(String)
    - name()
    - ordinal()
    cols:
    - 결과
    - 주의
    cells:
    - row: 0
      col: 0
      items:
      - Grade[] 선언 순서
      tone: ok
      note: 화면에 전체 등급 목록을 뿌릴 때 씁니다.
    - row: 0
      col: 1
      items:
      - 호출마다 배열 복사
      tone: info
      note: 아주 자주 부른다면 결과를 상수로 캐시해 둡니다.
    - row: 1
      col: 0
      items:
      - 이름이 같은 상수
      tone: ok
      note: 'DB나 요청의 문자열을 enum으로 바꿉니다.'
    - row: 1
      col: 1
      items:
      - 없으면 IllegalArgumentException
      tone: warn
      note: 외부 입력이면 예외를 처리하거나 values()에서 찾는 메서드를 따로 만듭니다.
    - row: 2
      col: 0
      items:
      - '"GOLD"'
      tone: ok
      note: 선언한 이름 그대로를 돌려줍니다. toString은 재정의할 수 있지만 name은 final입니다.
    - row: 2
      col: 1
      items:
      - 이름 변경 시 저장값 깨짐
      tone: warn
      note: 상수 이름을 바꾸면 저장된 문자열과 맞지 않게 됩니다.
    - row: 3
      col: 0
      items:
      - 0부터 순서
      tone: info
      note: 선언 순서입니다.
    - row: 3
      col: 1
      items:
      - DB 저장 금지
      tone: bad
      note: 중간에 상수를 추가하면 순서가 밀려 저장된 숫자의 의미가 바뀝니다. JPA라면 EnumType.STRING을 씁니다.
pitfalls:
- title: ordinal을 저장
  symptom: 등급을 하나 추가했더니 기존 회원 등급이 한 칸씩 밀렸습니다.
  cause: ordinal은 선언 순서라 중간 삽입으로 바뀝니다.
  fix: name()이나 별도 코드 필드를 저장합니다.
- title: 등급별 분기가 여기저기 흩어짐
  symptom: 등급을 추가할 때 수정할 곳을 놓칩니다.
  cause: 등급에 딸린 규칙이 enum 바깥 if/switch에 있습니다.
  fix: 필드와 메서드를 enum 안으로 옮겨 상수마다 규칙을 갖게 합니다.
quiz:
- q: enum 상수의 생성자는?
  options:
  - public이어야 한다
  - 항상 private이라 외부에서 new 할 수 없다
  - 없다
  answer: 1
  why: 미리 정의된 상수 외의 인스턴스를 만들 수 없게 막아 타입 안전을 보장합니다.
- q: enum을 DB에 저장할 때 권장되는 값은?
  options:
  - ordinal()
  - name() 또는 명시적 코드 필드
  - hashCode()
  answer: 1
  why: 순서와 해시는 바뀔 수 있습니다.
checks:
- 'String·int 상수는 잘못된 값 입력을 컴파일러가 막지 못함'
- 'enum = 타입 안전 열거형 패턴을 문법으로 제공, 생성자 private'
- 'values, valueOf, name, ordinal / ordinal은 저장 금지'
- '상수는 싱글톤이라 == 비교 가능, switch에서 누락 검사'
- '등급별 데이터와 로직은 enum 안으로 옮겨 if 분기 제거'
---

> **짧은 답변 가이드**  
> 등급을 `"GOLD"` 같은 문자열이나 `int`로 표현하면 오타나 없는 값을 넘겨도 컴파일러가 막지 못합니다. `enum`은 미리 정의한 몇 개의 인스턴스만 존재하는 **타입**을 만들어, 그 외의 값은 컴파일 단계에서 차단합니다. 또 enum은 클래스라서 필드와 메서드를 가질 수 있으므로, 등급별 규칙을 enum 안에 넣으면 흩어진 if 분기가 사라집니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 5장(열거형 - ENUM)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 문자열로 등급을 다룰 때의 문제

회원 등급에 따라 할인해 주는 서비스를 만든다고 해 봅시다. 등급을 문자열로 넘기면 동작은 하지만, 오타나 존재하지 않는 등급도 "문자열"이라는 이유로 모두 통과합니다. enum과 비교해 보세요.

::lab(case)

## 상수에서 enum까지

`static final String` 상수를 만들면 오타는 줄지만, 메서드가 `String`을 받는 한 상수를 쓰지 않는 코드를 막을 수 없습니다. 근본적인 해결은 등급 자체를 **타입**으로 만드는 것입니다. 단계별로 확인해 보세요.

::lab(w:evolve)

```java
public enum Grade { BASIC, GOLD, VIP }
```

이 한 줄은 "`Grade` 타입의 인스턴스는 BASIC, GOLD, VIP 셋뿐"이라는 뜻입니다. 컴파일러가 `public static final Grade BASIC = new Grade(...)` 같은 코드를 만들고 생성자를 private으로 막습니다. 모든 enum은 자동으로 `java.lang.Enum`을 상속하므로 다른 클래스를 상속할 수는 없지만, 인터페이스는 구현할 수 있습니다.

## 주요 메서드

enum은 목록 조회, 이름 변환, 순서 확인 같은 기능을 기본으로 갖고 있습니다. 각 기능과 주의점을 눌러 보세요.

::lab(w:methods)

결과를 예측해 보세요.

::lab(review)

## 리팩토링: 규칙을 enum 안으로

enum은 클래스이므로 생성자, 필드, 메서드를 가질 수 있습니다. 할인율 같은 데이터와 할인 계산 로직을 enum으로 옮기면 서비스 코드의 분기가 사라지고, 새 등급을 추가할 때 고칠 곳이 한 곳으로 줄어듭니다. 세 단계를 비교해 보세요.

::lab(w:refactor)

## 꼬리질문과 해설

### 상수마다 동작이 완전히 다르면?

상수별로 메서드 본문을 따로 둘 수 있습니다(`VIP { int discount(int p) { ... } }`). 더 깔끔하게는 enum에 람다를 필드로 넘겨 전략을 담습니다. 이는 [전략 패턴](/articles/strategy-pattern)을 enum으로 간단히 구현한 형태입니다.

### enum을 키로 쓰는 Map이 따로 있나?

`EnumMap`과 `EnumSet`은 내부를 ordinal 기반 배열과 비트로 구현해 일반 HashMap보다 빠르고 작습니다. 키가 enum이라면 먼저 고려합니다.
