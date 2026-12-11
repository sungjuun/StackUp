---
slug: "java-compile-run"
title: "자바 코드는 어떻게 실행될까? javac와 java의 역할"
category: "Java"
summary: "자바 소스는 javac가 바이트코드로 바꾸고, java 명령이 띄운 JVM이 main 메서드부터 실행합니다. 컴파일과 실행 단계, main 규칙, 주석을 단계별로 봅니다."
minutes: 9
date: "2026-12-11"
published: true
tags: ["컴파일과 실행", "Java"]
cover: "topic"
sources: [["김영한의 자바 입문 - 코드로 시작하는 자바 첫걸음 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%9E%90%EB%B0%94-%EC%9E%85%EB%AC%B8"], ["The java Command (JDK 21)", "https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html"], ["JLS 12.1 Java Virtual Machine Startup", "https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.1"]]
section: ["java-start", "Hello World", 10]
exercise:
  title: 실행 단계 실습
  input: 소스 코드 상태
  labels:
  - 만들어진 파일
  - 콘솔 출력
  scenarios:
  - option: 정상 코드
    stages:
    - action: Greeting.java 저장
      why: 사람이 읽는 소스 파일만 있습니다.
      values:
      - Greeting.java
      - '-'
    - action: javac Greeting.java
      why: 문법 검사를 통과해 바이트코드가 생깁니다.
      values:
      - Greeting.class
      - '-'
    - action: java Greeting
      why: JVM이 Greeting 클래스를 읽고 main을 실행합니다.
      values:
      - Greeting.class
      - 안녕, 자바
  - option: 세미콜론 누락
    stages:
    - action: Greeting.java 저장
      why: println 문장 끝에 ;가 빠져 있습니다.
      values:
      - Greeting.java
      - '-'
    - action: javac Greeting.java
      why: "컴파일 오류(';' expected)로 .class 파일이 만들어지지 않습니다."
      values:
      - 없음
      - 컴파일 오류
  - option: main 이름 오타
    stages:
    - action: Greeting.java 저장
      why: 메서드 이름이 Main으로 잘못 적혀 있습니다.
      values:
      - Greeting.java
      - '-'
    - action: javac Greeting.java
      why: 메서드 이름은 자유라서 컴파일은 통과합니다.
      values:
      - Greeting.class
      - '-'
    - action: java Greeting
      why: JVM이 시작점 main을 찾지 못해 실행 단계에서 실패합니다.
      values:
      - Greeting.class
      - main 메서드 없음 오류
review:
  title: print와 println
  requestLabel: 코드
  resultLabel: 콘솔 출력
  examples:
  - condition: println 두 번
    input: |-
      System.out.println("A");
      System.out.println("B");
    output: |-
      A
      B
    explanation: println은 값을 출력한 뒤 줄을 바꿉니다.
  - condition: print 두 번
    input: |-
      System.out.print("A");
      System.out.print("B");
    output: AB
    explanation: print는 줄을 바꾸지 않아 이어서 출력됩니다.
  - condition: 이스케이프 문자
    input: System.out.print("A\nB\tC");
    output: |-
      A
      B	C
    explanation: \n은 줄바꿈, \t는 탭 문자입니다.
