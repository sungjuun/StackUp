---
slug: "spring-proxy-types"
title: "프록시가 구현을 감싸는 방법은 어떻게 다를까?"
category: "Spring"
summary: "JDK 동적 프록시는 인터페이스를 구현하고, 클래스 프록시는 대상 클래스를 상속합니다. 호출 가능한 메서드와 주입 타입이 달라질 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["JDK·클래스 프록시","Spring"]
cover: "topic"
sources: [["Spring 프록시 선택 메커니즘","https://docs.spring.io/spring-framework/reference/core/aop/proxying.html"]]
section: ["spring","AOP와 프록시",20]
exercise:
  title: JDK·클래스 프록시 실습
  input: 비교 조건
  labels:
    - 프록시가 제공하는 타입
    - 구체 클래스 타입 확인
  scenarios:
    - option: JDK 프록시
      stages:
        - action: 프록시 생성
          why: ExportPort를 구현하는 프록시를 만듭니다.
          values:
            - ExportPort
            - 아직 확인 전
        - action: 호출과 타입 검사
          why: 인터페이스 호출은 되지만 구현 객체 자체는 아닙니다.
          values:
            - ExportPort 호출 성공
            - ReportExporter 타입 아님
    - option: 클래스 프록시
      stages:
        - action: 프록시 생성
          why: 구체 클래스의 하위 클래스를 만듭니다.
          values:
            - ReportExporter 하위 타입
            - 아직 확인 전
        - action: 호출과 타입 검사
          why: 재정의 가능한 메서드를 가로챌 수 있습니다.
          values:
            - 프록시 메서드 경유
            - ReportExporter 타입에 할당 가능
review:
  title: 프록시 타입과 가로챌 수 있는 호출
  requestLabel: 대상 메서드와 구성
  resultLabel: 어드바이스 적용
  examples:
    - condition: 인터페이스를 통한 호출
      input: |-
        Port.run()에 final 구현 
        JDK 프록시로 외부 호출
      output: 인터페이스 경계에서 advice 적용 가능
      explanation: 구현 메서드를 재정의하지 않고 호출을 중개합니다.
    - condition: 클래스의 final 메서드
      input: |-
        PortImpl.run() final 
        클래스 기반 프록시
      output: 해당 메서드에는 advice 적용 불가
      explanation: 하위 타입에서 메서드를 바꿀 수 없습니다.
