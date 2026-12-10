---
slug: "load-balancer-selection"
title: "로드 밸런서는 다음 요청을 어디로 보낼까?"
category: "시스템 설계"
summary: "로드 밸런서는 요청을 보낼 후보와 선택 규칙을 나눠 관리합니다. 순환 분산, 가중치, 활성 연결 수는 서로 다른 기준을 사용합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["로드 밸런싱과 헬스 체크","시스템 설계"]
cover: "topic"
sources: [["Nginx HTTP 로드 밸런싱 알고리즘","https://nginx.org/en/docs/http/load_balancing.html"]]
section: ["design","분산 서비스",20]
exercise:
  title: 로드 밸런싱과 헬스 체크 실습
  input: 비교 조건
  labels:
    - 활성 후보
    - 요청을 맡은 대상
  scenarios:
    - option: 모두 정상
      stages:
        - action: 첫 요청
          why: 가중치 순환의 첫 위치를 사용합니다.
          values:
            - 'A(2), B(1)'
            - A
        - action: 두 번째와 세 번째
          why: 모델 순서에서 A 다음 B를 사용합니다.
          values:
            - 'A(2), B(1)'
            - A → B
    - option: A 준비 실패
      stages:
        - action: 첫 요청
          why: 처음에는 A도 후보입니다.
          values:
            - 'A(2), B(1)'
            - A
        - action: 상태 변경 후 다음 요청
          why: 후보에서 A를 빼고 B로 보냅니다.
          values:
            - B(1)
            - B
review:
  title: 짧은 요청과 오래 열리는 연결을 분배하기
  requestLabel: 백엔드 상태와 전략
  resultLabel: 선택 결과
  examples:
    - condition: 라운드 로빈
      input: |-
        차례는 A 
        활성 연결 A=9, B=2
      output: A 선택
      explanation: 활성 수는 이 예의 순환 차례를 변경하지 않습니다.
    - condition: 최소 연결 수
      input: |-
        A와 B 가중치 동일 
        활성 연결 A=9, B=2
      output: B 선택
      explanation: 현재 활성 수가 더 적은 백엔드를 택합니다.
