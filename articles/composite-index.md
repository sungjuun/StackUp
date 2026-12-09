---
slug: composite-index
title: 복합 인덱스를 만들었는데 쿼리는 왜 여전히 느릴까?
category: 데이터베이스
summary: 인덱스의 열 순서와 WHERE 조건을 바꾸면서 실제로 살펴봐야 하는 후보 범위를 비교합니다.
minutes: 10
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
checks:
  - 두 열의 정렬 순서로 연속 탐색이 가능한 범위를 그릴 수 있다.
  - 읽을 후보 수와 최종 반환 수를 구분할 수 있다.
  - 실행 계획에서 예상치와 실제 행 수를 비교할 수 있다.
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
---
> **짧은 답변 가이드**  
> 인덱스 이름이 실행 계획에 보여도 읽는 구간이 넓으면 느릴 수 있습니다. 맨 왼쪽 열부터 어떤 값으로 범위를 좁힐 수 있는지 보고, 남은 조건으로 거르는 양과 원본 행을 읽는 비용을 확인합니다.

## 같은 주문을 두 가지 순서로 정렬하기

세 매장에 주문이 네 건씩 있습니다. 각 매장의 주문 금액은 10, 20, 30, 40입니다. 2번 매장에서 금액이 30 이상인 주문 두 건을 찾습니다.

~~~sql
CREATE INDEX by_shop ON orders (shop, amount);

SELECT shop, amount FROM orders
WHERE shop = 2 AND amount >= 30;
~~~

MySQL 8.4 InnoDB의 B-tree에서 키는 첫 열을 먼저 정렬하고 같은 값 안에서 다음 열을 정렬합니다. 위 순서라면 (2, 30)에서 시작해 매장이 바뀌기 전까지 읽으면 됩니다. 반대로 금액부터 정렬하면 30과 40 각각에 여러 매장이 섞입니다. 금액 범위에 들어온 뒤에도 매장을 확인해야 합니다.

## 직접 후보와 결과 구분하기

아래는 선택한 보조 인덱스에서 **하나의 연속 구간**을 읽는 교육용 모델입니다. 등호로 앞 열을 고정하거나 첫 범위 조건을 만나는 지점까지만 경계를 만듭니다. 선두 조건이 없으면 전체 키를 훑습니다. 두 열만 반환하고 키는 중복되지 않습니다. 트리 내부 이동, 경계 확인, 페이지 I/O, 다른 인덱스와 Skip Scan은 계산에서 제외합니다.

::lab(index)

## 단일 열 인덱스에서 시작 위치를 찾기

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

## 운영 데이터에서 확인할 것

예제에서 (shop, amount)는 후보 두 개만 읽습니다. (amount, shop)은 여섯 개 중 네 개를 걸러 냅니다. 하지만 모든 매장의 고액 주문만 보는 화면이라면 금액을 앞에 두는 편이 유리할 수 있습니다. WHERE에 적은 조건의 문장 순서를 바꿔도 인덱스의 물리적 정렬은 바뀌지 않습니다.

~~~sql
EXPLAIN SELECT shop, amount FROM orders
WHERE shop = 2 AND amount >= 30;

EXPLAIN ANALYZE SELECT shop, amount FROM orders
WHERE shop = 2 AND amount >= 30;
~~~

먼저 선택한 키, 접근 방식과 예상 행 수를 읽으세요. 두 번째 명령은 **실제로 실행**하므로 부하를 감당할 수 있는 테스트 환경에서 사용합니다. 트리의 각 연산에서 예상치와 실제 행 수, 반복 횟수와 시간을 비교합니다. 필터가 많은 행을 버리는지, 반복 호출이 비용을 키우는지 구분하세요.

## 실무에서 확인하기

InnoDB에서 클러스터 인덱스의 잎은 행 데이터를 담습니다. 보조 인덱스 잎에는 보조 키와 기본 키가 포함될 수 있습니다. 쿼리의 필요한 열을 잎에서 충족하면 추가 행 탐색을 줄일 수 있습니다. 아래는 논리 접근의 비교이며 디스크 I/O 횟수는 버퍼에 따라 달라집니다.

::lab(review)

### EXPLAIN의 Using index와 Using index condition은 같은 뜻일까?

Using index는 조회에 필요한 열을 인덱스에서 공급할 수 있음을 나타냅니다. Using index condition은 인덱스 단계에서 조건을 평가하는 최적화로, 행 접근이 남을 수 있습니다.

## 꼬리질문과 해설

### 선두 열 조건이 없으면 인덱스는 전혀 쓸 수 없을까?

정렬된 인덱스 전체가 원본보다 작으면 전부 훑는 선택도 가능합니다. MySQL은 조건이 맞으면 선두 값별로 구간을 나눠 찾는 Skip Scan도 고려합니다. 작은 표에서는 테이블 전체를 읽는 편이 더 쌀 수 있습니다.

### 후보가 적은데도 느리다면?

조회 열에 긴 주문 메모를 추가했다고 해 보세요. 보조 인덱스에 없는 값을 얻으려면 기본 키로 원본 행을 더 찾아야 할 수 있습니다. 정렬이나 잠금 대기도 살펴보세요. 인덱스를 늘리면 쓰기와 저장 공간 비용도 생기므로 자주 쓰는 쿼리 묶음으로 판단합니다.
