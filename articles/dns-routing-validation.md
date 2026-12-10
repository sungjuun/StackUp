---
slug: "dns-routing-validation"
title: "DNS가 검증 정보와 여러 응답을 제공하는 이유는?"
category: "네트워크"
summary: "DNSSEC은 DNS 데이터의 출처와 무결성을 검증합니다. 여러 주소를 응답하는 DNS 분산과 CDN 목적지 선택은 별도의 운영 정책입니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["DNSSEC와 DNS 응답 분산","네트워크"]
cover: "dns"
sources:
  - - DNSSEC 개요
    - 'https://www.rfc-editor.org/rfc/rfc4033.html'
  - - DNS 기본과 레코드 배치
    - 'https://www.rfc-editor.org/rfc/rfc1034.html'
  - - DNS 응답 순서와 부하 분산 사례
    - 'https://www.rfc-editor.org/rfc/rfc1794.html'
  - - DNS over TLS
    - 'https://www.rfc-editor.org/rfc/rfc7858.html'
  - - DNS over HTTPS
    - 'https://www.rfc-editor.org/rfc/rfc8484.html'
section: ["web","DNS와 트래픽 분산",30]
exercise:
  title: DNSSEC와 DNS 응답 분산 실습
  input: 비교 조건
  labels:
    - 서명 검사
    - 접속 후보
  scenarios:
    - option: 유효한 서명
      stages:
        - action: 주소 레코드 수신
          why: 권한 영역이 두 주소를 같은 RRset으로 돌려줍니다.
          values:
            - 검증 전
            - 미확정
        - action: 신뢰 경로 확인
          why: DS와 DNSKEY가 이어지고 레코드 서명이 유효합니다.
          values:
            - 성공
            - 192.0.2.31 · 192.0.2.32
    - option: 서명 불일치
      stages:
        - action: 주소 레코드 수신
          why: 같은 주소가 들어 있어도 신뢰 경로와 서명을 확인하기 전입니다.
          values:
            - 검증 전
            - 미확정
        - action: 검증 거부
          why: 검증하는 리졸버는 이 응답을 유효한 주소 정보로 반환할 수 없습니다.
          values:
            - 실패
            - 주소 사용 중단
review:
  title: DNS 질의와 응답을 보호하는 경계
  requestLabel: 리졸버 설정
  resultLabel: 보호 범위
  examples:
    - condition: 검증만 사용
      input: 일반 DNS + 리졸버 DNSSEC 검증
      output: |-
        응답의 서명 검증 
        기기 질의는 평문 가능
      explanation: 데이터의 무결성과 전송의 기밀성은 다른 속성입니다.
    - condition: 암호화만 사용
      input: DoH + DNSSEC 검증 비활성
      output: |-
        리졸버까지 질의 암호화 
        DNSSEC 신뢰 사슬 확인 없음
      explanation: HTTPS로 리졸버에 연결하는 일은 전체 영역의 서명 검증을 대신하지 않습니다.
