---
slug: "spring-container-interfaces"
title: "컨테이너 인터페이스에 따라 쓸 수 있는 기능은?"
category: "Spring"
summary: "BeanFactory는 빈 검색과 생성을 위한 기반입니다. ApplicationContext는 그 기반에 이벤트, 메시지, 리소스와 애플리케이션 초기화 관례를 더합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["BeanFactory와 ApplicationContext","Spring"]
cover: "topic"
sources: [["Spring BeanFactory API","https://docs.spring.io/spring-framework/reference/core/beans/beanfactory.html"]]
section: ["spring","컨테이너와 빈",30]
exercise:
  title: BeanFactory와 ApplicationContext 실습
  input: 비교 조건
  labels:
    - 초기화 시점
    - 오류가 드러나는 위치
  scenarios:
    - option: 단순 BeanFactory
      stages:
        - action: 정의 등록
          why: 정의가 있어도 아직 getBean을 호출하지 않았습니다.
          values:
            - 등록만 완료
            - 미확인
        - action: 첫 빈 조회
          why: 생성을 시도하면서 누락된 의존성이 드러납니다.
          values:
            - getBean
            - 호출자에게 오류
    - option: ApplicationContext
      stages:
        - action: 컨텍스트 갱신
          why: 즉시 초기화 대상 싱글턴을 준비합니다.
          values:
            - refresh
            - 의존성 확인
        - action: 빈 생성 실패
          why: 서비스를 사용하기 전에 초기화가 실패합니다.
          values:
            - refresh 중단
            - 기동 단계 오류
review:
  title: 후처리 준비 전후의 빈 생성
  requestLabel: 같은 BeanPostProcessor 설정
  resultLabel: 실행 관측
  examples:
    - condition: ApplicationContext
      input: |-
        후처리기 빈 정의 
        컨텍스트 refresh 후 서비스 조회
      output: 서비스 생성 때 후처리 적용
      explanation: 컨텍스트가 후처리기를 감지해 연결합니다.
    - condition: 직접 조립한 BeanFactory
      input: |-
        후처리기 정의만 있음 
        명시적 등록 전 서비스 조회
      output: 이 사례의 서비스에서 후처리 미적용
      explanation: 직접 관리 시 등록 책임과 초기화 순서를 확인합니다.
