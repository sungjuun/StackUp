---
slug: "java-iterator-sort"
title: "for-each는 어떻게 모든 컬렉션을 돌고, 정렬 기준은 어디서 올까?"
category: "Java"
summary: "향상된 for문은 Iterable과 Iterator라는 순회 계약 위에서 동작하므로 내부 구조가 다른 자료 구조도 같은 방식으로 돌 수 있습니다. Iterator 직접 구현, Comparable(기본 정렬)과 Comparator(다른 정렬), 리스트·트리 정렬, 불변·빈·동기화 컬렉션 유틸리티, 컬렉션 전체 선택 가이드를 단계별로 확인합니다."
minutes: 13
date: "2026-12-11"
published: true
tags: ["컬렉션", "Iterator", "정렬", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - Iterable", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Iterable.html"], ["Java SE 21 API - Comparator", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html"], ["Java SE 21 API - Collections", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Collections.html"]]
section: ["java-mid2", "컬렉션 프레임워크 - 순회, 정렬, 전체 정리", 10]
exercise:
  title: '배열 [3, 1, 2]를 담은 자료 구조를 for-each로 순회'
  input: 'for (int v : numbers) { print(v); }'
  labels:
  - 커서 위치
  - 호출
  - 출력
  scenarios:
  - option: 컴파일러가 바꾼 코드
    stages:
    - action: 'Iterator<Integer> it = numbers.iterator();'
      why: 'for-each는 컴파일 시 iterator() 호출로 바뀝니다. 반복자는 다음에 읽을 위치(커서)를 -1에서 시작합니다.'
      values:
      - '-1'
      - 'iterator()'
      - '-'
    - action: 'it.hasNext() → true, it.next()'
      why: '커서 다음 칸(0)이 있으니 true입니다. next가 커서를 0으로 옮기고 그 값을 돌려줍니다.'
      values:
      - '0'
      - 'hasNext, next'
      - '3'
    - action: 반복
      why: 같은 방식으로 1번, 2번 칸을 읽습니다.
      values:
      - '2'
      - 'hasNext, next ×2'
      - '3 1 2'
    - action: 'it.hasNext() → false'
      why: '다음 칸이 없으므로 반복을 끝냅니다. 사용하는 쪽은 내부가 배열인지 노드인지 전혀 몰랐습니다.'
      values:
      - '2'
      - hasNext
      - '종료'
  - option: 순회 중 remove 실수
    stages:
    - action: 'for (Integer v : list) if (v == 1) list.remove(v);'
      why: '반복자는 시작할 때 리스트의 수정 횟수(modCount)를 기억합니다.'
      values:
      - '0'
      - 'next'
      - '3'
    - action: 'list.remove(v) 직접 호출'
      why: '리스트가 반복자 모르게 바뀌어 수정 횟수가 달라집니다.'
      values:
      - '1'
      - 'list.remove'
      - '3 1'
    - action: '다음 next()'
      why: '반복자가 변경을 감지하고 ConcurrentModificationException을 던집니다. it.remove()나 removeIf를 써야 합니다.'
      values:
      - '1'
      - next
      - 예외
review:
  title: 정렬 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 기본 정렬
    input: |-
      Integer[] a = {3, 1, 2};
      Arrays.sort(a);
    output: '[1, 2, 3]'
    explanation: 'Integer가 구현한 Comparable(compareTo) 기준 오름차순입니다.'
  - condition: 비교자 뒤집기
    input: 'Arrays.sort(a, Comparator.reverseOrder());'
    output: '[3, 2, 1]'
    explanation: '정렬 알고리즘은 그대로이고, 두 값의 비교 결과만 반대로 돌려주는 비교자를 넘겼습니다.'
  - condition: Comparable 없는 객체 정렬
    input: |-
      List<User> users = ...;   // User는 Comparable 아님
      Collections.sort(users);
    output: 컴파일 오류 (배열은 ClassCastException)
    explanation: 기본 정렬 기준이 없으니 Comparator를 넘기거나 User가 Comparable을 구현해야 합니다.
  - condition: 여러 기준
    input: |-
      users.sort(Comparator.comparing(User::age)
                           .thenComparing(User::name));
    output: '나이순, 같으면 이름순'
    explanation: 'comparing과 thenComparing으로 기준을 연결합니다. reversed()로 방향도 바꿀 수 있습니다.'
  - condition: 불변 리스트 정렬
    input: 'List.of(3, 1, 2).sort(null);'
    output: UnsupportedOperationException
    explanation: 'List.of는 불변이라 제자리 정렬이 안 됩니다. new ArrayList<>(List.of(...))로 복사한 뒤 정렬합니다.'