widgets:
  pipeline:
    type: sequence
    title: 소스 코드가 실행되기까지
    actors:
    - 개발자
    - javac 컴파일러
    - JVM
    - 운영체제
    variants:
    - label: 정상 실행
      steps:
      - from: 0
        to: 1
        label: Greeting.java 전달
        note: 사람이 읽는 텍스트 소스입니다.
      - from: 1
        to: 0
        label: Greeting.class 생성
        tone: ok
        note: 문법 검사를 통과하면 플랫폼에 독립적인 바이트코드가 나옵니다.
      - from: 0
        to: 2
        label: java Greeting
        note: JVM이 클래스를 메모리에 올리고 main을 찾습니다.
      - from: 2
        to: 3
        label: 기계어로 바꿔 실행
        tone: ok
        note: JVM이 운영체제와 CPU에 맞는 명령으로 바꿔 실행합니다.
    - label: 컴파일 오류
      steps:
      - from: 0
        to: 1
        label: 세미콜론이 빠진 소스
        note: 문장 끝에 ;가 없습니다.
      - from: 1
        to: 0
        label: "';' expected"
        tone: bad
        note: 오류가 하나라도 있으면 .class가 만들어지지 않아 실행 단계로 갈 수 없습니다.
  deploy:
    type: choice
    title: 다른 운영체제에서 실행하려면 무엇이 필요할까?
    options:
    - label: 자바
      badge: 바이트코드
      tone: ok
      facts:
      - - 배포물
        - .class (jar)
      - - 운영체제별 준비
        - 해당 OS용 JVM 설치
      note: 같은 .class를 Windows, macOS, Linux JVM이 각자 해석합니다. 운영체제 차이는 JVM이 흡수합니다.
    - label: C 같은 네이티브 언어
      badge: 기계어
      tone: warn
      facts:
      - - 배포물
        - OS·CPU별 실행 파일
      - - 운영체제별 준비
        - 대상마다 다시 컴파일
      note: 컴파일 결과가 특정 CPU와 운영체제의 기계어라서 대상마다 따로 빌드해야 합니다.
  comment:
    type: choice
    title: 주석 세 가지
    options:
    - label: 한 줄 주석
      code: |-
        int price = 1000; // 원 단위
      note: // 뒤부터 그 줄 끝까지 컴파일러가 무시합니다.
    - label: 여러 줄 주석
      code: |-
        /*
          할인 정책은
          다음 버전에서 바뀝니다.
        */
      note: /* 와 */ 사이를 모두 무시합니다. 안에 또 /* */를 넣을 수 없습니다.
    - label: 문서 주석
      code: |-
        /**
         * 두 수의 합을 돌려줍니다.
         */
        int add(int a, int b) { return a + b; }
      note: javadoc 도구가 읽어 API 문서를 만듭니다.
pitfalls:
- title: 클래스 이름과 파일 이름이 다름
  symptom: "class Greeting is public, should be declared in a file named Greeting.java 오류가 납니다."
  cause: public 클래스는 같은 이름의 .java 파일에 있어야 합니다.
  fix: 파일 이름을 클래스 이름과 대소문자까지 똑같이 맞춥니다.
- title: 대소문자 차이로 실행 실패
  symptom: system.out.println이나 Main 오타로 컴파일 또는 실행이 실패합니다.
  cause: 자바는 대소문자를 구분합니다. System과 system은 다른 이름입니다.
  fix: 클래스는 대문자, 메서드와 변수는 소문자로 시작하는 관례를 그대로 따릅니다.
- title: 소스를 고쳤는데 결과가 그대로
  symptom: 코드를 바꿨는데 예전 출력이 나옵니다.
  cause: javac로 다시 컴파일하지 않고 예전 .class를 실행했습니다.
  fix: 수정 후 다시 컴파일하거나 IDE의 실행 버튼으로 빌드와 실행을 함께 합니다.
quiz:
- q: javac가 만드는 파일은?
  options:
  - .exe 실행 파일
  - .class 바이트코드
  - .java 소스
  - .jar만 만든다
  answer: 1
  why: javac는 소스를 JVM이 읽는 바이트코드(.class)로 바꿉니다.
- q: main 메서드 이름을 Main으로 잘못 쓰면 언제 실패할까?
  options:
  - 컴파일할 때
  - 실행할 때
  - 실패하지 않는다
  - 저장할 때
  answer: 1
  why: Main이라는 메서드는 문법상 문제가 없지만 JVM이 시작점 main을 찾지 못합니다.
- q: 같은 .class 파일을 다른 운영체제에서 실행하려면?
  options:
  - 다시 컴파일한다
  - 소스를 고친다
  - 그 OS용 JVM을 설치한다
  - 불가능하다
  answer: 2
  why: 바이트코드는 플랫폼에 독립적이고 OS 차이는 JVM이 처리합니다.
checks:
- 'JDK = 개발 도구(javac 등) + 실행 환경(JVM), 컴파일과 실행은 별도 단계'
- '.java → javac → .class(바이트코드) → java 명령 → JVM이 main부터 실행'
- '컴파일 오류는 .class가 없음, main 누락은 실행 시점 오류'
- 'public 클래스 이름 = 파일 이름, 대소문자 구분, 문장 끝 ;'
- '주석: //, /* */, /** */(javadoc)'
---

