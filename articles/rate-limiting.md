---
slug: "rate-limiting"
title: "초당 요청 수는 어떤 기준으로 잘라 낼까?"
category: "서버"
summary: "고정 윈도우, 슬라이딩 윈도우, 토큰 버킷이 같은 트래픽을 어떻게 다르게 허용하는지 비교하고 여러 서버에서 공유하는 방법을 봅니다."
minutes: 13
date: "2026-12-10"
published: true
tags: ["요청 제한(Rate Limiting)", "서버"]
cover: "topic"
sources: [["Implement a Rate Limiter (techinterview)", "https://www.techinterview.org/post/3233459770/implement-a-rate-limiter/"], ["Rate limiter with multiple servers", "https://www.techinterview.org/post/3233476391/rate-limiter-system-design-multiple-servers/"]]
section: ["web", "트래픽 보호", 10]
exercise:
  title: 경계 시점 요청 제한 실습
  input: 제한 알고리즘
  labels:
  - 12:00:59 100건
  - 12:01:01 100건
  scenarios:
  - option: 고정 윈도우
    stages:
    - action: 12:00 칸 카운트
      why: 첫 칸에 100건이 들어와 한도에 딱 맞습니다.
      values:
      - 100건 통과
      - 대기
    - action: 12:01 칸 새로 시작
      why: 카운터가 0으로 초기화돼 다시 100건을 허용합니다.
      values:
      - 100건 통과
      - 100건 통과
  - option: 슬라이딩 윈도우
    stages:
    - action: 직전 60초 합계 확인
      why: 이전 기록이 없어 100건까지 허용합니다.
      values:
      - 100건 통과
      - 대기
    - action: 직전 60초 다시 확인
      why: 2초 전의 100건이 창 안에 남아 있습니다.
      values:
      - 100건 통과
      - 100건 429
review:
  title: 세 서버가 나눠 받은 같은 사용자의 요청
  requestLabel: 카운터 위치
  resultLabel: 분당 실제 허용량
  examples:
  - condition: 서버별 메모리 카운터
    input: '서버 3대, 각자 분당 100건

      라운드 로빈 분배'
    output: 최대 300건 통과
    explanation: 각 서버가 자기가 본 요청만 세므로 전체 한도가 서버 수만큼 커집니다.
  - condition: Redis 원자 카운터
    input: '키 rl:user42:분

      INCR + TTL을 Lua로 실행'
    output: 정확히 100건 통과
    explanation: 모든 서버가 같은 카운터를 원자적으로 증가시키므로 어느 서버로 가도 한도가 같습니다.
