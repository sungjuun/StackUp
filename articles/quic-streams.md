---
slug: "quic-streams"
title: "QUIC은 UDP 위에서 어떻게 스트림을 제공할까?"
category: "네트워크"
summary: "QUIC은 UDP 데이터그램 위에서 스트림, 손실 복구, 혼잡 제어와 암호화된 연결을 제공합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["QUIC 스트림","네트워크"]
cover: "dns"
sources:
  - - QUIC 전송
    - 'https://www.rfc-editor.org/rfc/rfc9000.html'
  - - QUIC 손실 감지
    - 'https://www.rfc-editor.org/rfc/rfc9002.html'
  - - HTTP/3
    - 'https://www.rfc-editor.org/rfc/rfc9114.html'
  - - QUIC의 TLS 사용
    - 'https://www.rfc-editor.org/rfc/rfc9001.html'
section: ["web","전송 계층",50]
exercise:
  title: QUIC 스트림 실습
  input: 비교 조건
  labels:
    - 지도 스트림
    - 아이콘 스트림
  scenarios:
    - option: 손실 없음
      stages:
        - action: 두 요청 전송
          why: 서로 다른 스트림 ID를 갖습니다.
          values:
            - 수신 중
            - 수신 중
        - action: 데이터 도착
          why: 두 스트림 모두 필요한 범위를 받습니다.
          values:
            - 표시
            - 표시
    - option: 지도 패킷 손실
      stages:
        - action: 아이콘 먼저 도착
          why: 아이콘은 자신의 스트림 데이터만 받으면 표시할 수 있습니다.
          values:
            - 일부 데이터 대기
            - 표시
        - action: 누락 정보 복구
          why: 빠진 지도 프레임을 새 패킷에 실어 전달합니다.
          values:
            - 표시
            - 표시 유지
review:
  title: QUIC에서 가능한 첫 요청 시점
  requestLabel: 이전 세션 정보와 정책
  resultLabel: HTTP 데이터 전송
  examples:
    - condition: 처음 연결
      input: |-
        이전 세션 정보 없음 
        GET /board
      output: 전송 키 준비 뒤 요청
      explanation: 이전 상태에 의존하는 조기 전송은 사용할 수 없습니다.
    - condition: 재개와 조기 데이터 수락
      input: |-
        유효한 재개 정보 
        조회 early data 허용
      output: |-
        초기 패킷에 조회 가능 
        거부 시 보호된 연결에서 다시 시도
      explanation: 전송 재개와 조기 데이터 수락 조건을 둘 다 만족하는 모델입니다.