> **짧은 답변 가이드**  
> 자바 소스(.java)는 javac 컴파일러가 문법을 검사한 뒤 바이트코드(.class)로 바꿉니다. java 명령을 실행하면 JVM이 그 클래스를 읽어 public static void main(String[] args)부터 실행하고, 운영체제별 차이는 JVM이 흡수하기 때문에 같은 .class를 여러 플랫폼에서 실행할 수 있습니다.

이 장은 『김영한의 자바 입문』 1장(Hello World)의 흐름을 따라가며, 첫 프로그램이 실행되기까지 무슨 일이 일어나는지 직접 정리한 글입니다.

## 첫 프로그램의 구조

화면에 인사말을 출력하는 가장 작은 자바 프로그램은 다음과 같습니다.

```java
public class Greeting {
    public static void main(String[] args) {
        System.out.println("안녕, 자바");
    }
}
```

- `public class Greeting { ... }`: 자바 코드는 반드시 클래스 안에 있어야 합니다. public 클래스 이름은 파일 이름(Greeting.java)과 같아야 합니다.
- `public static void main(String[] args)`: JVM이 프로그램을 시작할 때 찾는 진입점입니다. 이름, static, 매개변수 형태가 정해져 있습니다.
- `System.out.println(...)`: 표준 출력(콘솔)에 값을 쓰고 줄을 바꿉니다.
- 문장은 `;`로 끝나고, `{ }`는 코드 블록의 범위를 나타냅니다. 자바는 대소문자를 구분합니다.

자바 25부터는 학습용으로 클래스 선언을 생략하고 `void main()`과 `IO.println()`만으로 시작할 수 있는 간결한 형태도 정식 기능이 되었습니다. 다만 실무 코드와 이후 내용은 위의 전통적인 형태를 기준으로 합니다.

## 컴파일과 실행은 별개의 단계

자바 개발 도구 묶음인 JDK에는 컴파일러(javac)와 실행 환경(JVM)이 함께 들어 있습니다. IDE의 실행 버튼은 두 단계를 한 번에 처리할 뿐, 내부에서는 다음 순서로 진행됩니다.

1. **컴파일**: `javac Greeting.java`가 문법을 검사하고 `Greeting.class`를 만듭니다. 오류가 있으면 .class가 생기지 않습니다.
2. **실행**: `java Greeting`이 JVM을 띄우고, JVM이 클래스를 메모리에 올린 뒤 main 메서드를 호출합니다.

::lab(w:pipeline)

소스 코드 상태를 바꿔 가며 어느 단계에서 멈추는지 확인해 보세요. 문법 오류는 컴파일 단계에서, 시작점이 없는 문제는 실행 단계에서 드러납니다.

::lab(case)

## 한 번 작성해 어디서나 실행

바이트코드는 특정 CPU의 기계어가 아니라 JVM이 이해하는 중간 명령입니다. 운영체제마다 그에 맞는 JVM이 있으므로 개발자는 .class(또는 jar) 하나만 배포하면 됩니다. JVM이 클래스를 읽고 메모리를 나누고 바이트코드를 실행하는 자세한 과정은 [클래스 파일은 JVM에서 어떻게 실행될까?](/articles/jvm-runtime)에서 이어집니다.

::lab(w:deploy)

## 출력과 주석

`println`은 출력 뒤에 줄을 바꾸고 `print`는 바꾸지 않습니다. 문자열 안에서 `\n`은 줄바꿈, `\t`는 탭입니다. 코드 결과를 비교해 보세요.

::lab(review)

주석은 컴파일러가 무시하는 설명입니다. 코드가 **무엇을** 하는지는 이름으로 드러내고, 주석에는 **왜** 그렇게 했는지를 남기는 편이 좋습니다.

::lab(w:comment)

## 꼬리질문과 해설

### JDK와 JRE는 무엇이 다를까?

JRE는 프로그램을 실행하는 데 필요한 JVM과 기본 라이브러리이고, JDK는 여기에 javac, jar, javadoc 같은 개발 도구를 더한 묶음입니다. 자바 11부터는 별도 JRE 배포가 사라져 개발자는 JDK를 설치합니다.

### java Greeting.java처럼 소스를 바로 실행할 수 있는 이유는?

자바 11부터 단일 파일 소스는 java 명령이 메모리에서 컴파일한 뒤 바로 실행합니다. .class 파일을 남기지 않을 뿐 컴파일 단계가 사라진 것은 아닙니다.
