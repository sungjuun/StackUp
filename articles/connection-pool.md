---
slug: "connection-pool"
title: "커넥션 풀이 비면 요청은 어디서 기다릴까?"
category: "Spring"
summary: "HikariCP가 커넥션을 빌려주고 돌려받는 과정, 풀 크기를 정하는 기준, 커넥션 고갈과 타임아웃이 생기는 이유를 따라갑니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["커넥션 풀(HikariCP)", "Spring"]
cover: "topic"
sources: [["Connection Pooling & HikariCP", "https://become-java-springboot-expert.pages.dev/docs/databases/connection-pooling"], ["HikariCP: About Pool Sizing", "https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing"]]
section: ["spring", "JPA와 데이터 접근", 20]
exercise:
  title: 커넥션 풀 고갈 실습
  input: 요청 처리 방식
  labels:
  - 사용 중 커넥션
  - 세 번째 요청
  scenarios:
  - option: 트랜잭션 안에서 외부 API 대기
    stages:
    - action: 요청 A·B가 커넥션 대여
      why: 두 요청이 외부 API 응답을 기다리며 커넥션을 쥐고 있습니다.
      values:
      - 2 / 2
      - 대기열 진입
    - action: 30초 경과
      why: 반납이 없어 connectionTimeout에 도달합니다.
      values:
      - 2 / 2
      - SQLTransientConnectionException
  - option: 조회 후 즉시 반납
    stages:
    - action: 요청 A·B가 짧게 조회
      why: 쿼리를 마치자마자 커넥션을 돌려줍니다.
      values:
      - 0 / 2
      - 대기열 진입
    - action: 세 번째 요청 대여
      why: 유휴 커넥션이 있어 바로 받습니다.
      values:
      - 1 / 2
      - 즉시 처리
review:
  title: 결제 승인 요청의 커넥션 점유 시간
  requestLabel: 코드 구조
  resultLabel: 커넥션 점유
  examples:
  - condition: 트랜잭션 안에서 외부 호출
    input: "@Transactional pay():\n  save(order) → pg.approve() 3초 → update(order)"
    output: 요청마다 약 3초 점유
    explanation: 트랜잭션이 시작될 때 커넥션을 빌리고 커밋까지 쥐므로 외부 API 대기 시간만큼 풀이 묶입니다.
  - condition: 외부 호출을 트랜잭션 밖으로
    input: 'tx1: save(order PENDING)

      pg.approve() 3초 (커넥션 없음)

      tx2: update(order APPROVED)'
    output: 요청마다 수 밀리초 점유 두 번
    explanation: 느린 외부 호출 동안 커넥션을 반납하므로 같은 풀로 훨씬 많은 요청을 처리합니다. 대신 중간 상태 처리를 설계해야 합니다.
