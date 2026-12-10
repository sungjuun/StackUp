---
slug: "java-equality"
title: "주소와 값은 언제 같다고 판단할까?"
category: "Java"
summary: "참조형의 ==는 같은 객체를 가리키는지 비교합니다. equals는 타입이 정한 값의 동등성 규칙을 적용합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Java 동일성·동등성","Java"]
cover: "index"
sources: [["JLS 참조 동등 연산","https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.21.3"],["Java Object equals·hashCode","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"]]
section: ["java","객체와 값",10]
exercise:
  title: Java 동일성·동등성 실습
  input: 비교 조건
  labels:
    - 객체 참조
    - 비교 결과
  scenarios:
    - option: 한 객체를 공유
      stages:
        - action: 참조를 복사
          why: 두 변수는 같은 객체를 가리킵니다.
          values:
            - A → O1 · B → O1
            - 비교 전
        - action: 두 연산 비교
          why: 동일한 참조이면서 내용도 같습니다.
          values:
            - O1 하나
            - '== 참 · equals 참'
    - option: 같은 값의 별도 객체
      stages:
        - action: 두 인스턴스 생성
          why: 각각 같은 코드 값을 저장합니다.
          values:
            - A → O1 · B → O2
            - 비교 전
        - action: 두 연산 비교
          why: 값 기반 equals가 참이어도 참조는 다릅니다.
          values:
            - 객체 두 개
            - '== 거짓 · equals 참'
review:
  title: Map에 넣은 뒤 키를 고치면?
  requestLabel: 키의 동등성 정의와 작업
  resultLabel: 후속 조회
  examples:
    - condition: 불변 키 레코드
      input: |-
        record DeskKey(int floor, int desk) 
        put(new DeskKey(2, 17), "reserved")
      output: '다른 인스턴스 new DeskKey(2,17)로 조회 가능'
      explanation: 동등성과 해시가 동일한 불변 필드를 사용합니다.
    - condition: 삽입 뒤 달라지는 키
      input: 키 해시에 쓰는 floor 2 → 3 변경
      output: 같은 객체로도 조회 실패 가능
      explanation: 해시 위치가 바뀌었지만 Map이 저장된 키를 다시 배치하지 않습니다.
widgets:
  memory:
    type: choice
    title: 참조와 객체
    options:
    - label: 같은 참조
      tone: ok
      code: 'Code a = new Code("KR-7");

        Code b = a;              // 같은 객체를 가리킴

        a == b        → true

        a.equals(b)   → true'
      facts:
      - - 스택
        - a, b → 0x1A
      - - 힙
        - Code@0x1A 하나
      note: 동일하면 당연히 동등합니다.
    - label: 값이 같은 다른 객체
      tone: warn
      code: 'Code a = new Code("KR-7");

        Code c = new Code("KR-7");

        a == c        → false

        a.equals(c)   → true (값 기반 equals 재정의 시)'
      facts:
      - - 스택
        - a → 0x1A, c → 0x2B
      - - 힙
        - Code 두 개
      note: 주소는 다르지만 의미상 같은 값입니다.
    - label: equals 미재정의
      tone: bad
      code: 'class Code { String v; }   // equals 없음

        a.equals(c)   → false'
      note: Object.equals는 ==와 같아 값이 같아도 다르다고 판단합니다.
  langs:
    type: matrix
    title: 언어별 연산자
    rows:
    - Java
    - Kotlin
    - Python
    - JavaScript
    cols:
    - 동일성
    - 동등성
    cells:
    - row: 0
      col: 0
      items:
      - ==
      tone: info
      note: 참조 타입에서는 주소 비교입니다.
    - row: 0
      col: 1
      items:
      - equals()
      tone: ok
      note: 클래스가 재정의해야 값 비교가 됩니다.
    - row: 1
      col: 0
      items:
      - ===
      tone: info
      note: 참조 비교 전용 연산자입니다.
    - row: 1
      col: 1
      items:
      - ==
      tone: ok
      note: null 안전하게 equals()를 호출합니다. data class는 자동 구현.
    - row: 2
      col: 0
      items:
      - is
      tone: info
      note: id()가 같은지 비교합니다.
    - row: 2
      col: 1
      items:
      - ==
      tone: ok
      note: __eq__를 호출합니다.
    - row: 3
      col: 0
      items:
      - === (객체)
      tone: info
      note: 객체는 참조를 비교합니다.
    - row: 3
      col: 1
      items:
      - 직접 구현
      tone: warn
      note: 내장 깊은 비교 연산자가 없습니다.
  code:
    type: choice
    title: 구현 방법
    options:
    - label: 직접 구현
      code: "final class Code {\n  private final String value;\n  @Override public boolean equals(Object o) {\n    if (this == o) return true;\n    if (!(o instanceof Code other)) return false;\n    return value.equals(other.value);\n  }\n  @Override public int hashCode() { return value.hashCode(); }\n}"
      note: 같은 필드로 equals와 hashCode를 정의합니다.
    - label: record
      tone: ok
      code: 'record Code(String value) { }

        new Code("KR-7").equals(new Code("KR-7"))  → true'
      note: 컴포넌트 기반 equals·hashCode·toString이 자동 생성됩니다.
    - label: hashCode 누락
      tone: bad
      code: 'Set<Code> set = new HashSet<>();

        set.add(new Code("KR-7"));

        set.contains(new Code("KR-7"))  → false'
      note: 해시가 달라 다른 버킷을 찾아 equals까지 가지 못합니다.
  mistakes:
    type: choice
    title: 흔한 실수
    options:
    - label: 문자열 ==
      tone: bad
      code: input == "admin"   // 리터럴은 true, 입력값은 false
      note: 상수 풀 공유 여부에 따라 결과가 달라집니다. equals를 씁니다.
    - label: Integer ==
      tone: bad
      code: 'Integer a = 127, b = 127;  a == b → true

        Integer c = 128, d = 128;  c == d → false'
      note: -128~127만 캐시됩니다. equals나 기본형으로 비교합니다.
    - label: hashCode 누락
      tone: bad
      code: equals만 재정의
      note: HashMap·HashSet에서 찾지 못합니다.
    - label: 가변 키
      tone: bad
      code: map.put(addr, v); addr.setCity("부산"); map.get(addr) → null
      note: 키가 옛 버킷에 남습니다. 키는 불변으로 둡니다.
    - label: JPA 엔티티 전체 필드
      tone: warn
      code: equals에 지연 로딩 연관 필드 포함
      note: 프록시 초기화와 저장 전후 해시 변화가 생깁니다. 식별자나 비즈니스 키 기준으로 구현합니다.
