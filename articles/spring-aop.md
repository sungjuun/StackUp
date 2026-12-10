---
slug: "spring-aop"
title: "메서드 주변 동작은 언제 실행될까?"
category: "Spring"
summary: "Spring AOP는 호출 지점에 맞는 어드바이스를 프록시에서 적용합니다. 호출 앞뒤에 공통 동작을 둘 수 있습니다."
minutes: 16
date: "2026-12-09"
published: true
tags: ["Spring AOP","Spring"]
cover: "topic"
sources:
  - - Spring AOP 프록시
    - 'https://docs.spring.io/spring-framework/reference/core/aop/proxying.html'
  - - Spring Advice 유형
    - >-
      https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html
section: ["spring","AOP와 프록시",10]
exercise:
  title: Spring AOP 실습
  input: 비교 조건
  labels:
    - 어드바이스 상태
    - 호출자 결과
  scenarios:
    - option: 정상 반환
      stages:
        - action: 프록시 진입
          why: 호출을 감싸는 측정 시점을 기록합니다.
          values:
            - 시작 시간 기록
            - 대기
        - action: 타깃 종료
          why: finally에서 시간을 기록하고 결과를 반환합니다.
          values:
            - 시간 기록 완료
            - 파일 ID
    - option: 예외 전달
      stages:
        - action: 프록시 진입
          why: 동일한 어드바이스가 대상 메서드를 호출합니다.
          values:
            - 시작 시간 기록
            - 대기
        - action: 타깃에서 예외
          why: finally의 시간 기록은 실행되고 원래 예외가 올라갑니다.
          values:
            - 시간 기록 완료
            - 내보내기 오류
review:
  title: 정상 반환과 예외에서 동작하는 advice
  requestLabel: 선택한 advice와 타깃 결과
  resultLabel: 호출 기록
  examples:
    - condition: 정상 반환
      input: |-
        측정 타깃이 "done" 반환 
        before·afterReturning·after 등록
      output: before → target → afterReturning·after
      explanation: 정상 반환 때만 관측하는 작업이 실행됩니다. 뒤쪽 두 advice의 상세 순서는 구성에 의존합니다.
    - condition: 예외 전파
      input: |-
        타깃이 예제 런타임 예외 발생 
        before·afterThrowing·after 등록
      output: before → target 오류 → afterThrowing·after
      explanation: 반환값 관측 대신 예외 경로가 열립니다.
