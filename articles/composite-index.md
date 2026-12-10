---
slug: composite-index
title: 복합 인덱스를 만들었는데 쿼리는 왜 여전히 느릴까?
category: 데이터베이스
summary: 인덱스의 열 순서와 WHERE 조건을 바꾸면서 실제로 살펴봐야 하는 후보 범위를 비교합니다.
minutes: 14
section: ["database", "인덱스 탐색", 1]
exercise:
  title: 단일 열 B-tree 탐색 실습
  input: 검색할 금액 범위
  labels:
    - 읽는 페이지
    - 다음 동작
  scenarios:
    - option: 금액이 30인 주문
      stages:
        - action: 루트에서 자식 선택
          why: 경계값 30을 오른쪽 잎에서 찾습니다.
          values:
            - 루트 · 경계값 30
            - 오른쪽 잎으로 이동
        - action: 정렬된 잎에서 범위 종료
          why: 첫 30부터 읽다가 40이 나오면 더 이상 조건에 맞는 키가 없습니다.
          values:
            - '오른쪽 잎 · 30, 30, 40'
            - 30 두 건 반환
    - option: 금액 10부터 30까지
      stages:
        - action: 루트에서 낮은 키 찾기
          why: 시작 키 10은 왼쪽 잎에 있습니다.
          values:
            - 루트 · 경계값 30
            - 왼쪽 잎으로 이동
        - action: 다음 잎으로 이동
          why: 현재 잎의 마지막 키 20 뒤의 키도 범위에 들어갈 수 있습니다.
          values:
            - '왼쪽 잎 · 10, 20'
            - 오른쪽 잎으로 이동
        - action: 30까지 연속해서 읽기
          why: 다음 잎에서 30을 읽고 40에서 멈춥니다.
          values:
            - '오른쪽 잎 · 30, 30, 40'
            - '10, 20, 30, 30 반환'
date: "2026-12-07"
published: true
tags: [MySQL, SQL, B-tree, EXPLAIN, 복합 인덱스]
cover: index
sources:
  - - MySQL 8.4 · B-tree와 해시 인덱스
    - 'https://dev.mysql.com/doc/refman/8.4/en/index-btree-hash.html'
  - - MySQL 8.4 · 다중 열 인덱스
    - 'https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html'
  - - MySQL 8.4 · 범위 최적화와 Skip Scan
    - 'https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html'
  - - MySQL 8.4 · EXPLAIN과 EXPLAIN ANALYZE
    - 'https://dev.mysql.com/doc/refman/8.4/en/explain.html'
  - - MySQL InnoDB 클러스터·보조 인덱스
    - 'https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html'
review:
  title: 보조 인덱스로 어느 열까지 읽을 수 있을까?
  requestLabel: InnoDB 쿼리와 키 구성
  resultLabel: 접근 경로
  examples:
    - condition: 기본 키 조회
      input: SELECT note FROM orders WHERE id=51
      output: 클러스터 인덱스 탐색 → 원본 행
      explanation: 기본 키의 잎에서 note까지 얻습니다.
    - condition: 보조 인덱스로 필요한 열 충족
      input: |-
        KEY by_amount(amount), PRIMARY KEY(id) 
        SELECT id, amount FROM orders WHERE amount=30
      output: 보조 인덱스 잎에서 id와 amount 읽기
      explanation: 논리적으로 필요한 열이 보조 키와 그 엔트리의 기본 키에 들어 있습니다.
    - condition: 보조 인덱스에 없는 열
      input: |-
        같은 인덱스 
        SELECT note FROM orders WHERE amount=30
      output: 보조 인덱스에서 id → 클러스터 인덱스의 note
      explanation: note는 보조 인덱스의 엔트리에 없어서 후보마다 행을 찾아갑니다.