widgets:
  iter:
    type: choice
    title: 내 자료 구조를 for-each로 돌게 만들기
    options:
    - label: 'Iterable / Iterator'
      tone: info
      code: |-
        public interface Iterable<T> {
            Iterator<T> iterator();
        }
        public interface Iterator<E> {
            boolean hasNext();
            E next();
        }
      note: 'Iterable은 "순회할 수 있다", Iterator는 "순회하는 도구"입니다. 자료 구조는 반복자를 만들어 주기만 하면 됩니다.'
    - label: 반복자 구현
      tone: ok
      code: |-
        class ArrayIter implements Iterator<Integer> {
            private final int[] data;
            private int cursor = -1;
            ArrayIter(int[] data) { this.data = data; }
            public boolean hasNext() { return cursor < data.length - 1; }
            public Integer next() { return data[++cursor]; }
        }
      note: 커서 하나로 다음 위치를 관리합니다. 연결 리스트라면 커서 대신 현재 노드를 들고 next를 따라갑니다.
    - label: 자료 구조에 연결
      tone: ok
      code: |-
        class Numbers implements Iterable<Integer> {
            private final int[] data;
            public Iterator<Integer> iterator() { return new ArrayIter(data); }
        }
        for (int v : new Numbers(...)) {...}   // 이제 가능
      note: 'Iterable을 구현하면 향상된 for문을 쓸 수 있습니다. 자바의 List, Set은 Collection이 Iterable을 상속하므로 모두 이 방식으로 순회됩니다.'
    - label: 공통 순회 메서드
      tone: info
      code: |-
        static void printAll(Iterable<?> items) {
            for (Object o : items) System.out.println(o);
        }
        printAll(new ArrayList<>(...));
        printAll(new HashSet<>(...));
      note: '구조가 전혀 다른 리스트와 해시 집합을 같은 코드로 순회합니다. 반복자가 내부 구조를 감춰 주기 때문입니다(이터레이터 디자인 패턴).'
  compare:
    type: choice
    title: 정렬 기준은 어디서 올까?
    options:
    - label: 'Comparable - 기본 정렬'
      tone: info
      code: |-
        public class User implements Comparable<User> {
            String name; int age;
            @Override
            public int compareTo(User o) {
                return Integer.compare(this.age, o.age);
            }
        }
        Collections.sort(users);   // 나이 오름차순
      note: '객체 스스로 "나는 이 기준으로 비교된다"를 정의합니다. 음수면 내가 앞, 0이면 같음, 양수면 내가 뒤입니다.'
    - label: 'Comparator - 다른 정렬'
      tone: ok
      code: |-
        class NameComparator implements Comparator<User> {
            public int compare(User a, User b) {
                return a.name.compareTo(b.name);
            }
        }
        users.sort(new NameComparator());
        users.sort(Comparator.comparing(u -> u.name));   // 같은 의미
      note: '클래스를 고치지 않고 바깥에서 다른 기준을 넘깁니다. 정렬 알고리즘과 비교 기준을 분리한 전략 패턴입니다.'
    - label: 트리 구조와 정렬
      tone: info
      code: |-
        TreeSet<User> byAge = new TreeSet<>();                       // compareTo
        TreeSet<User> byName = new TreeSet<>(new NameComparator());  // 비교자
      note: 'TreeSet, TreeMap은 넣을 때마다 비교해 위치를 정하므로 생성할 때 기준을 정합니다. 비교 결과가 0이면 중복으로 보고 넣지 않습니다.'
    - label: 뺄셈 비교의 함정
      tone: bad
      code: |-
        return this.age - o.age;   // 위험
        return Integer.compare(this.age, o.age);   // 안전
      note: '큰 음수와 큰 양수를 빼면 int 오버플로로 부호가 뒤집힐 수 있습니다. Integer.compare를 씁니다.'
  utils:
    type: choice
    title: 컬렉션 유틸리티
    options:
    - label: 편리한 생성
      tone: ok
      code: |-
        List<Integer> a = List.of(1, 2, 3);
        Set<String> b = Set.of("x", "y");
        Map<String, Integer> c = Map.of("kim", 1, "lee", 2);
      note: '불변 컬렉션입니다. 추가·삭제·변경하면 UnsupportedOperationException이 납니다. null은 넣을 수 없습니다.'
    - label: 불변 ↔ 가변
      tone: info
      code: |-
        List<Integer> mutable = new ArrayList<>(List.of(1, 2, 3));
        List<Integer> view = Collections.unmodifiableList(mutable);
        List<Integer> copy = List.copyOf(mutable);
      note: 'unmodifiableList는 읽기 전용 뷰라 원본이 바뀌면 함께 보입니다. copyOf는 독립된 불변 복사본입니다. 내부 목록을 밖에 내줄 때 쓰는 기법은 일급 컬렉션 글에서 다룹니다.'
    - label: 빈 컬렉션
      tone: info
      code: |-
        List<String> none = List.of();
        List<String> old = Collections.emptyList();
      note: 'null 대신 빈 컬렉션을 반환하면 호출하는 쪽의 null 확인이 사라집니다. 둘 다 불변입니다.'
    - label: 정렬·뒤집기·섞기
      tone: info
      code: |-
        Collections.max(list); Collections.min(list);
        Collections.reverse(list);
        Collections.shuffle(list);
        Collections.sort(list);
      note: '자주 쓰는 알고리즘을 static 메서드로 제공합니다.'
    - label: 동기화
      tone: warn
      code: 'List<Integer> sync = Collections.synchronizedList(new ArrayList<>());'
      note: '모든 메서드에 락을 걸어 여러 스레드에서 안전하게 만들지만 느려집니다. 순회는 여전히 직접 동기화해야 하므로, 동시성이 중요하면 java.util.concurrent 컬렉션을 고려합니다.'
  guide:
    type: matrix
    title: 컬렉션 전체 선택 가이드
    rows:
    - 순서 있고 중복 허용
    - 중복 없이 존재 확인
    - 키로 값 찾기
    - 앞·뒤에서 넣고 빼기
    cols:
    - 기본 선택
    - 입력 순서 필요
    - 정렬 필요
    cells:
    - row: 0
      col: 0
      items:
      - ArrayList
      tone: ok
      note: 대부분의 목록 데이터에 가장 적합합니다.
    - row: 0
      col: 1
      items:
      - ArrayList
      tone: ok
      note: 리스트는 원래 입력 순서를 유지합니다.
    - row: 0
      col: 2
      items:
      - 'ArrayList + sort'
      tone: info
      note: '필요할 때 list.sort(비교자)로 정렬합니다.'
    - row: 1
      col: 0
      items:
      - HashSet
      tone: ok
      note: 평균 O(1)로 가장 빠릅니다.
    - row: 1
      col: 1
      items:
      - LinkedHashSet
      tone: ok
      note: 중복 제거 후 처음 등장한 순서를 유지합니다.
    - row: 1
      col: 2
      items:
      - TreeSet
      tone: info
      note: 'O(log n), 범위 조회 가능.'
    - row: 2
      col: 0
      items:
      - HashMap
      tone: ok
      note: 실무에서 가장 많이 쓰는 맵입니다.
    - row: 2
      col: 1
      items:
      - LinkedHashMap
      tone: ok
      note: 키 입력 순서를 유지합니다.
    - row: 2
      col: 2
      items:
      - TreeMap
      tone: info
      note: 키 정렬 순서를 유지합니다.
    - row: 3
      col: 0
      items:
      - ArrayDeque
      tone: ok
      note: '스택(push/pop)과 큐(offer/poll) 모두 이것으로 씁니다.'
    - row: 3
      col: 1
      items:
      - ArrayDeque
      tone: ok
      note: 큐 자체가 입력 순서입니다.
    - row: 3
      col: 2
      items:
      - PriorityQueue
      tone: info
      note: '우선순위(비교자) 순서로 꺼내는 큐입니다. 힙 구조로 넣기·꺼내기가 O(log n)입니다.'
