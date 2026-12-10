---
slug: "spring-component-scan"
title: "스캔 시작 위치를 바꾸면 어떤 빈이 등록될까?"
category: "Spring"
summary: "컴포넌트 스캔은 지정한 기준 패키지와 포함·제외 조건에서 빈 후보를 발견합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Spring 컴포넌트 스캔","Spring"]
cover: "topic"
sources: [["Spring 컴포넌트 스캔과 필터","https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html"]]
section: ["spring","컨테이너와 빈",50]
exercise:
  title: Spring 컴포넌트 스캔 실습
  input: 비교 조건
  labels:
    - 스캔 범위
    - 발견한 빈
  scenarios:
    - option: app.orders에서 시작
      stages:
        - action: 패키지 탐색
          why: 하위에 있는 주문 서비스가 후보입니다.
          values:
            - app.orders 하위
            - OrderService
        - action: 스캔 종료
          why: 형제 패키지는 지나가지 않습니다.
          values:
            - app.shared 제외
            - Formatter 미등록
    - option: app에서 시작
      stages:
        - action: 패키지 탐색
          why: orders와 shared 모두 하위입니다.
          values:
            - app 하위
            - OrderService
        - action: 추가 후보 등록
          why: shared에서 포맷터도 발견합니다.
          values:
            - app.shared 포함
            - OrderService · Formatter
review:
  title: 클래스패스에 있어도 빈 후보에서 빠지는 경우
  requestLabel: 기준 범위와 필터
  resultLabel: 등록 결과
  examples:
    - condition: 기본 스캔
      input: |-
        app.service 하위 
        @Service Worker, @Component DemoWorker
      output: Worker와 DemoWorker 후보
      explanation: 둘 다 범위 안의 기본 스테레오타입입니다.
    - condition: 테스트 어댑터 제외
      input: |-
        같은 범위 
        DemoWorker에 적용되는 excludeFilters
      output: Worker만 후보
      explanation: 클래스가 클래스패스에 남아도 정의가 만들어지지 않습니다.