widgets:
  chain:
    type: sequence
    title: 신뢰 사슬 검증
    actors:
    - 검증 리졸버
    - 루트
    - .com
    - example.com
    variants:
    - label: 서명 유효
      steps:
      - from: 0
        to: 1
        label: DNSKEY(루트)
        note: 리졸버에는 루트 키(trust anchor)가 미리 설정돼 있습니다.
      - from: 1
        to: 0
        label: DS(.com) + RRSIG
        tone: ok
        note: 루트가 서명한 .com 키 해시를 확인합니다.
      - from: 2
        to: 0
        label: DS(example.com) + RRSIG
        tone: ok
        note: .com이 서명한 example.com 키 해시를 확인합니다.
      - from: 3
        to: 0
        label: A + RRSIG
        tone: ok
        note: example.com 키로 A 레코드 서명을 확인합니다.
      - from: 0
        to: 0
        label: AD 플래그로 응답
        tone: ok
        note: 사슬 전체가 맞아 인증된 데이터(AD)로 답합니다.
    - label: 서명 불일치
      steps:
      - from: 1
        to: 0
        label: DS(.com) 확인
        tone: ok
        note: 상위 단계는 정상입니다.
      - from: 3
        to: 0
        label: 변조된 A + RRSIG
        tone: bad
        note: 중간에서 바뀐 주소는 서명과 맞지 않습니다.
      - from: 0
        to: 0
        label: SERVFAIL
        tone: bad
        note: 검증 리졸버는 틀린 답을 넘기지 않고 실패를 돌려줍니다. 사용자는 접속이 안 될 뿐 가짜 서버로 가지는 않습니다.
  rr:
    type: choice
    title: 라운드 로빈 응답
    prompt: 같은 이름을 세 번 조회합니다.
    options:
    - label: 1번째 조회
      code: 'api.example.com. 60 A 10.0.0.1

        api.example.com. 60 A 10.0.0.2

        api.example.com. 60 A 10.0.0.3'
      note: 클라이언트는 보통 첫 주소 10.0.0.1에 연결합니다.
    - label: 2번째 조회
      code: 'api.example.com. 60 A 10.0.0.2

        api.example.com. 60 A 10.0.0.3

        api.example.com. 60 A 10.0.0.1'
      note: 순서가 한 칸씩 돌아 다음 클라이언트는 10.0.0.2로 갑니다.
    - label: 10.0.0.2 다운
      tone: bad
      code: 'api.example.com. 60 A 10.0.0.2   ← 죽은 서버

        api.example.com. 60 A 10.0.0.3

        api.example.com. 60 A 10.0.0.1'
      note: DNS는 서버 상태를 모르니 여전히 이 주소를 줍니다. 클라이언트가 다음 주소로 재시도하지 않으면 요청이 실패합니다.
  geo:
    type: choice
    title: 위치에 따라 달라지는 답
    options:
    - label: 서울 리졸버
      tone: ok
      code: cdn.example.com → 203.0.113.21 (서울 엣지)
      note: 가까운 엣지에서 캐시된 파일을 받아 지연이 작습니다.
    - label: 프랑크푸르트 리졸버
      tone: ok
      code: cdn.example.com → 198.51.100.88 (프랑크푸르트 엣지)
      note: 같은 이름이지만 유럽 사용자에게는 유럽 엣지를 줍니다.
    - label: 서울 사용자, 미국 공용 리졸버
      tone: warn
      code: cdn.example.com → 192.0.2.40 (미국 엣지)
      note: 권한 서버는 리졸버 위치만 볼 수 있어 먼 엣지로 안내합니다. ECS를 지원하면 클라이언트 대역 정보로 이를 보정합니다.
  enc:
    type: matrix
    title: 무엇을 지켜 주나
    rows:
    - 평문 DNS
    - DoH/DoT
    - DNSSEC
    - 둘 다
    cols:
    - 엿보기
    - 구간 변조
    - 데이터 위조
    cells:
    - row: 0
      col: 0
      items:
      - 노출
      tone: bad
      note: 같은 와이파이의 누구나 조회 이름을 볼 수 있습니다.
    - row: 0
      col: 1
      items:
      - 취약
      tone: bad
      note: 중간 장비가 응답을 바꿔도 알 수 없습니다.
    - row: 0
      col: 2
      items:
      - 취약
      tone: bad
      note: 캐시 포이즈닝을 막을 장치가 없습니다.
    - row: 1
      col: 0
      items:
      - 보호
      tone: ok
      note: 클라이언트-리졸버 구간이 암호화됩니다.
    - row: 1
      col: 1
      items:
      - 보호
      tone: ok
      note: TLS가 변조를 탐지합니다.
    - row: 1
      col: 2
      items:
      - 못 막음
      tone: warn
      note: 리졸버가 위조된 답을 받아 왔다면 그대로 전달됩니다.
    - row: 2
      col: 0
      items:
      - 노출
      tone: bad
      note: 서명은 내용을 숨기지 않습니다.
    - row: 2
      col: 1
      items:
      - 탐지
      tone: ok
      note: 검증 리졸버까지의 변조는 서명 불일치로 드러납니다.
    - row: 2
      col: 2
      items:
      - 보호
      tone: ok
      note: 서명 사슬로 진짜 데이터인지 확인합니다.
    - row: 3
      col: 0
      items:
      - 보호
      tone: ok
      note: 두 장치는 보완 관계입니다.
    - row: 3
      col: 1
      items:
      - 보호
      tone: ok
      note: 구간과 데이터를 모두 지킵니다.
    - row: 3
      col: 2
      items:
      - 보호
      tone: ok
      note: 가장 안전한 조합입니다.