widgets:
  borrow:
    type: sequence
    title: 빌리고 반납하기
    actors:
    - 요청 스레드
    - HikariPool
    - DB 커넥션 (유휴 3개)
    - 데이터베이스
    variants:
    - label: 풀 사용
      steps:
      - from: 0
        to: 1
        label: getConnection()
        note: 유휴 커넥션 하나를 꺼냅니다. 수 마이크로초.
      - from: 0
        to: 3
        label: SELECT …
        tone: ok
        note: 이미 인증된 연결로 바로 실행합니다.
      - from: 0
        to: 1
        label: close()
        tone: ok
        note: 실제로 끊지 않고 풀에 돌려줍니다.
    - label: 풀 없이
      steps:
      - from: 0
        to: 3
        label: TCP + TLS + 인증
        tone: warn
        note: 요청마다 수십 밀리초가 듭니다.
      - from: 0
        to: 3
        label: SELECT …
        note: 쿼리 자체는 2ms.
      - from: 0
        to: 3
        label: 연결 종료
        tone: bad
        note: 다음 요청은 또 처음부터 연결합니다.
  exhaust:
    type: sequence
    title: 풀 크기 2, 요청 3개
    actors:
    - 요청 A
    - 요청 B
    - 요청 C
    - 풀 (2개)
    variants:
    - label: 커넥션을 쥔 채 대기
      steps:
      - from: 0
        to: 3
        label: 커넥션 1 대여 후 외부 API 5초
        tone: warn
        note: DB는 쓰지 않으면서 커넥션을 쥐고 있습니다.
      - from: 1
        to: 3
        label: 커넥션 2 대여 후 외부 API 5초
        tone: warn
        note: 풀이 비었습니다.
      - from: 2
        to: 3
        label: getConnection() 대기
        tone: bad
        note: 반납될 때까지 기다리고, 타임아웃이면 예외입니다.
    - label: 짧게 쓰고 반납
      steps:
      - from: 0
        to: 3
        label: 조회 5ms 후 반납 → 외부 API
        tone: ok
        note: 느린 작업은 커넥션 없이 합니다.
      - from: 1
        to: 3
        label: 조회 5ms 후 반납
        tone: ok
        note: B도 쿼리만 하고 돌려줍니다.
      - from: 2
        to: 3
        label: 즉시 대여
        tone: ok
        note: 풀 2개로 충분히 처리합니다.
  sizing:
    type: matrix
    title: 풀 크기 판단
    rows:
    - 풀 10 × 서버 4대
    - 풀 100 × 서버 4대
    - 풀 50 × 서버 10대
    cols:
    - DB 총 연결
    - DB 처리량
    - 판단
    cells:
    - row: 0
      col: 0
      items:
      - '40'
      tone: ok
      note: max_connections 여유 안.
    - row: 0
      col: 1
      items:
      - 안정
      tone: ok
      note: DB 코어가 감당하는 동시 작업 수와 비슷합니다.
    - row: 0
      col: 2
      items:
      - 출발점으로 적절
      tone: ok
      note: 지표를 보며 조정합니다.
    - row: 1
      col: 0
      items:
      - '400'
      tone: warn
      note: max_connections에 근접합니다.
    - row: 1
      col: 1
      items:
      - 경합으로 저하
      tone: bad
      note: DB 안에서 잠금·컨텍스트 스위칭이 늘어납니다.
    - row: 1
      col: 2
      items:
      - 과대
      tone: bad
      note: 대기를 DB 안으로 옮겼을 뿐입니다.
    - row: 2
      col: 0
      items:
      - '500'
      tone: bad
      note: 'max_connections(예: 300) 초과.'
    - row: 2
      col: 1
      items:
      - 연결 거부
      tone: bad
      note: too many connections 오류가 납니다.
    - row: 2
      col: 2
      items:
      - 확장 시 재계산 필요
      tone: warn
      note: 인스턴스 수 × 풀 크기를 함께 봅니다.
  leak:
    type: choice
    title: 누수 탐지와 지표
    options:
    - label: 누수 코드
      tone: bad
      code: 'Connection c = dataSource.getConnection();

        PreparedStatement ps = c.prepareStatement(sql);

        ResultSet rs = ps.executeQuery();

        // close 누락 → 커넥션 반납 안 됨'
      note: try-with-resources를 쓰거나 JdbcTemplate·JPA에 맡깁니다.
    - label: 누수 탐지 설정
      tone: ok
      code: "spring.datasource.hikari.leak-detection-threshold=20000\nWARN Connection leak detection triggered for conn12, stack trace follows\n  at com.shop.ReportDao.export(ReportDao.java:42)"
      note: 20초 넘게 반납되지 않으면 빌려 간 위치를 알려 줍니다.
    - label: 지표 읽기
      tone: info
      facts:
      - - active = max, pending 증가
        - 점유 시간이 긴 코드
      - - timeout 증가
        - 사용자 오류 발생 중
      - - active 낮은데 느림
        - 풀이 아니라 쿼리·DB 문제
      note: Actuator와 Micrometer가 hikaricp_* 지표를 제공합니다.
pitfalls:
- title: DB는 한가한데 Connection is not available 오류
  symptom: 트래픽이 몰릴 때 30초 뒤 타임아웃이 쏟아집니다.
  cause: 트랜잭션 안의 외부 호출·대용량 처리로 커넥션 점유 시간이 깁니다.
  fix: 외부 호출을 트랜잭션 밖으로 빼고 트랜잭션 범위를 줄입니다.
- title: 서버를 늘렸더니 DB 연결 거부
  symptom: too many connections 오류가 납니다.
  cause: 인스턴스 수 × 풀 크기가 DB max_connections를 넘었습니다.
  fix: 인스턴스당 풀 크기를 줄이거나 프록시(PgBouncer 등)를 둡니다.
- title: 풀 크기를 늘렸는데 더 느려짐
  symptom: 커넥션 대기는 줄었지만 쿼리 지연이 커졌습니다.
  cause: DB가 감당할 수 있는 동시 작업 수를 넘어 내부 경합이 늘었습니다.
  fix: 작은 풀에서 시작해 지표를 보며 조정하고, 느린 쿼리를 먼저 개선합니다.
quiz:
- q: HikariCP에서 Connection.close()를 호출하면?
  options:
  - DB 연결이 끊긴다
  - 트랜잭션이 롤백된다
  - 풀에 반납된다
  - 예외가 난다
  answer: 2
  why: 풀이 감싼 프록시 커넥션이라 실제로는 반납됩니다.
- q: 풀이 모두 사용 중일 때 새 요청은?
  options:
  - 즉시 새 커넥션을 만든다
  - DB에 직접 연결한다
  - 요청을 버린다
  - connectionTimeout까지 대기한다
  answer: 3
  why: 최대 크기에 도달하면 반납을 기다리고 시간이 지나면 예외입니다.