widgets:
  btree:
    type: sequence
    title: B+Tree 탐색 경로
    actors:
    - 쿼리
    - 루트
    - 내부 노드
    - 잎 페이지
    variants:
    - label: amount = 30
      steps:
      - from: 0
        to: 1
        label: 30 찾기
        note: 루트의 경계값과 비교합니다.
      - from: 1
        to: 2
        label: 경계 25 ≤ 30 < 50
        note: 해당 자식으로 내려갑니다.
      - from: 2
        to: 3
        label: 잎 [25, 30, 30, 40]
        tone: ok
        note: 시작 키를 찾았습니다.
      - from: 3
        to: 0
        label: 30, 30 반환
        tone: ok
        note: 40을 만나면 멈춥니다.
    - label: 30 ≤ amount ≤ 60
      steps:
      - from: 0
        to: 3
        label: 30에서 시작
        note: 시작 위치까지는 같은 경로입니다.
      - from: 3
        to: 3
        label: 다음 잎으로 이동
        tone: ok
        note: 잎끼리 연결돼 있어 위로 다시 올라가지 않습니다.
      - from: 3
        to: 0
        label: 60 초과에서 종료
        tone: ok
        note: 범위만큼만 읽습니다.
  cluster:
    type: sequence
    title: 보조 인덱스 조회와 원본 접근
    actors:
    - 쿼리
    - 보조 인덱스 (shop
    - amount)
    - 클러스터 인덱스 (PK)
    variants:
    - label: 커버링
      steps:
      - from: 0
        to: 1
        label: SELECT shop, amount
        note: 필요한 컬럼이 인덱스에 모두 있습니다.
      - from: 1
        to: 0
        label: 잎의 키로 바로 반환
        tone: ok
        note: 원본 행에 갈 필요가 없습니다.
    - label: 다른 컬럼 필요
      steps:
      - from: 0
        to: 1
        label: SELECT shop, amount, memo
        note: memo는 보조 인덱스에 없습니다.
      - from: 1
        to: 2
        label: PK로 원본 탐색 × 후보 수
        tone: warn
        note: 후보마다 클러스터 인덱스를 다시 탐색합니다.
      - from: 2
        to: 0
        label: memo 포함 반환
        tone: warn
        note: 후보가 많으면 이 단계가 비용의 대부분입니다.
  leading:
    type: choice
    title: 컬럼 순서와 읽는 범위
    options:
    - label: (shop, amount)
      tone: ok
      code: (1,10)(1,20)(1,30)(1,40)(2,10)(2,20)[(2,30)(2,40)](3,10)…
      facts:
      - - 읽는 키
        - 2개
      - - 거르는 키
        - 0개
      note: 등호 컬럼이 앞이라 구간이 딱 맞습니다.
    - label: (amount, shop)
      tone: warn
      code: (10,1)(10,2)(10,3)(20,1)(20,2)(20,3)[(30,1)(30,2)(30,3)(40,1)(40,2)(40,3)]
      facts:
      - - 읽는 키
        - 6개
      - - 거르는 키
        - 4개
      note: 범위 컬럼이 앞이라 매장 조건은 거르기에만 쓰입니다.
    - label: WHERE amount >= 30만
      tone: bad
      code: INDEX (shop, amount) 에서 선두 shop 조건 없음
      facts:
      - - 접근
        - 인덱스 전체 스캔 또는 Skip Scan
      note: 선두 컬럼 조건이 없으면 시작 위치를 정할 수 없습니다.
  explain:
    type: choice
    title: EXPLAIN Extra 읽기
    options:
    - label: Using index
      badge: 커버링
      tone: ok
      note: 필요한 컬럼을 인덱스에서 모두 얻었습니다.
    - label: Using index condition
      badge: ICP
      tone: info
      note: 인덱스 단계에서 조건을 먼저 걸렀지만 원본 행 접근은 남을 수 있습니다.
    - label: Using where
      badge: 사후 필터
      tone: warn
      note: 읽은 행을 서버 단계에서 다시 거릅니다. rows와 filtered를 함께 봅니다.
    - label: Using filesort
      badge: 별도 정렬
      tone: bad
      note: ORDER BY를 인덱스 순서로 처리하지 못했습니다.
    - label: type=ALL
      badge: 전체 스캔
      tone: bad
      note: 인덱스를 쓰지 않고 테이블 전체를 읽습니다.
  traps:
    type: choice
    title: 인덱스를 못 쓰는 조건
    options:
    - label: 함수로 감쌈
      tone: bad
      code: 'WHERE DATE(created_at) = ''2026-12-10''

        → WHERE created_at >= ''2026-12-10'' AND created_at < ''2026-12-11'''
      note: 컬럼을 그대로 두고 상수 쪽을 범위로 바꿉니다.
    - label: 암묵적 형변환
      tone: bad
      code: 'phone VARCHAR, WHERE phone = 01012345678

        → WHERE phone = ''01012345678'''
      note: 타입을 맞춰 비교합니다.
    - label: 앞 와일드카드
      tone: bad
      code: WHERE name LIKE '%kim'
      note: 시작 위치를 정할 수 없습니다. 전문 검색 인덱스를 고려합니다.
    - label: OR 조건
      tone: warn
      code: WHERE shop = 2 OR amount > 100
      note: 각 컬럼에 인덱스가 없으면 전체 스캔이 됩니다. UNION이나 index merge를 확인합니다.
    - label: 결과 비율이 큼
      tone: info
      code: WHERE status = 'DONE'  -- 전체의 90%
      note: 원본 접근이 너무 많아 옵티마이저가 전체 스캔을 고릅니다.