checks:
- '동일성 vs 동등성: ==는 같은 객체(주소), equals는 의미상 같은 값'
- 'Object.equals: 기본은 ==와 같으므로 값 비교가 필요하면 재정의'
- 'hashCode 계약: equals가 같으면 hashCode도 같아야 하며 같은 필드로 구현'
- '언어 차이: Kotlin ==는 equals, ===는 참조, Python is vs =='
- '흔한 실수: 문자열·Integer ==, hashCode 누락, 가변 키'
---

> **짧은 답변 가이드**  
> 참조형의 ==는 같은 객체를 가리키는지 비교합니다. equals는 타입이 정한 값의 동등성 규칙을 적용합니다.

## 메모리로 이해하는 동일성과 동등성

동일성(identity)은 두 참조가 힙의 같은 객체를 가리키는지, 동등성(equality)은 서로 다른 객체라도 의미상 같은 값인지를 묻습니다. Java에서 `==`는 참조 변수에 담긴 주소를 비교하므로 동일성을, `equals()`는 클래스가 정의한 규칙으로 동등성을 판단합니다. `Object`의 기본 `equals()`는 `==`와 같으므로, 값으로 비교하려면 클래스가 직접 재정의해야 합니다.

::lab(w:memory)

값이 같은 고객 코드 객체를 같은 참조, 별도 생성 객체로 바꿔 가며 ==와 equals 결과를 비교해 보세요.

::lab(case)

## 언어별로 다른 구현

언어마다 같은 연산자가 다른 의미를 가집니다. Java의 `==`는 참조 비교이지만 Kotlin의 `==`는 `equals()`를 호출하고 참조 비교는 `===`로 씁니다. Python은 `is`가 동일성, `==`가 `__eq__`로 동등성입니다. JavaScript의 `===`는 객체에 대해 참조를 비교하므로 내용 비교는 직접 구현해야 합니다.

::lab(w:langs)

## 실제 코드 예제 — equals와 hashCode 함께 구현하기

`equals()`를 재정의하면 `hashCode()`도 반드시 같은 필드로 재정의해야 합니다. 해시 기반 컬렉션은 먼저 `hashCode()`로 버킷을 찾고 그 안에서 `equals()`로 비교하기 때문에, 둘이 어긋나면 같은 값인데도 찾지 못합니다. Java 16 이상의 `record`는 모든 컴포넌트로 두 메서드를 자동 생성합니다.

::lab(w:code)

equals·hashCode에 쓰인 값이 맵에 들어 있는 동안 바뀌면 어떤 일이 생기는지 확인해 보세요.

::lab(review)

### 같은 hashCode가 나오면 equals 호출이 필요 없을까?

해시가 같은 서로 다른 상태가 존재하므로 실제 키의 동등성을 따로 비교합니다.

## 실무에서 자주 하는 실수 다섯 가지

문자열을 `==`로 비교하거나, 래퍼 타입 `Integer`를 `==`로 비교하거나, `equals()`만 재정의하고 `hashCode()`를 빼먹거나, 가변 필드를 해시 키에 쓰거나, JPA 엔티티의 `equals()`를 모든 필드로 구현하는 실수가 대표적입니다. 대부분 테스트에서는 우연히 통과하고 운영 데이터에서만 드러납니다.

::lab(w:mistakes)

## 꼬리질문과 해설

### 같은 글자의 문자열에서 ==가 참이 나올 때도 있는 이유는?

컴파일 시점 상수 문자열은 공유될 수 있습니다. 참조 공유 여부로 문자열 내용을 판단하지 말고 값 비교를 사용합니다.
