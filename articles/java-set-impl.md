---
slug: "java-set-impl"
title: "HashSet, LinkedHashSet, TreeSet은 순서를 어떻게 다르게 다룰까?"
category: "Java"
summary: "자바 Set은 중복을 허용하지 않는다는 계약은 같지만, 구현마다 순서와 성능이 다릅니다. 해시만 쓰는 HashSet, 입력 순서를 연결 리스트로 기록하는 LinkedHashSet, 이진 탐색 트리로 정렬을 유지하는 TreeSet의 동작과, 자바 HashSet이 75% 기준으로 크기를 늘리는 최적화, 실무 선택 기준을 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["컬렉션", "Set", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - Set", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Set.html"], ["Java SE 21 API - TreeSet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeSet.html"], ["Java SE 21 API - LinkedHashSet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashSet.html"]]
section: ["java-mid2", "컬렉션 프레임워크 - Set", 10]
exercise:
  title: '이진 탐색 트리에 50, 30, 70, 20, 40 넣고 40 찾기'
  input: '왼쪽 자식 < 부모 < 오른쪽 자식'
  labels:
  - 트리 모양
  - 이번 비교 경로
  - 비교 횟수
  scenarios:
  - option: 균형 잡힌 입력
    stages:
    - action: 'add(50)'
      why: 첫 값이 루트가 됩니다.
      values:
      - '50'
      - '-'
      - '0'
    - action: 'add(30), add(70)'
      why: '30은 50보다 작아 왼쪽, 70은 커서 오른쪽에 붙습니다.'
      values:
      - '50(30, 70)'
      - '50→왼 / 50→오'
      - '1씩'
    - action: 'add(20), add(40)'
      why: '20은 50의 왼쪽→30의 왼쪽, 40은 50의 왼쪽→30의 오른쪽입니다.'
      values:
      - '50(30(20, 40), 70)'
      - '50→30→...'
      - '2씩'
    - action: 'contains(40)'
      why: '50보다 작으니 왼쪽, 30보다 크니 오른쪽에서 찾습니다. 한 번 비교할 때마다 후보가 절반 정도로 줄어드는 O(log n)입니다.'
      values:
      - '50(30(20, 40), 70)'
      - '50→30→40'
      - '3'
  - option: 정렬된 입력 (20, 30, 40, 50, 70)
    stages:
    - action: 'add 다섯 개'
      why: '들어오는 값이 계속 커서 매번 오른쪽에만 붙습니다. 트리가 한쪽으로 기울어 사실상 연결 리스트가 됩니다.'
      values:
      - '20→30→40→50→70 (한 줄)'
      - '-'
      - '-'
    - action: 'contains(70)'
      why: '모든 노드를 지나야 합니다. 균형이 깨진 트리는 O(n)입니다. 자바 TreeSet은 레드-블랙 트리로 스스로 균형을 맞춰 이를 막습니다.'
      values:
      - '20→30→40→50→70 (한 줄)'
      - '20→30→40→50→70'
      - '5'
review:
  title: Set 구현별 출력 예측
  requestLabel: 코드
  resultLabel: 출력
  examples:
  - condition: LinkedHashSet
    input: |-
      Set<String> s = new LinkedHashSet<>();
      s.add("C"); s.add("A"); s.add("B"); s.add("A");
    output: '[C, A, B]'
    explanation: '넣은 순서를 유지하고 중복 A는 무시합니다.'
  - condition: TreeSet
    input: |-
      Set<String> s = new TreeSet<>(List.of("C", "A", "B"));
    output: '[A, B, C]'
    explanation: '항상 정렬된 순서(Comparable 기준)를 유지합니다.'
  - condition: HashSet
    input: |-
      Set<String> s = new HashSet<>(List.of("C", "A", "B"));
    output: 순서 보장 없음
    explanation: '해시 인덱스 순서로 나오며, 데이터가 늘어 재해싱되면 순서가 바뀔 수도 있습니다. 순서에 의존하는 코드를 쓰면 안 됩니다.'
  - condition: 중복 제거 + 순서 유지
    input: |-
      Integer[] input = {30, 20, 20, 10, 10};
      new LinkedHashSet<>(List.of(input));
    output: '[30, 20, 10]'
    explanation: 처음 등장한 순서를 유지하며 중복을 없앨 때 쓰는 대표 패턴입니다.
  - condition: TreeSet 범위 조회
    input: |-
      TreeSet<Integer> t = new TreeSet<>(List.of(10, 20, 30, 40));
      t.ceiling(25); t.headSet(30);
    output: '30, [10, 20]'
    explanation: '정렬을 유지하므로 25 이상 중 가장 작은 값, 30 미만 전부 같은 범위 질의가 가능합니다.'
