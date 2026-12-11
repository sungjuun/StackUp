---
slug: "java-list-interface"
title: "ArrayList와 LinkedList를 코드 수정 없이 바꿔 끼우려면?"
category: "Java"
summary: "두 리스트의 공통 기능을 List 인터페이스로 추상화하고, 사용하는 쪽은 인터페이스에만 의존하게 만들면 구현을 생성자로 주입받아 바꿔 끼울 수 있습니다. 컴파일 타임·런타임 의존관계, 전략 패턴과 OCP, 이론상 빅오와 실제 성능이 다른 이유, 자바 List의 주요 메서드를 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["컬렉션", "List", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - List", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html"], ["Java SE 21 API - ArrayList", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayList.html"]]
section: ["java-mid2", "컬렉션 프레임워크 - List", 10]
exercise:
  title: '주문 묶음 처리기 OrderBatch가 리스트를 고르는 방식'
  input: '대량의 주문을 앞쪽에 계속 추가하는 작업'
  labels:
  - OrderBatch가 아는 타입
  - 리스트 교체 방법
  - OrderBatch 코드 변경
  scenarios:
  - option: 구체 클래스에 직접 의존
    stages:
    - action: 'private ArrayList<Order> list = new ArrayList<>();'
      why: OrderBatch 안에서 구현을 직접 고르고 만듭니다.
      values:
      - ArrayList
      - 클래스 안에서 new
      - '-'
    - action: 앞쪽 추가가 느리다는 걸 발견
      why: 'ArrayList는 앞에 추가할 때 O(n) 이동이 일어납니다. LinkedList로 바꾸고 싶습니다.'
      values:
      - ArrayList
      - 클래스 안에서 new
      - 필요
    - action: 'LinkedList로 교체'
      why: 필드 타입과 생성 코드를 모두 고쳐야 합니다. 사용하는 클래스가 여럿이면 모두 고쳐야 합니다.
      values:
      - LinkedList
      - 코드 수정
      - 필드·생성 코드 수정
  - option: 인터페이스에 의존 + 주입
    stages:
    - action: 'OrderBatch(List<Order> list) { this.list = list; }'
      why: OrderBatch는 List 인터페이스만 알고, 어떤 구현을 쓸지는 생성하는 쪽이 정합니다.
      values:
      - List
      - 생성자 인자
      - '-'
    - action: 'new OrderBatch(new ArrayList<>())'
      why: 'main 같은 바깥 코드가 ArrayList를 넘깁니다. 실행 중에는 ArrayList를 사용합니다(런타임 의존관계).'
      values:
      - List
      - 생성자 인자
      - 없음
    - action: 'new OrderBatch(new LinkedList<>())'
      why: 넘기는 객체만 바꾸면 됩니다. OrderBatch 코드는 한 줄도 바꾸지 않았습니다. 변경에는 닫혀 있고 확장에는 열려 있습니다.
      values:
      - List
      - 넘기는 객체만 교체
      - 없음
review:
  title: 리스트 선택 결과 예측
  requestLabel: 상황
  resultLabel: 선택
  examples:
  - condition: 대부분의 업무 코드
    input: '조회와 끝에 추가가 대부분, 크기 수천 개'
    output: ArrayList
    explanation: 인덱스 조회와 끝 추가가 O(1)이고 메모리 지역성이 좋아 실제로 가장 빠른 경우가 많습니다. 특별한 이유가 없으면 기본 선택입니다.
  - condition: 앞쪽 삽입·삭제가 대부분
    input: '매번 맨 앞에 넣고 맨 앞에서 꺼냄'
    output: 'ArrayDeque (또는 LinkedList)'
    explanation: '앞쪽 작업은 ArrayList에서 O(n)입니다. 큐·덱 용도라면 ArrayDeque가 보통 더 빠르고, List 기능까지 필요하면 LinkedList를 씁니다.'
  - condition: 중간 삽입이 많음
    input: '임의 위치 add(i, e)가 잦음, 원소 수만 개'
    output: 대개 ArrayList
    explanation: 둘 다 O(n)이지만 연결 리스트는 위치를 찾아가는 노드 순회가 캐시 미스로 느리고, 배열 리스트는 연속 메모리 복사가 매우 빠릅니다. 꼭 측정해 보고 정합니다.
  - condition: 변경 불가 목록
    input: '설정값 목록처럼 만든 뒤 바꾸지 않음'
    output: 'List.of(...)'
    explanation: 불변 리스트라 실수로 추가·삭제하면 예외가 납니다. 다만 null 원소는 허용하지 않습니다.