pitfalls:
- title: 인덱스를 탔는데도 느림
  symptom: EXPLAIN의 key에 인덱스가 보이지만 응답이 느립니다.
  cause: 범위가 넓어 많은 키를 읽거나, 후보마다 원본 행을 다시 찾습니다.
  fix: rows·filtered와 EXPLAIN ANALYZE의 실제 행 수를 보고, 컬럼 순서나 커버링 여부를 조정합니다.
- title: 날짜 조건이 인덱스를 쓰지 않음
  symptom: created_at 인덱스가 있는데 type=ALL입니다.
  cause: DATE(created_at)처럼 컬럼을 함수로 감쌌습니다.
  fix: 컬럼은 그대로 두고 반열린 범위 조건으로 바꿉니다.
- title: 인덱스를 늘렸더니 쓰기가 느려짐
  symptom: INSERT·UPDATE 지연이 커졌습니다.
  cause: 인덱스마다 쓰기와 저장 공간 비용이 추가됩니다.
  fix: 자주 쓰는 쿼리 묶음 기준으로 겹치는 인덱스를 정리합니다.
quiz:
- q: INDEX (a, b, c)로 효율적으로 탐색할 수 없는 조건은?
  options:
  - a = 1
  - a = 1 AND b = 2
  - b = 2 AND c = 3
  - a = 1 AND b > 2
  answer: 2
  why: 선두 컬럼 a의 조건이 없으면 시작 위치를 정할 수 없습니다.
- q: EXPLAIN Extra의 Using index가 뜻하는 것은?
  options:
  - 인덱스를 사용했다
  - 인덱스 조건을 먼저 평가했다
  - 인덱스로 정렬했다
  - 인덱스만으로 결과를 만들었다(커버링)
  answer: 3
  why: 원본 행 접근 없이 인덱스에서 필요한 컬럼을 모두 얻었다는 뜻입니다.
- q: InnoDB 보조 인덱스의 잎 페이지에 들어 있는 것은?
  options:
  - 행 전체
  - 행의 물리 주소만
  - 인덱스 키만
  - 인덱스 키와 기본 키
  answer: 3
  why: 기본 키로 클러스터 인덱스를 다시 찾아 원본 행에 접근합니다.
checks:
- 'B+Tree: 루트→내부→잎으로 시작 위치를 찾고, 연결된 잎을 순서대로 읽음'
- '클러스터형: InnoDB PK 잎에 행 전체, 보조 인덱스 잎에는 키 + PK'
- '선두 컬럼 원칙: 등호 컬럼을 앞, 범위 컬럼을 뒤, 선두 조건 없으면 탐색 불가'
- '커버링 인덱스: 필요한 컬럼이 인덱스에 모두 있어 원본 접근 생략(Using index)'
- 'EXPLAIN: key, type, rows, Extra 확인, ANALYZE로 실제 행 수 비교'
- '무시되는 함정: 함수·형변환·앞 와일드카드·낮은 선택도'
---

