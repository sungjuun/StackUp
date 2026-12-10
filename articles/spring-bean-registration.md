---
slug: "spring-bean-registration"
title: "애플리케이션의 구성 요소는 어떻게 등록할까?"
category: "Spring"
summary: "스캔, Java 설정의 @Bean, XML, 프로그래밍 API 등으로 빈 정의를 등록할 수 있습니다. 만든 객체가 컨테이너의 빈이 되려면 등록 경로가 있어야 합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring 빈 등록","Spring"]
cover: "topic"
sources:
  - - Spring 클래스패스 스캔과 빈 등록
    - >-
      https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html
  - - Spring Java 구성 기본 개념
    - >-
      https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html
section: ["spring","컨테이너와 빈",20]
exercise:
  title: Spring 빈 등록 실습
  input: 비교 조건
  labels:
    - 등록 경로
    - 빈 정의
  scenarios:
    - option: 컴포넌트 스캔
      stages:
        - action: 대상 발견
          why: 설정한 패키지의 컴포넌트를 후보로 읽습니다.
          values:
            - 스캔
            - 포매터 클래스
        - action: 정의 등록
          why: 발견한 클래스를 사용해 생성할 빈 정의를 내놓습니다.
          values:
            - 스캔
            - localFormatter
    - option: '@Bean 팩토리'
      stages:
        - action: 설정 해석
          why: 설정 클래스에서 팩토리 메서드를 읽습니다.
          values:
            - Java 설정
            - 외부 라이브러리 팩토리
        - action: 정의 등록
          why: 메서드 이름을 기본 빈 이름으로 사용합니다.
          values:
            - Java 설정
            - externalFormatter
review:
  title: 팩토리 메서드를 누가 부르는가
  requestLabel: 구성 설정과 호출
  resultLabel: 의존성 인스턴스
  examples:
    - condition: full 설정의 직접 호출
      input: |-
        @Configuration 
        sender()가 formatter() 호출
      output: 싱글턴 formatter 참조 재사용
      explanation: 향상된 설정 객체에서 컨테이너가 빈 조회를 중개합니다.
    - condition: 설정 프록시 없이 직접 호출
      input: |-
        @Configuration(proxyBeanMethods=false) 
        sender()가 formatter() 호출
      output: formatter()의 팩토리 본문 직접 실행
      explanation: 메서드가 새 객체를 만들어 관리된 빈과 달라질 수 있습니다.
