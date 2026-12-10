---
slug: "hash-table-collision"
title: "서로 다른 키가 같은 버킷에 오면 무슨 일이 생길까?"
category: "자료구조"
summary: "해시 테이블은 키의 해시에서 버킷을 정하고 버킷 안에서 실제 키를 비교합니다. 충돌은 서로 다른 키가 같은 위치에 대응하는 경우입니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["해시 테이블 충돌","자료구조"]
cover: "index"
sources: [["Java HashMap API","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html"],["Java Object hashCode·equals 계약","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html"]]
section: ["systems","자료구조",20]
exercise:
  title: 해시 테이블 충돌 실습
  input: 비교 조건
  labels:
    - 버킷 상태
    - 두 번째 키의 조회
  scenarios:
    - option: 5와 9
      stages:
        - action: 두 키 삽입
          why: 둘 다 4로 나눈 나머지가 1입니다.
          values:
            - '1번: 5 → 9'
            - 대기
        - action: 9 조회
          why: 버킷 안에서 5를 지나 9와 일치합니다.
          values:
            - 같은 버킷 순회
            - 키 비교 2회
    - option: 5와 6
      stages:
        - action: 두 키 삽입
          why: 버킷 번호가 각각 1과 2입니다.
          values:
            - '1번: 5 · 2번: 6'
            - 대기
        - action: 6 조회
          why: 2번 버킷의 첫 항목과 일치합니다.
          values:
            - 별도 버킷 접근
            - 키 비교 1회
review:
  title: 충돌한 키를 어디에서 계속 찾을까?
  requestLabel: 해시 결과와 충돌 방식
  resultLabel: 조회 경로
  examples:
    - condition: 체이닝
      input: |-
        h(6)=1, h(11)=1 
        둘 다 저장
      output: 1번 버킷의 6 → 11 비교
      explanation: 버킷은 하나지만 항목을 여러 개 보관합니다.
    - condition: 선형 탐사
      input: |-
        h(6)=1, h(11)=1 
        6이 1번을 차지
      output: 1번에서 불일치 확인 → 2번의 11
      explanation: 같은 배열에서 다음 위치를 검사합니다.
