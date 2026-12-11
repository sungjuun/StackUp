---
slug: "java-hash-index"
title: "값으로 찾는 검색을 O(n)에서 O(1)로 줄이는 방법은?"
category: "Java"
summary: "리스트에서 값을 찾으려면 처음부터 비교해야 합니다. 값을 배열 인덱스로 바로 쓰면 O(1)이 되지만 공간 낭비가 크고, 나머지 연산으로 인덱스를 줄이면 충돌이 생깁니다. 해시 인덱스를 계산하고 같은 칸에 들어온 값을 버킷 안에 함께 보관하는 기본 해시 알고리즘을 단계별로 확인합니다."
minutes: 11
date: "2026-12-11"
published: true
tags: ["컬렉션", "해시", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 2편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-2"], ["Java SE 21 API - HashSet", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html"], ["Introduction to Algorithms, Ch.11 Hash Tables (Cormen et al.)", "https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/"]]
section: ["java-mid2", "컬렉션 프레임워크 - 해시(Hash)", 10]
exercise:
  title: '좌석 번호 3, 14, 27, 99 를 저장하고 27 찾기'
  input: '네 가지 저장 방식 비교'
  labels:
  - 배열 크기
  - 27 저장 위치
  - 27 찾는 비용
  scenarios:
  - option: 순서대로 저장
    stages:
    - action: '[3, 14, 27, 99]'
      why: 들어온 순서대로 넣습니다. 공간 낭비는 없습니다.
      values:
      - '4'
      - '인덱스 2'
      - '-'
    - action: 'contains(27)'
      why: '어디 있는지 모르니 앞에서부터 3, 14, 27 순으로 비교합니다. 최악의 경우 전부 봐야 합니다.'
      values:
      - '4'
      - '인덱스 2'
      - 'O(n), 3번 비교'
  - option: 값을 인덱스로 사용
    stages:
    - action: 'arr[3]=3, arr[14]=14 ...'
      why: '값 자체를 인덱스로 씁니다. 99를 넣으려면 배열 크기가 100이어야 합니다.'
      values:
      - '100'
      - '인덱스 27'
      - '-'
    - action: 'contains(27)'
      why: 'arr[27]만 보면 됩니다. 검색은 O(1)이지만 96칸이 비어 있고, 값이 21억이면 배열을 만들 수도 없습니다.'
      values:
      - '100'
      - '인덱스 27'
      - 'O(1), 공간 낭비 큼'
  - option: '나머지 연산 (크기 10)'
    stages:
    - action: 'hashIndex = value % 10'
      why: '3→3, 14→4, 27→7, 99→9. 값의 범위와 상관없이 0~9 안의 인덱스가 나옵니다.'
      values:
      - '10'
      - '인덱스 7'
      - '-'
    - action: 'contains(27)'
      why: '27 % 10 = 7을 계산해 7번 칸만 확인합니다. 작은 배열로 O(1) 검색을 얻었습니다.'
      values:
      - '10'
      - '인덱스 7'
      - O(1)
    - action: 'add(37)'
      why: '37 % 10 = 7로 27과 같은 칸입니다. 이것이 해시 충돌입니다. 칸 하나에 값 하나만 두면 27을 덮어씁니다.'
      values:
      - '10'
      - '7번 칸 충돌'
      - '충돌 처리 필요'
  - option: '나머지 연산 + 버킷'
    stages:
    - action: '각 칸에 리스트(버킷)'
      why: '배열의 각 칸에 작은 리스트를 두고 같은 해시 인덱스의 값은 그 안에 함께 넣습니다.'
      values:
      - '10 (버킷)'
      - '7번 버킷 [27]'
      - '-'
    - action: 'add(37)'
      why: '7번 버킷에 함께 넣습니다. 이제 버킷 [27, 37]입니다.'
      values:
      - '10 (버킷)'
      - '7번 버킷 [27, 37]'
      - '-'
    - action: 'contains(37)'
      why: '7번 버킷으로 바로 간 뒤 그 안에서만 비교합니다. 버킷이 짧게 유지되면 평균 O(1)입니다.'
      values:
      - '10 (버킷)'
      - '7번 버킷 [27, 37]'
      - '평균 O(1), 2번 비교'