pitfalls:
- title: 순회 중 컬렉션 직접 수정
  symptom: ConcurrentModificationException이 납니다.
  cause: 반복자 바깥에서 구조를 바꿨습니다.
  fix: 'removeIf, Iterator.remove(), 또는 새 컬렉션에 모은 뒤 교체합니다.'
- title: 'compareTo와 equals 불일치'
  symptom: 'TreeSet에 넣은 서로 다른 객체가 사라집니다.'
  cause: 'compareTo가 0이면 TreeSet은 같은 원소로 보고 넣지 않습니다(예: 나이만 비교).'
  fix: '동점일 때 다른 필드로 이어서 비교(thenComparing)해 실제로 같을 때만 0이 되게 합니다.'
quiz:
- q: '직접 만든 자료 구조를 향상된 for문으로 돌게 하려면 무엇을 구현해야 할까?'
  options:
  - Comparable
  - Iterable
  - Collection 전체
  answer: 1
  why: 'Iterable의 iterator()만 구현하면 컴파일러가 for-each를 반복자 호출로 바꿔 줍니다.'
- q: 'User 클래스를 고치지 않고 이름순으로 정렬하려면?'
  options:
  - User가 Comparable을 구현
  - 'Comparator를 만들어 sort에 넘김'
  - TreeSet에 넣고 다시 꺼냄
  answer: 1
  why: '비교자는 객체 바깥에서 기준을 정의하므로 원래 클래스를 수정하지 않습니다.'