widgets:
  hashfn:
    type: sequence
    title: 키에서 버킷까지
    actors:
    - 키
    - 해시 함수
    - 버킷 배열 (8칸)
    variants:
    - label: '"apple"'
      steps:
      - from: 0
        to: 1
        label: hashCode() = 93029210
        note: 문자열 내용으로 계산한 정수입니다.
      - from: 1
        to: 1
        label: h ^ (h >>> 16)
        note: 상위 비트를 섞어 하위 비트 분포를 개선합니다.
      - from: 1
        to: 2
        label: '& (8 - 1) → 버킷 2'
        tone: ok
        note: 배열 크기가 2의 거듭제곱이면 나머지 연산을 AND로 대신합니다.
    - label: 나쁜 해시
      steps:
      - from: 0
        to: 1
        label: hashCode() { return 1; }
        tone: bad
        note: 모든 키가 같은 값을 냅니다.
      - from: 1
        to: 2
        label: 모두 버킷 1
        tone: bad
        note: 테이블이 연결 리스트가 되어 O(n)으로 떨어집니다.
  resolve:
    type: choice
    title: 충돌 해결 방식
    options:
    - label: 체이닝
      tone: ok
      code: 'h(k) = k mod 4,  넣기: 5, 9, 6

        [0] ─

        [1] → 5 → 9

        [2] → 6

        [3] ─'
      facts:
      - - 적재율
        - 1 초과 가능
      - - 삭제
        - 리스트에서 제거
      - - 예
        - Java HashMap
      note: 같은 버킷의 항목을 리스트로 잇습니다.
    - label: 선형 탐사
      tone: warn
      code: 'h(k) = k mod 4,  넣기: 5, 9, 6

        [0] ─

        [1] 5

        [2] 9   ← 1이 차서 다음 칸

        [3] 6   ← 2가 차서 다음 칸'
      facts:
      - - 적재율
        - 1 미만 필수
      - - 문제
        - 연속 군집(primary clustering)
      - - 예
        - Python dict, Java IdentityHashMap
      note: 다음 빈 칸을 찾아 넣습니다.
    - label: 삭제와 tombstone
      tone: bad
      code: '9 삭제 후 칸 [2]를 빈 칸으로 두면

        get(6): [2]가 비어 있음 → "없음"으로 잘못 종료

        → [2]에 DELETED 표식을 남겨 탐사를 계속해야 함'
      note: 표식이 쌓이면 주기적으로 재배치합니다.
  resize:
    type: sequence
    title: 임계값과 재배치
    actors:
    - 삽입
    - 배열 (용량 8)
    - 새 배열 (용량 16)
    variants:
    - label: 0.75 초과
      steps:
      - from: 0
        to: 1
        label: '6번째 삽입: 6/8 = 0.75'
        note: 아직 임계값 이하입니다.
      - from: 0
        to: 1
        label: '7번째 삽입: 0.875'
        tone: warn
        note: 임계값을 넘었습니다.
      - from: 1
        to: 2
        label: 용량 두 배 + 전체 rehash
        tone: warn
        note: 모든 항목의 위치를 다시 계산하는 O(n) 작업입니다.
      - from: 2
        to: 2
        label: hash & 15로 재배치
        tone: ok
        note: Java는 비트 하나로 원래 칸 또는 원래 칸 + 8로 나눕니다.
    - label: 초기 용량 지정
      steps:
      - from: 0
        to: 2
        label: HashMap.newHashMap(10_000)
        tone: ok
        note: Java 19+. 예상 개수로 용량을 잡아 리사이징을 피합니다.
  contract:
    type: choice
    title: 계약 위반 사례
    options:
    - label: 계약 준수
      tone: ok
      code: 'a.equals(b) == true  →  a.hashCode() == b.hashCode()

        a.hashCode() == b.hashCode()  →  equals는 별도로 확인'
      note: 해시는 후보를 좁히고 equals가 최종 판정합니다.
    - label: hashCode 미재정의
      tone: bad
      code: 'set.add(new Point(1, 2));

        set.contains(new Point(1, 2))   → false'
      note: 주소 기반 해시가 달라 다른 버킷을 봅니다.
    - label: 키 변경
      tone: bad
      code: 'Point p = new Point(1, 2);

        map.put(p, "A");

        p.x = 9;                  // 해시에 쓰인 필드 변경

        map.get(p)               → null'
      note: 객체는 옛 버킷에 남아 있습니다. 키는 불변으로 둡니다.
pitfalls:
- title: HashSet에 넣은 객체를 찾지 못함
  symptom: contains가 false를 반환합니다.
  cause: equals만 재정의하고 hashCode를 재정의하지 않았거나, 넣은 뒤 키 필드를 바꿨습니다.
  fix: 같은 필드로 두 메서드를 구현하고 키 객체를 불변으로 만듭니다(record 권장).
- title: 대량 삽입 중 간헐적인 지연
  symptom: 데이터를 채우는 도중 특정 시점마다 처리 시간이 튑니다.
  cause: 적재율 임계값을 넘을 때마다 전체 rehash가 일어납니다.
  fix: 예상 개수로 초기 용량을 지정합니다.
- title: 특정 입력에서 해시 조회가 급격히 느려짐
  symptom: 요청 파라미터가 많은 요청에서 CPU가 치솟습니다.
  cause: 공격자가 같은 해시를 갖는 키를 대량으로 보내 충돌을 유도했습니다(Hash DoS).
  fix: 파라미터 수를 제한하고, 트리화(Java 8)나 무작위 시드 해시를 쓰는 구현을 사용합니다.
quiz:
- q: 두 객체의 hashCode가 같다면?
  options:
  - 반드시 equals도 true
  - 같은 객체
  - 같은 버킷 후보일 뿐 equals는 따로 확인
  - 컴파일 오류
  answer: 2
  why: 해시 충돌이 있으므로 최종 판단은 equals가 합니다.
- q: 개방 주소법에서 삭제한 칸을 빈 칸으로만 두면 생기는 문제는?
  options:
  - 메모리 누수
  - 해시 값이 바뀜
  - 뒤쪽에 탐사로 들어간 키를 찾지 못함
  - 적재율이 증가함
  answer: 2
  why: 탐색이 빈 칸에서 멈추므로 tombstone 표식이 필요합니다.
- q: Java HashMap의 기본 적재율 임계값은?
  options:
  - '0.5'
  - '1.0'
  - '0.75'
  - '2.0'
  answer: 2
  why: 공간과 충돌 비용의 절충으로 0.75를 씁니다.