widgets:
  anatomy:
    type: choice
    title: 합성 어노테이션 분해
    options:
    - label: '@SpringBootConfiguration'
      badge: 설정
      tone: info
      note: '@Configuration과 같아서 @Bean 메서드를 둘 수 있습니다.'
    - label: '@EnableAutoConfiguration'
      badge: 자동 설정
      tone: ok
      note: AutoConfiguration.imports에 나열된 설정 중 조건이 맞는 것을 가져옵니다.
    - label: '@ComponentScan'
      badge: 스캔
      tone: warn
      code: 'com.example.app.ShopApplication   ← 기준 패키지 com.example.app

        com.example.app.orders.OrderService      ✓ 스캔

        com.example.app.shared.PriceFormatter    ✓ 스캔

        com.example.common.Clock                 ✗ 범위 밖'
      note: 메인 클래스 패키지와 하위만 기본 대상입니다.
  asm:
    type: sequence
    title: 후보 탐색 과정
    actors:
    - 스캐너
    - 클래스패스
    - MetadataReader(ASM)
    - BeanDefinition 레지스트리
    variants:
    - label: 후보 클래스
      steps:
      - from: 0
        to: 1
        label: classpath*:com/example/app/**/*.class
        note: 기준 패키지 아래 파일을 찾습니다.
      - from: 0
        to: 2
        label: OrderService.class 읽기
        note: JVM에 로딩하지 않고 바이트코드만 읽습니다.
      - from: 2
        to: 0
        label: '@Service (메타 @Component)'
        tone: ok
        note: 기본 포함 필터에 맞습니다.
      - from: 0
        to: 3
        label: ScannedGenericBeanDefinition 등록
        tone: ok
        note: 클래스 이름과 메타데이터만 담습니다.
    - label: 일반 클래스
      steps:
      - from: 0
        to: 2
        label: MoneyUtils.class 읽기
        note: 어노테이션이 없습니다.
      - from: 2
        to: 0
        label: 필터 불일치
        tone: warn
        note: 로딩되지 않고 건너뜁니다. static 블록도 실행되지 않습니다.
  filters:
    type: choice
    title: 필터 적용 예
    options:
    - label: 기본
      code: '@ComponentScan("com.example.app")'
      note: '@Component 계열만 후보입니다.'
    - label: 포함 필터
      tone: ok
      code: "@ComponentScan(basePackages = \"com.example.app\",\n  includeFilters = @Filter(type = ASSIGNABLE_TYPE, classes = Handler.class))"
      note: 어노테이션이 없어도 Handler 구현체를 후보로 추가합니다. 범위는 그대로입니다.
    - label: 제외 필터
      tone: warn
      code: "@ComponentScan(basePackages = \"com.example.app\",\n  excludeFilters = @Filter(type = REGEX, pattern = \".*\\\\.legacy\\\\..*\"))"
      note: legacy 패키지의 컴포넌트를 후보에서 뺍니다.
    - label: Boot 기본 제외
      tone: info
      facts:
      - - TypeExcludeFilter
        - 테스트 슬라이스가 쓰는 확장 지점
      - - AutoConfigurationExcludeFilter
        - 자동 설정 클래스를 스캔에서 제외
      note: '@SpringBootApplication에 이미 들어 있습니다.'
  stereotypes:
    type: matrix
    title: 스테레오타입별 부가 동작
    rows:
    - '@Component'
    - '@Service'
    - '@Repository'
    - '@Controller'
    cols:
    - 스캔 대상
    - 추가 동작
    cells:
    - row: 0
      col: 0
      items:
      - 예
      tone: ok
      note: 기본 필터의 기준입니다.
    - row: 0
      col: 1
      items:
      - 없음
      tone: info
      note: 범용 컴포넌트.
    - row: 1
      col: 0
      items:
      - 예
      tone: ok
      note: '@Component를 메타 어노테이션으로 가집니다.'
    - row: 1
      col: 1
      items:
      - 없음 (역할 표시)
      tone: info
      note: 포인트컷 대상으로 쓰기 좋습니다.
    - row: 2
      col: 0
      items:
      - 예
      tone: ok
      note: 메타 어노테이션으로 스캔됩니다.
    - row: 2
      col: 1
      items:
      - 예외 변환
      tone: warn
      note: PersistenceExceptionTranslationPostProcessor가 DataAccessException으로 바꿉니다.
    - row: 3
      col: 0
      items:
      - 예
      tone: ok
      note: 메타 어노테이션으로 스캔됩니다.
    - row: 3
      col: 1
      items:
      - 핸들러 탐색
      tone: warn
      note: RequestMappingHandlerMapping이 매핑 메서드를 찾습니다.
  naming:
    type: choice
    title: 빈 이름 결정
    options:
    - label: OrderService
      badge: orderService
      tone: ok
      note: 첫 글자만 소문자로 바꿉니다.
    - label: URLParser
      badge: URLParser
      tone: info
      note: 앞 두 글자가 대문자면 그대로 둡니다(Introspector.decapitalize 규칙).
    - label: '@Component("legacyOrders")'
      badge: legacyOrders
      tone: ok
      note: 명시한 이름을 씁니다.
    - label: 이름 충돌
      badge: 시작 실패
      tone: bad
      code: 'com.example.app.orders.Validator

        com.example.app.members.Validator

        → ConflictingBeanDefinitionException: ''validator'''
      note: 둘 중 하나에 이름을 지정하거나 클래스 이름을 바꿉니다.
pitfalls:
- title: 다른 모듈의 컴포넌트가 등록되지 않음
  symptom: NoSuchBeanDefinitionException이 납니다.
  cause: 해당 클래스가 메인 클래스 패키지 밖에 있습니다.
  fix: '@Import나 자동 설정으로 명시적으로 가져오거나 기준 패키지를 조정합니다.'
- title: 테스트용 설정이 운영 컨텍스트에 등록됨
  symptom: 운영 실행 시 가짜 빈이 주입됩니다.
  cause: 테스트 설정 클래스가 스캔 범위 안의 main 소스에 있거나 @TestConfiguration을 쓰지 않았습니다.
  fix: 테스트 설정은 test 소스에 두고 @TestConfiguration이나 프로필로 경계를 만듭니다.
- title: 같은 이름의 클래스 때문에 시작 실패
  symptom: ConflictingBeanDefinitionException이 납니다.
  cause: 패키지가 달라도 기본 빈 이름이 같습니다.
  fix: '@Component("…")로 이름을 지정합니다.'
quiz:
- q: '@SpringBootApplication에 포함되지 않는 것은?'
  options:
  - '@ComponentScan'
  - '@EnableAutoConfiguration'
  - '@SpringBootConfiguration'
  - '@EnableTransactionManagement'
  answer: 3
  why: 트랜잭션 설정은 자동 설정이 처리하며 메타 어노테이션에는 포함되지 않습니다.
- q: 스캐너가 후보를 판단할 때 클래스를 JVM에 로딩하는가?
  options:
  - ASM으로 바이트코드만 읽는다
  - 모든 클래스를 로딩한다
  - '@Component 클래스만 먼저 로딩한다'
  - 리플렉션으로 읽는다
  answer: 0
  why: 로딩 비용과 static 초기화를 피하기 위해 메타데이터만 읽습니다.
- q: URLParser 클래스의 기본 빈 이름은?
  options:
  - urlParser
  - URLParser
  - uRLParser
  - urlparser
  answer: 1
  why: 앞 두 글자가 대문자면 이름을 바꾸지 않습니다.
checks:
- '@SpringBootApplication: Configuration + EnableAutoConfiguration + ComponentScan(메인 패키지 하위)'
- 'ASM 스캔: 클래스를 로딩하지 않고 바이트코드 메타데이터로 후보 판정'
- '필터: includeFilters·excludeFilters로 후보 조정, 기준 패키지는 그대로'
- '스테레오타입: 스캔은 동일, @Repository는 예외 변환, @Controller는 핸들러 탐색'
- '빈 이름: 첫 글자 소문자, 이름 충돌 시 @Component("이름")으로 지정'
---

> **짧은 답변 가이드**  
> 컴포넌트 스캔은 지정한 기준 패키지와 포함·제외 조건에서 빈 후보를 발견합니다.

## @SpringBootApplication의 구성

`@SpringBootApplication`은 세 어노테이션을 합친 것입니다. `@SpringBootConfiguration`은 이 클래스를 설정 클래스로, `@EnableAutoConfiguration`은 클래스패스를 보고 자동 설정을 가져오게, `@ComponentScan`은 이 클래스가 있는 패키지와 하위 패키지를 스캔하게 합니다. 그래서 메인 클래스를 최상위 패키지에 두어야 모든 컴포넌트가 발견됩니다.

::lab(w:anatomy)

스캔 기준을 app.orders에서 app으로 넓힐 때 새로 등록되는 빈을 확인해 보세요.

::lab(case)

## 클래스를 로딩하지 않고 읽는 방법 — ASM

스캐너는 기준 패키지 아래의 `.class` 파일을 모두 찾지만 하나하나 JVM에 로딩하지 않습니다. 클래스 로딩은 static 초기화를 실행하고 메모리를 쓰기 때문입니다. 대신 ASM 기반 `MetadataReader`로 바이트코드를 직접 읽어 어노테이션 정보만 확인하고, 후보로 판정된 클래스만 `BeanDefinition`으로 등록합니다. 실제 클래스 로딩과 객체 생성은 나중에 빈을 만들 때 일어납니다.

::lab(w:asm)

## includeFilters와 excludeFilters

기본 필터는 `@Component`가 붙은(메타 어노테이션 포함) 클래스를 후보로 고릅니다. `includeFilters`로 어노테이션이 없는 클래스를 추가하거나, `excludeFilters`로 특정 타입·패턴을 뺄 수 있습니다. 필터는 기준 패키지 안에서만 동작하므로 범위 자체를 넓히지는 않습니다. Boot의 테스트 슬라이스와 자동 설정 클래스 제외도 이 필터로 구현돼 있습니다.

::lab(w:filters)

포함 필터와 제외 필터가 함께 있을 때 어떤 클래스가 후보가 되는지 확인해 보세요.

::lab(review)

### 테스트 빈이 운영 컨텍스트에 들어오면?

스캔 패키지, 프로필과 명시적 설정 경계를 먼저 확인합니다. 단순 이름 변경만으로 등록 경계가 만들어지지는 않습니다.

## @Component 계열 어노테이션의 차이

`@Service`, `@Repository`, `@Controller`는 모두 `@Component`를 메타 어노테이션으로 가지므로 스캔 대상이 되는 방식은 같습니다. 차이는 부가 의미입니다. `@Repository`는 영속성 예외를 Spring의 `DataAccessException`으로 바꾸는 후처리 대상이 되고, `@Controller`는 MVC의 핸들러 탐색 대상이 됩니다. `@Service`는 역할을 드러내는 이름일 뿐 추가 동작이 없습니다.

::lab(w:stereotypes)

## Bean 이름 규칙과 충돌

이름을 지정하지 않으면 클래스의 단순 이름에서 첫 글자를 소문자로 바꾼 값이 빈 이름이 됩니다(`OrderService` → `orderService`). 앞의 두 글자가 모두 대문자면 그대로 둡니다(`URLParser` → `URLParser`). 다른 패키지에 같은 이름의 클래스가 있으면 이름이 겹쳐 `ConflictingBeanDefinitionException`이 나므로, `@Component("…")`로 이름을 지정하거나 클래스 이름을 바꿉니다.

::lab(w:naming)

## 꼬리질문과 해설

### 패키지를 넓게 잡으면 항상 편할까?

테스트용 구성이나 다른 모듈의 빈까지 끌어올 수 있습니다. 구체적인 공통 기준 패키지나 명시적 구성 가져오기로 의도를 드러냅니다.
