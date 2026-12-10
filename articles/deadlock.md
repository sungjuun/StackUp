---
slug: "deadlock"
title: "서로 기다리는 작업을 어떻게 찾을까?"
category: "운영체제"
summary: "각 작업이 자원을 점유한 채 상대가 쥔 자원을 기다려 순환이 생기면 둘 다 진행하지 못할 수 있습니다."
minutes: 15
date: "2026-12-09"
published: true
tags: ["교착 상태","운영체제"]
cover: "topic"
sources: [["OSTEP · 동시성 버그와 교착","https://pages.cs.wisc.edu/~remzi/OSTEP/threads-bugs.pdf"]]
section: ["systems","실행과 대기",30]
exercise:
  title: 교착 상태 실습
  input: 비교 조건
  labels:
    - 작업 A
    - 작업 B
  scenarios:
    - option: 반대 순서
      stages:
        - action: 첫 잠금 획득
          why: 두 작업이 다른 자원을 먼저 가져갑니다.
          values:
            - 문서 보유
            - 폴더 보유
        - action: 두 번째 잠금 요청
          why: 양쪽이 상대의 해제를 기다립니다.
          values:
            - 폴더 대기
            - 문서 대기
    - option: 문서부터 획득
      stages:
        - action: 첫 잠금 획득
          why: B는 자원을 보유하기 전에 문서 잠금을 기다립니다.
          values:
            - 문서 보유
            - 문서 대기
        - action: A가 완료
          why: 폴더가 비어 있어 A가 작업 후 둘 다 해제합니다.
          values:
            - 완료 · 두 잠금 해제
            - 문서 획득 가능
review:
  title: 자원을 지금 빌려줘도 작업을 끝낼 수 있을까?
  requestLabel: 요청과 남은 최대 요구량
  resultLabel: 안전한 완료 순서
  examples:
    - condition: 안전한 배정
      input: |-
        여유 2 
        A 추가 필요 2, 보유 1 
        B 추가 필요 3, 보유 2
      output: A 실행 뒤 여유 3 → B 실행 가능
      explanation: A가 실행을 완료하면 원래 보유한 자원을 반환합니다.
    - condition: 먼저 B에 1개 빌려줌
      input: |-
        배정 뒤 여유 1 
        A 추가 필요 2 
        B 추가 필요 2
      output: 현재 가정에서 안전한 순서를 찾지 못함
      explanation: 둘 모두 추가 2개가 있어야 완료됩니다.