widgets:
  layers:
    type: choice
    title: 인터페이스로 추상화하면 무엇이 달라질까?
    options:
    - label: 'interface List<E>'
      badge: 역할
      tone: info
      code: |-
        public interface SimpleList<E> {
            int size();
            void add(E e);
            void add(int index, E e);
            E get(int index);
            E remove(int index);
        }
      note: 두 리스트가 공통으로 제공하는 기능만 모은 계약입니다. 어떻게 저장하는지는 드러나지 않습니다.
    - label: 구현 클래스
      badge: 구현
      tone: info
      code: |-
        public class SimpleArrayList<E> implements SimpleList<E> {...}
        public class SimpleLinkedList<E> implements SimpleList<E> {...}
      note: 같은 계약을 서로 다른 방식으로 구현합니다. 앞 장에서 만든 두 리스트에 implements만 붙이면 됩니다.
    - label: 클라이언트
      badge: 사용
      tone: ok
      code: |-
        public class OrderBatch {
            private final SimpleList<Order> list;
            public OrderBatch(SimpleList<Order> list) { this.list = list; }
            public void load(int n) {
                for (int i = 0; i < n; i++) list.add(0, new Order(i));
            }
        }
      note: 'OrderBatch는 인터페이스만 압니다. 코드상 의존(컴파일 타임 의존관계)은 SimpleList뿐이고, 실제로 어떤 객체를 쓸지(런타임 의존관계)는 생성자로 주입받을 때 정해집니다.'
    - label: 조립하는 쪽
      badge: 주입
      tone: ok
      code: |-
        new OrderBatch(new SimpleArrayList<>()).load(50_000);
        new OrderBatch(new SimpleLinkedList<>()).load(50_000);
      note: 구현을 고르는 책임이 바깥으로 빠졌습니다. 이것이 의존관계 주입(DI)이고, 알고리즘을 바꿔 끼우는 구조라는 점에서 전략 패턴과 같습니다.
  perf:
    type: matrix
    title: 이론과 실제 측정은 왜 다를까?
    rows:
    - 앞에 추가
    - 중간에 추가
    - 끝에 추가
    - 인덱스 조회
    cols:
    - 배열 리스트
    - 연결 리스트 (이중)
    cells:
    - row: 0
      col: 0
      items:
      - 'O(n), 느림'
      tone: bad
      note: 매번 전체를 이동합니다. 이론대로 연결 리스트에 크게 집니다.
    - row: 0
      col: 1
      items:
      - 'O(1), 매우 빠름'
      tone: ok
      note: first 참조만 바꿉니다.
    - row: 1
      col: 0
      items:
      - 'O(n), 의외로 빠름'
      tone: ok
      note: 'System.arraycopy로 연속 메모리를 한 번에 옮깁니다. CPU 캐시 덕분에 이론보다 훨씬 빠릅니다.'
    - row: 1
      col: 1
      items:
      - 'O(n), 느림'
      tone: warn
      note: 위치까지 노드를 하나씩 따라가는데, 노드가 메모리에 흩어져 있어 매 단계 캐시 미스가 납니다. 보통 배열 리스트보다 느리게 측정됩니다.
    - row: 2
      col: 0
      items:
      - 'O(1), 빠름'
      tone: ok
      note: 가끔 일어나는 용량 확장을 빼면 상수 시간입니다.
    - row: 2
      col: 1
      items:
      - 'O(1), 빠름'
      tone: ok
      note: 'last 참조로 바로 붙입니다. 노드 객체를 만드는 비용만큼 조금 더 듭니다.'
    - row: 3
      col: 0
      items:
      - 'O(1), 매우 빠름'
      tone: ok
      note: 주소 계산 한 번입니다.
    - row: 3
      col: 1
      items:
      - 'O(n), 느림'
      tone: bad
      note: 가까운 끝에서 출발하지만 여전히 순회가 필요합니다.
  api:
    type: choice
    title: 자바 List의 주요 메서드
    options:
    - label: 추가
      tone: info
      code: |-
        list.add("a");               // 끝에 추가
        list.add(0, "b");            // 인덱스에 추가
        list.addAll(other);          // 컬렉션 전체 추가
      note: add는 항상 true를 돌려줍니다(Set과 같은 Collection 계약).
    - label: 조회·변경
      tone: info
      code: |-
        list.get(0);
        list.set(0, "z");            // 이전 값을 반환
        list.indexOf("z");
        list.contains("z");
      note: indexOf, contains는 equals로 비교하는 순차 검색이라 O(n)입니다.
    - label: 삭제
      tone: warn
      code: |-
        list.remove(0);              // 인덱스로
        list.remove("z");            // 값으로 (첫 번째 하나)
        list.clear();
      note: List<Integer>에서 remove(1)은 인덱스 1을 지웁니다. 값 1을 지우려면 remove(Integer.valueOf(1))입니다.
    - label: 생성
      tone: ok
      code: |-
        List<String> a = new ArrayList<>();
        List<String> b = new ArrayList<>(List.of("x", "y"));
        List<String> c = List.of("x", "y");      // 불변
      note: 변수 타입은 List로 선언하는 습관을 들이면 나중에 구현을 바꾸기 쉽습니다.
