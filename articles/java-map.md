---
slug: "java-map"
title: "Map은 Set과 무엇이 같고, 스택·큐는 왜 Deque로 쓸까?"
category: "Java"
summary: "Map은 키를 Set처럼 중복 없이 관리하고 각 키에 값을 붙인 구조입니다. 주요 메서드와 keySet·values·entrySet 순회, HashMap·LinkedHashMap·TreeMap의 차이, 키 객체의 hashCode·equals 조건, 그리고 Stack 클래스 대신 Deque(ArrayDeque)로 스택과 큐를 쓰는 이유를 단계별로 확인합니다."
minutes: 13
date: "2026-12-11"
published: true
tags: ["컬렉션", "Map", "Deque", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - Map", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html"], ["Java SE 21 API - Deque", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Deque.html"], ["Java SE 21 API - ArrayDeque", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html"]]
section: ["java-mid2", "컬렉션 프레임워크 - Map, Stack, Queue", 10]
exercise:
  title: '"to be or not to be" 단어 수 세기'
  input: 'Map<String, Integer> count = new HashMap<>();'
  labels:
  - 처리한 단어
  - 맵 상태
  - 사용한 연산
  scenarios:
  - option: 'get + null 확인 + put'
    stages:
    - action: '"to"'
      why: 'get("to")가 null이라 처음 본 단어입니다. 1을 넣습니다.'
      values:
      - to
      - '{to=1}'
      - 'get → put'
    - action: '"be", "or", "not"'
      why: 모두 처음 보는 단어라 1로 넣습니다.
      values:
      - 'to be or not'
      - '{to=1, be=1, or=1, not=1}'
      - 'get → put'
    - action: '"to"'
      why: '이미 있으니 꺼낸 값 1에 1을 더해 다시 put합니다. 같은 키로 put하면 값이 교체됩니다.'
      values:
      - '... to'
      - '{to=2, be=1, or=1, not=1}'
      - 'get → +1 → put'
    - action: '"be"'
      why: '같은 방식으로 be=2가 됩니다. 동작은 맞지만 if 분기가 매번 필요합니다.'
      values:
      - '... be'
      - '{to=2, be=2, or=1, not=1}'
      - 'get → +1 → put'
  - option: 'getOrDefault / merge'
    stages:
    - action: 'count.put(w, count.getOrDefault(w, 0) + 1)'
      why: '없으면 0을 기본값으로 받아 분기 없이 한 줄로 씁니다.'
      values:
      - to
      - '{to=1}'
      - getOrDefault
    - action: 'count.merge(w, 1, Integer::sum)'
      why: '키가 없으면 1을 넣고, 있으면 기존 값과 1을 합칩니다. 의도가 가장 잘 드러나는 형태입니다.'
      values:
      - 'to be or not to be'
      - '{to=2, be=2, or=1, not=1}'
      - merge
review:
  title: Map과 Deque 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 같은 키로 put
    input: |-
      Map<String, Integer> m = new HashMap<>();
      m.put("kim", 90);
      Integer old = m.put("kim", 95);
    output: 'old = 90, m = {kim=95}'
    explanation: '키는 중복될 수 없어서 값이 교체되고, put은 이전 값을 돌려줍니다.'
  - condition: putIfAbsent
    input: |-
      m.putIfAbsent("kim", 50);
      m.get("kim");
    output: '95'
    explanation: 키가 이미 있으면 아무것도 하지 않습니다.
  - condition: 없는 키 조회
    input: 'int score = m.get("lee");'
    output: NullPointerException
    explanation: '없는 키는 null을 돌려주고, int로 언박싱하다 NPE가 납니다. getOrDefault나 containsKey를 씁니다.'
  - condition: Deque를 스택으로
    input: |-
      Deque<Integer> st = new ArrayDeque<>();
      st.push(1); st.push(2); st.push(3);
      st.pop();
    output: '3'
    explanation: 'push와 pop은 앞쪽에서 넣고 빼므로 마지막에 넣은 값이 먼저 나옵니다(LIFO).'
  - condition: Deque를 큐로
    input: |-
      Deque<Integer> q = new ArrayDeque<>();
      q.offer(1); q.offer(2); q.offer(3);
      q.poll();
    output: '1'
    explanation: 'offer는 뒤에 넣고 poll은 앞에서 빼므로 먼저 넣은 값이 먼저 나옵니다(FIFO).'