> **짧은 답변 가이드**  
> 인덱스 이름이 실행 계획에 보여도 읽는 구간이 넓으면 느릴 수 있습니다. 맨 왼쪽 열부터 어떤 값으로 범위를 좁힐 수 있는지 보고, 남은 조건으로 거르는 양과 원본 행을 읽는 비용을 확인합니다.

## B-Tree — 인덱스의 기본 구조

대부분의 관계형 데이터베이스 인덱스는 B+Tree입니다. 루트와 내부 노드에는 경계값만 있고, 실제 키는 정렬된 잎(leaf) 페이지에 모여 서로 연결돼 있습니다. 검색은 루트에서 경계값을 비교하며 내려가 시작 키가 있는 잎을 찾고, 거기서부터 잎을 순서대로 읽습니다. 트리 높이가 보통 3~4라서 수천만 행에서도 몇 번의 페이지 접근으로 시작 위치를 찾습니다.

::lab(w:btree)

금액만 정렬한 보조 인덱스라면 루트의 경계값을 비교해 시작 키가 있을 자식 페이지로 내려갑니다. 잎 페이지의 정렬 순서로 필요한 범위만 이어서 읽을 수 있습니다. 이 모델은 오른쪽 잎의 첫 키를 경계값으로 사용하고, 페이지 크기나 분할 비용은 생략합니다. 조건을 바꿔 읽는 잎 페이지 수를 비교해 보세요.

::lab(case)

다음 SQL은 MySQL 8.4에서 시험 테이블과 데이터를 직접 만든 뒤 계획을 비교하는 예시입니다. 동일한 이름의 임시 테이블이 없는 테스트 연결에서 실행합니다.

~~~sql
CREATE TEMPORARY TABLE index_demo (
    id INT PRIMARY KEY,
    amount INT NOT NULL,
    KEY by_amount (amount)
) ENGINE = InnoDB;
INSERT INTO index_demo VALUES (1,10), (2,20), (3,30), (4,30), (5,40);

EXPLAIN ANALYZE SELECT id, amount
  FROM index_demo WHERE amount BETWEEN 10 AND 30;
EXPLAIN ANALYZE SELECT id, amount
  FROM index_demo IGNORE INDEX (by_amount)
  WHERE amount BETWEEN 10 AND 30;
~~~

두 쿼리의 결과는 네 행입니다. 계획의 반환 행과 그 아래 접근 연산이 읽은 행을 구분하세요. 첫 쿼리에서 옵티마이저가 인덱스를 고르면 방향이 정해진 범위 접근을 볼 수 있습니다. 작은 표에서는 두 계획이 모두 전체 읽기를 택할 수 있습니다. 그 경우 첫 쿼리에 `FORCE INDEX (by_amount)`를 넣어 비교용 계획을 관찰하되, 이 힌트를 실제 서비스의 권장 설정으로 해석하지 마세요.

## 클러스터형 vs 비클러스터형 인덱스

InnoDB의 기본 키는 클러스터형 인덱스입니다. 잎 페이지에 행 데이터 전체가 들어 있어, 테이블이 곧 기본 키 순서로 정렬된 B+Tree입니다. 그 밖의 보조 인덱스(비클러스터형)는 잎에 인덱스 키와 기본 키만 가집니다. 보조 인덱스로 찾은 뒤 다른 컬럼이 필요하면 기본 키로 클러스터 인덱스를 한 번 더 탐색해야 합니다.

::lab(w:cluster)

InnoDB에서 클러스터 인덱스의 잎은 행 데이터를 담습니다. 보조 인덱스 잎에는 보조 키와 기본 키가 포함될 수 있습니다. 쿼리의 필요한 열을 잎에서 충족하면 추가 행 탐색을 줄일 수 있습니다. 아래는 논리 접근의 비교이며 디스크 I/O 횟수는 버퍼에 따라 달라집니다.

::lab(review)

### EXPLAIN의 Using index와 Using index condition은 같은 뜻일까?

Using index는 조회에 필요한 열을 인덱스에서 공급할 수 있음을 나타냅니다. Using index condition은 인덱스 단계에서 조건을 평가하는 최적화로, 행 접근이 남을 수 있습니다.