widgets:
  what:
    type: sequence
    title: 프록시를 거치는 호출
    actors:
    - OrderController
    - 프록시
    - 트랜잭션 매니저
    - OrderService 원본
    variants:
    - label: '@Transactional 호출'
      steps:
      - from: 0
        to: 1
        label: place(cart)
        note: 컨트롤러는 OrderService라고 믿고 프록시를 부릅니다.
      - from: 1
        to: 2
        label: begin
        note: '부가 기능: 트랜잭션 시작.'
      - from: 1
        to: 3
        label: place(cart)
        note: 실제 객체에 위임합니다.
      - from: 3
        to: 1
        label: return
        tone: ok
        note: 비즈니스 로직 완료.
      - from: 1
        to: 2
        label: commit
        tone: ok
        note: '부가 기능: 커밋.'
  jdk:
    type: choice
    title: JDK 동적 프록시
    options:
    - label: 생성
      code: "OrderService proxy = (OrderService) Proxy.newProxyInstance(\n    loader,\n    new Class[]{ OrderService.class },        // 인터페이스\n    (p, method, args) -> {\n        log.info(\"call {}\", method.getName());\n        return method.invoke(target, args);    // 리플렉션 호출\n    });"
      note: 인터페이스 목록과 InvocationHandler만 있으면 됩니다.
    - label: 타입 관계
      tone: warn
      code: 'proxy instanceof OrderService          // true (인터페이스)

        proxy instanceof OrderServiceImpl      // false

        proxy.getClass()  → jdk.proxy2.$Proxy42'
      note: 구현 클래스와는 형제 관계입니다.
    - label: 구체 타입 주입
      tone: bad
      code: "@Autowired OrderServiceImpl service;\n→ BeanNotOfRequiredTypeException:\n  Bean is of type '$Proxy42' …"
      note: 인터페이스 타입으로 주입받아야 합니다.
  cglib:
    type: choice
    title: CGLIB 프록시
    options:
    - label: 생성 원리
      code: "class OrderService$$SpringCGLIB$$0 extends OrderService {\n  @Override public Order place(Cart c) {\n    // interceptor: 부가 기능 → super.place(c) 또는 target.place(c)\n  }\n}"
      note: 하위 클래스를 런타임에 만들어 메서드를 오버라이드합니다.
    - label: 타입 관계
      tone: ok
      code: 'proxy instanceof OrderService   // true (상속)

        @Autowired OrderService s;      // 구체 클래스로 주입 가능'
      note: 인터페이스가 없어도 됩니다.
    - label: final 제약
      tone: bad
      code: 'public final class PriceCalc { … }      // 프록시 생성 실패

        public final Money total() { … }        // 오버라이드 불가 → 부가 기능 미적용

        private void save() { … }               // 마찬가지'
      note: 상속과 오버라이드에 기대므로 final과 private은 가로챌 수 없습니다.
  compare:
    type: matrix
    title: JDK 프록시 vs CGLIB
    rows:
    - JDK 동적 프록시
    - CGLIB
    cols:
    - 생성 근거
    - 구체 타입 주입
    - final 메서드
    - 자기 호출
    cells:
    - row: 0
      col: 0
      items:
      - 인터페이스 구현
      tone: info
      note: 인터페이스가 반드시 있어야 합니다.
    - row: 0
      col: 1
      items:
      - 불가
      tone: bad
      note: 인터페이스 타입으로만 받을 수 있습니다.
    - row: 0
      col: 2
      items:
      - 인터페이스 메서드만
      tone: warn
      note: 인터페이스에 없는 메서드는 프록시로 호출할 수 없습니다.
    - row: 0
      col: 3
      items:
      - 적용 안 됨
      tone: bad
      note: 프록시를 거치지 않습니다.
    - row: 1
      col: 0
      items:
      - 클래스 상속
      tone: ok
      note: 인터페이스가 없어도 됩니다.
    - row: 1
      col: 1
      items:
      - 가능
      tone: ok
      note: 하위 클래스이므로 원본 타입과 호환됩니다.
    - row: 1
      col: 2
      items:
      - 적용 안 됨
      tone: bad
      note: 오버라이드할 수 없습니다.
    - row: 1
      col: 3
      items:
      - 적용 안 됨
      tone: bad
      note: this는 원본 객체를 가리킵니다.
  boot:
    type: choice
    title: 어떤 프록시가 만들어질까
    options:
    - label: 순수 Spring, 인터페이스 있음
      badge: JDK
      tone: info
      code: '@EnableAspectJAutoProxy  // proxyTargetClass=false'
      note: 인터페이스를 구현하면 JDK 프록시입니다.
    - label: 순수 Spring, 인터페이스 없음
      badge: CGLIB
      tone: ok
      note: 구현할 인터페이스가 없으니 상속 방식으로 만듭니다.
    - label: Spring Boot 기본
      badge: CGLIB
      tone: ok
      code: 'spring.aop.proxy-target-class=true  # 기본값'
      note: 인터페이스가 있어도 CGLIB입니다. 구체 타입 주입 문제를 피하기 위한 기본값입니다.
    - label: Boot에서 JDK로 바꾸기
      badge: JDK
      tone: warn
      code: spring.aop.proxy-target-class=false
      note: 인터페이스가 있는 빈만 JDK 프록시가 됩니다. 구체 타입 주입 코드가 있으면 깨집니다.
pitfalls:
- title: 구체 클래스로 주입받았더니 BeanNotOfRequiredTypeException
  symptom: 프록시 대상 빈을 구현 클래스 타입으로 주입받는 곳에서 시작이 실패합니다.
  cause: JDK 동적 프록시가 만들어져 구현 클래스와 타입이 호환되지 않습니다.
  fix: 인터페이스 타입으로 주입받거나 proxyTargetClass=true로 CGLIB을 씁니다.
- title: '@Transactional이 붙은 final 메서드가 트랜잭션 없이 실행'
  symptom: 롤백돼야 할 변경이 커밋됩니다.
  cause: CGLIB이 final 메서드를 오버라이드하지 못해 원본이 바로 실행됐습니다.
  fix: 프록시 대상 메서드에서는 final을 제거합니다. Kotlin은 all-open 플러그인을 씁니다.
- title: 프록시 안의 필드가 null로 보임
  symptom: 디버거에서 빈의 필드가 모두 null입니다.
  cause: CGLIB 프록시 객체 자체를 보고 있고, 실제 값은 위임 대상(원본)에 있습니다.
  fix: AopUtils.getTargetClass나 디버거에서 target 필드를 확인합니다. 필드에 직접 접근하지 말고 메서드를 씁니다.
quiz:
- q: JDK 동적 프록시를 만들기 위해 반드시 필요한 것은?
  options:
  - 기본 생성자
  - final 클래스
  - 인터페이스
  - CGLIB 라이브러리
  answer: 2
  why: JDK 프록시는 인터페이스를 구현하는 방식입니다.
- q: CGLIB 프록시가 가로챌 수 없는 것은?
  options:
  - public 메서드
  - final 메서드
  - protected 메서드
  - 인터페이스 없는 클래스의 메서드
  answer: 1
  why: 상속 기반이라 final 메서드는 오버라이드할 수 없습니다.