widgets:
  four:
    type: matrix
    title: 빈 등록 방법
    rows:
    - 컴포넌트 스캔
    - '@Bean'
    - XML
    - registerBean
    cols:
    - 대상
    - 빈 이름
    - 주 용도
    cells:
    - row: 0
      col: 0
      items:
      - 내 클래스
      tone: ok
      note: 클래스에 어노테이션을 붙입니다.
    - row: 0
      col: 1
      items:
      - 클래스명 소문자
      note: orderService처럼 첫 글자만 소문자로 바꿉니다.
    - row: 0
      col: 2
      items:
      - 서비스·리포지토리
      tone: ok
      note: 가장 일반적인 방식입니다.
    - row: 1
      col: 0
      items:
      - 외부·복잡한 생성
      tone: ok
      note: 메서드 본문에서 자유롭게 조립합니다.
    - row: 1
      col: 1
      items:
      - 메서드명
      note: '@Bean(name=…)으로 바꿀 수 있습니다.'
    - row: 1
      col: 2
      items:
      - 라이브러리 설정
      tone: ok
      note: ObjectMapper, DataSource 등.
    - row: 2
      col: 0
      items:
      - 모든 클래스
      tone: warn
      note: 코드와 설정이 분리되지만 타입 안전성이 낮습니다.
    - row: 2
      col: 1
      items:
      - id 속성
      note: <bean id=…>.
    - row: 2
      col: 2
      items:
      - 레거시
      tone: warn
      note: 새 코드에서는 거의 쓰지 않습니다.
    - row: 3
      col: 0
      items:
      - 런타임 결정
      tone: info
      note: GenericApplicationContext.registerBean(…).
    - row: 3
      col: 1
      items:
      - 직접 지정
      note: 코드에서 이름을 넘깁니다.
    - row: 3
      col: 2
      items:
      - 동적·함수형 등록
      tone: info
      note: 조건에 따라 개수가 달라지는 빈 등.
  scan:
    type: sequence
    title: 컴포넌트 스캔이 빈을 찾기까지
    actors:
    - ComponentScan
    - 클래스패스
    - 후보 필터
    - 빈 정의 저장소
    variants:
    - label: 스캔
      steps:
      - from: 0
        to: 1
        label: com/shop/**/*.class
        note: 기준 패키지 아래 클래스 파일을 나열합니다.
      - from: 1
        to: 2
        label: 메타데이터 읽기
        note: 클래스를 로딩하지 않고 바이트코드에서 어노테이션 정보만 읽습니다.
      - from: 2
        to: 2
        label: '@Component 포함?'
        tone: ok
        note: '@Service처럼 @Component를 메타 어노테이션으로 가진 것도 포함됩니다.'
      - from: 2
        to: 3
        label: orderService 정의 등록
        tone: ok
        note: 아직 인스턴스는 없습니다. 정의만 등록됩니다.
  cglib:
    type: choice
    title: '@Bean 메서드끼리 호출하면'
    prompt: dataSource()를 두 @Bean 메서드에서 호출합니다.
    options:
    - label: '@Configuration (기본)'
      tone: ok
      code: "@Configuration\nclass DbConfig {\n  @Bean DataSource dataSource() { return new HikariDataSource(cfg); }\n  @Bean JdbcTemplate jdbc() { return new JdbcTemplate(dataSource()); }\n  @Bean TxManager tx() { return new TxManager(dataSource()); }\n}\n→ dataSource() 두 번 호출, 인스턴스는 1개"
      note: CGLIB 프록시가 dataSource() 호출을 가로채 컨테이너의 싱글턴을 돌려줍니다.
    - label: proxyBeanMethods = false
      tone: bad
      code: '@Configuration(proxyBeanMethods = false)

        … 같은 코드

        → HikariDataSource 2개 생성 (커넥션 풀 2개!)'
      note: 직접 호출은 그냥 자바 메서드 호출이 됩니다. 이 모드에서는 메서드 인자로 주입받아야 합니다.
    - label: 인자로 주입 (안전)
      tone: ok
      code: '@Bean JdbcTemplate jdbc(DataSource ds) { return new JdbcTemplate(ds); }'
      note: 프록시 여부와 관계없이 컨테이너의 빈을 받습니다. 시작 속도도 빠릅니다.
  choose:
    type: choice
    title: 무엇을 쓸까
    options:
    - label: 내 서비스 클래스
      badge: '@Service'
      tone: ok
      note: 스캔이 가장 간단합니다.
    - label: ObjectMapper 설정
      badge: '@Bean'
      tone: ok
      note: 라이브러리 클래스라 어노테이션을 붙일 수 없습니다.
    - label: DataSource 두 개 (주/보조)
      badge: '@Bean × 2'
      tone: info
      note: 같은 타입을 설정만 달리해 여러 개 만들고 @Qualifier로 구분합니다.
    - label: 프로퍼티로 구현 선택
      badge: '@Bean + @Conditional'
      tone: info
      note: payment.provider=toss이면 TossClient만 등록하는 식입니다.
pitfalls:
- title: '@Component를 붙였는데 빈이 없다고 나옴'
  symptom: NoSuchBeanDefinitionException이 납니다.
  cause: 클래스가 메인 클래스 패키지 바깥에 있어 스캔 범위에 들어가지 않았습니다.
  fix: 패키지 구조를 메인 클래스 아래로 옮기거나 scanBasePackages로 범위를 지정합니다.
- title: 커넥션 풀이 두 개 만들어짐
  symptom: DB 커넥션 수가 예상의 두 배입니다.
  cause: proxyBeanMethods=false 설정이나 @Component 클래스에서 @Bean 메서드를 직접 호출했습니다.
  fix: 다른 빈은 메서드 인자로 주입받습니다.
- title: 같은 이름의 빈 충돌
  symptom: BeanDefinitionOverrideException으로 시작이 실패합니다.
  cause: 다른 패키지에 같은 클래스 이름이 있어 기본 빈 이름이 겹쳤습니다.
  fix: '@Component("orderAdminService")처럼 이름을 명시합니다.'
quiz:
- q: 외부 라이브러리의 RestClient를 빈으로 등록하는 알맞은 방법은?
  options:
  - 클래스에 @Component 추가
  - new로 생성 후 static 보관
  - '@Autowired 필드'
  - '@Configuration 클래스의 @Bean 메서드'
  answer: 3
  why: 소스를 고칠 수 없으므로 @Bean 메서드에서 만들어 반환합니다.
- q: '@Configuration 클래스에서 @Bean 메서드를 두 번 호출해도 같은 객체가 오는 이유는?'
  options:
  - 자바가 메서드 결과를 캐시해서
  - static 메서드라서
  - '@Bean이 final이라서'
  - CGLIB 프록시가 호출을 가로채 싱글턴을 돌려줘서
  answer: 3
  why: 설정 클래스 프록시가 컨테이너의 기존 빈을 반환합니다.