## 복합 인덱스와 선두 컬럼 원칙

세 매장에 주문이 네 건씩 있고 각 매장의 금액은 10, 20, 30, 40입니다. 2번 매장에서 금액 30 이상인 주문을 찾습니다.

~~~sql
CREATE INDEX by_shop ON orders (shop, amount);
SELECT shop, amount FROM orders WHERE shop = 2 AND amount >= 30;
~~~

복합 인덱스는 첫 컬럼으로 먼저 정렬하고 같은 값 안에서 다음 컬럼으로 정렬합니다. (shop, amount)라면 (2, 30)에서 시작해 매장이 바뀌기 전까지 읽으면 됩니다. (amount, shop)이라면 금액 30 이상 구간에 여러 매장이 섞여 있어 매장을 하나씩 걸러야 합니다. 등호 조건 컬럼을 앞에, 범위 조건 컬럼을 뒤에 두는 것이 기본 원칙이며, 범위 조건 뒤의 컬럼은 탐색 범위를 좁히지 못합니다.

::lab(w:leading)

아래는 선택한 보조 인덱스에서 **하나의 연속 구간**을 읽는 교육용 모델입니다. 등호로 앞 열을 고정하거나 첫 범위 조건을 만나는 지점까지만 경계를 만듭니다. 선두 조건이 없으면 전체 키를 훑습니다. 두 열만 반환하고 키는 중복되지 않습니다. 트리 내부 이동, 경계 확인, 페이지 I/O, 다른 인덱스와 Skip Scan은 계산에서 제외합니다.

::lab(index)

## 커버링 인덱스와 EXPLAIN 읽기

쿼리가 필요로 하는 컬럼이 모두 인덱스에 있으면 원본 행을 읽지 않고 인덱스만으로 결과를 만듭니다. 이를 커버링 인덱스라 하고, MySQL EXPLAIN의 Extra에 `Using index`로 표시됩니다. `Using index condition`은 인덱스 단계에서 조건을 먼저 거르는 최적화(ICP)일 뿐 원본 행 접근이 남을 수 있습니다.

~~~sql
EXPLAIN SELECT shop, amount FROM orders WHERE shop = 2 AND amount >= 30;
EXPLAIN ANALYZE SELECT shop, amount FROM orders WHERE shop = 2 AND amount >= 30;
~~~

EXPLAIN에서는 선택한 key, 접근 방식(type), 예상 rows를 봅니다. EXPLAIN ANALYZE는 쿼리를 **실제로 실행**하므로 테스트 환경에서 쓰고, 예상 행 수와 실제 행 수, 반복 횟수를 비교합니다.

::lab(w:explain)

## 인덱스가 무시되는 함정

인덱스가 있어도 옵티마이저가 쓰지 못하는 조건이 있습니다. 컬럼을 함수나 연산으로 감싸면 정렬 순서를 이용할 수 없습니다. 문자열 컬럼에 숫자를 비교하면 암묵적 형변환으로 컬럼 쪽이 변환됩니다. `LIKE '%키워드'`처럼 앞이 와일드카드면 시작 위치를 정할 수 없습니다. 반대로 조건에 맞는 행이 테이블의 큰 비율이면 옵티마이저가 일부러 전체 스캔을 고르기도 합니다.

::lab(w:traps)

## 꼬리질문과 해설

### 선두 열 조건이 없으면 인덱스는 전혀 쓸 수 없을까?

정렬된 인덱스 전체가 원본보다 작으면 전부 훑는 선택도 가능합니다. MySQL은 조건이 맞으면 선두 값별로 구간을 나눠 찾는 Skip Scan도 고려합니다. 작은 표에서는 테이블 전체를 읽는 편이 더 쌀 수 있습니다.

### 후보가 적은데도 느리다면?

조회 열에 긴 주문 메모를 추가했다고 해 보세요. 보조 인덱스에 없는 값을 얻으려면 기본 키로 원본 행을 더 찾아야 할 수 있습니다. 정렬이나 잠금 대기도 살펴보세요. 인덱스를 늘리면 쓰기와 저장 공간 비용도 생기므로 자주 쓰는 쿼리 묶음으로 판단합니다.