review:
  title: 해시 인덱스 계산
  requestLabel: 입력
  resultLabel: 결과
  examples:
  - condition: 배열 크기 8
    input: '값 5, 13, 21 을 % 8로 저장'
    output: '셋 다 5번 버킷'
    explanation: '5, 13, 21은 8로 나눈 나머지가 모두 5입니다. 값의 분포와 배열 크기에 따라 충돌이 몰릴 수 있습니다.'
  - condition: 음수 값
    input: '-7 % 10'
    output: '-7 (인덱스로 쓸 수 없음)'
    explanation: '자바의 % 결과는 왼쪽 피연산자의 부호를 따릅니다. 실제 구현은 Math.abs나 비트 연산으로 음수를 처리합니다.'
  - condition: 최악의 경우
    input: '모든 값이 10의 배수, 크기 10'
    output: '모두 0번 버킷, 검색 O(n)'
    explanation: '모든 값이 한 버킷에 몰리면 결국 리스트 검색과 같습니다. 해시 함수가 값을 고르게 퍼뜨려야 합니다.'
widgets:
  bucket:
    type: choice
    title: 버킷 방식 해시 집합 코드
    options:
    - label: 구조
      tone: info
      code: |-
        public class IntHashSet {
            static final int CAPACITY = 10;
            private final LinkedList<Integer>[] buckets = new LinkedList[CAPACITY];
            private int size;

            public IntHashSet() {
                for (int i = 0; i < CAPACITY; i++) buckets[i] = new LinkedList<>();
            }
            private int hashIndex(int value) { return Math.abs(value % CAPACITY); }
        }
      note: 배열의 각 칸이 버킷(LinkedList)입니다. 해시 인덱스로 버킷을 고릅니다.
    - label: 추가
      tone: ok
      code: |-
        public boolean add(int value) {
            LinkedList<Integer> bucket = buckets[hashIndex(value)];
            if (bucket.contains(value)) return false;   // 중복 거부
            bucket.add(value);
            size++;
            return true;
        }
      note: 버킷 하나 안에서만 중복을 확인하므로 전체를 뒤지지 않습니다. 집합이라 이미 있으면 넣지 않습니다.
    - label: 검색
      tone: ok
      code: |-
        public boolean contains(int value) {
            return buckets[hashIndex(value)].contains(value);
        }
      note: 해시 인덱스 계산 O(1) + 짧은 버킷 안 비교입니다.
    - label: 삭제
      tone: ok
      code: |-
        public boolean remove(int value) {
            boolean removed = buckets[hashIndex(value)].remove(Integer.valueOf(value));
            if (removed) size--;
            return removed;
        }
      note: 'remove(int)는 인덱스 삭제라 Integer로 감싸 값으로 지웁니다.'
  load:
    type: matrix
    title: 배열 크기와 충돌의 관계 (값 n개 저장)
    rows:
    - 배열 크기 1
    - 배열 크기 n/2
    - 배열 크기 n의 약 1.3배
    - 배열 크기 100n
    cols:
    - 충돌
    - 검색 비용
    - 메모리
    cells:
    - row: 0
      col: 0
      items:
      - 전부
      tone: bad
      note: 모든 값이 한 버킷에 들어갑니다.
    - row: 0
      col: 1
      items:
      - O(n)
      tone: bad
      note: 리스트 검색과 같습니다.
    - row: 0
      col: 2
      items:
      - 최소
      tone: ok
      note: 배열이 거의 없습니다.
    - row: 1
      col: 0
      items:
      - 많음
      tone: warn
      note: 버킷마다 평균 두 개씩 들어갑니다.
    - row: 1
      col: 1
      items:
      - 평균 상수지만 느림
      tone: warn
      note: 버킷 안 비교가 늘어납니다.
    - row: 1
      col: 2
      items:
      - 적음
      tone: ok
      note: 배열이 작습니다.
    - row: 2
      col: 0
      items:
      - 가끔
      tone: ok
      note: '데이터가 배열의 75% 정도만 차도록 유지하면 충돌이 적당히 낮습니다. 자바 HashSet이 이 기준으로 크기를 늘립니다.'
    - row: 2
      col: 1
      items:
      - 평균 O(1)
      tone: ok
      note: 대부분의 버킷에 0~1개만 있습니다.
    - row: 2
      col: 2
      items:
      - 적당
      tone: ok
      note: 속도와 메모리의 균형점입니다.
    - row: 3
      col: 0
      items:
      - 거의 없음
      tone: ok
      note: 빈 칸이 대부분입니다.
    - row: 3
      col: 1
      items:
      - O(1)
      tone: ok
      note: 빠르지만 얻는 이득이 크지 않습니다.
    - row: 3
      col: 2
      items:
      - 낭비 큼
      tone: bad
      note: 메모리를 너무 많이 씁니다.
pitfalls:
- title: 음수 해시 인덱스
  symptom: 'ArrayIndexOutOfBoundsException: -3 같은 예외가 납니다.'
  cause: 음수에 % 연산을 하면 음수가 나옵니다.
  fix: 'Math.abs(value % capacity)나 (hash & 0x7fffffff) % capacity처럼 양수로 바꿉니다.'