pitfalls:
- title: DNSSEC 키를 교체한 뒤 도메인 전체가 접속 불가
  symptom: 검증 리졸버를 쓰는 사용자만 SERVFAIL을 받습니다.
  cause: 새 키로 서명했지만 상위 영역의 DS 레코드를 갱신하지 않아 사슬이 끊겼습니다.
  fix: 키 롤오버 절차대로 새 DS를 상위에 먼저 등록하고, 옛 키는 TTL이 지난 뒤 제거합니다.
- title: 라운드 로빈 중 한 서버가 죽어도 요청이 계속 감
  symptom: 사용자 일부가 주기적으로 연결 실패를 겪습니다.
  cause: DNS는 헬스 체크를 하지 않고 캐시된 응답도 바로 바뀌지 않습니다.
  fix: 헬스 체크 기반 관리형 DNS나 로드 밸런서를 앞에 두고, 클라이언트는 다음 주소로 재시도하게 합니다.
- title: 사내망에서 DoH 때문에 내부 도메인이 안 풀림
  symptom: 브라우저에서만 intranet.corp 이름이 조회되지 않습니다.
  cause: 브라우저가 OS 리졸버 대신 외부 DoH 리졸버를 써서 사내 DNS를 거치지 않았습니다.
  fix: 관리 정책으로 브라우저 DoH를 사내 리졸버로 지정하거나 내부 도메인을 예외 처리합니다.
quiz:
- q: DNSSEC이 직접 보장하는 것은?
  options:
  - 질의 내용 암호화
  - 응답 데이터의 진위
  - 서버 부하 분산
  - 가장 가까운 서버 선택
  answer: 1
  why: DNSSEC은 서명으로 데이터가 위조되지 않았음을 보장하고, 내용을 숨기지는 않습니다.
- q: DNSSEC 검증 실패 시 검증 리졸버의 응답은?
  options:
  - NXDOMAIN
  - 옛 캐시 값
  - 서명 없는 응답 그대로
  - SERVFAIL
  answer: 3
  why: 검증에 실패한 데이터는 넘기지 않고 SERVFAIL로 실패를 알립니다.
- q: DNS 라운드 로빈의 한계로 옳은 것은?
  options:
  - A 레코드를 하나만 둘 수 있다
  - TCP에서만 동작한다
  - 서버 장애를 스스로 감지하지 못한다
  - CNAME과 함께 쓸 수 없다
  answer: 2
  why: DNS는 서버 상태를 모르므로 죽은 서버 주소도 계속 응답합니다.
- q: DoH가 사용하는 포트는?
  options:
  - '443'
  - '53'
  - '853'
  - '8080'
  answer: 0
  why: DoH는 HTTPS 위에서 동작해 443번을 쓰고, DoT는 853번을 씁니다.
checks:
- 'DNSSEC: RRSIG 서명과 DS로 이어진 신뢰 사슬로 응답 위조를 탐지, 실패 시 SERVFAIL'
- '라운드 로빈: A 레코드 여러 개로 분산하지만 서버 장애를 감지하지 못함'
- 'CDN 연계: 리졸버 위치(또는 ECS)를 보고 가까운 엣지 주소를 응답'
- 'DoH/DoT: 클라이언트-리졸버 구간 암호화(443/853), 데이터 진위는 보장하지 않음'
- '보완 관계: 암호화는 엿보기·구간 변조, DNSSEC은 데이터 위조를 막음'
---

> **짧은 답변 가이드**  
> DNSSEC은 DNS 데이터의 출처와 무결성을 검증합니다. 여러 주소를 응답하는 DNS 분산과 CDN 목적지 선택은 별도의 운영 정책입니다.