widgets:
  algos:
    type: choice
    title: 분배 알고리즘
    options:
    - label: 라운드 로빈
      tone: info
      code: A → B → C → A → B → C
      facts:
      - - 장점
        - 단순, 상태 불필요
      - - 단점
        - 요청 무게·서버 성능 무시
      note: 서버 사양과 요청이 균일할 때 적합합니다.
    - label: 가중 라운드 로빈
      tone: info
      code: 가중치 A:2, B:1  →  A, A, B, A, A, B
      facts:
      - - 장점
        - 성능 차이 반영
      - - 단점
        - 실시간 부하 무시
      note: 사양이 다른 서버를 섞을 때 씁니다.
    - label: 최소 연결
      tone: ok
      code: 'A: 12 연결, B: 3 연결  →  B 선택'
      facts:
      - - 장점
        - 긴 요청이 몰린 서버 회피
      - - 단점
        - 연결 수 추적 필요
      note: 처리 시간이 들쭉날쭉한 API, WebSocket에 유리합니다.
    - label: IP 해시
      tone: warn
      code: hash(client_ip) % 3  →  항상 같은 서버
      facts:
      - - 장점
        - 같은 클라이언트 고정
      - - 단점
        - NAT 뒤 사용자 쏠림
      note: 서버 수가 바뀌면 대부분 재배치됩니다.
    - label: 일관된 해싱
      tone: ok
      code: 해시 링 위에서 키 다음 서버 선택
      facts:
      - - 장점
        - 서버 증감 시 1/N만 이동
      - - 사용
        - 캐시 서버, 샤딩
      note: 가상 노드로 분포를 고르게 합니다.
  layers:
    type: matrix
    title: L4와 L7
    rows:
    - L4
    - L7
    cols:
    - 보는 정보
    - 가능한 라우팅
    - 비용·기능
    cells:
    - row: 0
      col: 0
      items:
      - IP, 포트, 프로토콜
      tone: info
      note: 패킷 내용은 보지 않습니다.
    - row: 0
      col: 1
      items:
      - 연결 단위 분배
      tone: warn
      note: 한 연결의 모든 요청이 같은 서버로 갑니다.
    - row: 0
      col: 2
      items:
      - 빠름, 기능 적음
      tone: ok
      note: TCP·UDP 모두 처리, 클라이언트 IP 보존이 쉽습니다.
    - row: 1
      col: 0
      items:
      - URL, Host, 헤더, 쿠키
      tone: info
      note: HTTP를 해석합니다.
    - row: 1
      col: 1
      items:
      - /api → API 서버, /img → 이미지 서버
      tone: ok
      note: 요청 단위로 다른 서버에 보냅니다.
    - row: 1
      col: 2
      items:
      - TLS 종료, 재시도, 압축
      tone: warn
      note: 파싱 비용이 들고 원래 IP는 X-Forwarded-For로 전달합니다.
  health:
    type: sequence
    title: 장애 서버 제외와 복귀
    actors:
    - 로드 밸런서
    - 서버 A
    - 서버 B
    variants:
    - label: 제외
      steps:
      - from: 0
        to: 1
        label: GET /health → 200
        tone: ok
        note: 정상.
      - from: 0
        to: 1
        label: GET /health → 타임아웃
        tone: warn
        note: 1회 실패. 아직 대상에 있습니다.
      - from: 0
        to: 1
        label: GET /health → 503 (연속 3회)
        tone: bad
        note: unhealthy threshold 도달.
      - from: 0
        to: 2
        label: 모든 요청을 B로
        tone: ok
        note: A를 대상에서 뺍니다.
    - label: 복귀
      steps:
      - from: 0
        to: 1
        label: GET /health → 200 (연속 2회)
        tone: ok
        note: healthy threshold 도달.
      - from: 0
        to: 1
        label: 트래픽 재개 (slow start)
        tone: ok
        note: 막 복귀한 서버에 요청이 몰리지 않게 점진적으로 늘립니다.
  session:
    type: choice
    title: 세션 처리 방식
    options:
    - label: 서버 메모리 세션
      tone: bad
      code: '요청 1 → 서버 A (세션 생성)

        요청 2 → 서버 B (세션 없음 → 로그아웃 상태)'
      note: 분배만 하면 세션이 깨집니다.
    - label: 스티키 세션
      tone: warn
      facts:
      - - 방법
        - LB 쿠키 또는 IP 해시로 고정
      - - 문제
        - 부하 쏠림, 서버 장애 시 세션 유실
      note: 임시 방편으로는 쓸 만하지만 확장에 불리합니다.
    - label: 외부 세션 저장소
      tone: ok
      code: 'spring.session.store-type=redis

        요청 1 → A (Redis에 저장),  요청 2 → B (Redis에서 조회)'
      note: 서버는 무상태가 되어 자유롭게 늘리고 줄일 수 있습니다.
    - label: 토큰 (JWT)
      tone: ok
      facts:
      - - 방법
        - 인증 정보를 토큰에 담아 매 요청 전송
      - - 주의
        - 즉시 무효화 어려움
      note: 서버가 세션을 저장하지 않습니다.
pitfalls:
- title: 배포 중 일부 요청이 502로 실패
  symptom: 롤링 배포 때마다 짧게 오류가 납니다.
  cause: 서버가 종료되는데 헬스 체크가 실패로 바뀌기 전까지 요청이 계속 들어갔습니다.
  fix: 종료 전 헬스 체크를 먼저 실패시키고 연결 드레이닝(deregistration delay) 후 종료합니다.
- title: DB 장애 때 모든 서버가 대상에서 빠짐
  symptom: DB가 잠깐 느려지자 전체 서비스가 503을 반환합니다.
  cause: 헬스 체크가 DB 연결까지 검사해 모든 인스턴스가 동시에 unhealthy가 됐습니다.
  fix: LB 헬스 체크는 프로세스 생존(liveness) 위주로 두고 의존성 상태는 별도로 모니터링합니다.
- title: 서버 로그에 클라이언트 IP가 모두 LB 주소로 찍힘
  symptom: 접근 제어나 로그 분석이 불가능합니다.
  cause: L7 LB가 새 연결을 맺어 원래 IP가 바뀌었습니다.
  fix: X-Forwarded-For를 신뢰할 프록시에서만 읽도록 설정합니다(server.forward-headers-strategy).
quiz:
- q: 요청 처리 시간이 크게 다를 때 가장 적합한 알고리즘은?
  options:
  - 라운드 로빈
  - IP 해시
  - 최소 연결
  - 무작위
  answer: 2
  why: 활성 연결이 적은 서버를 골라 긴 요청이 몰린 서버를 피합니다.
- q: URL 경로에 따라 다른 서버 그룹으로 보내려면?
  options:
  - L4 로드 밸런서
  - DNS 라운드 로빈
  - L7 로드 밸런서
  - IP 해시
  answer: 2
  why: HTTP를 해석하는 L7만 경로를 볼 수 있습니다.