widgets:
  problem:
    type: choice
    title: 공통 코드를 어디에 둘까
    options:
    - label: 서비스마다 복사
      tone: bad
      code: "public Order place(Cart c) {\n  long t = System.nanoTime();         // 공통\n  log.info(\"start place\");            // 공통\n  Order o = /* 핵심 로직 */;\n  log.info(\"took {}\", System.nanoTime() - t); // 공통\n  return o;\n}\n// pay(), join(), cancel() ... 모두 같은 코드"
      note: 핵심 로직보다 공통 코드가 더 많아지고, 기록 형식을 바꾸려면 모든 메서드를 고쳐야 합니다.
    - label: Aspect로 분리
      tone: ok
      code: "@Aspect @Component\nclass TimingAspect {\n  @Around(\"execution(* com.shop..*Service.*(..))\")\n  Object time(ProceedingJoinPoint pjp) throws Throwable {\n    long t = System.nanoTime();\n    try { return pjp.proceed(); }\n    finally { log.info(\"{} {}ns\", pjp.getSignature(), System.nanoTime() - t); }\n  }\n}\n// 서비스는 핵심 로직만 남음"
      note: 공통 동작은 한곳에 있고, 적용 범위는 Pointcut 한 줄로 조절합니다.
  terms:
    type: matrix
    title: AOP 용어 정리
    rows:
    - 무엇을
    - 어디에
    - 묶음
    cols:
    - 용어
    - Spring에서
    cells:
    - row: 0
      col: 0
      items:
      - Advice
      tone: info
      note: 실행할 부가 기능 코드와 실행 시점입니다.
    - row: 0
      col: 1
      items:
      - '@Around 메서드 등'
      tone: info
      note: '@Before, @After 같은 어노테이션이 붙은 메서드입니다.'
    - row: 1
      col: 0
      items:
      - Join Point
      - Pointcut
      tone: ok
      note: 끼워 넣을 수 있는 지점(Join Point) 중 실제로 고른 것(Pointcut)입니다.
    - row: 1
      col: 1
      items:
      - 메서드 실행
      - execution(...)
      tone: ok
      note: Spring AOP의 Join Point는 메서드 실행 하나뿐입니다.
    - row: 2
      col: 0
      items:
      - Aspect
      - Advisor
      tone: warn
      note: Pointcut + Advice를 묶은 모듈입니다. Advisor는 하나씩 묶은 최소 단위입니다.
    - row: 2
      col: 1
      items:
      - '@Aspect 클래스'
      tone: warn
      note: 빈으로 등록돼야 동작합니다(@Component 등).
  advice:
    type: sequence
    title: Advice 실행 순서
    actors:
    - 호출자
    - 프록시
    - Aspect
    - 대상 메서드
    variants:
    - label: 정상 반환
      steps:
      - from: 0
        to: 1
        label: order.place()
        note: 호출자는 프록시를 부릅니다.
      - from: 1
        to: 2
        label: '@Around 시작'
        note: proceed() 전 코드가 실행됩니다.
      - from: 1
        to: 2
        label: '@Before'
        note: 대상 실행 직전입니다.
      - from: 2
        to: 3
        label: proceed()
        note: 실제 메서드가 실행됩니다.
      - from: 3
        to: 2
        label: return Order
        tone: ok
        note: 정상 반환.
      - from: 1
        to: 2
        label: '@AfterReturning → @After'
        tone: ok
        note: 반환값을 볼 수 있고, 마지막으로 @After가 실행됩니다.
      - from: 2
        to: 0
        label: '@Around 끝 → Order'
        tone: ok
        note: 호출자가 결과를 받습니다.
    - label: 예외 발생
      steps:
      - from: 0
        to: 1
        label: order.place()
        note: 같은 호출입니다.
      - from: 2
        to: 3
        label: '@Before → proceed()'
        note: 대상이 실행됩니다.
      - from: 3
        to: 2
        label: throw StockException
        tone: bad
        note: 재고 부족 예외가 던져집니다.
      - from: 1
        to: 2
        label: '@AfterThrowing → @After'
        tone: warn
        note: '@AfterReturning은 건너뛰고 예외용 Advice와 @After가 실행됩니다.'
      - from: 2
        to: 0
        label: StockException
        tone: bad
        note: '@Around가 잡아 삼키지 않는 한 예외가 그대로 호출자에게 갑니다.'
  pointcut:
    type: choice
    title: Pointcut 표현식
    options:
    - label: execution
      code: 'execution(public * com.shop.order..*Service.*(..))

        //        접근   반환 패키지(하위 포함) 클래스  메서드 인자'
      note: 가장 많이 씁니다. ..는 하위 패키지 전체, (..)는 인자 개수 무관입니다.
    - label: within
      code: within(com.shop.order..*)
      note: 해당 패키지 안의 모든 메서드입니다. 타입 단위로 넓게 고를 때 씁니다.
    - label: '@annotation'
      tone: ok
      code: '@annotation(com.shop.common.LogExecutionTime)'
      note: 어노테이션을 붙인 메서드만 고릅니다. 적용 대상이 코드에 명시되어 가장 예측하기 쉽습니다.
    - label: 너무 넓은 패턴
      tone: bad
      code: execution(* *(..))
      note: 모든 빈의 모든 메서드에 적용됩니다. 설정 빈이나 프레임워크 빈까지 프록시되어 예상 못한 오류가 납니다.
  proxy:
    type: sequence
    title: 주입되는 것은 프록시
    actors:
    - 컨테이너
    - OrderService 원본
    - 프록시
    - OrderController
    variants:
    - label: 빈 생성과 주입
      steps:
      - from: 0
        to: 1
        label: new OrderService()
        note: 원본 객체를 만들고 의존성을 주입합니다.
      - from: 0
        to: 2
        label: 프록시 생성 (BPP)
        note: AnnotationAwareAspectJAutoProxyCreator가 Pointcut에 걸리는지 보고 프록시로 감쌉니다.
      - from: 0
        to: 3
        label: 프록시 주입
        tone: ok
        note: 컨트롤러는 원본이 아닌 프록시를 받습니다.
      - from: 3
        to: 2
        label: place()
        note: 호출은 프록시로 갑니다.
      - from: 2
        to: 1
        label: Advice 후 위임
        tone: ok
        note: 프록시가 부가 기능을 실행한 뒤 원본을 호출합니다.
  self:
    type: sequence
    title: 내부 호출은 프록시를 우회한다
    actors:
    - 호출자
    - 프록시
    - OrderService 원본
    variants:
    - label: 외부 호출
      steps:
      - from: 0
        to: 1
        label: save()
        note: 외부에서 바로 save()를 부릅니다.
      - from: 1
        to: 2
        label: 트랜잭션 시작 → save()
        tone: ok
        note: Advice가 적용됩니다.
    - label: 내부 호출
      steps:
      - from: 0
        to: 1
        label: place()
        note: place()에는 @Transactional이 없습니다.
      - from: 1
        to: 2
        label: place() 위임
        note: 적용할 Advice가 없어 바로 원본으로 갑니다.
      - from: 2
        to: 2
        label: this.save()
        tone: bad
        note: 원본 안에서 자기 메서드를 부르므로 프록시를 거치지 않습니다. save()의 @Transactional은 무시됩니다.
  aspectj:
    type: matrix
    title: Spring AOP vs AspectJ
    rows:
    - Spring AOP
    - AspectJ
    cols:
    - 위빙 시점
    - 대상
    - 자기 호출
    cells:
    - row: 0
      col: 0
      items:
      - 런타임 프록시
      tone: ok
      note: 추가 컴파일러 없이 설정만으로 동작합니다.
    - row: 0
      col: 1
      items:
      - 빈의 public 메서드
      tone: warn
      note: Spring이 관리하는 빈에만 적용됩니다.
    - row: 0
      col: 2
      items:
      - 적용 안 됨
      tone: bad
      note: 프록시를 거치지 않기 때문입니다.
    - row: 1
      col: 0
      items:
      - 컴파일·로드 타임
      tone: info
      note: ajc 컴파일러나 Java 에이전트가 필요합니다.
    - row: 1
      col: 1
      items:
      - 생성자
      - 필드
      - private
      tone: ok
      note: 모든 객체의 거의 모든 지점에 적용됩니다.
    - row: 1
      col: 2
      items:
      - 적용됨
      tone: ok
      note: 바이트코드 자체가 바뀌기 때문입니다.
  custom:
    type: choice
    title: 커스텀 어노테이션 Aspect
    options:
    - label: 어노테이션 정의
      code: '@Target(ElementType.METHOD)

        @Retention(RetentionPolicy.RUNTIME)

        public @interface LogExecutionTime {}'
      note: 런타임에 읽을 수 있도록 RUNTIME 보존 정책을 줍니다.
    - label: Aspect
      code: "@Around(\"@annotation(LogExecutionTime)\")\nObject log(ProceedingJoinPoint pjp) throws Throwable {\n  long t = System.currentTimeMillis();\n  try { return pjp.proceed(); }\n  finally { log.info(\"{} {}ms\", pjp.getSignature().getName(),\n                     System.currentTimeMillis() - t); }\n}"
      note: 어노테이션이 붙은 메서드에만 적용됩니다.
    - label: 사용
      tone: ok
      code: '@LogExecutionTime

        public Report build(Month m) { ... }'
      note: 측정하고 싶은 곳에 한 줄만 붙이면 됩니다. 내부 호출에는 적용되지 않는다는 점은 같습니다.
