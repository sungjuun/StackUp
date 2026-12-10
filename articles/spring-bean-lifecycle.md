---
slug: "spring-bean-lifecycle"
title: "빈이 준비되었다고 말할 수 있는 시점은 언제일까?"
category: "Spring"
summary: "빈은 생성과 의존성 주입, 초기화, 사용, 소멸 단계를 거칩니다. 컨테이너가 소멸까지 관리하는 범위는 스코프에 따라 다릅니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Spring 빈 생명주기","Spring"]
cover: "topic"
sources: [["Spring 생명주기 콜백","https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html"]]
section: ["spring","컨테이너와 빈",70]
exercise:
  title: Spring 빈 생명주기 실습
  input: 비교 조건
  labels:
    - 빈의 상태
    - 자원 정리 책임
  scenarios:
    - option: 싱글턴
      stages:
        - action: 주입과 초기화
          why: 설정을 받고 열기 콜백이 버퍼를 준비합니다.
          values:
            - 준비 완료
            - 컨테이너
        - action: 컨텍스트 종료
          why: 등록된 소멸 콜백을 호출합니다.
          values:
            - 닫힘
            - 정리 완료
    - option: prototype
      stages:
        - action: 조회와 초기화
          why: 인스턴스를 한 번 만들고 호출자에게 전달합니다.
          values:
            - 준비 완료
            - 호출자
        - action: 컨텍스트 종료
          why: 전달 후 인스턴스의 소멸 콜백은 자동 관리되지 않습니다.
          values:
            - 호출자가 닫아야 함
            - 호출자
review:
  title: 초기화 뒤 호출자는 어떤 객체를 받을까?
  requestLabel: 빈 처리 설정
  resultLabel: 컨테이너에서 돌려준 객체
  examples:
    - condition: 후처리기 없이 등록
      input: 의존성 설정 → initMethod → 조회
      output: 초기화된 대상 객체
      explanation: 초기화 콜백이 자원을 준비합니다.
    - condition: 초기화 후 감싸는 프로세서
      input: 의존성 설정 → initMethod → 후처리
      output: 대상을 감싼 프록시
      explanation: 초기화 이후 연결된 외부 참조와 타깃 내부 호출 위치는 다릅니다.
widgets:
  flow:
    type: sequence
    title: 싱글턴 빈의 일생
    actors:
    - 컨테이너
    - 빈
    - BeanPostProcessor
    variants:
    - label: 생성부터 소멸까지
      steps:
      - from: 0
        to: 1
        label: 생성자 호출
        note: 인스턴스를 만듭니다. 생성자 주입은 여기서 함께 일어납니다.
      - from: 0
        to: 1
        label: 의존성 주입
        note: 세터·필드 주입이 이 단계입니다.
      - from: 0
        to: 1
        label: Aware 콜백
        note: setBeanName, setApplicationContext 등.
      - from: 0
        to: 2
        label: before 초기화
        note: postProcessBeforeInitialization.
      - from: 0
        to: 1
        label: 초기화 콜백
        tone: ok
        note: '@PostConstruct → afterPropertiesSet → initMethod.'
      - from: 0
        to: 2
        label: after 초기화 (프록시)
        note: postProcessAfterInitialization. AOP 프록시가 여기서 만들어집니다.
      - from: 1
        to: 1
        label: 사용
        tone: ok
        note: 다른 빈에 주입되어 요청을 처리합니다.
      - from: 0
        to: 1
        label: 소멸 콜백
        tone: warn
        note: 컨텍스트 종료 시 @PreDestroy → destroy → destroyMethod.
    - label: prototype
      steps:
      - from: 0
        to: 1
        label: getBean() 때마다 생성
        note: 요청할 때마다 새로 만듭니다.
      - from: 0
        to: 1
        label: 주입·초기화
        tone: ok
        note: 초기화 콜백까지는 실행됩니다.
      - from: 0
        to: 0
        label: 관리 종료
        tone: warn
        note: 컨테이너는 참조를 보관하지 않습니다. @PreDestroy는 호출되지 않습니다.
  callbacks:
    type: choice
    title: 초기화 방법 비교
    options:
    - label: '@PostConstruct'
      tone: ok
      code: '@PostConstruct

        void warmUp() { cache.load(repo.findAll()); }'
      note: 표준(jakarta.annotation) 어노테이션이라 Spring에 덜 묶입니다. 가장 많이 씁니다.
    - label: InitializingBean
      tone: warn
      code: "class Cache implements InitializingBean {\n  public void afterPropertiesSet() { ... }\n}"
      note: Spring 인터페이스에 직접 의존합니다. 프레임워크 내부 코드에서 주로 씁니다.
    - label: initMethod
      tone: info
      code: '@Bean(initMethod = "start", destroyMethod = "stop")

        ExternalClient client() { return new ExternalClient(); }'
      note: 코드를 고칠 수 없는 외부 라이브러리 클래스에 초기화·종료 메서드를 지정할 때 씁니다.
  postconstruct:
    type: choice
    title: 어디서 초기화할까
    options:
    - label: 생성자에서
      tone: bad
      code: '@Autowired ProductRepo repo;   // 필드 주입

        Cache() { repo.findAll(); }    // NullPointerException'
      note: 생성자 실행 시점에는 필드 주입이 아직 안 됐습니다.
    - label: '@PostConstruct에서'
      tone: ok
      code: '@PostConstruct

        void init() { repo.findAll(); }   // 주입 완료 후'
      note: 모든 의존성이 준비된 시점입니다.
    - label: 자기 @Transactional 호출
      tone: warn
      code: '@PostConstruct

        void init() { this.reload(); }   // @Transactional 무시'
      note: 프록시는 초기화 이후에 만들어지고, this 호출은 어차피 프록시를 거치지 않습니다.
    - label: ApplicationReadyEvent
      tone: ok
      code: '@EventListener(ApplicationReadyEvent.class)

        void ready() { cacheService.reload(); }  // 프록시 통해 호출'
      note: 모든 빈과 프록시가 준비되고 앱이 요청을 받을 준비가 된 뒤 실행됩니다.
  bpp:
    type: sequence
    title: 후처리기가 빈을 바꿔치기한다
    actors:
    - 컨테이너
    - 원본 빈
    - BeanPostProcessor
    - 주입받는 빈
    variants:
    - label: 프록시로 교체
      steps:
      - from: 0
        to: 1
        label: 생성·주입·초기화
        note: 원본 OrderService가 준비됐습니다.
      - from: 0
        to: 2
        label: after(bean)
        note: 후처리기에 원본을 넘깁니다.
      - from: 2
        to: 0
        label: return proxy
        tone: info
        note: '@Transactional이 있어 프록시로 감싸 돌려줍니다.'
      - from: 0
        to: 3
        label: proxy 주입
        tone: ok
        note: 컨테이너는 돌려받은 객체를 빈으로 등록하고 주입합니다.
