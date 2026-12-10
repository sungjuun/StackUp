---
slug: "collection-invariants"
title: "목록을 객체로 감싸면 어떤 규칙을 맡길 수 있을까?"
category: "설계"
summary: "컬렉션을 업무 개념으로 묶으면 추가·삭제·합계 계산 규칙을 그 객체에 모을 수 있습니다. 내부 목록의 가변 참조를 바깥에 노출하지 않아야 이 경계를 지킬 수 있습니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["컬렉션과 도메인 규칙","설계"]
cover: "topic"
sources:
  - - 도메인 모델의 불변식
    - >-
      https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/domain-model-layer-validations
  - - Java List의 수정 불가능한 복사본
    - >-
      https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)
  - - Java Collections.unmodifiableList
    - >-
      https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html
section: ["design","애플리케이션 설계",10]
exercise:
  title: 컬렉션과 도메인 규칙 실습
  input: 비교 조건
  labels:
    - 보관한 문서
    - 두 번째 추가 결과
  scenarios:
    - option: 가변 리스트를 반환
      stages:
        - action: 첫 문서 추가
          why: 호출자가 받은 리스트에 직접 D7을 넣습니다.
          values:
            - D7
            - 대기
        - action: 같은 문서 추가
          why: 다른 호출자가 검사 없이 같은 항목을 넣습니다.
          values:
            - 'D7, D7'
            - 중복 저장
    - option: 업무 객체를 통해 변경
      stages:
        - action: 첫 문서 추가
          why: Bundle.add가 기존 문서와 최대 개수를 확인합니다.
          values:
            - D7
            - 대기
        - action: 같은 문서 추가
          why: 객체가 중복을 거부해 상태를 유지합니다.
          values:
            - D7
            - 문서가 이미 있음
review:
  title: 돌려준 목록은 언제 값을 바꿔 보일까?
  requestLabel: 목록 반환 방식과 이후 변경
  resultLabel: 호출자가 보는 값
  examples:
    - condition: 수정 불가능한 뷰
      input: |-
        Collections.unmodifiableList(items) 반환 
        내부에서 D8 추가
      output: '호출자 읽기: [D7, D8]'
      explanation: 원본의 현재 내용을 뷰로 보여 줍니다.
    - condition: 복사본
      input: |-
        List.copyOf(items) 반환 
        같은 내부 변경
      output: '호출자 읽기: [D7]'
      explanation: 반환 뒤 원본 목록의 구조 변경을 공유하지 않습니다.