checks:
- '횡단 관심사: 로깅·트랜잭션·보안처럼 여러 곳에 반복되는 기능을 Aspect로 분리'
- '용어: Aspect(모듈), Advice(실행 코드·시점), Pointcut(적용 조건), Join Point(메서드 실행)'
- 'Advice 5종: @Before, @AfterReturning, @AfterThrowing, @After, @Around(`proceed()` 호출 책임)'
- '프록시 기반: 컨테이너가 원본 대신 프록시를 주입하고, 프록시가 Advice 후 원본 호출'
- 'Self-Invocation: `this.method()` 내부 호출은 프록시를 거치지 않아 AOP 미적용, 빈 분리로 해결'
- 'AspectJ: 바이트코드 위빙으로 private·생성자·자기 호출까지 가능, 대신 설정이 복잡'
---

> **짧은 답변 가이드**  
> Spring AOP는 호출 지점에 맞는 어드바이스를 프록시에서 적용합니다. 호출 앞뒤에 공통 동작을 둘 수 있습니다.

## AOP가 해결하는 문제 — 횡단 관심사의 중복

주문, 결제, 회원 서비스 모두에 "실행 시간 기록", "트랜잭션 시작과 종료", "권한 확인" 코드가 똑같이 들어간다고 해 봅시다. 이런 코드는 비즈니스 로직과 상관없이 여러 클래스를 가로질러 반복되므로 횡단 관심사라고 부릅니다. 복사해 붙이면 핵심 로직이 묻히고, 기록 방식을 바꿀 때 수십 곳을 고쳐야 합니다.

AOP(관점 지향 프로그래밍)는 이 공통 코드를 한곳(Aspect)에 모으고, 어디에 적용할지만 선언하게 합니다. 서비스 코드는 자기 일만 하고, 공통 동작은 실행 시점에 덧붙습니다.

::lab(w:problem)

## 핵심 용어 — Aspect, Pointcut, Advice, Join Point