pitfalls:
- title: 변수 타입을 구현 클래스로 선언
  symptom: 구현을 바꾸려니 메서드 시그니처까지 줄줄이 고쳐야 합니다.
  cause: 'ArrayList<String>처럼 구체 타입이 매개변수와 반환 타입에 퍼져 있습니다.'
  fix: 변수, 매개변수, 반환 타입은 List로 선언하고 생성할 때만 구현을 고릅니다.
- title: 빅오만 보고 LinkedList 선택
  symptom: 중간 삽입이 많아 LinkedList로 바꿨더니 오히려 느려졌습니다.
  cause: 위치 탐색 비용과 캐시 미스를 고려하지 않았습니다.
  fix: 맨 앞 작업이 압도적인 경우가 아니면 ArrayList를 기본으로 두고, 바꾸기 전에 측정합니다.
quiz:
- q: '생성자로 List를 받는 OrderBatch에서 "컴파일 타임 의존관계"는 어디를 향할까?'
  options:
  - ArrayList
  - LinkedList
  - List 인터페이스
  answer: 2
  why: 코드에 적힌 타입은 List뿐입니다. ArrayList인지 LinkedList인지는 실행 중 주입되는 객체로 정해지는 런타임 의존관계입니다.
- q: 특별한 요구가 없을 때 기본으로 고를 리스트는?
  options:
  - ArrayList
  - LinkedList
  - Vector
  answer: 0
  why: 대부분의 상황에서 실제 성능이 가장 좋습니다. 앞쪽 추가·삭제가 매우 잦을 때만 다른 구조를 고려합니다.
checks:
- '공통 기능을 인터페이스로 추상화 → 구현 교체 가능'
- '클라이언트는 인터페이스에 의존, 구현은 생성자로 주입(DI)'
- '컴파일 타임 의존(코드) vs 런타임 의존(실제 객체)'
- '이론은 같아도 배열 리스트가 캐시 지역성 때문에 실제로 빠른 경우가 많음'
- '기본은 ArrayList, 앞쪽 작업이 압도적이면 덱/연결 리스트'
---