widgets:
  udp:
    type: choice
    title: 세 데이터그램을 보낸 뒤
    options:
    - label: 순서 뒤바뀜
      tone: warn
      code: '보냄: #1 #2 #3

        받음: #2 #1 #3'
      note: UDP는 그대로 앱에 넘깁니다. 순서가 중요하면 앱이 번호를 붙여 정렬해야 합니다.
    - label: 유실
      tone: bad
      code: '보냄: #1 #2 #3

        받음: #1 #3'
      note: '#2가 사라진 것을 UDP는 알려 주지 않습니다.'
    - label: 손상
      tone: bad
      code: '#2 체크섬 불일치 → 커널이 폐기

        받음: #1 #3'
      note: 손상 검출은 하지만 복구는 하지 않습니다. 앱 입장에서는 유실과 같습니다.
  uses:
    type: matrix
    title: UDP를 쓰는 이유
    rows:
    - DNS
    - 게임
    - VoIP
    - 라이브 방송
    cols:
    - 메시지 크기
    - 늦은 데이터의 가치
    - 유실 대응
    cells:
    - row: 0
      col: 0
      items:
      - 패킷 1개
      tone: ok
      note: 질의와 응답이 작아 핸드셰이크 비용이 상대적으로 큽니다.
    - row: 0
      col: 1
      items:
      - 유효
      tone: info
      note: 답은 늦어도 필요합니다.
    - row: 0
      col: 2
      items:
      - 타임아웃 후 재질의
      tone: info
      note: 클라이언트가 직접 다시 묻습니다. 응답이 크면 TCP로 전환합니다.
    - row: 1
      col: 0
      items:
      - 작고 잦음
      tone: ok
      note: 초당 수십 번 위치를 보냅니다.
    - row: 1
      col: 1
      items:
      - 없음
      tone: warn
      note: 이미 지나간 위치는 다음 패킷이 덮어씁니다.
    - row: 1
      col: 2
      items:
      - 보간
      - 예측
      tone: warn
      note: 빠진 프레임은 앞뒤 값으로 추정합니다.
    - row: 2
      col: 0
      items:
      - 20ms 단위
      tone: ok
      note: 짧은 오디오 조각을 계속 보냅니다.
    - row: 2
      col: 1
      items:
      - 없음
      tone: warn
      note: 재생 시점이 지난 음성은 버립니다.
    - row: 2
      col: 2
      items:
      - 코덱 은닉
      tone: warn
      note: 짧은 공백은 코덱이 메웁니다.
    - row: 3
      col: 0
      items:
      - 연속 스트림
      tone: ok
      note: WebRTC 기반 저지연 방송은 UDP를 씁니다.
    - row: 3
      col: 1
      items:
      - 낮음
      tone: warn
      note: 지연을 줄이는 것이 우선입니다.
    - row: 3
      col: 2
      items:
      - FEC
      - 선택적 재전송
      tone: info
      note: 중요한 프레임만 다시 요청하거나 오류 정정 부호를 덧붙입니다.
  streams:
    type: choice
    title: 패킷 하나가 유실될 때
    prompt: 스트림 A(HTML), B(지도), C(이미지)를 한 연결로 받는 중 B의 패킷이 유실됐습니다.
    options:
    - label: TCP 한 연결
      tone: bad
      code: '바이트 스트림: A1 B1 C1 [B2 유실] A2 C2 A3

        앱 전달:       A1 B1 C1 ··· 대기 ···

        B2 재전송 도착 → B2 A2 C2 A3 한꺼번에'
      note: TCP는 하나의 순서만 알기 때문에 A와 C도 B2가 올 때까지 막힙니다. 전송 계층의 Head-of-Line 블로킹입니다.
    - label: QUIC 스트림
      tone: ok
      code: '스트림 A: A1 A2 A3  → 바로 전달

        스트림 B: B1 [B2 유실] → B만 대기

        스트림 C: C1 C2     → 바로 전달'
      note: 순서는 스트림별로만 지키므로 B만 재전송을 기다리고 A와 C는 계속 진행합니다.
  http:
    type: choice
    title: HTTP 버전별 전송 계층
    options:
    - label: HTTP/1.1
      code: 'HTTP/1.1

        TLS

        TCP   × 연결 6개(브라우저 제한)'
      note: 연결마다 한 번에 요청 하나. 동시 요청을 위해 연결을 여러 개 엽니다.
    - label: HTTP/2
      tone: warn
      code: 'HTTP/2 (스트림 다중화)

        TLS

        TCP   × 연결 1개'
      note: 요청은 섞어 보내지만 TCP 손실이 모든 스트림을 막습니다.
    - label: HTTP/3
      tone: ok
      code: 'HTTP/3

        QUIC (스트림 + TLS 1.3 내장)

        UDP'
      note: 스트림 독립성이 전송 계층까지 내려왔습니다.
  rtt:
    type: sequence
    title: 첫 요청까지의 왕복
    actors:
    - 클라이언트
    - 서버
    variants:
    - label: TCP + TLS 1.3
      steps:
      - from: 0
        to: 1
        label: SYN
        note: TCP 핸드셰이크 시작.
      - from: 1
        to: 0
        label: SYN-ACK
        note: 1 RTT.
      - from: 0
        to: 1
        label: ACK + ClientHello
        note: TLS 시작.
      - from: 1
        to: 0
        label: ServerHello … Finished
        note: 2 RTT.
      - from: 0
        to: 1
        label: GET /
        tone: warn
        note: 2 RTT 뒤에야 요청이 나갑니다.
    - label: QUIC 첫 연결
      steps:
      - from: 0
        to: 1
        label: Initial (ClientHello)
        note: 전송과 암호화 핸드셰이크를 함께 시작합니다.
      - from: 1
        to: 0
        label: Initial + Handshake
        note: 1 RTT.
      - from: 0
        to: 1
        label: Finished + GET /
        tone: ok
        note: 1 RTT 뒤 요청이 나갑니다.
    - label: QUIC 0-RTT
      steps:
      - from: 0
        to: 1
        label: Initial + 0-RTT GET /
        tone: ok
        note: 이전 세션 정보로 첫 패킷에 요청을 싣습니다.
      - from: 1
        to: 0
        label: 응답
        tone: ok
        note: 서버가 조기 데이터를 받아들이면 1 RTT 만에 응답이 옵니다. 재전송 공격 위험 때문에 안전한 요청에만 씁니다.