widgets:
  why:
    type: choice
    title: 제한 기준 고르기
    options:
    - label: IP 단위
      tone: warn
      facts:
      - - 용도
        - 로그인·회원가입 남용 방지
      - - 주의
        - 회사·통신사 NAT 뒤 사용자를 함께 막음
      note: 인증 전 요청에 쓸 수 있는 거의 유일한 기준입니다.
    - label: 사용자·API 키 단위
      tone: ok
      facts:
      - - 용도
        - 요금제별 허용량
      - - 장점
        - 공정한 분배
      note: 인증 이후 요청에 가장 적합합니다.
    - label: 엔드포인트 단위
      tone: info
      facts:
      - - 용도
        - 비싼 검색·보고서 API 보호
      - - 예
        - /reports 분당 5건
      note: 다른 기준과 함께 겹쳐 씁니다.
    - label: 429 응답
      tone: info
      code: 'HTTP/1.1 429 Too Many Requests

        Retry-After: 12

        RateLimit-Limit: 100

        RateLimit-Remaining: 0'
      note: 클라이언트가 언제 다시 시도할지 알려 줍니다.
  windows:
    type: sequence
    title: 분당 100건 제한, 경계 앞뒤 요청
    actors:
    - 클라이언트
    - 고정 윈도우
    - 슬라이딩 윈도우
    variants:
    - label: 경계 폭주
      steps:
      - from: 0
        to: 1
        label: 12:00:59에 100건
        tone: ok
        note: 12:00 칸 카운터 100. 모두 통과.
      - from: 0
        to: 1
        label: 12:01:01에 100건
        tone: bad
        note: 12:01 칸이 새로 시작돼 또 100건 통과. 2초에 200건.
      - from: 0
        to: 2
        label: 12:00:59에 100건
        tone: ok
        note: 직전 60초 합계 100. 통과.
      - from: 0
        to: 2
        label: 12:01:01에 100건
        tone: ok
        note: 직전 60초에 이미 100건이 있어 전부 429로 거절합니다.
    - label: 가중 카운터 계산
      steps:
      - from: 0
        to: 2
        label: 12:01:15 요청
        note: 현재 칸이 25% 지났습니다.
      - from: 2
        to: 2
        label: 이전 칸 80 × 0.75 + 현재 칸 30
        note: 추정치 90입니다.
      - from: 2
        to: 0
        label: 90 < 100 → 허용
        tone: ok
        note: 카운터 두 개로 근사합니다.
  bucket:
    type: sequence
    title: 토큰 버킷 (초당 10개, 최대 50개)
    actors:
    - 요청
    - 버킷
    - 리필 타이머
    variants:
    - label: 순간 폭주
      steps:
      - from: 2
        to: 1
        label: 조용한 5초 동안 50개 채움
        note: 최대치에서 멈춥니다.
      - from: 0
        to: 1
        label: 한순간 50건
        tone: ok
        note: 쌓인 토큰으로 모두 통과합니다.
      - from: 0
        to: 1
        label: 곧바로 10건 더
        tone: bad
        note: 토큰이 0이라 429입니다.
      - from: 2
        to: 1
        label: 1초 뒤 10개 리필
        tone: ok
        note: 장기 평균은 초당 10건으로 유지됩니다.
    - label: 리키 버킷 비교
      steps:
      - from: 0
        to: 1
        label: 한순간 50건 → 큐
        note: 큐 크기 안에서 받아 둡니다.
      - from: 1
        to: 1
        label: 초당 10건씩 처리
        tone: info
        note: 출력은 일정하지만 뒤쪽 요청은 최대 5초 기다립니다.
  shared:
    type: choice
    title: 분산 카운터
    options:
    - label: 서버별 메모리
      tone: bad
      code: '서버 A: 100/100   서버 B: 100/100   서버 C: 100/100

        → 사용자는 분당 300건 사용'
      note: 로드 밸런서가 요청을 나누면 제한이 서버 수만큼 늘어납니다.
    - label: Redis INCR
      tone: warn
      code: 'count = INCR rl:user42:202612101201

        if count == 1: EXPIRE rl:user42:202612101201 60

        if count > 100: return 429'
      note: INCR은 원자적이지만 INCR과 EXPIRE 사이에 죽으면 키가 영원히 남을 수 있습니다.
    - label: Lua 스크립트
      tone: ok
      code: '-- 토큰 계산, 차감, TTL 설정을 한 번에 실행

        EVALSHA token_bucket 1 rl:user42 now rate capacity'
      note: 여러 명령을 원자적으로 묶어 경쟁 조건을 없앱니다.
pitfalls:
- title: 회사 전체가 로그인 차단됨
  symptom: 특정 회사 사용자들이 동시에 429를 받습니다.
  cause: IP 기준 제한인데 사무실 전체가 하나의 공인 IP로 나갑니다.
  fix: 인증 후에는 사용자 기준으로 제한하고, IP 제한은 느슨하게 두거나 계정 기준과 함께 씁니다.
- title: 429를 받은 클라이언트가 즉시 재시도
  symptom: 제한 이후 오히려 요청이 더 많아집니다.
  cause: Retry-After를 무시하고 바로 재시도하는 클라이언트 코드입니다.
  fix: Retry-After를 지키고 지수 백오프와 지터를 적용합니다.
- title: Redis 장애로 전체 API가 멈춤
  symptom: Redis 지연이 모든 요청 지연으로 번집니다.
  cause: 제한 검사에 타임아웃과 장애 정책이 없습니다.
  fix: 짧은 타임아웃을 두고 fail-open(허용) 또는 로컬 근사 제한으로 대체합니다.
quiz:
- q: 고정 윈도우의 대표적인 문제는?
  options:
  - 메모리 사용량이 크다
  - 윈도우 경계에서 한도의 두 배까지 통과할 수 있다
  - 순간 폭주를 전혀 허용하지 않는다
  - Redis가 필수다
  answer: 1
  why: 경계 직전과 직후 요청이 서로 다른 칸으로 세어집니다.
- q: 평균 속도는 유지하면서 순간 폭주를 일정량 허용하는 알고리즘은?
  options:
  - 리키 버킷
  - 고정 윈도우
  - 토큰 버킷
  - 라운드 로빈
  answer: 2
  why: 쌓아 둔 토큰만큼 한 번에 처리할 수 있습니다.
- q: 요청 제한 초과에 쓰는 HTTP 상태 코드는?
  options:
  - '403'
  - '409'
  - '429'
  - '503'
  answer: 2
  why: 429 Too Many Requests가 표준 상태입니다.