widgets:
  api:
    type: choice
    title: Map의 주요 메서드
    options:
    - label: 저장·조회
      tone: info
      code: |-
        Map<String, Integer> scores = new HashMap<>();
        scores.put("kim", 90);
        scores.get("kim");                  // 90
        scores.get("lee");                  // null
        scores.getOrDefault("lee", 0);      // 0
        scores.containsKey("kim");          // true
        scores.containsValue(90);           // true (O(n))
      note: '키로 찾는 것은 해시 덕분에 평균 O(1)이지만, 값으로 찾는 containsValue는 전부 확인하는 O(n)입니다.'
    - label: 조건부 저장·갱신
      tone: ok
      code: |-
        scores.putIfAbsent("lee", 70);
        scores.merge("kim", 5, Integer::sum);           // 95
        scores.computeIfAbsent("park", k -> 0);
        scores.remove("lee");
      note: '확인 후 저장을 한 번에 처리하는 메서드입니다. 코드가 짧아지고, ConcurrentHashMap에서는 원자적으로 동작합니다.'
    - label: keySet 순회
      tone: info
      code: |-
        for (String name : scores.keySet()) {
            System.out.println(name + "=" + scores.get(name));
        }
      note: '키는 중복이 없으므로 Set으로 돌려줍니다. 값이 필요하면 다시 get을 호출해야 합니다.'
    - label: entrySet 순회
      tone: ok
      code: |-
        for (Map.Entry<String, Integer> e : scores.entrySet()) {
            System.out.println(e.getKey() + "=" + e.getValue());
        }
      note: '키와 값을 묶은 Entry 집합을 순회합니다. 키와 값이 모두 필요할 때 가장 자연스럽고 get을 반복하지 않습니다.'
    - label: values 순회
      tone: info
      code: |-
        int total = 0;
        for (int s : scores.values()) total += s;
      note: '값은 중복될 수 있고 순서도 없으므로 List도 Set도 아닌 Collection으로 돌려줍니다.'
  mapset:
    type: matrix
    title: Map 구현체와 대응하는 Set
    rows:
    - HashMap
    - LinkedHashMap
    - TreeMap
    cols:
    - 키 순서
    - 성능
    - 대응하는 Set
    cells:
    - row: 0
      col: 0
      items:
      - 보장 안 함
      tone: warn
      note: 키의 해시 인덱스가 위치를 정합니다.
    - row: 0
      col: 1
      items:
      - 평균 O(1)
      tone: ok
      note: '실무에서 가장 많이 씁니다. 적재율 75%가 넘으면 두 배로 늘리고 재해싱합니다.'
    - row: 0
      col: 2
      items:
      - HashSet
      tone: info
      note: 'HashSet은 내부에 HashMap을 두고 키만 쓰며, 값 자리에는 의미 없는 상수 객체를 넣습니다. Map에서 값을 빼면 Set입니다.'
    - row: 1
      col: 0
      items:
      - 입력 순서
      tone: ok
      note: 키를 넣은 순서대로 순회합니다. 접근 순서 모드로 LRU 캐시를 만들 수도 있습니다.
    - row: 1
      col: 1
      items:
      - 평균 O(1)
      tone: ok
      note: 순서 링크 관리 비용이 조금 더 듭니다.
    - row: 1
      col: 2
      items:
      - LinkedHashSet
      tone: info
      note: 같은 방식으로 키만 쓰는 Set입니다.
    - row: 2
      col: 0
      items:
      - 키 정렬 순서
      tone: ok
      note: '키의 Comparable 또는 넘겨 준 Comparator 기준으로 정렬됩니다.'
    - row: 2
      col: 1
      items:
      - O(log n)
      tone: warn
      note: 레드-블랙 트리입니다. firstKey, ceilingKey, subMap 같은 범위 질의가 가능합니다.
    - row: 2
      col: 2
      items:
      - TreeSet
      tone: info
      note: TreeSet도 내부적으로 TreeMap의 키를 사용합니다.
  deque:
    type: choice
    title: 'Deque 하나로 스택과 큐 쓰기'
    options:
    - label: 'Stack 클래스'
      badge: 권장하지 않음
      tone: bad
      code: |-
        Stack<Integer> st = new Stack<>();
        st.push(1);
        st.get(0);        // 스택인데 인덱스 접근 가능
      note: 'Vector를 상속해 모든 메서드에 동기화가 걸려 느리고, 스택에 필요 없는 인덱스 접근까지 노출됩니다. 하위 호환 때문에 남아 있을 뿐입니다.'
    - label: 'Deque를 스택으로'
      badge: LIFO
      tone: ok
      code: |-
        Deque<String> history = new ArrayDeque<>();
        history.push("home");
        history.push("search");
        history.peek();   // search (꺼내지 않고 확인)
        history.pop();    // search
      note: 'push, pop, peek은 모두 앞쪽(first)을 사용합니다. 브라우저 뒤로 가기, 실행 취소처럼 최근 것을 먼저 처리할 때 씁니다.'
    - label: 'Deque를 큐로'
      badge: FIFO
      tone: ok
      code: |-
        Queue<String> jobs = new ArrayDeque<>();
        jobs.offer("print-1");
        jobs.offer("print-2");
        jobs.poll();      // print-1
      note: 'offer는 뒤(last)에 넣고 poll은 앞(first)에서 꺼냅니다. 비어 있으면 poll은 null을, remove는 예외를 냅니다.'
    - label: 'ArrayDeque vs LinkedList'
      badge: 구현 선택
      tone: info
      code: |-
        Deque<Integer> a = new ArrayDeque<>();   // 원형 배열
        Deque<Integer> b = new LinkedList<>();   // 이중 연결 리스트
      note: '둘 다 양 끝 작업이 O(1)이지만, ArrayDeque는 원형 배열이라 노드 생성이 없고 캐시 친화적이어서 보통 더 빠릅니다. null은 넣을 수 없습니다.'