widgets:
  conditions:
    type: choice
    title: 네 가지 조건과 깨는 방법
    options:
    - label: 상호 배제
      tone: info
      facts:
      - - 깨는 방법
        - 읽기 전용 공유, 잠금 없는 구조
      note: 프린터·쓰기 잠금처럼 본질적으로 필요한 경우가 많습니다.
    - label: 점유 대기
      tone: warn
      facts:
      - - 깨는 방법
        - 필요한 자원을 한 번에 모두 요청
      note: 자원 이용률이 떨어지고 기아가 생길 수 있습니다.
    - label: 비선점
      tone: warn
      facts:
      - - 깨는 방법
        - 얻지 못하면 가진 자원 반납(tryLock)
      note: 상태를 되돌릴 수 있는 자원에만 적용됩니다.
    - label: 순환 대기
      tone: ok
      facts:
      - - 깨는 방법
        - 자원에 전역 순서를 정해 순서대로 획득
      note: 실무에서 가장 많이 쓰는 예방법입니다.
  graph:
    type: sequence
    title: 대기 관계
    actors:
    - 작업 T1
    - 문서 잠금
    - 폴더 잠금
    - 작업 T2
    variants:
    - label: 순환 대기
      steps:
      - from: 1
        to: 0
        label: 문서 → T1 할당
        note: T1이 문서를 잡았습니다.
      - from: 2
        to: 3
        label: 폴더 → T2 할당
        note: T2가 폴더를 잡았습니다.
      - from: 0
        to: 2
        label: T1 → 폴더 요청
        tone: warn
        note: T2가 쥐고 있어 기다립니다.
      - from: 3
        to: 1
        label: T2 → 문서 요청
        tone: bad
        note: T1 → 폴더 → T2 → 문서 → T1 사이클. 데드락입니다.
    - label: 공통 순서 (폴더 → 문서)
      steps:
      - from: 2
        to: 0
        label: 폴더 → T1 할당
        note: 둘 다 폴더부터 잡습니다.
      - from: 3
        to: 2
        label: T2 → 폴더 요청
        tone: warn
        note: T2는 아무것도 쥐지 않은 채 기다립니다.
      - from: 1
        to: 0
        label: 문서 → T1 할당
        tone: ok
        note: T1이 작업을 마치고 둘 다 반납합니다.
      - from: 2
        to: 3
        label: 폴더 → T2 할당
        tone: ok
        note: 사이클이 생기지 않습니다.
  strategies:
    type: matrix
    title: 전략 비교
    rows:
    - 예방
    - 회피
    - 탐지·복구
    - 무시
    cols:
    - 방법
    - 비용
    - 사용처
    cells:
    - row: 0
      col: 0
      items:
      - 조건 하나 제거
      tone: ok
      note: 잠금 순서 고정이 대표적입니다.
    - row: 0
      col: 1
      items:
      - 설계 제약
      tone: warn
      note: 모든 코드가 규칙을 지켜야 합니다.
    - row: 0
      col: 2
      items:
      - 애플리케이션 잠금
      tone: info
      note: 락 순서 규칙을 코드 전체에 적용합니다.
    - row: 1
      col: 0
      items:
      - 요청마다 안전성 검사
      tone: info
      note: 은행원 알고리즘.
    - row: 1
      col: 1
      items:
      - 최대 수요 사전 정보 필요
      tone: bad
      note: 검사 비용도 큽니다.
    - row: 1
      col: 2
      items:
      - 제한된 임베디드·이론
      tone: info
      note: 실시간 시스템 연구에서 주로 다룹니다.
    - row: 2
      col: 0
      items:
      - 대기 그래프 사이클 탐색
      tone: info
      note: 희생자를 롤백·종료합니다.
    - row: 2
      col: 1
      items:
      - 주기적 검사 + 재작업
      tone: warn
      note: 탐지 주기와 롤백 작업이 비용입니다.
    - row: 2
      col: 2
      items:
      - 데이터베이스
      tone: ok
      note: InnoDB, PostgreSQL이 사용합니다.
    - row: 3
      col: 0
      items:
      - 발생 시 재시작
      tone: warn
      note: 타조 알고리즘이라고도 부릅니다.
    - row: 3
      col: 1
      items:
      - 평소 비용 없음
      tone: ok
      note: 검사 비용이 들지 않습니다.
    - row: 3
      col: 2
      items:
      - 범용 운영체제
      tone: info
      note: 데드락이 드물 때 합리적입니다.
  banker:
    type: choice
    title: 안전 상태 판정 (남은 자원 3)
    options:
    - label: 현재 상태
      tone: info
      code: '작업  보유  최대  추가 필요

        P0    5     10    5

        P1    2     4     2

        P2    2     9     7

        남은 자원: 3'
      note: 각 작업의 추가 필요량과 남은 자원을 비교합니다.
    - label: 안전 순서 존재
      tone: ok
      code: 'P1 실행(2 ≤ 3) → 반납 후 남은 자원 5

        P0 실행(5 ≤ 5) → 반납 후 10

        P2 실행(7 ≤ 10) → 완료

        안전 순서: P1 → P0 → P2'
      note: 모든 작업이 끝나는 순서가 있으므로 안전 상태입니다.
    - label: P2에 1 추가 할당 요청
      tone: bad
      code: '가정: P2 보유 3, 남은 자원 2

        P1 실행(2 ≤ 2) → 남은 4

        P0 필요 5 > 4, P2 필요 6 > 4  → 진행 불가'
      note: 안전 순서가 사라지므로 요청을 미룹니다. 당장 데드락은 아니어도 위험한 상태입니다.
  code:
    type: choice
    title: 송금 잠금 코드
    options:
    - label: 데드락 발생
      tone: bad
      code: "void transfer(Account from, Account to, long amt) {\n  synchronized (from) {\n    synchronized (to) { from.withdraw(amt); to.deposit(amt); }\n  }\n}\n// 스레드 1: transfer(a, b)   스레드 2: transfer(b, a)"
      note: 1은 a를, 2는 b를 쥔 채 서로를 기다립니다.
    - label: 잠금 순서 고정
      tone: ok
      code: 'Account first  = from.id() < to.id() ? from : to;

        Account second = first == from ? to : from;

        synchronized (first) { synchronized (second) { … } }'
      note: 항상 ID가 작은 계좌부터 잠가 순환 대기를 없앱니다.
    - label: tryLock 타임아웃
      tone: warn
      code: "if (from.lock.tryLock(100, MILLISECONDS)) {\n  try { if (to.lock.tryLock(100, MILLISECONDS)) { … } }\n  finally { from.lock.unlock(); }\n} // 실패 시 백오프 후 재시도"
      note: 무한 대기는 막지만 재시도가 반복될 수 있습니다(라이브락).
  db:
    type: sequence
    title: InnoDB 데드락 처리
    actors:
    - 트랜잭션 A
    - 행 1
    - 행 2
    - 트랜잭션 B
    variants:
    - label: 탐지와 희생
      steps:
      - from: 0
        to: 1
        label: UPDATE id=1 (X 잠금)
        note: A가 행 1을 잠급니다.
      - from: 3
        to: 2
        label: UPDATE id=2 (X 잠금)
        note: B가 행 2를 잠급니다.
      - from: 0
        to: 2
        label: UPDATE id=2 대기
        tone: warn
        note: A는 B가 쥔 행 2를 기다립니다.
      - from: 3
        to: 1
        label: UPDATE id=1 → 사이클
        tone: bad
        note: 탐지기가 즉시 사이클을 발견합니다.
      - from: 3
        to: 3
        label: ERROR 1213, B 롤백
        tone: warn
        note: 되돌리는 비용이 작은 쪽이 희생자가 됩니다.
      - from: 0
        to: 2
        label: A 진행
        tone: ok
        note: B는 트랜잭션 전체를 재시도해야 합니다.