pitfalls:
- title: 회사망에서 HTTP/3가 동작하지 않음
  symptom: 일부 네트워크에서만 페이지 로딩이 몇 초 늦거나 HTTP/2로만 접속됩니다.
  cause: 방화벽이 UDP 443을 막아 QUIC 연결이 실패하고 TCP로 되돌아가기까지 시간이 걸렸습니다.
  fix: 서버는 Alt-Svc로 HTTP/3를 광고하되 TCP 경로를 항상 유지하고, 클라이언트의 빠른 폴백을 확인합니다.
- title: 0-RTT로 결제 요청이 두 번 처리됨
  symptom: 재접속 직후 POST가 중복 반영됩니다.
  cause: 0-RTT 데이터는 공격자가 복사해 다시 보낼 수 있어 재전송 보호가 약합니다.
  fix: 서버에서 0-RTT는 안전한 메서드에만 허용하고, 나머지는 425 Too Early로 거절합니다.
- title: UDP 기반 서비스가 로드 밸런서 뒤에서 연결이 끊김
  symptom: 휴대폰 네트워크가 바뀌면 QUIC 연결이 다른 서버로 가서 끊깁니다.
  cause: 로드 밸런서가 IP와 포트로 서버를 고르는데 주소가 바뀌어 다른 서버로 보냈습니다.
  fix: QUIC 연결 ID를 인식하는 로드 밸런서를 쓰거나 연결 ID에 서버 정보를 담아 라우팅합니다.
quiz:
- q: UDP가 기본으로 제공하는 기능은?
  options:
  - 체크섬으로 손상 검출
  - 재전송
  - 순서 보장
  - 혼잡 제어
  answer: 0
  why: UDP는 포트 구분과 체크섬만 제공합니다.
- q: HTTP/2에서 패킷 하나가 유실되면 모든 요청이 멈추는 이유는?
  options:
  - HTTP/2가 요청을 하나씩만 보내서
  - 아래의 TCP가 하나의 바이트 순서만 보장해서
  - TLS가 재협상해서
  - DNS를 다시 조회해서
  answer: 1
  why: TCP는 빠진 바이트가 채워질 때까지 뒤의 데이터를 앱에 넘기지 않습니다.
- q: QUIC이 와이파이에서 LTE로 바뀌어도 연결을 유지할 수 있는 이유는?
  options:
  - 연결 ID로 연결을 식별해서
  - IP 주소를 고정해서
  - TCP로 전환해서
  - DNS TTL이 길어서
  answer: 0
  why: QUIC 연결은 IP·포트가 아닌 연결 ID로 식별됩니다.
- q: 0-RTT 데이터에 POST 결제 요청을 보내면 안 되는 이유는?
  options:
  - 재전송 공격으로 중복 처리될 수 있어서
  - 암호화되지 않아서
  - 크기 제한이 있어서
  - HTTP/3에서 POST를 지원하지 않아서
  answer: 0
  why: 0-RTT 데이터는 복제·재전송될 수 있어 멱등한 요청에만 씁니다.
checks:
- 'UDP 특성: 포트 구분과 체크섬만, 순서·재전송·혼잡 제어 없음'
- 'UDP 사례: DNS, 게임, VoIP, 실시간 방송처럼 작거나 최신성이 중요한 데이터'
- 'QUIC: UDP 위 사용자 공간에서 재전송·혼잡 제어·TLS 1.3을 구현'
- '스트림 독립: 한 스트림의 손실이 다른 스트림을 막지 않아 HoL 블로킹 해소'
- '연결 속도: 첫 연결 1 RTT, 재개 시 0-RTT(멱등 요청만), 연결 ID로 마이그레이션'
---

> **짧은 답변 가이드**  
> QUIC은 UDP 데이터그램 위에서 스트림, 손실 복구, 혼잡 제어와 암호화된 연결을 제공합니다.

## UDP 특성 — 체크섬만 존재, 순서·재전송 보장 없음

