---
slug: "java-string"
title: "문자열을 ==로 비교하면 왜 가끔만 맞을까?"
category: "Java"
summary: "String이 문자 배열을 감싼 불변 객체라는 점, 리터럴 풀과 new String의 차이, 문자열 변경 메서드가 새 객체를 돌려주는 이유, 반복 연결에서 StringBuilder를 써야 하는 이유와 메서드 체이닝을 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["String과 StringBuilder", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["Java SE 21 API - java.lang.String", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html"], ["JEP 280: Indify String Concatenation", "https://openjdk.org/jeps/280"], ["Java SE 21 API - java.lang.StringBuilder", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html"]]
section: ["java-mid1", "String 클래스", 10]
exercise:
  title: 문자열 두 개를 만드는 방법에 따른 비교 결과
  input: 'a == b, a.equals(b)'
  labels:
  - 변수 a
  - 변수 b
  - 비교 결과
  scenarios:
  - option: 둘 다 리터럴
    stages:
    - action: String a = "hello";
      why: 리터럴은 문자열 풀에 한 번만 만들어지고 a가 그 객체(x010)를 가리킵니다.
      values:
      - 풀 x010
      - '-'
      - '-'
    - action: String b = "hello";
      why: 풀에 같은 문자열이 있으니 새로 만들지 않고 같은 참조를 돌려줍니다.
      values:
      - 풀 x010
      - 풀 x010
      - '-'
    - action: 비교
      why: 같은 객체라 ==도 true지만, 이것은 우연에 기대는 결과입니다.
      values:
      - 풀 x010
      - 풀 x010
      - '== true, equals true'
  - option: 하나는 new String
    stages:
    - action: String a = "hello";
      why: 풀의 x010을 가리킵니다.
      values:
      - 풀 x010
      - '-'
      - '-'
    - action: String b = new String("hello");
      why: new는 항상 힙에 새 객체(x020)를 만듭니다.
      values:
      - 풀 x010
      - 힙 x020
      - '-'
    - action: 비교
      why: 내용은 같지만 참조가 다르므로 ==는 false입니다. 문자열은 항상 equals로 비교합니다.
      values:
      - 풀 x010
      - 힙 x020
      - '== false, equals true'
review:
  title: 문자열 메서드 결과 예측
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: 변경 메서드 반환값 무시
    input: |-
      String s = "hello";
      s.concat(" java");
      System.out.println(s);
    output: hello
    explanation: String은 불변이라 concat은 새 문자열을 돌려줍니다. s = s.concat(" java"); 로 받아야 합니다.
  - condition: 런타임에 만든 문자열 비교
    input: |-
      String a = "hello";
      String b = "hel";
      String c = b + "lo";
      System.out.println(a == c);
    output: 'false'
    explanation: 변수가 섞인 연결은 실행 중에 새 객체를 만들어 풀의 객체와 참조가 다릅니다. 내용 비교는 a.equals(c)로 합니다.
  - condition: 컴파일 타임 상수 연결
    input: System.out.println("hello" == "hel" + "lo");
    output: 'true'
    explanation: 리터럴끼리의 연결은 컴파일러가 미리 "hello"로 합쳐 풀의 같은 객체를 씁니다. 이런 예외 때문에 ==는 믿을 수 없습니다.
  - condition: 메서드 체이닝
    input: |-
      String r = new StringBuilder("abc")
          .append("d").insert(0, ">").reverse().toString();
    output: dcba>
    explanation: StringBuilder의 append, insert, reverse는 자기 자신(this)을 돌려주므로 점으로 이어 호출할 수 있습니다.
widgets:
  concat:
    type: sequence
    title: 반복문에서 문자열 10만 번 이어 붙이기
    actors:
    - 반복문
    - 결과 변수
    - 힙
    variants:
    - label: String result += "a"
      steps:
      - from: 0
        to: 2
        label: 1회차 새 String 길이 1
        note: 기존 문자열 + "a"를 담을 새 배열을 만들고 내용을 모두 복사합니다.
      - from: 0
        to: 2
        label: 2회차 새 String 길이 2, 이전 객체는 버려짐
        tone: warn
        note: 불변이라 매번 새 객체를 만듭니다. n번째에는 n글자를 복사합니다.
      - from: 2
        to: 1
        label: 10만 회차 누적 복사 약 50억 글자
        tone: bad
        note: 복사량이 반복 횟수의 제곱에 비례하고 버려진 객체가 GC 부담이 됩니다.
    - label: StringBuilder sb.append("a")
      steps:
      - from: 0
        to: 2
        label: 내부 버퍼에 한 글자 추가
        tone: ok
        note: 가변 버퍼에 바로 씁니다. 공간이 부족할 때만 배열을 약 두 배로 늘립니다.
      - from: 0
        to: 2
        label: 10만 회 반복
        tone: ok
        note: 대부분의 append는 배열 끝에 쓰기만 하므로 전체가 선형 시간입니다.
      - from: 2
        to: 1
        label: 마지막에 toString() 한 번
        tone: ok
        note: 완성된 내용으로 불변 String을 딱 한 번 만듭니다.
  methods:
    type: matrix
    title: 자주 쓰는 String 메서드 ("  Java,Spring  " 기준)
    rows:
    - 길이·검색
    - 자르기·바꾸기
    - 나누기·합치기
    cols:
    - 메서드
    - 결과
    cells:
    - row: 0
      col: 0
      items:
      - length()
      - strip().indexOf(",")
      - contains("Spring")
      note: 길이, 위치(없으면 -1), 포함 여부를 확인합니다.
    - row: 0
      col: 1
      items:
      - '15'
      - '4'
      - 'true'
      tone: info
      note: indexOf는 0부터 셉니다. 공백 두 칸을 strip으로 지운 뒤 쉼표는 다섯 번째 문자입니다.
    - row: 1
      col: 0
      items:
      - strip()
      - substring(2, 6)
      - replace(",", "/")
      note: 앞뒤 공백 제거, [시작, 끝) 구간 자르기, 문자열 치환입니다. 모두 새 String을 돌려줍니다.
    - row: 1
      col: 1
      items:
      - '"Java,Spring"'
      - '"Java"'
      - '"  Java/Spring  "'
      tone: ok
      note: 원본 문자열은 어떤 메서드를 불러도 바뀌지 않습니다.
    - row: 2
      col: 0
      items:
      - strip().split(",")
      - String.join("-", "a", "b")
      note: 구분자로 나눠 배열을 만들고, 반대로 구분자를 넣어 합칩니다.
    - row: 2
      col: 1
      items:
      - '["Java", "Spring"]'
      - '"a-b"'
      tone: ok
      note: split의 인자는 정규식이라 "." 같은 문자는 "\\."처럼 이스케이프해야 합니다.
pitfalls:
- title: 문자열을 ==로 비교
  symptom: 테스트에선 통과하는데 입력값이나 DB 값과 비교하면 false가 나옵니다.
  cause: 리터럴끼리는 풀 덕분에 참조가 같지만, 실행 중 만든 문자열은 다른 객체입니다.
  fix: 항상 equals를 쓰고, null일 수 있는 쪽은 "상수".equals(value)나 Objects.equals를 씁니다.
- title: 루프 안에서 += 연결
  symptom: 대량 데이터를 문자열로 만들 때 갑자기 느려집니다.
  cause: 매번 새 String과 배열 복사가 일어납니다.
  fix: 반복 연결은 StringBuilder로, 단순한 한 줄 연결은 + 그대로 써도 컴파일러가 최적화합니다.
quiz:
- q: String이 불변으로 설계된 이유로 가장 적절한 것은?
  options:
  - 메모리를 더 쓰기 위해
  - 문자열 풀로 공유해도 한쪽 변경이 다른 쪽에 번지지 않게
  - equals를 쓰지 않기 위해
  answer: 1
  why: 같은 리터럴을 여러 변수가 공유하므로 변경 가능하면 사이드 이펙트가 생깁니다.
- q: StringBuilder의 append가 메서드 체이닝을 지원하는 이유는?
  options:
  - static 메서드라서
  - 자기 자신의 참조(this)를 반환해서
  - 새 StringBuilder를 반환해서
  answer: 1
  why: 같은 객체를 돌려주므로 결과에 바로 다음 메서드를 호출할 수 있습니다.
checks:
- 'String은 문자 배열(현재는 byte[])을 감싼 불변 클래스'
- '리터럴은 문자열 풀에서 공유, new String은 항상 새 객체'
- '문자열 비교는 항상 equals, ==는 참조 비교'
- '변경 메서드는 새 String 반환, 결과를 대입해야 반영'
- '반복 연결은 StringBuilder, append는 this 반환으로 체이닝'
---

> **짧은 답변 가이드**  
> `String`은 문자 데이터를 감싼 **불변 객체**입니다. 같은 리터럴은 문자열 풀에서 한 객체를 공유하므로 `==`가 우연히 맞을 때가 있지만, 실행 중 만들어진 문자열은 다른 객체라 `==`가 틀립니다. 내용 비교는 언제나 `equals`로 하고, 반복해서 이어 붙일 때는 가변 버퍼인 `StringBuilder`를 씁니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 3장(String 클래스)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다. 불변 객체가 왜 공유해도 안전한지는 [앞 장](/articles/java-immutable-object)에서 다뤘습니다.

## String은 기본형이 아니라 클래스

`int`처럼 보이지만 `String`은 클래스입니다. 내부에는 문자 데이터를 담는 배열 필드가 있고(Java 9부터 `byte[]`와 인코딩 정보로 메모리를 아낌), 길이 확인, 자르기, 검색 같은 기능을 메서드로 제공합니다. 너무 자주 쓰여서 `new` 없이 `"hello"`라고만 써도 객체를 만들도록 언어가 특별 대우를 해 줄 뿐입니다.

## 문자열 풀과 비교

같은 리터럴이 코드 곳곳에 나올 때마다 객체를 만들면 낭비이므로, JVM은 리터럴을 **문자열 풀**에 한 번만 만들어 공유합니다. 두 가지 생성 방법을 따라가 보세요.

::lab(case)

리터럴끼리는 `==`가 true라서 "문자열도 ==로 되네"라고 착각하기 쉽습니다. 하지만 사용자 입력, 파일, 다른 메서드가 만든 문자열은 풀 밖의 객체입니다. 이 예외를 기억할 필요가 없도록 **항상 `equals`** 를 씁니다.

## 불변이라서 생기는 규칙

풀에서 여러 변수가 같은 객체를 공유하니, 한 곳에서 내용을 바꿀 수 있다면 다른 변수도 함께 바뀌어 버립니다. 그래서 String은 불변이고, `concat`, `replace`, `toUpperCase`처럼 바꾸는 듯한 메서드는 모두 **새 String**을 돌려줍니다.

```java
String name = "  kim  ";
name.strip();            // 아무 일도 일어나지 않은 것처럼 보임
name = name.strip();     // "kim"
```

자주 쓰는 메서드를 눌러 결과를 확인해 보세요.

::lab(w:methods)

## StringBuilder: 가변 문자열

불변의 대가는 변경할 때마다 새 객체를 만드는 비용입니다. 한두 번이면 문제가 없지만 반복문에서 수만 번 이어 붙이면 복사량이 폭발합니다. 두 방식을 비교해 보세요.

::lab(w:concat)

```java
StringBuilder sb = new StringBuilder();
for (int i = 0; i < 100_000; i++) {
    sb.append('a');
}
String result = sb.toString();   // 다 만든 뒤 불변 String으로
```

참고로 `"이름: " + name + ", 나이: " + age`처럼 한 식 안의 `+` 연결은 컴파일러가 알아서 효율적인 코드로 바꿉니다(Java 9부터 `invokedynamic` 기반). 루프를 돌며 누적하는 경우에만 직접 `StringBuilder`를 쓰면 됩니다. 여러 스레드가 함께 쓰는 경우에는 동기화된 `StringBuffer`가 있지만 대부분은 필요 없습니다.

## 메서드 체이닝

`StringBuilder`의 `append`, `insert`, `reverse`는 작업을 마친 뒤 **자기 자신의 참조**를 돌려줍니다. 그래서 결과에 점을 찍어 계속 호출할 수 있습니다. 결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### intern()을 쓰면 ==로 비교해도 되지 않나?

`intern()`은 문자열을 풀에 넣고 풀의 참조를 돌려주므로 이론상 `==` 비교가 됩니다. 하지만 모든 문자열에 빠짐없이 호출해야 하고 하나라도 빠지면 버그가 됩니다. 성능 이득도 대부분 미미하므로 equals를 쓰는 것이 정답입니다.

### 문자열이 비었는지는 어떻게 확인하나?

`isEmpty()`는 길이가 0인지, `isBlank()`(Java 11+)는 공백만 있는지까지 봅니다. 사용자 입력 검증에는 보통 `isBlank()`가 맞습니다.