pitfalls:
- title: 키 객체에 hashCode·equals 없음
  symptom: 같은 내용의 키로 get하면 null이 나옵니다.
  cause: 'HashMap의 키는 HashSet과 같은 규칙으로 찾습니다.'
  fix: '키로 쓸 클래스는 equals와 hashCode를 함께 재정의하고 불변으로 만듭니다. String, Integer, record가 키로 안전합니다.'
- title: 순회 중 Map 수정
  symptom: 'for 루프 안에서 remove하면 ConcurrentModificationException이 납니다.'
  cause: '순회 중 구조가 바뀌면 반복자가 실패합니다.'
  fix: 'map.entrySet().removeIf(e -> 조건) 또는 Iterator.remove()를 씁니다.'
quiz:
- q: 'Map의 values()가 Set이 아니라 Collection을 돌려주는 이유는?'
  options:
  - 값은 중복될 수 있기 때문
  - 값은 정렬되어 있기 때문
  - 성능 때문
  answer: 0
  why: '서로 다른 키가 같은 값을 가질 수 있어 Set이 될 수 없고, 순서도 보장하지 않아 List도 아닙니다.'
- q: '자바에서 스택이 필요할 때 권장되는 타입은?'
  options:
  - 'Stack<E>'
  - 'Deque<E> st = new ArrayDeque<>()'
  - 'Vector<E>'
  answer: 1
  why: 'Stack은 Vector 기반이라 느리고 설계상 문제가 있어 Deque 사용이 권장됩니다.'