checks:
- '생명주기: 생성 → 의존성 주입 → Aware → BPP before → 초기화 콜백 → BPP after → 사용 → 소멸'
- '초기화 콜백: @PostConstruct → afterPropertiesSet → initMethod 순서'
- '@PostConstruct: 의존성 주입이 끝난 직후 한 번 호출, 생성자에서는 주입 전이라 사용 불가'
- 'BeanPostProcessor: 모든 빈의 초기화 전후에 개입, after에서 프록시로 교체 가능'
- 'prototype 소멸: 컨테이너가 관리하지 않아 @PreDestroy가 호출되지 않음'
---

> **짧은 답변 가이드**  
> 빈은 생성과 의존성 주입, 초기화, 사용, 소멸 단계를 거칩니다. 컨테이너가 소멸까지 관리하는 범위는 스코프에 따라 다릅니다.

## Bean 라이프사이클 전체 흐름

컨테이너는 빈 정의를 읽고 인스턴스를 생성한 뒤 의존성을 주입합니다. 그다음 `Aware` 인터페이스로 빈 이름이나 컨텍스트를 알려 주고, BeanPostProcessor의 초기화 전 처리, 초기화 콜백, 초기화 후 처리를 차례로 실행합니다. 이 단계를 모두 마쳐야 다른 빈이 사용할 수 있는 "준비된" 빈이 됩니다. 컨테이너가 종료될 때는 소멸 콜백이 호출됩니다.

싱글턴은 이 전체 과정을 컨테이너가 관리하지만, prototype은 생성과 초기화까지만 해 주고 소멸은 관리하지 않습니다. 자원 정리는 받아 간 쪽의 책임입니다.

::lab(w:flow)

싱글턴과 prototype 빈이 생성부터 컨테이너 종료까지 어떤 단계를 거치는지 비교해 보세요.

::lab(case)

## 초기화 콜백 3가지 비교

초기화 로직을 넣는 방법은 세 가지입니다. `@PostConstruct` 어노테이션, `InitializingBean.afterPropertiesSet()` 구현, `@Bean(initMethod = "init")` 지정입니다. 세 가지를 함께 쓰면 이 순서로 실행됩니다. 소멸도 `@PreDestroy`, `DisposableBean.destroy()`, `destroyMethod`로 짝을 이룹니다.

::lab(w:callbacks)

## @PostConstruct가 필요한 이유

생성자 안에서는 아직 세터·필드 주입이 끝나지 않았습니다. 주입받은 다른 빈을 써서 캐시를 미리 채우거나 설정 값을 검증하는 일은 주입이 끝난 뒤에 해야 합니다. `@PostConstruct`는 바로 그 시점, 모든 의존성 주입이 끝난 직후에 한 번 호출됩니다.

다만 이 시점에도 AOP 프록시는 아직 만들어지지 않았습니다. `@PostConstruct` 안에서 자기 자신의 `@Transactional` 메서드를 불러도 트랜잭션이 적용되지 않습니다. 애플리케이션이 완전히 준비된 뒤 실행해야 하는 일은 `ApplicationReadyEvent`를 쓰는 편이 안전합니다.

::lab(w:postconstruct)

## BeanPostProcessor — 모든 Bean에 공통 로직 적용

BeanPostProcessor는 컨테이너가 만드는 모든 빈의 초기화 전후에 끼어드는 확장 지점입니다. `postProcessAfterInitialization`에서 원본 대신 다른 객체(대개 프록시)를 돌려주면, 컨테이너는 그 객체를 빈으로 등록합니다. `@Autowired` 처리, `@PostConstruct` 호출, AOP 프록시 생성이 모두 BeanPostProcessor로 구현돼 있습니다.

::lab(w:bpp)

후처리기 없이 등록했을 때와 초기화 후 객체를 감싸는 후처리기가 있을 때, 호출자가 받는 객체가 무엇인지 비교해 보세요.

::lab(review)

### 느린 외부 접속을 초기화 콜백에 넣으면 어떤 영향을 줄까?

앱이 빈을 생성하며 기다리므로 시작과 오류 노출 시점이 달라집니다. 실패가 시작을 막아야 하는지와 타임아웃을 정합니다.

## 꼬리질문과 해설

### 초기화 메서드에서 자기 빈의 AOP를 기대해도 될까?

초기화 중 호출은 완성된 빈의 외부 프록시 경로와 다를 수 있습니다. 반드시 애플리케이션이 시작된 뒤 호출할 동작은 적절한 시작 이벤트와 외부 빈 경계를 사용합니다.
