---
slug: "jpa-osiv"
title: "응답을 다 보낼 때까지 커넥션을 쥐고 있어도 될까?"
category: "Spring"
summary: "Open Session In View가 켜져 있으면 영속성 컨텍스트와 DB 커넥션이 뷰 렌더링까지 살아 있습니다. 편리함과 커넥션 점유의 대가를 비교합니다."
minutes: 12
date: "2026-12-10"
published: true
tags: ["OSIV(Open Session In View)", "Spring"]
cover: "topic"
sources: [["Spring Boot JPA, Virtual Threads, N+1, OSIV pitfalls", "https://blog.devgenius.io/spring-boot-jpa-virtual-threads-java-21-avoid-n-1-osiv-pagination-pitfalls-0bde190da6bc"], ["Connection Pooling & HikariCP", "https://become-java-springboot-expert.pages.dev/docs/databases/connection-pooling"]]
section: ["spring", "JPA와 데이터 접근", 30]
exercise:
  title: OSIV와 커넥션 반납 실습
  input: OSIV 설정
  labels:
  - 영속성 컨텍스트
  - DB 커넥션
  scenarios:
  - option: open-in-view=true
    stages:
    - action: 서비스 트랜잭션 종료
      why: OSIV가 컨텍스트를 응답 끝까지 유지합니다.
      values:
      - 열림
      - 점유 중
    - action: 컨트롤러에서 외부 API 대기
      why: DB를 쓰지 않지만 커넥션을 돌려주지 않습니다.
      values:
      - 열림
      - 점유 중 (500ms)
  - option: open-in-view=false
    stages:
    - action: 서비스 트랜잭션 종료
      why: 트랜잭션과 함께 컨텍스트가 닫힙니다.
      values:
      - 닫힘
      - 반납
    - action: 컨트롤러에서 외부 API 대기
      why: 커넥션 없이 기다리므로 다른 요청이 풀을 씁니다.
      values:
      - 닫힘
      - 반납
review:
  title: 추천 상품을 붙이는 주문 상세 API
  requestLabel: 설정과 코드
  resultLabel: 동시 100요청에서 관찰
  examples:
  - condition: OSIV 켜짐
    input: 'open-in-view: true

      컨트롤러: find(id) → recommend API 500ms

      풀 크기 10'
    output: 커넥션 대기와 타임아웃 증가
    explanation: 각 요청이 외부 API를 기다리는 동안 커넥션을 쥐므로 10개 풀이 금방 고갈됩니다.
  - condition: OSIV 꺼짐 + 서비스에서 DTO
    input: 'open-in-view: false

      서비스에서 DTO 완성 후 반환

      풀 크기 10'
    output: 커넥션은 조회 구간에만 사용
    explanation: 외부 API 대기 중에는 커넥션을 반납해 같은 풀로 더 많은 요청을 처리합니다.