checks:
- 'Map = 키(중복 없음, Set처럼) + 값(중복 가능)'
- 'entrySet으로 키와 값 함께 순회, getOrDefault·merge로 분기 줄이기'
- 'HashMap/LinkedHashMap/TreeMap = 순서 없음/입력 순서/정렬'
- 'HashSet은 내부적으로 HashMap의 키만 사용'
- '스택·큐는 Stack 대신 Deque(ArrayDeque)'
---

> **짧은 답변 가이드**  
> `Map`의 키는 중복이 없고 순서 정책도 구현마다 달라서 **Set과 같은 구조**입니다. 실제로 `HashSet`은 내부에 `HashMap`을 두고 키만 씁니다. 그래서 키 객체는 `hashCode`와 `equals`를 반드시 재정의해야 합니다. 스택과 큐는 오래된 `Stack` 클래스 대신 양쪽 끝에서 넣고 뺄 수 있는 `Deque`(`ArrayDeque`)로 쓰는 것이 권장됩니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 9장(컬렉션 프레임워크 - Map, Stack, Queue)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## Map 사용하기

`Map`은 키와 값을 쌍으로 저장합니다. 학생 이름으로 점수를 찾거나, 상품 ID로 재고를 찾는 것처럼 키로 값을 빠르게 찾을 때 씁니다. 주요 메서드와 세 가지 순회 방법을 눌러 보세요.

::lab(w:api)

`Map`은 `Collection`을 상속하지 않는 별도 인터페이스지만, `keySet()`, `values()`, `entrySet()`으로 컬렉션 형태의 뷰를 얻을 수 있습니다.

### 실습: 단어 수 세기

맵을 가장 많이 쓰는 패턴 중 하나가 개수 세기입니다. 전통적인 방법과 자바 8 이후 메서드를 쓰는 방법을 비교해 보세요.

::lab(case)

## Map과 Set의 관계

`Map`의 키 목록은 중복이 없고, 구현에 따라 순서가 없거나(해시), 입력 순서이거나(링크), 정렬되어 있습니다(트리). 이것은 [Set의 세 구현](/articles/java-set-impl)과 정확히 같습니다. 표에서 대응 관계를 확인해 보세요.

::lab(w:mapset)

`HashMap`의 동작도 [HashSet](/articles/java-hashset-impl)과 같습니다. 키의 `hashCode`로 버킷을 고르고, 버킷 안에서 키를 `equals`로 비교한 뒤, 찾은 엔트리의 값을 돌려줍니다. 값은 해시 계산에 쓰이지 않으므로 키 클래스만 두 메서드를 재정의하면 됩니다. 여러 스레드가 함께 갱신하는 맵은 [ConcurrentHashMap과 원자적 갱신](/articles/java-concurrent-maps)에서 다룹니다.

## 스택, 큐, 덱

**스택**은 마지막에 넣은 것을 먼저 꺼내고(LIFO), **큐**는 먼저 넣은 것을 먼저 꺼냅니다(FIFO). **덱(Deque)**은 양쪽 끝에서 넣고 뺄 수 있어서 둘 다 표현할 수 있습니다. 자료 구조 자체의 동작은 [스택·큐·덱 비교](/articles/stack-queue-deque)에서 시각화로 볼 수 있습니다.

자바에서 실제로 어떻게 쓰는지 눌러 보세요.

::lab(w:deque)

## 결과 예측

Map과 Deque 메서드의 결과를 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### Map에서 값으로 키를 찾으려면?

`Map`은 키 → 값 방향만 빠릅니다. 값으로 찾는 일이 잦다면 값 → 키 방향 맵을 하나 더 두는 것이 일반적입니다. 가끔이라면 `entrySet`을 순회하며 O(n)으로 찾습니다.

### 큐 인터페이스의 offer/poll과 add/remove 차이는?

같은 일을 하지만 실패를 알리는 방식이 다릅니다. `offer`, `poll`, `peek`은 false나 null을 돌려주고, `add`, `remove`, `element`는 예외를 던집니다. 용량 제한이 있는 큐나 빈 큐를 다룰 때 의도에 맞춰 고릅니다.