widgets:
  what:
    type: choice
    title: 원시 리스트와 일급 컬렉션
    options:
    - label: 원시 List
      tone: warn
      code: "void submit(List<Document> docs) {\n  if (docs.size() > 10) throw …;          // 여기서도\n  if (new HashSet<>(docs).size() != docs.size()) throw …;\n  …\n}"
      note: 규칙이 사용하는 쪽마다 반복됩니다.
    - label: 일급 컬렉션
      tone: ok
      code: "public final class Bundle {\n  private final List<Document> docs;      // 필드는 이것 하나\n  public Bundle(List<Document> docs) { validate(docs); this.docs = List.copyOf(docs); }\n  public Bundle add(Document d) { … }\n  public int size() { return docs.size(); }\n}\nvoid submit(Bundle bundle) { … }          // 이미 유효함"
      note: 규칙을 통과한 객체만 존재합니다.
  validate:
    type: sequence
    title: 문서 D7을 두 번 추가
    actors:
    - 호출자
    - 원시 리스트
    - Bundle
    variants:
    - label: 리스트 직접 수정
      steps:
      - from: 0
        to: 1
        label: list.add(D7)
        note: 검사 없이 들어갑니다.
      - from: 0
        to: 1
        label: list.add(D7)
        tone: bad
        note: 중복이 생겼고 아무도 막지 않았습니다.
    - label: Bundle.add
      steps:
      - from: 0
        to: 2
        label: bundle.add(D7)
        tone: ok
        note: 중복과 크기 규칙을 검사한 뒤 추가합니다.
      - from: 0
        to: 2
        label: bundle.add(D7)
        tone: warn
        note: 이미 들어 있는 문서입니다.
      - from: 2
        to: 0
        label: DuplicateDocumentException
        tone: ok
        note: 규칙 위반이 생성 지점에서 차단됩니다.
  immut:
    type: choice
    title: 내부 목록 노출 방식
    options:
    - label: 참조 그대로 반환
      tone: bad
      code: 'public List<Document> docs() { return docs; }

        bundle.docs().add(d7);        // 검증 우회'
      note: 바깥에서 규칙을 깨뜨릴 수 있습니다.
    - label: unmodifiableList 뷰
      tone: warn
      code: 'List<Document> src = new ArrayList<>(input);

        this.docs = src;

        public List<Document> docs() { return Collections.unmodifiableList(docs); }

        input.add(d7);   // 생성자에서 복사 안 하면 원본 변경이 그대로 보임'
      note: 수정은 막지만 원본과 연결된 뷰입니다.
    - label: 방어적 복사
      tone: ok
      code: 'this.docs = List.copyOf(input);              // 생성 시 복사

        public List<Document> docs() { return docs; } // 이미 불변'
      note: List.copyOf는 불변 리스트를 만들어 이후 변경과 분리됩니다.
  cohesion:
    type: choice
    title: 흩어진 로직 모으기
    options:
    - label: 서비스마다 반복
      tone: bad
      code: '// OrderService

        long paid = orders.stream().filter(Order::isPaid).mapToLong(Order::amount).sum();

        // SettlementService

        long paid = orders.stream().filter(o -> o.status() == PAID).mapToLong(Order::amount).sum();'
      note: 같은 계산이 조금씩 다르게 복사돼 있습니다.
    - label: 컬렉션에 이름 붙이기
      tone: ok
      code: "public final class Orders {\n  private final List<Order> values;\n  public long paidTotal() { … }\n  public Orders expiredBefore(Instant t) { … }\n}\nlong paid = orders.paidTotal();"
      note: 의도가 이름으로 드러나고 변경 지점이 하나가 됩니다.
  when:
    type: matrix
    title: 적용 판단
    rows:
    - 크기·중복 규칙이 있음
    - 같은 집계가 여러 곳
    - 단순 전달·DTO
    - JPA 연관 컬렉션
    cols:
    - 일급 컬렉션
    - 이유
    cells:
    - row: 0
      col: 0
      items:
      - 권장
      tone: ok
      note: 규칙을 생성 지점에 고정합니다.
    - row: 0
      col: 1
      items:
      - 항상 유효한 상태
      tone: info
      note: 검증 누락이 없습니다.
    - row: 1
      col: 0
      items:
      - 권장
      tone: ok
      note: 로직을 한곳으로 모읍니다.
    - row: 1
      col: 1
      items:
      - 중복 제거
      tone: info
      note: 이름으로 의도를 드러냅니다.
    - row: 2
      col: 0
      items:
      - 불필요
      tone: warn
      note: 감쌀 규칙이 없습니다.
    - row: 2
      col: 1
      items:
      - 클래스만 증가
      tone: info
      note: 직렬화 설정만 복잡해집니다.
    - row: 3
      col: 0
      items:
      - '@Embeddable로 가능'
      tone: info
      note: '@OneToMany를 감싸는 임베디드 타입으로 둡니다.'
    - row: 3
      col: 1
      items:
      - 지연 로딩 주의
      tone: warn
      note: 프록시 컬렉션을 복사하면 즉시 로딩이 일어납니다.
checks:
- '일급 컬렉션: 컬렉션 하나만 필드로 갖는 클래스로 목록에 이름과 규칙 부여'
- '검증 캡슐화: 생성자·add에서 규칙 검사, 만들어진 객체는 항상 유효'
- '불변성: List.copyOf로 방어적 복사, unmodifiableList는 원본과 연결된 뷰'
- '응집: 목록 집계·필터 로직을 한곳에 모으고 메서드 이름으로 의도 표현'
- '적용 기준: 규칙이나 반복 로직이 있을 때만, 단순 전달용에는 과함'
---