- q: 스티키 세션의 단점이 아닌 것은?
  options:
  - 부하가 고르지 않을 수 있다
  - 서버를 무상태로 만들어 준다
  - 고정된 서버가 죽으면 세션이 사라진다
  - 확장 시 재분배가 어렵다
  answer: 1
  why: 스티키 세션은 서버에 상태를 남기는 방식입니다.
checks:
- '알고리즘: 라운드 로빈, 가중치, 최소 연결, IP 해시, 일관된 해싱'
- 'L4 vs L7: 연결 정보만 보는 빠른 분배 vs HTTP 해석 기반 경로·헤더 라우팅'
- '헬스 체크: 연속 실패 시 제외, 연속 성공 시 복귀, 의존성 검사는 신중히'
- '세션: 스티키 세션은 쏠림·유실 위험, 외부 저장소나 토큰으로 무상태화'
- '운영: 배포 시 연결 드레이닝, 원래 IP는 X-Forwarded-For'
---

> **짧은 답변 가이드**  
> 로드 밸런서는 요청을 보낼 후보와 선택 규칙을 나눠 관리합니다. 순환 분산, 가중치, 활성 연결 수는 서로 다른 기준을 사용합니다.

## 로드 밸런싱 알고리즘

라운드 로빈은 서버를 돌아가며 하나씩 고릅니다. 가중 라운드 로빈은 성능이 좋은 서버에 비율을 더 줍니다. 최소 연결(Least Connections)은 현재 활성 연결이 가장 적은 서버를 고르므로 요청 처리 시간이 들쭉날쭉할 때 유리합니다. IP 해시는 클라이언트 주소로 서버를 정해 같은 사용자를 같은 서버로 보내고, 일관된 해싱은 서버가 추가·제거될 때 다시 배치되는 키를 최소화합니다.

::lab(w:algos)

가중치 2:1로 분배하다가 A가 비정상이 될 때 다음 요청이 어디로 가는지 비교해 보세요.

::lab(case)

## L4 vs L7 — 어느 계층에서 분배할까

L4 로드 밸런서는 IP와 포트, TCP·UDP 연결 정보만 보고 분배합니다. 패킷 내용을 해석하지 않아 빠르고 프로토콜에 무관합니다. L7 로드 밸런서는 HTTP를 해석해 URL 경로, 호스트, 헤더, 쿠키로 라우팅하고 TLS 종료, 압축, 재시도 같은 기능을 제공합니다. 그 대신 요청마다 파싱 비용이 들고 연결을 클라이언트 쪽과 서버 쪽으로 나눠 관리합니다. AWS의 NLB는 L4, ALB는 L7입니다.

::lab(w:layers)

## 헬스 체크 — 장애를 자동으로 감지하기

로드 밸런서는 주기적으로 각 서버에 요청(TCP 연결, `GET /health`)을 보내 응답을 확인합니다. 연속 몇 번 실패하면(unhealthy threshold) 그 서버를 분배 대상에서 빼고, 다시 연속 성공하면(healthy threshold) 복귀시킵니다. 헬스 체크 엔드포인트는 프로세스가 살아 있는지만 볼지, DB 같은 의존성까지 볼지 정해야 합니다. 의존성까지 보면 DB 장애 시 모든 서버가 한꺼번에 빠질 수 있습니다.

::lab(w:health)

## 세션 유지 vs Stateless

서버 메모리에 로그인 세션을 저장하면 같은 사용자의 다음 요청이 다른 서버로 가는 순간 세션을 잃습니다. 스티키 세션(세션 어피니티)은 쿠키나 IP로 같은 사용자를 같은 서버에 고정하지만, 부하가 고르지 않고 그 서버가 죽으면 세션도 사라집니다. 더 나은 방법은 서버를 무상태로 만들고 세션을 Redis 같은 외부 저장소에 두거나 토큰에 담는 것입니다. 그러면 어느 서버로 가도 같은 결과를 냅니다.

::lab(w:session)

라운드 로빈과 최소 연결이 연결당 작업량이 다를 때 어떻게 분배하는지 비교해 보세요.

::lab(review)

### 같은 세션을 같은 노드에 두면 장애 전환이 해결될까?

노드가 사라진 뒤에도 쓸 상태는 공유 저장소나 클라이언트 계약을 고려해야 합니다. 고정 규칙만으로 상태가 이전되지는 않습니다.

## 꼬리질문과 해설

### 대상이 하나 빠지면 남은 대상에 항상 안전하게 보낼 수 있을까?

남은 대상의 처리 여유를 확인해야 합니다. 많은 요청이 한 번에 몰리면 과부하가 연쇄될 수 있으므로 최대 동시 처리, 대기열, 타임아웃과 장해 복구 시 무게 조정을 함께 고려합니다.