checks:
- '해시 함수: 키를 정수로 바꿔 버킷 위치 계산, 고르게 분산해야 평균 O(1)'
- '충돌 해결: 체이닝(버킷 리스트) vs 개방 주소법(선형·이차 탐사, 이중 해싱)'
- '삭제: 개방 주소법은 tombstone으로 탐사 경로 유지'
- '적재율·리사이징: 임계값(0.75) 초과 시 두 배 확장 후 rehash, 분할 상환 O(1)'
- 'hashCode·equals 계약: equals가 같으면 hashCode도 같아야 하고, 키는 불변'
---

> **짧은 답변 가이드**  
> 해시 테이블은 키의 해시에서 버킷을 정하고 버킷 안에서 실제 키를 비교합니다. 충돌은 서로 다른 키가 같은 위치에 대응하는 경우입니다.

## 해시 함수 — 키를 인덱스로 바꾸기

해시 테이블은 키를 해시 함수에 넣어 나온 정수를 배열 크기로 나눈 나머지(또는 비트 AND)로 버킷 위치를 정합니다. 위치를 바로 계산하므로 평균 O(1)에 찾을 수 있습니다. 좋은 해시 함수는 같은 키에 항상 같은 값을 내고, 서로 다른 키를 버킷 전체에 고르게 퍼뜨립니다. 키 공간이 버킷 수보다 훨씬 크므로 서로 다른 키가 같은 버킷에 오는 충돌은 피할 수 없습니다.

::lab(w:hashfn)

## 충돌 해결 — 체이닝 vs 개방 주소법

체이닝은 버킷마다 리스트를 두고 같은 버킷에 온 항목을 이어 붙입니다. 구현이 단순하고 적재율이 1을 넘어도 동작합니다(Java HashMap). 개방 주소법은 배열 안의 다른 빈 칸을 찾아 넣습니다. 선형 탐사는 다음 칸, 이차 탐사는 1, 4, 9칸씩, 이중 해싱은 두 번째 해시만큼 건너뜁니다. 포인터가 없어 캐시 효율이 좋지만 적재율이 높아지면 탐사가 급격히 길어지고, 삭제한 자리에는 "삭제됨" 표식(tombstone)을 남겨야 이후 탐색이 끊기지 않습니다.

::lab(w:resolve)

h(k) = k mod 4에서 5를 넣은 뒤 9 또는 6을 넣고 조회할 때 같은 버킷에 오는지 확인해 보세요.

::lab(case)

선형 탐사에서 중간 항목을 삭제한 뒤 뒤쪽 키를 조회하면 무슨 일이 생기는지 확인해 보세요.

::lab(review)

### 적재율이 높아지면 어떤 일이 생길까?

충돌 또는 탐사 길이가 커질 수 있어 범위를 확장하고 키를 다시 배치하는 정책을 둡니다.

## 적재율과 리사이징

적재율은 저장된 항목 수를 버킷 수로 나눈 값입니다. 적재율이 높을수록 충돌이 늘어 조회가 느려지므로, 임계값을 넘으면 배열을 보통 두 배로 키우고 모든 항목의 위치를 다시 계산해 옮깁니다(rehash). Java HashMap의 기본 임계값은 0.75입니다. 리사이징 한 번은 O(n)이지만 드물게 일어나므로 삽입의 분할 상환 비용은 O(1)입니다. 크기를 미리 알면 초기 용량을 지정해 리사이징을 피합니다.

::lab(w:resize)

## hashCode()와 equals() 계약

해시 테이블은 `hashCode()`로 버킷을 찾고 `equals()`로 같은 키인지 확인합니다. 그래서 `equals()`가 같은 두 객체는 반드시 같은 `hashCode()`를 내야 합니다. 반대로 해시가 같다고 같은 키는 아닙니다. 해시가 같은 서로 다른 키가 얼마든지 있으므로 테이블은 항상 `equals()`까지 확인합니다. 키로 쓰는 객체의 해시에 쓰인 필드가 바뀌면 객체가 옛 버킷에 남아 다시 찾을 수 없습니다.

::lab(w:contract)

## 꼬리질문과 해설

### 해시가 같으면 Map이 새 값으로 기존 항목을 덮어쓸까?

키 동등 비교까지 같을 때 기존 매핑을 교체합니다. 해시나 버킷이 같다는 사실만으로 서로 다른 키가 같은 것으로 처리되지는 않습니다.