- q: Spring Boot의 기본 프록시 방식은?
  options:
  - 항상 JDK
  - 항상 CGLIB(proxyTargetClass=true)
  - AspectJ 위빙
  - 프록시를 만들지 않음
  answer: 1
  why: Boot 2.0부터 proxy-target-class 기본값이 true입니다.
checks:
- '프록시: 같은 타입으로 위장해 호출을 받고 부가 기능 후 실제 객체에 위임'
- 'JDK 동적 프록시: 인터페이스 구현 + InvocationHandler, 구체 클래스 타입으로 주입 불가'
- 'CGLIB: 대상 클래스를 상속해 오버라이드, final 클래스·메서드와 private은 불가'
- '공통 한계: 둘 다 `this` 자기 호출은 가로채지 못함'
- 'Spring Boot: proxy-target-class=true가 기본이라 인터페이스가 있어도 CGLIB'
---

> **짧은 답변 가이드**  
> JDK 동적 프록시는 인터페이스를 구현하고, 클래스 프록시는 대상 클래스를 상속합니다. 호출 가능한 메서드와 주입 타입이 달라질 수 있습니다.

## 프록시(Proxy)가 무엇인가

프록시는 실제 객체와 같은 타입으로 보이면서 호출을 대신 받아 앞뒤에 다른 일을 끼워 넣는 대리 객체입니다. 호출자는 진짜 객체를 쓰는 줄 알지만, 사실은 프록시를 통해 트랜잭션 시작, 권한 검사, 캐시 확인 같은 부가 기능이 실행된 뒤 실제 객체가 호출됩니다. Spring의 `@Transactional`, `@Cacheable`, `@Async`, AOP는 모두 프록시로 구현됩니다.

::lab(w:what)

## JDK Dynamic Proxy — 인터페이스 기반 프록시

JDK 표준 `java.lang.reflect.Proxy`는 런타임에 지정한 인터페이스를 구현하는 클래스를 만들어 냅니다. 모든 메서드 호출은 `InvocationHandler.invoke()` 한곳으로 모이고, 여기서 부가 기능을 실행한 뒤 리플렉션으로 실제 객체의 메서드를 부릅니다.

인터페이스를 구현할 뿐 원본 클래스와는 상속 관계가 없습니다. 그래서 프록시를 구체 클래스 타입으로 주입받으려 하면 실패합니다.

::lab(w:jdk)

## CGLIB — 클래스 상속 기반 프록시

CGLIB은 바이트코드를 생성해 대상 클래스를 상속하는 하위 클래스를 만들고, 메서드를 오버라이드해 부가 기능을 넣습니다. 인터페이스가 없어도 되고, 원본 클래스 타입으로 주입받을 수 있습니다.

상속 기반이므로 `final` 클래스는 프록시를 만들 수 없고, `final`이나 `private` 메서드는 오버라이드할 수 없어 부가 기능이 적용되지 않습니다. 예전에는 기본 생성자가 필요하고 생성자가 두 번 호출되는 문제가 있었지만, Spring 4부터는 Objenesis로 이를 해결했습니다.

::lab(w:cglib)

JDK 프록시와 클래스 프록시가 각각 어떤 타입으로 보이고, 구체 클래스 타입 확인이 어떻게 되는지 비교해 보세요.

::lab(case)

## 두 방식 비교

두 방식 모두 "바깥에서 들어오는 호출"만 가로챈다는 점은 같습니다. 같은 객체 안에서 `this.method()`로 부르면 어느 방식이든 프록시를 거치지 않습니다. 차이는 무엇을 근거로 프록시를 만드는가(인터페이스 vs 상속)와 그로 인한 제약입니다.

::lab(w:compare)

인터페이스를 통한 호출과 클래스의 final 메서드 호출에서 프록시가 무엇을 가로챌 수 있는지 확인해 보세요.

::lab(review)

### 클래스 방식으로 바꾸면 private 메서드도 가로챌까?

하위 타입이 private 메서드를 재정의할 수 없으므로 이 방식의 프록시로는 해당 호출을 가로채지 못합니다.

## Spring Boot의 proxyTargetClass 설정

순수 Spring은 대상이 인터페이스를 구현하면 JDK 프록시를, 아니면 CGLIB을 씁니다. Spring Boot 2.0부터는 `spring.aop.proxy-target-class=true`가 기본이라 인터페이스가 있어도 CGLIB을 씁니다. 구체 클래스 타입으로 주입받는 코드가 흔해서 생기는 `BeanNotOfRequiredTypeException`을 없애기 위한 선택입니다.

::lab(w:boot)

## 꼬리질문과 해설

### 클래스 프록시로 바꾸면 같은 객체 내부 호출도 가로챌까?

타깃 내부의 자기 호출은 Spring 프록시의 외부 진입점을 다시 통과하지 않습니다. 어드바이스를 적용할 경계에 맞게 다른 빈으로 책임을 나누는 방법을 검토합니다.