widgets:
  scope:
    type: sequence
    title: 영속성 컨텍스트의 수명
    actors:
    - Interceptor
    - 컨트롤러
    - 서비스(@Transactional)
    - 뷰·직렬화
    variants:
    - label: OSIV 켜짐
      steps:
      - from: 0
        to: 0
        label: EntityManager 생성·바인딩
        note: 요청 시작 시 엽니다.
      - from: 1
        to: 2
        label: findOrder()
        note: 트랜잭션 안에서 주문을 조회합니다.
      - from: 2
        to: 1
        label: 트랜잭션 커밋, 컨텍스트 유지
        tone: warn
        note: 영속성 컨텍스트와 커넥션이 살아 있습니다.
      - from: 3
        to: 3
        label: order.member.name 접근
        tone: ok
        note: 지연 로딩이 동작합니다.
      - from: 0
        to: 0
        label: 응답 후 닫기
        note: 이때 커넥션을 반납합니다.
    - label: OSIV 꺼짐
      steps:
      - from: 1
        to: 2
        label: findOrder()
        note: 트랜잭션 시작 시 컨텍스트를 엽니다.
      - from: 2
        to: 1
        label: 커밋 → 컨텍스트 종료
        tone: ok
        note: 커넥션도 바로 반납합니다.
      - from: 3
        to: 3
        label: order.member.name 접근
        tone: bad
        note: LazyInitializationException.
  timeline:
    type: matrix
    title: 요청 구간별 커넥션 점유 (총 600ms)
    rows:
    - OSIV 켜짐
    - OSIV 꺼짐
    cols:
    - 서비스 조회 50ms
    - 외부 API 500ms
    - JSON 직렬화 50ms
    cells:
    - row: 0
      col: 0
      items:
      - 점유
      tone: info
      note: 첫 쿼리에서 대여합니다.
    - row: 0
      col: 1
      items:
      - 점유
      tone: bad
      note: DB를 쓰지 않는데 쥐고 있습니다.
    - row: 0
      col: 2
      items:
      - 점유
      tone: bad
      note: 응답이 끝나야 반납합니다. 총 600ms.
    - row: 1
      col: 0
      items:
      - 점유
      tone: info
      note: 트랜잭션 동안만 씁니다.
    - row: 1
      col: 1
      items:
      - 반납됨
      tone: ok
      note: 다른 요청이 쓸 수 있습니다.
    - row: 1
      col: 2
      items:
      - 반납됨
      tone: ok
      note: 총 50ms만 점유합니다.
  false:
    type: choice
    title: OSIV를 끈 뒤의 코드
    options:
    - label: 예외가 나는 코드
      tone: bad
      code: "@GetMapping(\"/orders/{id}\")\nOrderResponse get(@PathVariable long id) {\n  Order o = orderService.find(id);          // 트랜잭션 종료\n  return new OrderResponse(o.getMember().getName());   // LazyInitializationException\n}"
      note: 컨트롤러가 엔티티의 연관을 탐색합니다.
    - label: 서비스에서 DTO 완성
      tone: ok
      code: "@Transactional(readOnly = true)\npublic OrderResponse find(long id) {\n  Order o = orders.findWithMember(id);   // join fetch\n  return new OrderResponse(o.getMember().getName());\n}"
      note: 트랜잭션 안에서 필요한 값을 모두 꺼내 DTO로 반환합니다.
    - label: 조회 전용 서비스 분리
      tone: ok
      code: "class OrderQueryService {   // 화면별 조회 쿼리 모음\n  OrderDetailView detail(long id) { … }\n}"
      note: 변경 로직(OrderService)과 화면 조회 로직을 나눠 관리합니다.
  choose:
    type: choice
    title: 상황별 선택
    options:
    - label: 사내 관리자 화면 (Thymeleaf)
      badge: 켜도 무방
      tone: ok
      note: 트래픽이 적고 템플릿에서 연관을 탐색하는 편의가 큽니다.
    - label: 공개 REST API 서버
      badge: 끄기 권장
      tone: warn
      note: 커넥션 점유 시간이 처리량 한계가 됩니다.
    - label: 컨트롤러에서 외부 API 호출
      badge: 끄기
      tone: bad
      note: 외부 응답을 기다리는 동안 커넥션이 묶입니다.
    - label: 가상 스레드 사용
      badge: 끄기
      tone: bad
      note: 동시 요청은 많아지고 커넥션 수는 그대로라 대기가 늘어납니다.
pitfalls:
- title: OSIV를 끄자 화면 곳곳에서 LazyInitializationException
  symptom: 컨트롤러·템플릿에서 프록시 초기화 오류가 납니다.
  cause: 화면에 필요한 연관을 서비스에서 준비하지 않고 지연 로딩에 의존했습니다.
  fix: 서비스에서 fetch join·DTO 변환으로 필요한 데이터를 확정해 반환합니다.
- title: 부하 시 커넥션 고갈인데 쿼리는 빠름
  symptom: 쿼리 시간은 수 ms인데 커넥션 대기가 길어집니다.
  cause: OSIV로 응답 직렬화·외부 호출 구간까지 커넥션을 쥐고 있습니다.
  fix: open-in-view를 끄고 트랜잭션 범위를 서비스로 한정합니다.
- title: 컨트롤러에서 엔티티를 수정했는데 저장되지 않음
  symptom: 컨트롤러에서 바꾼 값이 DB에 반영되지 않습니다.
  cause: OSIV는 컨텍스트만 열어 둘 뿐 트랜잭션은 서비스에서 이미 끝났습니다.
  fix: 변경은 반드시 서비스의 트랜잭션 안에서 수행합니다.
quiz:
- q: Spring Boot에서 spring.jpa.open-in-view의 기본값은?
  options:
  - 'false'
  - 'true'
  - 설정하지 않으면 예외
  - 프로필마다 다름
  answer: 1
  why: 기본값은 true이며 시작 시 경고 로그를 남깁니다.
- q: OSIV가 켜져 있을 때 DB 커넥션이 반납되는 시점은?
  options:
  - 트랜잭션 커밋 직후
  - 쿼리 실행 직후
  - 응답이 끝난 뒤
  - 애플리케이션 종료 시
  answer: 2
  why: 지연 로딩을 위해 영속성 컨텍스트가 응답 끝까지 유지됩니다.
- q: OSIV를 끈 뒤 컨트롤러에서 지연 로딩을 시도하면?
  options:
  - 자동으로 새 트랜잭션을 연다
  - null을 반환한다
  - EAGER로 바뀐다
  - LazyInitializationException
  answer: 3
  why: 영속성 컨텍스트가 닫혀 프록시를 초기화할 수 없습니다.