widgets:
  hierarchy:
    type: choice
    title: 생성 시점 비교
    options:
    - label: BeanFactory (lazy)
      tone: warn
      code: 'factory = new DefaultListableBeanFactory();

        reader.loadBeanDefinitions(…);   // 정의만 등록

        // 아직 아무 빈도 없음

        factory.getBean(OrderService.class);  // 이때 생성

        → 의존성 누락이면 여기서 예외'
      note: 메모리를 아끼지만 오류가 첫 사용 시점까지 숨어 있습니다.
    - label: ApplicationContext (eager)
      tone: ok
      code: 'ctx = new AnnotationConfigApplicationContext(AppConfig.class);

        // refresh() 안에서 모든 싱글턴 생성

        → 의존성 누락이면 시작 단계에서 바로 실패'
      note: 배포 직후 시작 로그에서 문제를 알 수 있습니다. @Lazy를 붙인 빈만 예외입니다.
  six:
    type: choice
    title: ApplicationContext 부가 기능
    options:
    - label: 이벤트
      badge: ApplicationEventPublisher
      tone: info
      code: 'publisher.publishEvent(new OrderPlaced(id));

        @EventListener void on(OrderPlaced e) { … }'
      note: 빈끼리 직접 의존하지 않고 이벤트로 느슨하게 연결합니다.
    - label: 메시지
      badge: MessageSource
      tone: info
      code: messages.getMessage("order.notFound", args, Locale.KOREAN)
      note: messages_ko.properties 같은 파일에서 언어별 문구를 가져옵니다.
    - label: 리소스
      badge: ResourceLoader
      tone: info
      code: ctx.getResource("classpath:templates/mail.html")
      note: 'classpath:, file:, https: 접두어로 같은 방식으로 읽습니다.'
    - label: 환경
      badge: Environment
      tone: info
      code: 'env.getProperty("payment.key")

        env.acceptsProfiles(Profiles.of("prod"))'
      note: 프로파일과 프로퍼티 소스를 통합해 제공합니다.
    - label: 후처리기 자동 등록
      badge: BPP·BFPP
      tone: ok
      note: 정의에 있는 후처리기를 찾아 먼저 등록합니다.
    - label: 싱글턴 사전 생성
      badge: eager
      tone: ok
      note: 시작 시점에 모든 싱글턴을 만들어 오류를 빨리 드러냅니다.
  bpp:
    type: sequence
    title: 후처리기 등록 시점
    actors:
    - 컨테이너
    - BeanPostProcessor
    - OrderService
    variants:
    - label: ApplicationContext
      steps:
      - from: 0
        to: 1
        label: BPP 먼저 생성·등록
        tone: ok
        note: refresh() 중 registerBeanPostProcessors 단계.
      - from: 0
        to: 2
        label: OrderService 생성
        note: 그다음 일반 싱글턴을 만듭니다.
      - from: 1
        to: 2
        label: '@Autowired·프록시 적용'
        tone: ok
        note: 모든 후처리가 적용됩니다.
    - label: 직접 만든 BeanFactory
      steps:
      - from: 0
        to: 2
        label: getBean(OrderService)
        note: 후처리기를 등록하지 않았습니다.
      - from: 2
        to: 2
        label: '@Autowired 필드 null'
        tone: bad
        note: AutowiredAnnotationBeanPostProcessor가 없어 주입이 안 됩니다.
      - from: 0
        to: 1
        label: addBeanPostProcessor()
        tone: warn
        note: 이후 생성되는 빈부터만 적용됩니다.
  boot:
    type: sequence
    title: SpringApplication.run()
    actors:
    - main
    - SpringApplication
    - ApplicationContext
    - 내장 톰캣
    variants:
    - label: 서블릿 웹 앱
      steps:
      - from: 0
        to: 1
        label: run(App.class)
        note: 시작합니다.
      - from: 1
        to: 1
        label: 웹 타입 추론
        note: 클래스패스에 서블릿 API와 Spring MVC가 있어 SERVLET으로 판단합니다.
      - from: 1
        to: 2
        label: 컨텍스트 생성 + 자동 설정 정의 등록
        note: ServletWebServerApplicationContext.
      - from: 2
        to: 2
        label: 'refresh(): 싱글턴 생성'
        note: 모든 빈을 준비합니다.
      - from: 2
        to: 3
        label: 웹 서버 시작
        tone: ok
        note: 준비가 끝난 뒤 8080 포트를 엽니다.
      - from: 1
        to: 0
        label: ApplicationReadyEvent
        tone: ok
        note: 요청을 받을 준비 완료.
quiz:
- q: 순수 BeanFactory의 싱글턴 생성 시점은?
  options:
  - 컨테이너 생성 즉시
  - JVM 시작 시
  - 첫 HTTP 요청 시
  - 처음 getBean()으로 요청될 때
  answer: 3
  why: BeanFactory는 기본적으로 지연 생성합니다.
- q: ApplicationContext만 제공하는 기능이 아닌 것은?
  options:
  - 이벤트 발행
  - getBean으로 빈 조회
  - 국제화 메시지
  - Environment 프로파일
  answer: 1
  why: 빈 조회는 BeanFactory의 기본 기능입니다.
- q: 직접 만든 DefaultListableBeanFactory에서 @Autowired가 동작하지 않는 이유는?
  options:
  - 어노테이션이 잘못돼서
  - AutowiredAnnotationBeanPostProcessor가 등록되지 않아서
  - 싱글턴이 아니라서
  - 인터페이스가 없어서
  answer: 1
  why: 주입을 처리하는 후처리기를 직접 등록해야 합니다.
checks:
- '계층: BeanFactory ← Listable·Hierarchical ← ApplicationContext(+이벤트·메시지·리소스·환경)'
- 'Lazy vs Eager: BeanFactory는 첫 요청 시 생성, ApplicationContext는 시작 시 싱글턴 미리 생성'
- '부가 기능: 이벤트 발행, MessageSource, ResourceLoader, Environment, 후처리기 자동 등록'
- 'BPP 자동 등록: ApplicationContext는 후처리기를 먼저 등록해 @Autowired·AOP가 바로 동작'
- 'Spring Boot: 웹 타입에 맞는 컨텍스트를 고르고 refresh 안에서 내장 서버 시작'
---