Join Point는 공통 동작을 끼워 넣을 수 있는 실행 지점으로, Spring AOP에서는 메서드 실행입니다. Pointcut은 그중 어떤 지점을 고를지 정하는 조건식입니다. Advice는 그 지점에서 실행할 코드와 시점(전, 후, 감싸기)입니다. Aspect는 Pointcut과 Advice를 묶은 모듈이고, Advice를 대상에 적용하는 과정을 위빙이라 합니다.

::lab(w:terms)

## Advice 유형 5가지 — 언제 무엇이 실행되나

`@Before`는 메서드 실행 전, `@AfterReturning`은 정상 반환 후, `@AfterThrowing`은 예외가 던져진 후, `@After`는 결과와 상관없이 마지막에(finally처럼) 실행됩니다. `@Around`는 메서드 호출 자체를 감싸서 `proceed()`를 부를지, 인자나 반환값을 바꿀지까지 결정합니다. 가장 강력하지만 `proceed()`를 빼먹거나 예외를 삼키면 동작이 깨집니다.

::lab(w:advice)

대상 메서드가 정상 반환할 때와 예외를 던질 때 어떤 Advice가 어떤 순서로 실행되는지 확인해 보세요.

::lab(case)

정상 반환과 예외 전파 상황에서 각 Advice가 받는 값과 호출자가 받는 결과를 비교해 보세요.

::lab(review)

### 측정을 항상 실행해야 한다면 어느 경계를 고를까?

around에서 proceed의 양쪽을 감싸고 finally에 기록하거나, 목적에 따라 after advice를 사용할 수 있습니다.

## Pointcut 표현식 — 어떤 메서드에 적용할지 선택하기

`execution(* com.shop.order..*Service.*(..))`처럼 반환 타입, 패키지, 클래스, 메서드 이름, 인자를 패턴으로 지정합니다. `within`은 타입이나 패키지 단위로, `@annotation`은 특정 어노테이션이 붙은 메서드만 고릅니다. 실무에서는 패키지 패턴이 의도치 않게 넓어지는 일이 잦아서 어노테이션 기반 Pointcut이 안전한 편입니다.

::lab(w:pointcut)

## 프록시 동작 원리 — JDK Dynamic Proxy vs CGLIB

Spring AOP는 대상 빈을 직접 바꾸지 않고, 그 빈을 감싸는 프록시를 만들어 컨테이너에 대신 등록합니다. 다른 빈이 주입받는 것은 프록시이고, 프록시가 Advice를 실행한 뒤 실제 객체를 호출합니다. 인터페이스가 있으면 JDK 동적 프록시를, 없거나 설정이 그렇다면 클래스를 상속하는 CGLIB 프록시를 만듭니다. Spring Boot는 기본으로 CGLIB을 씁니다.

::lab(w:proxy)

## Self-Invocation 문제 — AOP의 가장 흔한 함정

프록시는 바깥에서 들어오는 호출만 가로챕니다. 같은 객체 안에서 `this.save()`처럼 자기 메서드를 부르면 프록시를 거치지 않고 실제 객체의 메서드가 바로 실행되므로 Advice가 적용되지 않습니다. `@Transactional`이 "가끔 안 먹는" 가장 흔한 이유입니다. 해결은 대개 그 메서드를 별도 빈으로 분리하는 것입니다.

::lab(w:self)

## Spring AOP vs AspectJ — 언제 무엇을 선택할까

Spring AOP는 런타임 프록시 방식이라 설정이 간단하지만 Spring 빈의 public 메서드 실행에만 적용됩니다. AspectJ는 컴파일 시점이나 클래스 로딩 시점에 바이트코드를 직접 바꾸므로 생성자, 필드 접근, private 메서드, 자기 호출까지 가로챌 수 있습니다. 대부분의 서비스 코드에는 Spring AOP로 충분하고, 그 한계를 넘어야 할 때 AspectJ를 고려합니다.

::lab(w:aspectj)

## 실무 활용 사례 — 커스텀 어노테이션으로 선언적 AOP

적용 대상을 패키지 패턴 대신 어노테이션으로 표시하면 의도가 코드에 드러납니다. `@LogExecutionTime` 같은 어노테이션을 만들고, Aspect에서 `@annotation(LogExecutionTime)`을 Pointcut으로 쓰면 붙인 메서드에만 실행 시간 기록이 적용됩니다. `@Transactional`, `@Cacheable`, `@PreAuthorize`도 같은 원리로 동작하는 선언적 AOP입니다.

::lab(w:custom)

## 꼬리질문과 해설

### 예외가 나도 호출을 성공으로 바꾸면 편하지 않을까?

예외를 숨기면 호출자의 오류 처리와 트랜잭션 판단이 바뀝니다. 관찰용 어드바이스는 기록 책임만 맡고 원래 결과나 예외를 유지하는 편이 명확합니다.