checks:
- '목적: 기준(사용자·키·IP)별 허용량을 넘으면 429와 Retry-After로 거절'
- '고정 윈도우: 구현 단순, 경계에서 최대 두 배 통과'
- '슬라이딩 윈도우: 로그는 정확하지만 메모리 큼, 카운터는 두 칸 가중 합으로 근사'
- '토큰 버킷: 리필 속도로 평균 제한, 버킷 크기만큼 순간 폭주 허용'
- '분산 제한: Redis 공유 카운터 + Lua로 원자 처리, 장애 시 fail-open 정책'
---

> **짧은 답변 가이드**  
> 요청 제한은 정해진 시간 동안 허용할 요청 수를 세어 초과분을 429로 거절합니다. 고정 윈도우는 경계에 몰리는 요청을, 슬라이딩 윈도우와 토큰 버킷은 순간 폭주와 평균 속도를 각각 다르게 다룹니다.

## 왜 요청을 제한하는가

로그인 API에 초당 수천 번 비밀번호를 대입하거나, 한 고객의 배치가 공용 API를 독차지하면 다른 사용자의 요청까지 느려집니다. 요청 제한은 사용자, API 키, IP 같은 기준별로 허용량을 정해 초과 요청을 `429 Too Many Requests`로 돌려보냅니다. 응답에 `Retry-After`나 남은 허용량 헤더를 함께 주면 클라이언트가 언제 다시 시도할지 알 수 있습니다.

::lab(w:why)

## 고정 윈도우와 슬라이딩 윈도우

고정 윈도우는 "12:00:00~12:00:59에 100건"처럼 시간 칸마다 카운터를 둡니다. 구현이 가장 쉽지만 12:00:59에 100건, 12:01:00에 100건을 보내면 2초 사이에 200건이 통과합니다. 슬라이딩 윈도우 로그는 요청 시각을 모두 저장해 "지금부터 60초 전까지" 개수를 정확히 세고, 슬라이딩 윈도우 카운터는 이전 칸과 현재 칸 카운터를 겹친 비율로 가중 합산해 메모리를 아끼면서 경계 문제를 줄입니다.

::lab(w:windows)

분당 100건 제한에서 경계 직전과 직후에 요청이 몰릴 때 고정 윈도우와 슬라이딩 윈도우가 몇 건을 통과시키는지 비교해 보세요.

::lab(case)

## 토큰 버킷과 리키 버킷

토큰 버킷은 일정 속도(초당 10개)로 토큰이 채워지는 버킷(최대 50개)을 두고, 요청마다 토큰 하나를 꺼냅니다. 토큰이 쌓여 있으면 순간적으로 50건까지 몰려도 통과시키고, 장기 평균은 초당 10건으로 유지합니다. 리키 버킷은 요청을 큐에 넣고 일정 속도로만 흘려 내보내므로 출력이 매끄럽지만 순간 폭주를 허용하지 않습니다. API 게이트웨이와 클라우드 서비스 대부분이 토큰 버킷을 씁니다.

::lab(w:bucket)

## 여러 서버에서 제한 공유하기

서버가 세 대이고 각자 메모리에 카운터를 두면 사용자가 서버를 옮겨 다니며 허용량의 세 배를 쓸 수 있습니다. 그래서 Redis 같은 공유 저장소에 카운터를 둡니다. 읽고 비교하고 증가하는 과정 사이에 다른 서버가 끼어들지 않도록 `INCR`과 `EXPIRE`를 묶거나 Lua 스크립트로 원자적으로 처리해야 합니다. Redis가 느려지면 모든 요청이 느려지므로 장애 시 허용할지 막을지(fail-open, fail-closed)도 미리 정합니다.

::lab(w:shared)

서버별 메모리 카운터와 Redis 원자 연산으로 같은 사용자의 요청을 셀 때 결과를 비교해 보세요.

::lab(review)

## 꼬리질문과 해설

### 요청 제한과 서킷 브레이커는 무엇이 다를까?

요청 제한은 서버가 들어오는 요청량을 보호하는 장치이고, 서킷 브레이커는 클라이언트가 실패하는 하위 서비스로 나가는 호출을 끊어 주는 장치입니다. 방향과 판단 기준이 다릅니다.

### Nginx limit_req와 애플리케이션 제한은 함께 써도 될까?

씁니다. Nginx는 IP 기준의 거친 제한으로 앞단 폭주를 막고, 애플리케이션은 사용자·요금제 같은 업무 기준으로 세밀하게 제한합니다.