pitfalls:
- title: 운영에서만 간헐적으로 멈추는 스레드
  symptom: 요청 처리가 멈추고 스레드 수만 늘어납니다.
  cause: 두 코드 경로가 같은 잠금들을 서로 다른 순서로 잡습니다.
  fix: jstack 스레드 덤프의 "Found one Java-level deadlock"으로 경로를 찾고 잠금 순서를 통일합니다.
- title: MySQL Deadlock found 오류가 사용자에게 노출됨
  symptom: 동시 주문에서 500 오류가 간헐적으로 납니다.
  cause: 데드락 희생 트랜잭션을 재시도하지 않았습니다.
  fix: 1213 오류는 트랜잭션 전체를 제한 횟수만큼 재시도하고, SHOW ENGINE INNODB STATUS로 접근 순서를 점검합니다.
- title: 타임아웃만 늘려 문제를 덮음
  symptom: 데드락은 줄었지만 응답 지연이 길어졌습니다.
  cause: 원인인 잠금 획득 경로를 그대로 두었습니다.
  fix: 대기 중인 자원과 잠금을 쥔 호출 스택을 확인해 순서를 고치고 잠금 범위를 줄입니다.
checks:
- '4가지 조건: 상호 배제, 점유 대기, 비선점, 순환 대기가 모두 성립할 때 발생'
- '자원 할당 그래프: 단일 인스턴스 자원에서 사이클 = 데드락'
- '처리 전략: 예방(잠금 순서), 회피(은행원), 탐지·복구(DB), 무시(OS)'
- '은행원 알고리즘: 요청을 가상 반영해 모든 작업이 끝나는 안전 순서가 있는지 검사'
- '코드 해결: 전역 잠금 순서 고정, tryLock은 보조 수단'
- 'DB 데드락: InnoDB가 희생자를 롤백(1213), 애플리케이션은 트랜잭션 재시도'
---

> **짧은 답변 가이드**  
> 각 작업이 자원을 점유한 채 상대가 쥔 자원을 기다려 순환이 생기면 둘 다 진행하지 못할 수 있습니다.

## 데드락이란 — 네 가지 발생 조건

데드락은 둘 이상의 작업이 서로가 가진 자원을 기다리며 영원히 진행하지 못하는 상태입니다. 네 조건이 동시에 성립해야 발생합니다. 상호 배제(자원을 한 번에 하나만 사용), 점유 대기(자원을 쥔 채 다른 자원을 기다림), 비선점(강제로 빼앗을 수 없음), 순환 대기(기다림이 원형으로 이어짐)입니다. 하나라도 깨면 데드락은 생기지 않습니다.