checks:
- 'OSIV: 요청 시작부터 응답 끝까지 영속성 컨텍스트 유지, 뷰에서 지연 로딩 가능'
- '커넥션 점유: 켜져 있으면 첫 DB 접근부터 응답 완료까지 반납되지 않음'
- '끄면: 트랜잭션 밖 지연 로딩은 LazyInitializationException'
- '대안: 서비스에서 fetch join·DTO로 데이터 확정, 조회 전용 서비스 분리'
- '선택 기준: 저트래픽 SSR은 켜도 무방, 외부 호출·고트래픽 API는 끄기'
---

> **짧은 답변 가이드**  
> OSIV는 요청이 시작될 때 영속성 컨텍스트를 열고 응답이 끝날 때 닫아, 컨트롤러와 뷰에서도 지연 로딩을 할 수 있게 합니다. 대신 첫 DB 접근부터 응답 완료까지 커넥션을 쥐므로, 트래픽이 많은 API 서버에서는 끄고 서비스 계층에서 필요한 데이터를 모두 준비하는 편이 안전합니다.

## OSIV가 하는 일

Spring Boot는 `spring.jpa.open-in-view`를 기본값 `true`로 두고, 시작 시 "open-in-view is enabled by default" 경고를 남깁니다. 이 설정은 `OpenEntityManagerInViewInterceptor`가 요청이 들어올 때 `EntityManager`를 만들어 스레드에 묶고, 뷰 렌더링이나 JSON 직렬화가 끝난 뒤 닫게 합니다. 그래서 서비스의 `@Transactional`이 끝난 뒤에도 컨트롤러에서 `order.getMember().getName()` 같은 지연 로딩이 동작합니다.

::lab(w:scope)

## 커넥션은 언제 빌리고 언제 돌려주나

영속성 컨텍스트가 처음 DB에 접근할 때 커넥션을 빌립니다. OSIV가 꺼져 있으면 트랜잭션이 끝날 때 커넥션을 반납하지만, OSIV가 켜져 있으면 지연 로딩을 위해 영속성 컨텍스트가 응답 끝까지 살아 있고 커넥션도 그때까지 반납되지 않습니다. 서비스가 DB 조회를 마친 뒤 컨트롤러에서 외부 API를 부르거나 큰 응답을 직렬화하는 동안에도 커넥션 하나가 묶여 있습니다.

::lab(w:timeline)

같은 요청에서 OSIV를 켜고 끌 때 커넥션이 반납되는 시점을 비교해 보세요.

::lab(case)

## OSIV를 끄면 생기는 일

`spring.jpa.open-in-view=false`로 끄면 트랜잭션 밖에서 지연 로딩을 시도할 때 `LazyInitializationException: could not initialize proxy - no Session`이 납니다. 이 예외는 "화면에 필요한 데이터를 서비스에서 준비하지 않았다"는 신호입니다. 서비스 안에서 fetch join이나 EntityGraph로 함께 조회하고, 엔티티 대신 DTO로 변환해 반환하면 컨트롤러는 DB와 무관해집니다. 조회 전용 서비스를 따로 두어 화면별 쿼리를 모으는 방법(Command와 Query 분리)도 흔합니다.

## 언제 켜고 언제 끌까

관리자 화면처럼 트래픽이 적고 서버 렌더링 템플릿에서 연관을 자유롭게 탐색하는 애플리케이션이라면 OSIV가 개발 속도를 높입니다. 반대로 외부 호출이 섞인 API 서버, 트래픽이 많은 서비스, 가상 스레드로 동시 요청 수가 많은 서버에서는 커넥션 점유 시간이 곧 처리량 한계가 되므로 끄는 편이 안전합니다. 중요한 것은 기본값을 그대로 두지 말고 의도적으로 고르는 것입니다.

::lab(w:choose)

컨트롤러에서 외부 추천 API를 부르는 주문 상세 요청을 OSIV 설정별로 비교해 보세요.

::lab(review)

## 꼬리질문과 해설

### OSIV가 켜져 있으면 컨트롤러에서 변경한 엔티티도 저장될까?

저장되지 않습니다. 영속성 컨텍스트는 열려 있지만 트랜잭션은 서비스에서 끝났으므로 플러시가 일어나지 않습니다. 변경은 트랜잭션 안에서만 합니다.

### OSIV를 끄면 성능이 무조건 좋아질까?

커넥션 점유 시간은 줄지만, 지연 로딩으로 숨어 있던 N+1을 서비스에서 해결하지 않으면 쿼리 수는 그대로입니다. 끄는 것과 조회 설계를 함께 바꿔야 효과가 납니다.
