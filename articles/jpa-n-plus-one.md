---
slug: "jpa-n-plus-one"
title: "목록 하나를 불렀는데 쿼리가 왜 수십 개 나갈까?"
category: "Spring"
summary: "지연 로딩된 연관 엔티티를 반복문에서 건드리면 N+1 쿼리가 생깁니다. fetch join, EntityGraph, 배치 크기로 쿼리 수가 어떻게 줄어드는지 비교합니다."
minutes: 14
date: "2026-12-10"
published: true
tags: ["JPA N+1 문제", "Spring"]
cover: "topic"
sources: [["N+1 query problem with JPA and Hibernate (Vlad Mihalcea)", "https://vladmihalcea.com/n-plus-1-query-problem"], ["Spring Data JDBC Single Query Loading", "https://spring.io/blog/2023/08/31/this-is-the-beginning-of-the-end-of-the-n-1-problem-introducing-single-query"], ["Baeldung: N+1 Problem in Hibernate and Spring Data JPA", "https://www.baeldung.com/spring-hibernate-n1-problem"]]
section: ["spring", "JPA와 데이터 접근", 10]
exercise:
  title: 주문 목록 쿼리 수 실습
  input: 조회 방식
  labels:
  - 실행된 SQL
  - 누적 쿼리 수
  scenarios:
  - option: 기본 지연 로딩
    stages:
    - action: 주문 3건 조회
      why: 회원 자리는 프록시로 남겨 둡니다.
      values:
      - SELECT orders
      - '1'
    - action: 회원 이름 3번 접근
      why: 프록시를 초기화할 때마다 회원을 따로 조회합니다.
      values:
      - SELECT member × 3
      - '4'
  - option: fetch join
    stages:
    - action: 주문과 회원 함께 조회
      why: join fetch로 한 SQL에서 둘 다 채웁니다.
      values:
      - SELECT orders JOIN member
      - '1'
    - action: 회원 이름 3번 접근
      why: 이미 영속성 컨텍스트에 있어 추가 쿼리가 없습니다.
      values:
      - 추가 SQL 없음
      - '1'
review:
  title: 페이지 단위 주문 조회와 주문 항목 컬렉션
  requestLabel: 조회 설정
  resultLabel: 관찰되는 동작
  examples:
  - condition: 컬렉션 fetch join + Pageable
    input: 'join fetch o.items

      PageRequest.of(0, 20)'
    output: 전체 주문을 읽고 메모리에서 20건 자름
    explanation: 컬렉션 join으로 행이 늘어나 SQL LIMIT를 쓸 수 없으므로, 데이터가 많으면 메모리와 응답 시간이 크게 늘어납니다.
  - condition: batch_size + Pageable
    input: 'default_batch_fetch_size: 100

      PageRequest.of(0, 20)'
    output: 주문 SQL LIMIT 20 + 항목 IN 쿼리 1번
    explanation: 페이지는 DB에서 자르고, 컬렉션은 해당 20건의 ID로 한 번에 묶어 조회합니다.