> **짧은 답변 가이드**  
> BeanFactory는 빈 검색과 생성을 위한 기반입니다. ApplicationContext는 그 기반에 이벤트, 메시지, 리소스와 애플리케이션 초기화 관례를 더합니다.

## 인터페이스 계층 구조와 Lazy vs Eager 로딩

`BeanFactory`가 최상위이고, `ListableBeanFactory`(빈 목록 조회), `HierarchicalBeanFactory`(부모 컨테이너)를 거쳐 `ApplicationContext`가 이들을 모두 상속하면서 다른 인터페이스(이벤트 발행, 메시지, 리소스, 환경)까지 함께 확장합니다. 실제 구현체는 `AnnotationConfigApplicationContext`나 웹용 `AnnotationConfigServletWebServerApplicationContext`입니다.

생성 시점도 다릅니다. 순수 BeanFactory는 `getBean()`으로 처음 요청될 때 빈을 만듭니다(lazy). ApplicationContext는 `refresh()` 때 모든 싱글턴을 미리 만듭니다(eager). 덕분에 의존성 누락이나 설정 오류를 첫 요청이 아니라 시작 시점에 발견합니다.

::lab(w:hierarchy)

단순 BeanFactory와 ApplicationContext에서 빈이 만들어지는 시점과 오류가 드러나는 위치를 비교해 보세요.

::lab(case)

## ApplicationContext의 6가지 부가 기능

ApplicationContext는 빈 관리 외에 애플리케이션 운영에 필요한 기능을 묶어 제공합니다. 이벤트 발행(`ApplicationEventPublisher`), 국제화 메시지(`MessageSource`), 파일·클래스패스 리소스 로딩(`ResourceLoader`), 프로파일과 프로퍼티(`Environment`), BeanPostProcessor·BeanFactoryPostProcessor 자동 등록, 그리고 싱글턴 사전 생성입니다.

::lab(w:six)

## BeanPostProcessor 자동 등록의 차이

ApplicationContext는 빈 정의 중 BeanPostProcessor 타입을 찾아 다른 빈보다 먼저 만들고 자동으로 등록합니다. 그래서 `@Autowired`, `@PostConstruct`, AOP 프록시가 별도 설정 없이 동작합니다. 순수 `DefaultListableBeanFactory`를 직접 쓰면 후처리기를 `addBeanPostProcessor()`로 직접 등록해야 하고, 등록 전에 만들어진 빈에는 후처리가 적용되지 않습니다.

::lab(w:bpp)

ApplicationContext와 직접 조립한 BeanFactory에서 후처리 준비 전후로 만들어진 빈이 어떻게 다른지 보세요.

::lab(review)

### 이미 생성한 빈에 나중에 후처리기를 추가하면?

앞서 생성한 객체가 자동으로 다시 구성된다고 가정하기 어렵습니다. 필요한 처리기를 빈 생성 전에 준비합니다.

## Spring Boot에서의 ApplicationContext

`SpringApplication.run()`은 클래스패스를 보고 적절한 ApplicationContext 구현을 고릅니다. 서블릿 웹이면 내장 톰캣을 띄우는 `ServletWebServerApplicationContext`, WebFlux면 리액티브용, 아니면 일반 컨텍스트입니다. 그 뒤 자동 설정을 포함한 빈 정의를 등록하고 `refresh()`로 시작합니다. 웹 서버도 이 refresh 과정 안에서 시작되므로, 서버가 포트를 열기 전에 모든 싱글턴이 준비됩니다.

::lab(w:boot)

## 꼬리질문과 해설

### ApplicationContext의 모든 빈은 앱 시작과 함께 만들어질까?

일반적인 즉시 초기화 싱글턴은 시작할 때 준비합니다. 지연 초기화나 prototype, 요청 스코프 빈의 생성 시점은 다릅니다.