> **짧은 답변 가이드**  
> 컬렉션을 업무 개념으로 묶으면 추가·삭제·합계 계산 규칙을 그 객체에 모을 수 있습니다. 내부 목록의 가변 참조를 바깥에 노출하지 않아야 이 경계를 지킬 수 있습니다.

## 일급 컬렉션이란 무엇인가

일급 컬렉션은 컬렉션 하나만을 필드로 갖는 클래스입니다. `List<Document>`를 그대로 주고받는 대신 `Bundle`처럼 이름 있는 타입으로 감쌉니다. 목록에 걸린 규칙(중복 금지, 최대 10개 같은)과 목록을 다루는 동작이 그 클래스 안에 모이고, 바깥에서는 클래스가 공개한 메서드로만 목록을 바꿀 수 있습니다.

::lab(w:what)

## 검증 로직 캡슐화

문서 묶음에 "같은 문서는 한 번만, 최대 10개"라는 규칙이 있다고 합시다. 리스트를 그대로 넘기면 규칙 검사가 서비스, 컨트롤러, 배치 곳곳에 흩어지고 하나라도 빠뜨리면 규칙이 깨집니다. 일급 컬렉션은 생성자와 `add()`에서 규칙을 검사하므로, 일단 만들어진 `Bundle`은 항상 규칙을 지킨 상태라고 믿을 수 있습니다.

::lab(w:validate)

같은 문서 ID를 두 번 추가할 때 원본 리스트를 직접 수정하는 경우와 Bundle.add를 거치는 경우를 비교해 보세요.

::lab(case)

## 불변성 보장

검증을 통과해도 내부 리스트 참조가 밖으로 새면 누구든 우회해 수정할 수 있습니다. 생성자에서 받은 리스트는 복사해서 보관하고, 조회 메서드는 수정 불가능한 복사본(`List.copyOf`)을 돌려줘야 합니다. `Collections.unmodifiableList`는 수정만 막는 뷰라서 원본이 바뀌면 그 변화가 그대로 보입니다. 변경이 필요하면 내부를 바꾸지 않고 새 `Bundle`을 반환하는 방식도 있습니다.

::lab(w:immut)

수정 불가능한 뷰와 복사본이 원본 변경 후 각각 무엇을 보여 주는지 확인해 보세요.

::lab(review)

### 언제 스냅숏을 반환하는 편이 좋을까?

호출자가 이후 내부 변경과 독립적으로 같은 결과를 사용해야 할 때입니다. 값 객체처럼 요소도 불변이면 계약을 설명하기 쉬워집니다.

## 비즈니스 로직 응집과 이름 부여

총액 계산, 특정 상태만 고르기, 만료된 항목 제거처럼 목록에 대한 연산이 여러 서비스에 복사돼 있다면 일급 컬렉션으로 옮길 때입니다. `orders.stream().filter(o -> o.isPaid()).mapToLong(Order::amount).sum()` 대신 `orders.paidTotal()`로 의도를 드러내고, 변경할 곳도 한 곳이 됩니다. `List<Order>` 두 개를 `PaidOrders`와 `PendingOrders`처럼 다른 타입으로 구분해 잘못 넘기는 실수도 컴파일러가 막아 줍니다.

::lab(w:cohesion)

## 언제 써야 하고 언제 쓰지 말아야 하는가

목록에 지켜야 할 규칙이 있거나, 같은 목록 연산이 여러 곳에 반복되거나, 같은 원소 타입의 목록이 서로 다른 의미로 쓰일 때 효과가 큽니다. 반대로 규칙도 동작도 없이 단순히 전달만 하는 목록, DTO 직렬화용 목록까지 감싸면 클래스만 늘어납니다. JPA 엔티티 안에서는 `@Embeddable`로 감싸 쓸 수 있습니다.

::lab(w:when)

## 꼬리질문과 해설

### 컬렉션을 감싼 클래스가 모든 동시성 문제도 해결할까?

경계가 드러나지만 스레드나 프로세스 간 공유 규칙은 별개입니다. 저장 계층의 고유 제약이나 트랜잭션을 함께 사용해야 동시에 두 요청이 규칙을 깨는 일을 막을 수 있습니다.