::lab(w:conditions)

## 자원 할당 그래프 — 데드락을 눈으로 보기

작업은 원, 자원은 사각형으로 그리고, 자원 → 작업 화살표는 "할당됨", 작업 → 자원 화살표는 "요청 중"을 뜻합니다. 각 자원의 인스턴스가 하나뿐이라면 그래프에 사이클이 있으면 곧 데드락입니다. 인스턴스가 여러 개인 자원은 사이클이 있어도 다른 인스턴스가 풀려 진행될 수 있으므로 추가 판단이 필요합니다.

::lab(w:graph)

문서와 폴더 잠금을 함께 가져야 하는 두 작업에서, 서로 다른 순서로 잠글 때와 공통 순서를 따를 때를 비교해 보세요.

::lab(case)

## 처리 전략 — 예방, 회피, 탐지, 무시

예방은 네 조건 중 하나를 구조적으로 깨는 것입니다. 실무에서 가장 흔한 방법은 모든 작업이 자원을 같은 순서로 잠가 순환 대기를 없애는 것입니다. 회피는 요청을 승인하기 전에 안전한지 검사합니다(은행원 알고리즘). 탐지는 데드락을 허용하되 주기적으로 대기 그래프를 검사해 사이클을 찾으면 하나를 희생시켜 풉니다. 무시는 드물게 일어나는 데드락을 재시작으로 처리하는 방식으로, 일반 운영체제가 택합니다.

::lab(w:strategies)

## 은행원 알고리즘 — 안전 상태란

각 작업이 앞으로 필요한 최대 자원 수를 미리 안다고 가정합니다. 현재 남은 자원으로 어떤 작업 하나를 끝까지 실행시키고, 그 작업이 반납한 자원으로 다음 작업을 끝내는 식의 순서가 존재하면 안전 상태입니다. 요청이 오면 승인했다고 가정하고 안전 순서가 여전히 있는지 확인해, 없다면 요청을 미룹니다. 최대 수요를 미리 알기 어려워 범용 시스템에서는 잘 쓰지 않습니다.

::lab(w:banker)

요청을 가상으로 반영한 뒤 모든 작업이 끝나는 순서가 남는지 판정해 보세요.

::lab(review)

### 안전 상태는 항상 다음 요청을 승인하라는 뜻일까?

지금 요청을 가상 반영한 뒤 완료 순서가 있는지 다시 판정해야 합니다.

## 코드로 보는 데드락 — 발생과 해결

두 계좌 간 송금에서 `transfer(a, b)`는 a를 먼저 잠그고, 동시에 실행된 `transfer(b, a)`는 b를 먼저 잠그면 서로를 기다립니다. 해결책은 계좌 ID 순서처럼 전역 순서를 정해 항상 작은 쪽부터 잠그는 것입니다. `tryLock(timeout)`으로 일정 시간 안에 얻지 못하면 가진 잠금을 풀고 재시도하는 방법도 있지만, 원인인 잠금 순서는 그대로 남습니다.

::lab(w:code)

## 데이터베이스 데드락 — MySQL은 어떻게 푸나

InnoDB는 행 잠금 대기 그래프를 계속 감시하다 사이클을 발견하면 되돌리는 비용이 작은 트랜잭션 하나를 희생자로 골라 롤백하고 `ERROR 1213 Deadlock found`를 돌려줍니다. 다른 트랜잭션은 잠금을 얻어 진행합니다. 애플리케이션은 이 오류를 받으면 트랜잭션 전체를 재시도해야 합니다. 여러 행을 갱신할 때 항상 같은 순서(예: PK 오름차순)로 접근하면 발생 빈도를 줄일 수 있습니다.

::lab(w:db)

## 꼬리질문과 해설

### 타임아웃이 있으면 교착 원인을 조사할 필요가 없을까?

타임아웃은 무한 대기를 줄일 수 있지만, 원인인 잠금 획득 경로는 남습니다. 대기 중인 자원과 잠금을 쥔 호출 스택을 확인하고 순서를 일관되게 합니다.