## DNSSEC — DNS 응답에 서명을 더하다

기본 DNS 응답에는 위조를 막을 장치가 없습니다. 공격자가 리졸버에 가짜 응답을 먼저 넣으면(캐시 포이즈닝) 사용자는 엉뚱한 주소로 갑니다. DNSSEC은 영역 관리자가 레코드 묶음에 서명(RRSIG)을 붙이고, 검증 리졸버가 공개키(DNSKEY)로 확인하게 합니다.

공개키를 믿을 근거는 상위 영역이 줍니다. 상위 영역은 하위 키의 해시(DS)를 자기 키로 서명해 둡니다. 루트의 키에서 시작해 `.com`, `example.com`으로 내려오는 이 사슬이 끊기지 않아야 검증이 성공합니다. 서명이 맞지 않으면 검증 리졸버는 답 대신 SERVFAIL을 돌려줍니다.

::lab(w:chain)

서명이 유효할 때와 레코드가 바뀌어 서명이 맞지 않을 때 검증 리졸버의 응답을 비교해 보세요.

::lab(case)

## DNS Round Robin — 가장 단순한 부하 분산

한 이름에 A 레코드를 여러 개 넣으면 권한 서버나 리졸버가 응답 순서를 돌려 가며 바꿉니다. 클라이언트는 대개 첫 주소를 쓰므로 요청이 여러 서버에 흩어집니다. 설정이 간단하다는 것이 장점입니다.

하지만 DNS는 서버가 살아 있는지 모릅니다. 죽은 서버의 주소도 계속 돌려주고, 캐시 때문에 분배 비율도 고르지 않습니다. 헬스 체크를 하는 관리형 DNS나 로드 밸런서와 함께 쓰는 이유입니다.

::lab(w:rr)

## CDN과 DNS의 연계 — 가장 가까운 서버로 안내하기

CDN은 같은 이름에 대해 묻는 위치마다 다른 답을 줍니다. 권한 서버가 질의를 보낸 리졸버의 위치(또는 EDNS Client Subnet으로 전달된 클라이언트 대역)를 보고 가장 가까운 엣지 서버 주소를 고릅니다. 서울 사용자와 프랑크푸르트 사용자가 같은 `cdn.example.com`을 물어도 서로 다른 IP를 받습니다.

이때 사용자가 멀리 있는 공용 리졸버를 쓰면 엉뚱한 지역의 엣지로 안내될 수 있습니다.

::lab(w:geo)

## DoH/DoT — DNS 질의도 암호화가 필요하다

일반 DNS는 UDP 53번 포트로 평문을 주고받아 같은 네트워크의 누구나 어떤 사이트를 조회하는지 볼 수 있고 응답을 바꿔치기할 수도 있습니다. DoT(DNS over TLS, 853번 포트)와 DoH(DNS over HTTPS, 443번 포트)는 클라이언트와 리졸버 사이 구간을 암호화합니다.

암호화와 DNSSEC은 지키는 대상이 다릅니다. 암호화는 전송 구간의 엿보기와 변조를 막지만 리졸버가 받은 답이 진짜인지는 보장하지 않습니다. DNSSEC은 데이터 자체의 진위를 보장하지만 내용을 숨기지는 않습니다.

::lab(w:enc)

검증만 쓸 때와 암호화만 쓸 때 각각 어떤 공격을 막고 어떤 공격을 못 막는지 비교해 보세요.

::lab(review)

### 리졸버가 DoH를 제공하면 리졸버 이후의 모든 구간도 암호화될까?

기기와 설정한 리졸버 사이의 연결을 보호하며, 그 리졸버의 외부 질의는 별도 정책입니다.

## 꼬리질문과 해설

### DNSSEC을 쓰면 HTTPS 인증서 검증은 필요 없어질까?

일반 HTTPS 브라우저에서는 DNS 결과가 유효해도 TLS 계층에서 서비스 이름과 인증서를 따로 검증합니다. 주소 정보의 무결성과 웹 연결의 상대 인증은 검증 대상이 다릅니다.