- q: 커넥션 고갈의 가장 흔한 원인은?
  options:
  - DB CPU 부족
  - 풀 크기가 너무 큼
  - 네트워크 MTU
  - 커넥션을 오래 쥐는 코드
  answer: 3
  why: 외부 호출이나 긴 트랜잭션이 커넥션을 붙잡습니다.
checks:
- '커넥션 풀: 연결 비용을 줄이려고 미리 만들어 빌려주고 close() 시 반납'
- '고갈: 최대치 사용 중이면 connectionTimeout까지 대기 후 예외'
- '원인: 트랜잭션 안의 외부 호출·긴 작업이 커넥션 점유 시간을 늘림'
- '풀 크기: 크다고 빠르지 않음, DB 동시 처리 능력과 인스턴스 수 × 풀 ≤ max_connections'
- '모니터링: active·pending·timeout 지표, leakDetectionThreshold로 누수 위치 추적'
---

> **짧은 답변 가이드**  
> DB 커넥션은 만들기 비싸므로 미리 만들어 둔 커넥션을 빌려 쓰고 돌려줍니다. 풀이 모두 사용 중이면 요청 스레드는 connectionTimeout까지 기다리다 실패하므로, 커넥션을 오래 쥐는 코드를 먼저 찾아야 합니다.

## 커넥션 풀이 필요한 이유

DB 커넥션 하나를 새로 맺으려면 TCP 연결, TLS 협상, 인증, 세션 초기화가 필요해 수 밀리초에서 수십 밀리초가 걸립니다. 요청마다 새로 맺고 끊으면 쿼리보다 연결 비용이 더 커집니다. 커넥션 풀은 애플리케이션 시작 시 커넥션을 미리 만들어 두고, 요청이 `getConnection()`을 부르면 빌려주고 `close()`를 부르면 실제로 끊지 않고 풀에 돌려받습니다. Spring Boot의 기본 풀은 HikariCP입니다.

::lab(w:borrow)

## 풀이 비었을 때 — 대기와 타임아웃

`maximumPoolSize`(기본 10)개가 모두 빌려진 상태에서 새 요청이 오면 그 스레드는 풀 안의 대기열에서 커넥션이 반납되기를 기다립니다. `connectionTimeout`(기본 30초) 안에 받지 못하면 `SQLTransientConnectionException: Connection is not available, request timed out after 30000ms`가 납니다. 이때 DB는 한가할 수 있습니다. 커넥션을 빌린 채 외부 API를 기다리거나 트랜잭션 안에서 느린 작업을 하는 코드가 커넥션을 붙잡고 있는 것이 흔한 원인입니다.

::lab(w:exhaust)

풀 크기 2에서 커넥션을 쥔 채 외부 API를 기다리는 요청과 짧게 쓰고 반납하는 요청을 비교해 보세요.

::lab(case)

## 풀 크기는 크게 잡을수록 좋을까

DB 서버의 CPU 코어와 디스크가 동시에 처리할 수 있는 작업은 한정돼 있습니다. 커넥션을 수백 개 열면 DB 안에서 컨텍스트 스위칭과 잠금 경합이 늘어 오히려 처리량이 떨어집니다. HikariCP 문서는 출발점으로 `코어 수 × 2 + 유효 디스크 수` 정도를 제시합니다. 또 애플리케이션 인스턴스 수 × 풀 크기가 DB의 `max_connections`를 넘지 않아야 합니다. 서버를 10대로 늘리면서 풀을 50으로 두면 500개가 필요합니다.

::lab(w:sizing)

## 커넥션 누수와 모니터링

`close()`를 빠뜨린 JDBC 코드나 끝나지 않는 트랜잭션은 커넥션을 영원히 돌려주지 않습니다. `leakDetectionThreshold`를 설정하면 일정 시간 이상 반납되지 않은 커넥션을 빌려 간 위치의 스택 트레이스를 로그로 남깁니다. 운영에서는 `hikaricp_connections_active`, `pending`, `timeout` 지표를 보고, 활성 수가 최대치에 붙어 있고 대기 수가 늘면 커넥션 점유 시간이 긴 코드를 찾습니다.

::lab(w:leak)

트랜잭션 안에서 외부 결제 API를 호출할 때와 호출을 트랜잭션 밖으로 뺐을 때 커넥션 점유 시간을 비교해 보세요.

::lab(review)

## 꼬리질문과 해설

### 가상 스레드를 쓰면 커넥션 풀을 키워야 할까?

동시에 실행되는 요청 수는 늘지만 DB가 감당할 수 있는 동시 작업 수는 그대로입니다. 풀은 DB 기준으로 유지하고, 필요하면 세마포어로 DB 접근 동시성을 제한합니다.

### 읽기 전용 쿼리도 커넥션을 빌려야 할까?

네. 모든 쿼리는 커넥션을 사용합니다. 대신 트랜잭션과 커넥션 점유 시간을 짧게 유지하고, 읽기 부하가 크면 읽기 복제본용 풀을 따로 둡니다.