widgets:
  impls:
    type: matrix
    title: Set 구현체 비교
    rows:
    - HashSet
    - LinkedHashSet
    - TreeSet
    cols:
    - 내부 구조
    - 순서
    - 추가·삭제·검색
    cells:
    - row: 0
      col: 0
      items:
      - 해시 테이블
      tone: info
      note: '앞 장에서 만든 것처럼 배열 + 버킷 구조입니다. 자바 8부터 한 버킷이 커지면 트리로 바꿉니다.'
    - row: 0
      col: 1
      items:
      - 보장 안 함
      tone: warn
      note: 해시 인덱스가 위치를 정합니다.
    - row: 0
      col: 2
      items:
      - 평균 O(1)
      tone: ok
      note: 가장 빠르고 가장 많이 씁니다.
    - row: 1
      col: 0
      items:
      - 해시 테이블 + 연결 리스트
      tone: info
      note: '각 원소가 이전·다음 원소를 가리키는 링크를 추가로 가져 입력 순서를 기록합니다.'
    - row: 1
      col: 1
      items:
      - 입력 순서
      tone: ok
      note: 처음 넣은 순서대로 순회합니다.
    - row: 1
      col: 2
      items:
      - 평균 O(1)
      tone: ok
      note: 링크 관리 비용만큼 HashSet보다 조금 느리고 메모리를 더 씁니다.
    - row: 2
      col: 0
      items:
      - '레드-블랙 트리 (균형 이진 탐색 트리)'
      tone: info
      note: '값을 비교해 왼쪽(작음)·오른쪽(큼)으로 내려가며 저장합니다. 원소는 Comparable이거나 Comparator를 넘겨야 합니다.'
    - row: 2
      col: 1
      items:
      - 정렬 순서
      tone: ok
      note: 중위 순회(왼쪽→부모→오른쪽)로 오름차순이 나옵니다.
    - row: 2
      col: 2
      items:
      - O(log n)
      tone: warn
      note: 해시보다는 느리지만 범위 조회, 최솟값·최댓값을 바로 얻을 수 있습니다.
  api:
    type: choice
    title: Set 주요 메서드와 집합 연산
    options:
    - label: 기본 메서드
      tone: info
      code: |-
        Set<String> tags = new HashSet<>();
        tags.add("java");        // true
        tags.add("java");        // false (이미 있음)
        tags.contains("java");   // true
        tags.remove("java");     // true
        tags.size();
      note: 'add가 boolean을 돌려주므로 "처음 본 값인가?"를 한 번에 확인할 수 있습니다. 인덱스로 접근하는 get은 없습니다.'
    - label: 합집합
      tone: ok
      code: |-
        Set<Integer> union = new HashSet<>(a);
        union.addAll(b);
      note: '원본을 바꾸지 않으려고 복사본을 만든 뒤 addAll을 호출합니다.'
    - label: 교집합
      tone: ok
      code: |-
        Set<Integer> inter = new HashSet<>(a);
        inter.retainAll(b);
      note: 'b에 있는 것만 남깁니다.'
    - label: 차집합
      tone: ok
      code: |-
        Set<Integer> diff = new HashSet<>(a);
        diff.removeAll(b);
      note: 'a에만 있는 것을 남깁니다.'
  resize:
    type: sequence
    title: 자바 HashSet이 크기를 늘리는 과정
    actors:
    - 코드
    - HashSet
    - 버킷 배열
    variants:
    - label: '기본 용량 16, 적재율 0.75'
      steps:
      - from: 0
        to: 1
        label: 'new HashSet<>()'
        note: '버킷 배열 크기 16, 기준 적재율 0.75로 시작합니다. 16 × 0.75 = 12개까지는 그대로 씁니다.'
      - from: 0
        to: 1
        label: '13번째 add'
        note: '원소 수가 12를 넘으면 충돌이 늘기 시작하는 지점으로 보고 확장합니다.'
        tone: warn
      - from: 1
        to: 2
        label: '배열 크기 32로 확장'
        note: '두 배 크기 배열을 새로 만듭니다.'
      - from: 1
        to: 2
        label: 모든 원소 재해싱
        note: '배열 크기가 바뀌면 hashCode % 크기 결과도 바뀌므로 모든 원소의 해시 인덱스를 다시 계산해 옮깁니다. O(n)이지만 드물게 일어나 평균은 O(1)입니다.'
        tone: warn
      - from: 2
        to: 1
        label: 충돌이 다시 낮아짐
        note: 버킷 하나당 원소 수가 다시 작아져 검색이 빨라집니다.
        tone: ok
pitfalls:
- title: HashSet 순서에 의존
  symptom: 출력 순서가 로컬과 운영, 또는 데이터 양에 따라 달라집니다.
  cause: HashSet은 순서를 보장하지 않고 재해싱 때 바뀔 수 있습니다.
  fix: '입력 순서가 필요하면 LinkedHashSet, 정렬이 필요하면 TreeSet을 씁니다.'