checks:
- 'for-each = iterator() + hasNext() + next()'
- 'Iterable 구현으로 구조와 무관한 순회(이터레이터 패턴)'
- 'Comparable은 기본 정렬, Comparator는 바깥에서 주입하는 다른 정렬'
- 'TreeSet/TreeMap은 생성 시 정렬 기준이 필요, compareTo 0은 중복'
- 'List.of 불변, 빈 컬렉션 반환, 실무 기본은 ArrayList·HashSet·HashMap·ArrayDeque'
---

> **짧은 답변 가이드**  
> 향상된 for문은 컴파일할 때 `iterator()`, `hasNext()`, `next()` 호출로 바뀝니다. 자료 구조가 `Iterable`을 구현해 반복자만 제공하면 내부가 배열이든 노드든 같은 방식으로 순회할 수 있습니다. 정렬 기준은 객체 스스로 정의하는 **Comparable(기본 정렬)**과, 바깥에서 넘기는 **Comparator(다른 정렬)** 두 곳에서 옵니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 10장(컬렉션 프레임워크 - 순회, 정렬, 전체 정리)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 순회: Iterable과 Iterator

배열 리스트는 인덱스로, 연결 리스트는 `next` 참조로, 해시 집합은 버킷을 차례로 돌며 순회합니다. 자료 구조마다 순회 방법을 따로 배워야 한다면 불편하겠죠. 자바는 순회를 `Iterable`과 `Iterator`라는 공통 계약으로 추상화했습니다. 직접 구현하는 과정을 눌러 보세요.

::lab(w:iter)

for-each가 실제로 어떻게 실행되는지, 그리고 순회 중에 컬렉션을 직접 고치면 어떻게 되는지 따라가 보세요.

::lab(case)

## 정렬: Comparable과 Comparator

정렬 알고리즘은 두 값을 비교하는 일을 반복합니다. 자바는 이 **비교 방법**만 바꿔 끼울 수 있게 두 가지 통로를 열어 두었습니다. 눌러서 비교해 보세요.

::lab(w:compare)

`Arrays.sort`, `List.sort`, `Collections.sort`는 비교자를 넘기지 않으면 `Comparable`을, 넘기면 비교자를 씁니다. 정렬 결과를 예측해 보세요.

::lab(review)

## 컬렉션 유틸리티

`List.of` 같은 편리한 생성 메서드와 `Collections`의 static 메서드는 실무에서 매일 씁니다. 불변 컬렉션과 읽기 전용 뷰의 차이를 특히 눈여겨보세요.

::lab(w:utils)

컬렉션을 객체로 감싸 내부 목록을 안전하게 감추는 방법은 [일급 컬렉션](/articles/collection-invariants)에서 이어서 볼 수 있습니다.

## 컬렉션 전체 정리

지금까지 배운 컬렉션을 용도별로 모으면 다음과 같습니다. 표의 칸을 눌러 선택 이유를 확인해 보세요.

::lab(w:guide)

대부분의 코드는 `ArrayList`, `HashSet`, `HashMap`, `ArrayDeque` 네 가지로 충분합니다. 입력 순서가 필요하면 `Linked~`, 정렬이 필요하면 `Tree~`를 떠올리면 됩니다. 그리고 변수 타입은 항상 `List`, `Set`, `Map`, `Deque` 인터페이스로 선언해 구현을 바꿀 여지를 남깁니다.

## 꼬리질문과 해설

### 자바의 정렬 알고리즘은 무엇일까?

기본형 배열은 듀얼 피벗 퀵 정렬을, 객체 배열과 리스트는 병합 정렬과 삽입 정렬을 섞은 TimSort를 씁니다. 객체 정렬은 **안정 정렬**이라 비교 결과가 같은 원소의 원래 순서가 유지되므로, 이름순으로 정렬한 뒤 나이순으로 다시 정렬하면 같은 나이 안에서는 이름순이 남습니다.

### 반복자 대신 인덱스 for문을 쓰면 안 될까?

`ArrayList`는 괜찮지만 `LinkedList`에서 `get(i)`를 반복하면 O(n²)이 되고, `Set`에는 인덱스가 아예 없습니다. 특별한 이유가 없으면 for-each를 기본으로 씁니다.