widgets:
  cause:
    type: sequence
    title: 지연 로딩으로 생기는 추가 쿼리
    actors:
    - 서비스
    - 영속성 컨텍스트
    - 데이터베이스
    variants:
    - label: LAZY + 반복 접근
      steps:
      - from: 0
        to: 2
        label: SELECT * FROM orders
        note: 1번. 주문 100건과 회원 프록시 100개.
      - from: 0
        to: 1
        label: order1.getMember().getName()
        note: 프록시를 초기화해야 합니다.
      - from: 1
        to: 2
        label: SELECT * FROM member WHERE id=7
        tone: warn
        note: 2번째 쿼리.
      - from: 1
        to: 2
        label: … 회원 수만큼 반복
        tone: bad
        note: 서로 다른 회원 100명이면 총 101번입니다.
    - label: EAGER로 바꿔도
      steps:
      - from: 0
        to: 2
        label: 'JPQL: select o from Order o'
        note: JPQL은 주문만 조회합니다.
      - from: 1
        to: 2
        label: EAGER 연관 채우기 × N
        tone: bad
        note: 로딩 시점만 앞당겨졌을 뿐 N+1은 그대로입니다.
  fetch:
    type: choice
    title: 함께 조회하는 방법
    options:
    - label: fetch join
      tone: ok
      code: '@Query("select o from Order o join fetch o.member")

        List<Order> findAllWithMember();

        -- SQL: select o.*, m.* from orders o join member m on m.id = o.member_id'
      note: 한 번의 SQL로 주문과 회원을 함께 채웁니다.
    - label: '@EntityGraph'
      tone: ok
      code: '@EntityGraph(attributePaths = {"member"})

        List<Order> findByStatus(OrderStatus status);'
      note: 쿼리 메서드를 그대로 두고 함께 읽을 연관만 지정합니다.
    - label: 컬렉션 + 페이징
      tone: bad
      code: '@Query("select o from Order o join fetch o.items")

        Page<Order> findPage(Pageable p);

        WARN HHH90003004: firstResult/maxResults specified with collection fetch; applying in memory'
      note: 항목 수만큼 행이 늘어나 DB에서 페이지를 자를 수 없고, 전부 읽은 뒤 메모리에서 자릅니다.
  batch:
    type: matrix
    title: 주문 100건 + 회원 + 주문 항목 조회 쿼리 수
    rows:
    - 기본 LAZY
    - ToOne fetch join
    - fetch join + batch_size 100
    cols:
    - 주문
    - 회원
    - 주문 항목
    - 합계
    cells:
    - row: 0
      col: 0
      items:
      - '1'
      tone: ok
      note: 주문 목록.
    - row: 0
      col: 1
      items:
      - '100'
      tone: bad
      note: 회원마다 1번.
    - row: 0
      col: 2
      items:
      - '100'
      tone: bad
      note: 주문마다 1번.
    - row: 0
      col: 3
      items:
      - '201'
      tone: bad
      note: 1 + N + N.
    - row: 1
      col: 0
      items:
      - 1 (회원 포함)
      tone: ok
      note: 회원은 join으로 함께 옵니다.
    - row: 1
      col: 1
      items:
      - '0'
      tone: ok
      note: 이미 채워졌습니다.
    - row: 1
      col: 2
      items:
      - '100'
      tone: bad
      note: 컬렉션은 여전히 N번.
    - row: 1
      col: 3
      items:
      - '101'
      tone: warn
      note: 절반만 해결됐습니다.
    - row: 2
      col: 0
      items:
      - 1 (회원 포함)
      tone: ok
      note: 페이지네이션도 DB에서 처리합니다.
    - row: 2
      col: 1
      items:
      - '0'
      tone: ok
      note: join으로 해결.
    - row: 2
      col: 2
      items:
      - 1 (IN 100개)
      tone: ok
      note: where order_id in (…)
    - row: 2
      col: 3
      items:
      - '2'
      tone: ok
      note: 페이지 크기와 무관하게 거의 일정합니다.
  detect:
    type: choice
    title: 찾고 막는 도구
    options:
    - label: SQL 로그
      tone: info
      code: 'spring.jpa.show-sql=true

        logging.level.org.hibernate.SQL=debug'
      note: 같은 모양의 쿼리가 ID만 바뀌어 반복되면 N+1입니다.
    - label: Hibernate 통계
      tone: info
      code: 'spring.jpa.properties.hibernate.generate_statistics=true

        → ''N JDBC statements executed'''
      note: 요청당 쿼리 수를 셉니다.
    - label: 테스트에서 쿼리 수 단언
      tone: ok
      code: assertSelectCount(2);   // datasource-proxy 등
      note: 새 연관 접근이 추가돼 쿼리가 늘면 테스트가 실패합니다.
    - label: DTO 직접 조회
      tone: ok
      code: 'select new com.shop.OrderRow(o.id, m.name, o.amount)

        from Order o join o.member m'
      note: 엔티티와 프록시를 만들지 않아 연관 로딩이 없습니다.
pitfalls:
- title: 로컬에서는 빠른데 운영에서만 목록 API가 느림
  symptom: 데이터가 늘수록 응답 시간이 선형으로 증가합니다.
  cause: 로컬 데이터가 적어 N+1이 드러나지 않았습니다.
  fix: 요청당 쿼리 수를 로그와 테스트로 확인하고 fetch join·배치 크기로 묶습니다.
- title: fetch join을 두 컬렉션에 걸었더니 MultipleBagFetchException
  symptom: 애플리케이션 시작 또는 조회 시 예외가 납니다.
  cause: 두 개 이상의 List 컬렉션을 동시에 fetch join했습니다.
  fix: 하나만 fetch join하고 나머지는 배치 크기로 읽습니다.
- title: 컨트롤러에서 연관을 접근하다 LazyInitializationException
  symptom: could not initialize proxy - no Session 오류가 납니다.
  cause: 트랜잭션이 끝난 뒤(OSIV 비활성) 지연 로딩을 시도했습니다.
  fix: 서비스 안에서 필요한 연관을 함께 조회하거나 DTO로 변환해 반환합니다.
quiz:
- q: 주문 50건을 조회한 뒤 각 주문의 LAZY 회원(모두 다른 회원) 이름을 읽으면 쿼리는 몇 번?
  options:
  - '1'
  - '2'
  - '51'
  - '100'
  answer: 2
  why: 주문 1번 + 회원 50번입니다.
- q: 컬렉션 fetch join과 페이지네이션을 함께 쓰면?
  options:
  - DB에서 정확히 페이징된다
  - 컴파일 오류
  - 메모리에서 페이징되고 경고가 남는다
  - 자동으로 배치 조회로 바뀐다
  answer: 2
  why: 행이 늘어나 SQL LIMIT를 쓸 수 없어 Hibernate가 메모리에서 자릅니다.
- q: default_batch_fetch_size의 효과는?
  options:
  - 지연 로딩을 즉시 로딩으로 바꾼다
  - 쿼리 결과를 캐시한다
  - 연관을 조회하지 않는다
  - 초기화할 프록시 ID를 모아 IN 쿼리로 조회한다
  answer: 3
  why: N번의 단건 조회를 몇 번의 IN 조회로 묶습니다.
checks:
- 'N+1: 목록 1번 + 지연 로딩 연관 접근마다 1번씩 추가 쿼리'
- 'EAGER로는 해결 불가: JPQL은 연관을 따로 채우며 항상 로딩하는 부작용'
- 'fetch join·@EntityGraph: 연관을 한 SQL로 함께 조회'
- '컬렉션 fetch join 한계: 페이지네이션 불가(메모리 페이징), 둘 이상이면 MultipleBagFetchException'
- 'batch_fetch_size: 프록시 ID를 모아 IN 조회, ToOne은 fetch join + 컬렉션은 배치 크기'
- '예방: 요청당 쿼리 수 로그·테스트 단언, 조회 전용은 DTO 직접 조회'
---

> **짧은 답변 가이드**  
> 주문 목록을 조회하는 쿼리 1번 뒤에, 각 주문의 지연 로딩 연관(회원 등)을 접근할 때마다 쿼리가 1번씩 더 나가는 것이 N+1입니다. 필요한 연관을 fetch join이나 EntityGraph로 함께 읽거나 배치 크기로 IN 쿼리에 묶어 해결합니다.

## N+1은 어떻게 생기는가

`Order`가 `@ManyToOne(fetch = LAZY) Member member`를 가진다고 합시다. `orderRepository.findAll()`은 `SELECT * FROM orders` 한 번으로 주문 100건을 가져오고, `member` 자리에는 아직 조회하지 않은 프록시를 넣어 둡니다. 화면을 그리며 `order.getMember().getName()`을 부르는 순간 프록시가 초기화되면서 `SELECT * FROM member WHERE id = ?`가 실행됩니다. 주문마다 회원이 다르면 100번 반복돼 총 101번의 쿼리가 나갑니다.

즉시 로딩(EAGER)으로 바꿔도 해결되지 않습니다. JPQL `findAll`은 먼저 주문만 조회한 뒤 EAGER 연관을 채우려고 다시 회원을 하나씩 조회하므로 같은 N+1이 생기고, 필요 없는 화면에서도 항상 조회하게 됩니다.

::lab(w:cause)

주문 3건의 회원 이름을 출력할 때 지연 로딩과 fetch join에서 쿼리가 몇 번 나가는지 따라가 보세요.

::lab(case)

## fetch join과 EntityGraph

fetch join은 JPQL에서 `join fetch`로 연관 엔티티를 한 SQL에 함께 조회해 영속성 컨텍스트를 채웁니다. Spring Data JPA에서는 메서드에 `@EntityGraph(attributePaths = "member")`를 붙여 같은 효과를 냅니다. 쿼리는 1번이 되지만, 컬렉션(`@OneToMany`)을 fetch join하면 행이 주문 항목 수만큼 늘어나고, 이 상태에서는 데이터베이스 수준 페이지네이션이 불가능해 Hibernate가 메모리에서 잘라 냅니다(경고 HHH90003004). 컬렉션 fetch join은 한 번에 하나만 할 수 있습니다.

::lab(w:fetch)

## 배치 크기 — 컬렉션과 페이지네이션을 함께 쓸 때

`hibernate.default_batch_fetch_size: 100`(또는 `@BatchSize`)을 설정하면 지연 로딩을 초기화할 때 한 건씩이 아니라 아직 초기화되지 않은 프록시들의 ID를 모아 `WHERE id IN (?, ?, …)`으로 한 번에 조회합니다. 주문 100건이면 회원 조회가 1번, 주문 항목 조회도 1번으로 줄어 총 3번입니다. 페이지네이션을 유지해야 하는 목록 화면에서는 ToOne은 fetch join, 컬렉션은 배치 크기로 처리하는 조합이 흔히 쓰입니다.

::lab(w:batch)

주문 페이지 하나를 조회하면서 주문 항목 컬렉션을 fetch join할 때와 배치 크기로 읽을 때를 비교해 보세요.

::lab(review)

## 발견하고 막는 방법

N+1은 로컬 데이터가 적을 때는 티가 나지 않다가 운영 데이터에서 터집니다. 개발 중에 `spring.jpa.show-sql`이나 `hibernate.generate_statistics`로 요청당 쿼리 수를 확인하고, 테스트에서 쿼리 수를 단언하는 도구(예를 들어 datasource-proxy)로 회귀를 막습니다. 조회 전용 화면은 엔티티 대신 필요한 컬럼만 DTO로 바로 조회(`select new …`)하면 연관 로딩 자체가 사라집니다.

::lab(w:detect)

## 꼬리질문과 해설

### 지연 로딩을 모두 즉시 로딩으로 바꾸면 안 될까?

필요 없는 화면에서도 연관을 항상 읽게 되고, JPQL 조회에서는 여전히 N+1이 생깁니다. 기본은 LAZY로 두고 화면별로 필요한 연관만 함께 조회합니다.

### 2차 캐시를 켜면 N+1이 해결될까?

캐시에 있으면 DB 왕복은 줄지만 조회 횟수 자체와 캐시 미스 시 동작은 그대로입니다. 근본 해결은 필요한 데이터를 한 번에 가져오는 쿼리 설계입니다.