quiz:
- q: '값 46을 크기 10인 해시 배열에 넣을 때 해시 인덱스는?'
  options:
  - '4'
  - '6'
  - '46'
  answer: 1
  why: '46 % 10 = 6입니다.'
- q: 해시 검색이 최악의 경우 O(n)이 되는 때는?
  options:
  - 배열 크기가 너무 클 때
  - 모든 값이 같은 버킷에 몰릴 때
  - 값이 정렬되어 있을 때
  answer: 1
  why: 한 버킷 안의 검색은 순차 비교이므로 버킷 하나에 n개가 몰리면 O(n)입니다.
checks:
- '리스트의 값 검색은 O(n)'
- '값을 인덱스로 쓰면 O(1)이지만 공간 낭비'
- '해시 인덱스 = 해시 % 배열 크기'
- '같은 인덱스 = 해시 충돌 → 버킷에 함께 저장 후 비교'
- '충돌이 적으면 평균 O(1), 몰리면 O(n)'
---

> **짧은 답변 가이드**  
> 값을 그대로 배열 인덱스로 쓰면 검색이 O(1)이지만 값의 범위만큼 배열이 필요합니다. 그래서 `값 % 배열 크기`로 인덱스(**해시 인덱스**)를 작게 줄이고, 서로 다른 값이 같은 인덱스로 오는 **해시 충돌**은 그 칸에 작은 리스트(버킷)를 두어 함께 보관합니다. 검색할 때는 해시 인덱스로 버킷을 바로 찾고 그 안에서만 비교하므로 충돌이 적으면 평균 O(1)입니다.

이 장은 『김영한의 실전 자바 - 중급 2편』 6장(컬렉션 프레임워크 - 해시)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 리스트로 만든 집합의 한계

집합(Set)은 중복 없이 값을 모으고, 어떤 값이 들어 있는지 빠르게 확인하는 자료 구조입니다. 리스트로 집합을 만들면 값을 넣을 때마다 중복 확인을 위해 전체를 훑어야 하므로 추가가 O(n), n개를 넣으면 O(n²)이 됩니다. 데이터가 수만 개만 되어도 체감할 만큼 느려집니다.

## 해시 알고리즘의 아이디어

저장 방식을 네 가지로 바꿔 가며 같은 값을 찾아보세요. 마지막 방식이 해시 집합의 기본 구조입니다.

::lab(case)

핵심 흐름은 다음과 같습니다.

1. 값에서 해시 인덱스를 계산합니다. `hashIndex = value % CAPACITY`
2. 해시 인덱스의 버킷을 찾습니다. 여기까지 O(1)입니다.
3. 버킷 안에서 실제 값을 비교합니다. 충돌이 적으면 비교 횟수가 거의 없습니다.

## 직접 구현해 보기

배열의 각 칸에 `LinkedList`를 두는 정수 전용 해시 집합입니다. 메서드별 코드를 눌러 보세요.

::lab(w:bucket)

## 배열 크기와 충돌

충돌은 피할 수 없지만 확률은 조절할 수 있습니다. 배열이 작으면 메모리는 아끼지만 충돌이 늘고, 크면 반대입니다. 표의 칸을 눌러 균형점을 확인해 보세요.

::lab(w:load)

데이터가 늘어날 때 배열을 키우고 모든 값을 새 위치로 옮기는 재해싱, 충돌을 버킷 대신 빈 칸을 찾아 해결하는 개방 주소법은 [해시 테이블의 충돌 처리](/articles/hash-table-collision)에서 더 자세히 다룹니다.

## 계산 연습

나머지 연산으로 해시 인덱스를 구할 때 자주 만나는 상황을 확인해 보세요.

::lab(review)

## 꼬리질문과 해설

### 숫자가 아닌 문자열이나 객체는 어떻게 인덱스로 바꿀까?

나머지 연산을 하려면 먼저 객체를 정수로 바꿔야 합니다. 이 정수가 **해시 코드**이고, 자바는 모든 객체에 `hashCode()`를 두어 이를 제공합니다. 다음 장 [HashSet 직접 구현](/articles/java-hashset-impl)에서 이어서 다룹니다.

### 해시 집합에는 왜 순서가 없을까?

값이 들어온 순서가 아니라 해시 인덱스가 저장 위치를 정하기 때문입니다. 넣은 순서를 유지하려면 `LinkedHashSet`처럼 순서를 따로 기록하는 구조가 필요합니다.