> **짧은 답변 가이드**  
> 두 리스트의 공통 기능을 `List` 인터페이스로 뽑고, 사용하는 클래스는 인터페이스에만 의존하게 만듭니다. 실제 구현은 생성자로 **주입**받으면, 구현을 바꿀 때 사용하는 쪽 코드는 수정하지 않아도 됩니다. 어떤 구현을 고를지는 빅오만이 아니라 실제 접근 패턴과 측정으로 정하며, 대부분은 `ArrayList`가 기본 선택입니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 5장(컬렉션 프레임워크 - List)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 리스트 추상화

[배열 리스트](/articles/java-arraylist)와 [연결 리스트](/articles/java-linkedlist)는 내부 구조가 다르지만 사용하는 쪽에서 보면 같은 일을 합니다. 순서가 있고, 중복을 허용하고, 인덱스로 넣고 꺼냅니다. 이 공통점을 인터페이스로 뽑아 내면 무엇이 달라지는지 단계별로 눌러 보세요.

::lab(w:layers)

[다형성과 설계](/articles/java-ocp-role)에서 본 역할과 구현의 분리가 그대로 적용됩니다.

## 의존관계 주입

이제 실제로 구현을 바꿔야 하는 상황을 두 방식으로 따라가 봅니다. 차이는 **누가 구현을 고르느냐**입니다.

::lab(case)

여기서 두 가지 의존관계를 구분하면 좋습니다.

- **컴파일 타임 의존관계**: 코드에 적힌 타입 사이의 관계입니다. `OrderBatch`는 `List`만 압니다.
- **런타임 의존관계**: 실행 중 실제로 어떤 객체를 호출하는지입니다. 주입한 객체에 따라 `ArrayList`가 될 수도, `LinkedList`가 될 수도 있습니다.

컴파일 타임 의존을 추상에만 두면 런타임 의존을 자유롭게 바꿀 수 있습니다. 스프링 같은 프레임워크가 객체를 조립해 주는 것도 이 원리입니다.

## 성능 비교: 이론과 실제

직접 만든 리스트와 자바가 제공하는 리스트로 같은 작업을 반복해 보면 대부분 빅오 예상대로 나오지만, 중간 삽입에서는 예상과 다른 결과가 나옵니다. 표의 칸을 눌러 이유를 확인해 보세요.

::lab(w:perf)

정리하면, 빅오는 데이터가 커질 때의 추세를 알려 줄 뿐 상수 비용과 하드웨어 특성은 담지 않습니다. 자바의 `ArrayList`는 `System.arraycopy`로 메모리를 통째로 옮기도록 최적화되어 있고, 연속된 배열은 CPU 캐시에 잘 올라갑니다. 그래서 실무에서는 `ArrayList`가 기본이고, 맨 앞 추가·삭제가 압도적으로 많을 때만 다른 구조를 고려합니다.

## 자바 List 사용법

`java.util.List`는 우리가 만든 인터페이스보다 기능이 훨씬 많지만 핵심은 같습니다. 자주 쓰는 메서드를 눌러 보세요.

::lab(w:api)

## 상황별 선택

어떤 리스트를 쓰면 좋을지 상황별로 판단해 보세요.

::lab(review)

## 꼬리질문과 해설

### Vector는 왜 쓰지 않나?

`Vector`는 `ArrayList`와 구조가 같지만 모든 메서드에 동기화가 걸려 있어 단일 스레드에서도 비용을 냅니다. 여러 스레드가 함께 쓰는 리스트가 필요하면 `Collections.synchronizedList`나 `CopyOnWriteArrayList` 같은 목적에 맞는 도구를 고릅니다.

### 인터페이스로 선언하면 구현 고유 메서드는 어떻게 쓰나?

`LinkedList`의 `addFirst` 같은 기능이 꼭 필요하면 그 기능을 정의한 인터페이스(`Deque`)로 선언합니다. 구현 클래스 타입으로 선언하는 것은 마지막 수단입니다.