- q: '@Service 클래스 OrderService의 기본 빈 이름은?'
  options:
  - OrderService
  - order
  - orderService
  - service
  answer: 2
  why: 클래스 이름의 첫 글자를 소문자로 바꾼 이름입니다.
checks:
- '등록 방법: 컴포넌트 스캔, @Bean, XML, 프로그래밍 API(registerBean)'
- '컴포넌트 스캔: 기준 패키지의 @Component(메타 포함) 클래스를 찾아 클래스명 소문자 이름으로 등록'
- '@Bean: 외부 라이브러리나 복잡한 생성, 메서드명이 빈 이름'
- 'CGLIB 설정 프록시: @Configuration에서 @Bean 메서드 직접 호출 시에도 싱글턴 보장, proxyBeanMethods=false면 미보장'
- '선택 기준: 내 클래스는 스캔, 외부·다중 인스턴스·조건부 등록은 @Bean'
---

> **짧은 답변 가이드**  
> 스캔, Java 설정의 @Bean, XML, 프로그래밍 API 등으로 빈 정의를 등록할 수 있습니다. 만든 객체가 컨테이너의 빈이 되려면 등록 경로가 있어야 합니다.

## 4가지 방법 한눈에 비교

빈을 등록하는 길은 네 가지입니다. 클래스에 `@Component` 계열 어노테이션을 붙여 스캔으로 찾게 하는 방법, `@Configuration` 클래스의 `@Bean` 메서드가 객체를 만들어 돌려주는 방법, XML의 `<bean>` 선언, 그리고 `registerBean()` 같은 프로그래밍 API입니다. 지금은 앞의 두 가지가 대부분이고, XML은 레거시에서, 프로그래밍 API는 조건에 따라 동적으로 등록할 때 씁니다.

::lab(w:four)

## @Component 계열 — 컴포넌트 스캔의 동작 원리

`@ComponentScan`이 지정한 패키지 아래 클래스 파일을 읽어 `@Component`가 붙은(메타 어노테이션 포함) 클래스를 찾고, 클래스 이름의 첫 글자를 소문자로 바꾼 이름으로 빈 정의를 등록합니다. `@Service`, `@Repository`, `@Controller`는 모두 `@Component`를 품고 있어 똑같이 스캔되며, 역할을 드러내는 이름표 역할과 일부 부가 기능(`@Repository`의 예외 변환)을 더합니다.

::lab(w:scan)

컴포넌트 스캔과 @Bean 팩토리로 같은 객체를 등록할 때 빈 정의가 어떻게 만들어지는지 비교해 보세요.

::lab(case)

## @Bean — 외부 라이브러리와 CGLIB 프록시

소스를 고칠 수 없는 외부 라이브러리 클래스(ObjectMapper, RestClient 등)나 생성 과정에 설정 값이 필요한 객체는 `@Bean` 메서드로 등록합니다. 메서드 이름이 빈 이름이 되고, 반환값이 빈이 됩니다.

`@Configuration` 클래스는 CGLIB으로 프록시됩니다. 그래서 한 `@Bean` 메서드가 다른 `@Bean` 메서드를 직접 호출해도 새 객체가 아니라 컨테이너에 있는 싱글턴이 돌아옵니다. `@Configuration(proxyBeanMethods = false)`이거나 `@Component` 클래스 안의 `@Bean`이면 이 보장이 없어 호출할 때마다 새 객체가 만들어집니다.

::lab(w:cglib)

full 설정에서 팩토리 메서드를 직접 호출할 때와 설정 프록시 없이 호출할 때, 같은 객체가 돌아오는지 비교해 보세요.

::lab(review)

### 설정 프록시를 끈 뒤에도 같은 빈을 쓰려면?

@Bean 메서드의 매개변수에서 필요한 의존성을 받습니다. 조립은 컨테이너에 맡깁니다.

## 실무 선택 기준 — 언제 무엇을 쓸까?

내가 작성한 애플리케이션 클래스는 스캔으로 등록하는 것이 기본입니다. 외부 클래스, 같은 타입을 설정만 달리해 여러 개 만들어야 할 때, 생성 로직이 복잡할 때, 조건(`@ConditionalOnProperty`)에 따라 다른 구현을 고를 때는 `@Bean`이 적합합니다.

::lab(w:choose)

## 꼬리질문과 해설

### 설정에 없는 외부 클래스를 주입받을 수 있을까?

해당 클래스 인스턴스를 반환하는 @Bean이나 프로그래밍 등록을 제공해 보세요. 타입이 발견될 수 있도록 반환 타입도 의도에 맞게 선언합니다.