- title: TreeSet에 비교 불가능한 객체
  symptom: 'add할 때 ClassCastException이 납니다.'
  cause: 'TreeSet은 정렬을 위해 compareTo를 호출하는데 원소가 Comparable이 아닙니다.'
  fix: '원소 클래스가 Comparable을 구현하거나 생성자에 Comparator를 넘깁니다.'
quiz:
- q: '방문한 페이지를 중복 없이, 방문한 순서대로 보여 주려면?'
  options:
  - HashSet
  - LinkedHashSet
  - TreeSet
  answer: 1
  why: 중복 제거와 입력 순서 유지를 함께 제공합니다.
- q: 'TreeSet의 contains 시간 복잡도는?'
  options:
  - O(1)
  - O(log n)
  - O(n)
  answer: 1
  why: '균형 이진 탐색 트리라 높이가 log n 수준으로 유지됩니다.'
checks:
- 'Set = 중복 없음, 인덱스 없음'
- 'HashSet: 순서 없음, 평균 O(1), 실무 기본'
- 'LinkedHashSet: 입력 순서, TreeSet: 정렬 순서 O(log n)'
- '이진 탐색 트리는 균형이 깨지면 O(n) → 레드-블랙 트리'
- 'HashSet은 75% 차면 2배 확장 + 재해싱'
---

> **짧은 답변 가이드**  
> 세 구현 모두 중복을 허용하지 않지만 순서 정책이 다릅니다. `HashSet`은 해시 인덱스로 위치를 정해 **순서가 없고** 평균 O(1)로 가장 빠릅니다. `LinkedHashSet`은 해시 구조에 연결 리스트를 더해 **넣은 순서**를 기억하고, `TreeSet`은 균형 이진 탐색 트리로 **정렬 순서**를 유지하는 대신 O(log n)입니다. 특별한 순서 요구가 없으면 `HashSet`이 기본입니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 8장(컬렉션 프레임워크 - Set)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 자바의 Set 인터페이스

[직접 만든 해시 집합](/articles/java-hashset-impl)의 핵심 기능(add, remove, contains)은 자바 `Set` 인터페이스와 같습니다. 자바 `Set`은 여기에 집합 연산에 쓰기 좋은 메서드를 더해 제공합니다.

::lab(w:api)

## 세 가지 구현체

같은 `Set`이라도 순서와 성능이 다릅니다. 표의 칸을 눌러 차이를 확인해 보세요.

::lab(w:impls)

### 트리 구조와 TreeSet

`TreeSet`이 정렬을 유지하는 비결은 **이진 탐색 트리**입니다. 각 노드는 최대 두 자식을 갖고, 왼쪽에는 더 작은 값, 오른쪽에는 더 큰 값이 옵니다. 그래서 찾을 때 매번 한쪽 절반을 버리며 내려갈 수 있습니다. 같은 값을 다른 순서로 넣었을 때 트리 모양이 어떻게 달라지는지 따라가 보세요.

::lab(case)

입력 순서에 따라 트리가 한쪽으로 기울면 성능이 O(n)까지 떨어지므로, 자바의 `TreeSet`은 삽입·삭제 때 노드를 회전시켜 균형을 맞추는 **레드-블랙 트리**를 씁니다. 트리를 왼쪽 → 부모 → 오른쪽 순서로 방문하면(중위 순회) 오름차순 결과가 나옵니다.

## 자바 HashSet의 최적화

직접 만든 해시 집합은 배열 크기가 고정이라 데이터가 늘면 버킷이 길어집니다. 자바의 `HashSet`은 데이터가 배열 크기의 75%를 넘으면 배열을 두 배로 늘리고 모든 원소를 다시 배치합니다. 과정을 따라가 보세요.

::lab(w:resize)

대량의 데이터를 넣을 것을 미리 안다면 `new HashSet<>(expectedSize / 0.75f + 1)`처럼 처음부터 넉넉하게 만들어 재해싱 횟수를 줄일 수 있습니다. 또한 `HashSet` 내부는 실제로 `HashMap`의 키만 사용하는 구조인데, 이 관계는 [Map과 스택·큐](/articles/java-map)에서 다룹니다.

## 출력 예측

구현에 따라 같은 데이터가 어떻게 출력되는지 예측해 보세요.

::lab(review)

## 꼬리질문과 해설

### 실무에서는 무엇을 고를까?

대부분 `HashSet`을 씁니다. 화면에 보여 줄 때처럼 입력 순서가 의미 있으면 `LinkedHashSet`, 정렬된 결과나 "가장 가까운 값", "구간 안의 값" 같은 질의가 필요하면 `TreeSet`을 씁니다.

### HashSet과 TreeSet의 중복 판단 기준은 같을까?

다릅니다. `HashSet`은 `hashCode`와 `equals`로, `TreeSet`은 `compareTo`(또는 `Comparator`)가 0을 돌려주는지로 판단합니다. 두 기준이 어긋나면 같은 데이터를 넣어도 구현에 따라 결과가 달라지니, `compareTo`가 0일 때 `equals`도 true가 되도록 맞추는 것이 좋습니다.