UDP가 제공하는 것은 포트로 프로세스를 구분하는 일과 체크섬으로 손상을 검출하는 일 두 가지뿐입니다. 손상된 데이터그램은 버려지고, 유실되거나 순서가 바뀌어도 UDP는 알려 주지 않습니다. 연결 상태도 없어서 서버가 클라이언트마다 기억할 것이 없습니다.

이 단순함은 약점이자 장점입니다. 운영체제 커널에 묶인 TCP와 달리, 필요한 신뢰성을 애플리케이션 공간에서 원하는 방식으로 새로 설계할 수 있는 바탕이 됩니다.

::lab(w:udp)

## UDP 사용 사례 — DNS, 온라인 게임, VoIP, 실시간 스트리밍

UDP를 고르는 이유는 대개 "늦게 온 데이터는 쓸모없다" 또는 "주고받는 양이 아주 작다"입니다. DNS는 질의와 응답이 각각 패킷 하나라 연결 수립 비용이 아깝습니다. 게임과 VoIP는 100ms 전의 위치나 음성을 재전송받는 것보다 최신 패킷으로 넘어가는 편이 낫습니다.

::lab(w:uses)

## QUIC 프로토콜 — UDP 위에서 TCP의 신뢰성 구현

QUIC은 UDP 데이터그램 안에 자기 패킷을 담아 보내면서 재전송, 순서 복원, 흐름·혼잡 제어, TLS 1.3 암호화를 모두 직접 구현합니다. 커널이 아닌 사용자 공간 라이브러리로 동작하므로 브라우저와 서버가 업데이트만으로 개선된 버전을 쓸 수 있습니다.

가장 큰 차이는 한 연결 안에 여러 개의 독립 스트림을 둔다는 점입니다. 순서 보장은 스트림 단위로만 합니다. 한 스트림의 패킷이 유실돼도 다른 스트림의 데이터는 기다리지 않고 앱에 전달됩니다. TCP에서는 바이트 스트림이 하나뿐이라 한 패킷 유실이 뒤의 모든 데이터를 막았습니다.

::lab(w:streams)

여러 스트림 중 지도 데이터를 담은 패킷 하나가 유실됐을 때 다른 스트림이 영향을 받는지 확인해 보세요.

::lab(case)

## HTTP 진화 — HTTP/3 = QUIC 기반

HTTP/1.1은 연결 하나에 요청을 하나씩 처리했고, HTTP/2는 한 TCP 연결 위에 여러 요청을 섞어 보내는 다중화를 도입했습니다. 하지만 HTTP/2도 아래가 TCP라서 패킷 하나가 유실되면 모든 요청이 함께 멈췄습니다. HTTP/3는 전송 계층을 QUIC으로 바꿔 요청마다 독립 스트림을 쓰게 했습니다.

::lab(w:http)

## QUIC이 TCP보다 나은 점 — 연결 수립 속도 비교

TCP+TLS 1.3은 TCP 핸드셰이크 1 RTT, TLS 핸드셰이크 1 RTT를 거쳐야 첫 요청을 보냅니다. QUIC은 전송과 암호화 핸드셰이크를 합쳐 1 RTT면 됩니다. 이전에 접속한 서버라면 저장해 둔 정보로 첫 패킷에 요청을 실어 보내는 0-RTT도 가능합니다. 다만 0-RTT 데이터는 재전송 공격에 노출될 수 있어 GET처럼 반복해도 안전한 요청에만 씁니다.

또 QUIC 연결은 IP와 포트가 아니라 연결 ID로 식별됩니다. 와이파이에서 LTE로 바뀌어 주소가 달라져도 연결을 그대로 이어 갈 수 있습니다(연결 마이그레이션).

::lab(w:rtt)

처음 연결할 때와 재개하면서 조기 데이터가 받아들여질 때 첫 요청을 보낼 수 있는 시점을 비교해 보세요.

::lab(review)

### 0-RTT를 지원하면 모든 쓰기 요청을 보내도 될까?

조기 데이터가 재생될 가능성을 고려해 서버 정책과 작업 계약을 확인해야 합니다.

## 꼬리질문과 해설

### 한 UDP 패킷의 유실은 항상 스트림 하나에만 영향을 줄까?

패킷에 여러 스트림의 프레임이 함께 있으면 여러 스트림의 데이터가 빠질 수 있습니다. 공용 혼잡 윈도우 축소도 스트림 전체에 영향을 줄 수 있습니다.
