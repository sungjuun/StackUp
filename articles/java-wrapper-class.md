---
slug: "java-wrapper-class"
title: "Integer 두 개를 ==로 비교하면 127까지만 같은 이유는?"
category: "Java"
summary: "기본형이 객체가 아니라서 생기는 한계, 래퍼 클래스와 오토 박싱·언박싱, Integer 캐시 때문에 ==가 범위에 따라 달라지는 현상, null 언박싱 NPE와 성능 차이, Class·System·Math·Random 같은 기본 유틸리티 클래스를 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["래퍼 클래스", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["Java SE 21 API - Integer.valueOf(int)", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Integer.html#valueOf(int)"], ["JLS 5.1.7 Boxing Conversion", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-5.html#jls-5.1.7"], ["Java SE 21 API - java.lang.Class", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Class.html"]]
section: ["java-mid1", "래퍼, Class 클래스", 10]
exercise:
  title: Integer a = n; Integer b = n; 에서 a == b
  input: 오토 박싱 → Integer.valueOf(n)
  labels:
  - a의 참조
  - b의 참조
  - a == b
  scenarios:
  - option: n = 100 (캐시 범위 안)
    stages:
    - action: Integer a = 100;
      why: 컴파일러가 Integer.valueOf(100)으로 바꾸고, -128~127은 미리 만든 캐시 객체를 돌려줍니다.
      values:
      - 캐시[228]
      - '-'
      - '-'
    - action: Integer b = 100;
      why: 같은 캐시 객체를 다시 돌려줍니다.
      values:
      - 캐시[228]
      - 캐시[228]
      - '-'
    - action: 비교
      why: 같은 객체라 ==가 true입니다. 그러나 값 비교가 아니라 참조 비교가 우연히 맞은 것입니다.
      values:
      - 캐시[228]
      - 캐시[228]
      - 'true'
  - option: n = 1000 (캐시 범위 밖)
    stages:
    - action: Integer a = 1000;
      why: 캐시 범위를 벗어나 new Integer(1000)과 같은 새 객체를 만듭니다.
      values:
      - x101
      - '-'
      - '-'
    - action: Integer b = 1000;
      why: 또 새 객체를 만듭니다.
      values:
      - x101
      - x102
      - '-'
    - action: 비교
      why: 값은 같지만 다른 객체라 false입니다. 래퍼끼리는 equals로 비교합니다.
      values:
      - x101
      - x102
      - 'false'
review:
  title: 래퍼 클래스 코드 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: null 언박싱
    input: |-
      Integer stock = map.get("없는키");   // null
      int n = stock;
    output: NullPointerException
    explanation: 언박싱은 stock.intValue() 호출이라 null이면 NPE입니다. 기본형으로 받기 전에 null 여부를 확인합니다.
  - condition: 래퍼와 기본형 비교
    input: |-
      Integer a = 1000;
      int b = 1000;
      System.out.println(a == b);
    output: 'true'
    explanation: 한쪽이 기본형이면 래퍼가 언박싱되어 값끼리 비교합니다.
  - condition: 문자열 파싱
    input: |-
      int a = Integer.parseInt("42");
      Integer b = Integer.valueOf("42");
      int c = Integer.parseInt("4 2");
    output: a=42, b=42, c는 NumberFormatException
    explanation: parseInt는 기본형, valueOf는 래퍼를 돌려줍니다. 숫자가 아닌 문자가 섞이면 예외입니다.
  - condition: 같은 seed의 Random
    input: |-
      new Random(7).nextInt(45) + 1
      new Random(7).nextInt(45) + 1
    output: 두 값이 항상 같음
    explanation: Random은 seed로 정해지는 의사 난수라 seed가 같으면 같은 순서를 만듭니다. 테스트 재현에 쓰입니다.
widgets:
  boxing:
    type: choice
    title: 박싱과 언박싱은 컴파일러가 무엇으로 바꿀까?
    options:
    - label: 'Integer x = 10;'
      badge: 오토 박싱
      tone: info
      code: 'Integer x = Integer.valueOf(10);'
      note: 기본형을 래퍼 객체로 감쌉니다. new 대신 valueOf를 써서 캐시를 활용합니다.
    - label: 'int y = x;'
      badge: 오토 언박싱
      tone: warn
      code: 'int y = x.intValue();'
      note: 래퍼에서 값을 꺼냅니다. x가 null이면 이 메서드 호출에서 NPE가 납니다.
    - label: 'list.add(5);'
      badge: 컬렉션
      tone: info
      code: 'list.add(Integer.valueOf(5));'
      note: List<int>는 쓸 수 없어서 컬렉션에는 항상 래퍼 객체가 들어갑니다.
    - label: 'sum += x; (Long sum)'
      badge: 성능 주의
      tone: bad
      code: 'sum = Long.valueOf(sum.longValue() + x);'
      note: 반복문 누적 변수를 래퍼로 두면 매번 언박싱, 계산, 박싱이 일어나 객체가 대량 생성됩니다. 계산용 변수는 기본형으로 둡니다.
  limits:
    type: matrix
    title: 기본형과 래퍼 클래스 비교
    rows:
    - int
    - Integer
    cols:
    - 값 없음 표현
    - 컬렉션·제네릭
    - 메서드
    - 연산 비용
    cells:
    - row: 0
      col: 0
      items:
      - 불가 (0 기본값)
      tone: bad
      note: 0이 "값이 0"인지 "값 없음"인지 구분할 수 없어 -1 같은 약속을 만들게 됩니다.
    - row: 0
      col: 1
      items:
      - 불가
      tone: bad
      note: 제네릭 타입 인자는 객체만 받습니다.
    - row: 0
      col: 2
      items:
      - 없음
      tone: warn
      note: compareTo 같은 기능을 외부 유틸 메서드로 만들어야 했습니다.
    - row: 0
      col: 3
      items:
      - 빠름
      tone: ok
      note: 스택에 값 자체가 있어 계산이 가장 빠르고 메모리도 4바이트입니다.
    - row: 1
      col: 0
      items:
      - null 가능
      tone: ok
      note: 값이 없음을 null로 표현합니다. 대신 언박싱 NPE에 주의합니다.
    - row: 1
      col: 1
      items:
      - 가능
      tone: ok
      note: List<Integer>, Map<String, Integer>처럼 씁니다.
    - row: 1
      col: 2
      items:
      - compareTo, toString, parseInt...
      tone: ok
      note: 값 비교, 변환, 최솟값·최댓값 상수를 제공합니다.
    - row: 1
      col: 3
      items:
      - 느림
      tone: warn
      note: 객체 헤더가 붙어 메모리가 더 들고, 참조를 따라가야 합니다. 수천만 번 연산에서만 차이가 체감됩니다.
  utils:
    type: choice
    title: 함께 알아 둘 기본 클래스
    options:
    - label: Class
      tone: info
      code: |-
        Class<?> c = String.class;            // 또는 obj.getClass(), Class.forName("java.lang.String")
        c.getName();                          // java.lang.String
        c.getDeclaredMethods();               // 메서드 목록
      note: 클래스의 메타정보(이름, 필드, 메서드, 부모)를 다루는 객체입니다. 런타임에 이 정보를 읽어 객체를 만들거나 메서드를 부르는 기술이 리플렉션이고, 스프링 같은 프레임워크의 바탕입니다.
    - label: System
      tone: info
      code: |-
        long start = System.nanoTime();
        System.getenv("HOME");
        System.getProperty("java.version");
        System.arraycopy(src, 0, dst, 0, n);
      note: 표준 입출력, 시간 측정, 환경 변수와 시스템 속성, 빠른 배열 복사 같은 실행 환경 기능을 제공합니다. nanoTime은 경과 시간 측정 전용입니다.
    - label: Math
      tone: info
      code: 'Math.max(3, 7); Math.abs(-5); Math.round(2.5); Math.ceil(1.1); Math.floor(1.9);'
      note: 수학 계산 static 메서드 모음입니다. 돈 계산처럼 정확한 소수가 필요하면 BigDecimal을 씁니다.
    - label: Random
      tone: info
      code: |-
        Random r = new Random();
        int dice = r.nextInt(6) + 1;   // 1~6
      note: nextInt(bound)는 0 이상 bound 미만입니다. seed를 주면 같은 순서가 재현됩니다. 보안용 난수는 SecureRandom을 씁니다.
pitfalls:
- title: 래퍼 객체를 ==로 비교
  symptom: 작은 숫자로 테스트하면 통과하고 실제 데이터에서 false가 나옵니다.
  cause: -128~127만 캐시된 같은 객체이고 그 밖은 서로 다른 객체입니다.
  fix: equals나 Objects.equals로 비교하거나 기본형으로 꺼내 비교합니다.
- title: null 언박싱
  symptom: int로 받는 줄에서 NPE가 납니다.
  cause: 언박싱은 intValue() 호출입니다.
  fix: 래퍼로 받아 null 처리 후 꺼내거나, Map.getOrDefault처럼 null을 만들지 않는 API를 씁니다.
quiz:
- q: Integer x = 10; 은 내부적으로 무엇을 호출할까?
  options:
  - new Integer(10)
  - Integer.valueOf(10)
  - Integer.parseInt("10")
  answer: 1
  why: 오토 박싱은 valueOf를 사용하고, 작은 값은 캐시 객체를 재사용합니다.
- q: 래퍼 클래스가 반드시 필요한 경우는?
  options:
  - 반복문 카운터
  - List<Integer> 같은 컬렉션에 숫자를 담을 때
  - 배열 인덱스
  answer: 1
  why: 제네릭과 컬렉션은 객체만 다룹니다.
checks:
- '기본형은 객체가 아니라 메서드·null·제네릭 사용 불가'
- '래퍼 클래스는 기본형을 감싼 불변 객체'
- '오토 박싱=valueOf, 오토 언박싱=xxxValue(), null 언박싱은 NPE'
- 'Integer 캐시 -128~127, 래퍼 비교는 equals'
- '계산은 기본형, 컬렉션·null 표현은 래퍼, Class는 메타정보'
---

> **짧은 답변 가이드**  
> 기본형은 객체가 아니라서 메서드도, `null`도, 컬렉션도 쓸 수 없습니다. 이를 감싼 객체가 `Integer` 같은 **래퍼 클래스**이고, 자바 5부터는 컴파일러가 박싱(`valueOf`)과 언박싱(`intValue`)을 자동으로 넣어 줍니다. `Integer`는 -128~127을 캐시해 같은 객체를 재사용하므로 `==`가 그 범위에서만 맞습니다. 래퍼끼리는 반드시 `equals`로 비교합니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 4장(래퍼, Class 클래스)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 기본형의 한계

재고 수량을 관리한다고 해 봅시다. 기본형 `int`로는 "아직 재고를 확인하지 않음"을 표현할 방법이 없어 `-1` 같은 약속을 만들게 됩니다. 또 `List<int>`는 쓸 수 없고, 값을 비교하는 기능도 바깥에 유틸 메서드로 따로 만들어야 합니다. 비교표를 눌러 보세요.

::lab(w:limits)

## 래퍼 클래스와 오토 박싱

`byte`, `short`, `int`, `long`, `float`, `double`, `char`, `boolean` 각각에 `Byte`, `Short`, `Integer`, `Long`, `Float`, `Double`, `Character`, `Boolean`이 대응합니다. 모두 **불변**이고 `equals`가 값 비교로 재정의되어 있습니다.

예전에는 `Integer.valueOf(10)`, `x.intValue()`를 직접 써야 했지만 지금은 컴파일러가 대신 넣어 줍니다. 각 코드가 무엇으로 바뀌는지 눌러 보세요.

::lab(w:boxing)

## Integer 캐시와 == 비교

`Integer.valueOf`는 자주 쓰는 -128~127 범위를 미리 만들어 둔 객체로 돌려줍니다. 그래서 같은 코드인데 숫자 크기에 따라 `==` 결과가 달라집니다. 두 경우를 따라가 보세요.

::lab(case)

## 주요 메서드와 결과 예측

래퍼 클래스는 `parseInt`처럼 문자열을 숫자로 바꾸는 기능, `Integer.compare`, `Integer.MAX_VALUE` 같은 상수, `Integer.sum`처럼 메서드 참조에 쓰기 좋은 static 메서드를 제공합니다. 자주 만나는 상황의 결과를 예측해 보세요.

::lab(review)

### 성능은 얼마나 차이 날까?

래퍼는 객체 헤더가 붙고 참조를 따라가야 하므로 기본형보다 느리고 메모리도 많이 씁니다. 다만 차이가 체감되는 것은 수천만 번 이상 계산하는 경우입니다. 일반적인 업무 코드에서는 가독성과 의미(값 없음 표현 등)를 기준으로 고르고, 반복 계산하는 누적 변수만 기본형으로 두면 충분합니다.

## Class, System, Math, Random

이 장에서 함께 다루는 기본 클래스입니다. 특히 `Class`는 클래스 자체의 정보를 객체로 다루게 해 줘서, 나중에 배우는 리플렉션과 애너테이션, 스프링의 컴포넌트 스캔이 모두 이것을 바탕으로 동작합니다.

::lab(w:utils)

## 꼬리질문과 해설

### 캐시 범위는 바꿀 수 있나?

`Integer`의 상한은 JVM 옵션 `-XX:AutoBoxCacheMax`로 늘릴 수 있지만, 캐시에 기대는 코드 자체가 잘못된 설계입니다. `Long`, `Short`, `Byte`, `Character`(0~127)도 비슷한 캐시가 있고 `Double`, `Float`은 없습니다.

### new Integer(10)은 왜 안 쓰나?

Java 9부터 deprecated이고 캐시를 쓰지 않아 항상 새 객체를 만듭니다. `Integer.valueOf`나 오토 박싱을 씁니다.
