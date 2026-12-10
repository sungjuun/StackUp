---
slug: tcp-handshake
title: TCP는 연결을 열 때 왜 세 번, 닫을 때 왜 네 번 주고받을까?
category: 네트워크
summary: SYN·ACK·FIN의 시퀀스 번호를 따라가며 TCP 연결 수립과 양방향 종료를 비교합니다.
minutes: 13
date: "2026-12-09"
published: true
tags: [TCP, SYN, FIN, 핸드셰이크, TIME-WAIT, 연결 수립]
cover: dns
sources:
  - [RFC 9293 · TCP 연결 수립, "https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5"]
  - [RFC 9293 · TCP 연결 종료, "https://www.rfc-editor.org/rfc/rfc9293.html#section-3.6"]
review:
  title: SYN 뒤의 연결 상태 읽기
  requestLabel: 관측한 세그먼트
  resultLabel: 연결 결과
  examples:
    - condition: 수립 성공
      input: 'SYN → SYN, ACK → ACK'
      output: |-
        ESTABLISHED 
        앱 데이터 가능
      explanation: 양쪽 초기 번호를 확인한 상태입니다.
    - condition: 닫힌 포트 예시
      input: 'SYN → RST, ACK'
      output: |-
        연결 거절 
        HTTP 요청 단계 미도달
      explanation: 이 예제의 원격 TCP가 해당 포트를 받지 않습니다.
    - condition: 응답 관측 없음
      input: SYN → 대기 → SYN 재전송
      output: |-
        수립 대기 
        경로 양단의 캡처 필요
      explanation: 레이어를 분리해 SYN 도착 여부와 응답 송신을 확인합니다.
widgets:
  open:
    type: sequence
    title: 3-way handshake와 상태
    actors:
    - 클라이언트
    - 서버
    variants:
    - label: 연결 수립
      steps:
      - from: 1
        to: 1
        label: LISTEN
        note: 서버는 포트를 열고 기다립니다.
      - from: 0
        to: 1
        label: SYN seq=1000
        note: 클라이언트 상태 SYN_SENT. ISN은 무작위로 고릅니다.
      - from: 1
        to: 0
        label: SYN+ACK seq=5000 ack=1001
        note: 서버 상태 SYN_RECEIVED. 클라이언트 번호 다음(1001)을 기대한다고 알립니다.
      - from: 0
        to: 1
        label: ACK ack=5001
        tone: ok
        note: 양쪽 모두 ESTABLISHED. 이제 seq=1001부터 데이터를 보냅니다.
  twoway:
    type: sequence
    title: 2-way였다면
    actors:
    - 클라이언트
    - 네트워크
    - 서버
    variants:
    - label: 늦게 도착한 옛 SYN
      steps:
      - from: 0
        to: 1
        label: 옛 SYN (지연)
        note: 몇 초 전 보낸 SYN이 네트워크에서 늦게 도착합니다. 클라이언트는 이미 포기했습니다.
      - from: 1
        to: 2
        label: SYN 도착
        note: 서버는 새 연결 요청으로 받습니다.
      - from: 2
        to: 0
        label: SYN+ACK
        note: 2-way라면 여기서 서버가 ESTABLISHED가 되어 자원을 잡고 기다립니다.
      - from: 0
        to: 2
        label: RST
        tone: ok
        note: 3-way에서는 클라이언트가 모르는 연결이라 RST로 거절합니다. 서버는 반쯤 열린 상태를 정리합니다.
  close:
    type: sequence
    title: 4-way handshake
    actors:
    - 클라이언트
    - 서버
    variants:
    - label: 정상 종료
      steps:
      - from: 0
        to: 1
        label: FIN
        note: 클라이언트는 더 보낼 게 없습니다. FIN_WAIT_1.
      - from: 1
        to: 0
        label: ACK
        note: 서버 CLOSE_WAIT. 클라이언트 FIN_WAIT_2. 서버는 아직 보낼 수 있습니다.
      - from: 1
        to: 0
        label: 남은 데이터
        note: half-close 상태에서 서버가 마저 보냅니다.
      - from: 1
        to: 0
        label: FIN
        note: 서버도 다 보냈습니다. LAST_ACK.
      - from: 0
        to: 1
        label: ACK
        tone: ok
        note: 서버 CLOSED. 클라이언트는 TIME_WAIT로 들어갑니다.
  timewait:
    type: choice
    title: TIME_WAIT가 없다면
    options:
    - label: 마지막 ACK 유실
      tone: warn
      code: 'C → S  ACK   (유실)

        S → C  FIN   (재전송)

        TIME_WAIT 있음: C가 ACK 재전송 → S 정상 종료

        TIME_WAIT 없음: C가 RST 응답  → S 오류로 종료'
      note: 기다리는 동안 소켓 정보가 남아 있어 재전송된 FIN에 제대로 답할 수 있습니다.
    - label: 같은 포트 재사용
      tone: bad
      code: '옛 연결 A:51000 ↔ S:443  (늦은 패킷 seq=8000 떠도는 중)

        새 연결 A:51000 ↔ S:443  (즉시 재사용)

        → 늦은 패킷이 새 연결 데이터로 섞일 위험'
      note: 2MSL을 기다리면 옛 패킷이 네트워크에서 모두 사라집니다.
    - label: TIME_WAIT 과다
      tone: info
      code: '$ ss -tan state time-wait | wc -l

        28000'
      note: 짧은 요청마다 연결을 새로 열면 쌓입니다. 연결 재사용이 근본 해결책입니다.
  rst:
    type: choice
    title: SYN 이후 관측 결과
    options:
    - label: 수립 성공
      tone: ok
      code: '→ SYN

        ← SYN+ACK

        → ACK'
      note: 서버 프로세스가 포트를 듣고 있고 경로도 열려 있습니다.
    - label: 닫힌 포트
      tone: bad
      code: '→ SYN

        ← RST+ACK

        앱: ECONNREFUSED (즉시)'
      note: 호스트는 살아 있지만 해당 포트를 듣는 프로세스가 없습니다. 응답이 바로 옵니다.
    - label: 응답 없음
      tone: warn
      code: '→ SYN

        → SYN (1s 후 재전송)

        → SYN (3s 후 재전송)

        앱: ETIMEDOUT'
      note: 방화벽이 버렸거나 경로·호스트 문제입니다. 한쪽 캡처만으로는 원인을 단정할 수 없습니다.
checks:
- '3-way: SYN → SYN+ACK → ACK로 양쪽 초기 순서 번호를 교환·확인'
- '3번인 이유: 양방향 번호 확인 + 늦게 도착한 옛 SYN을 RST로 거절'
- '4-way: 방향마다 FIN과 ACK, 상대는 half-close 상태에서 남은 데이터 전송 가능'
- 'TIME_WAIT: 2MSL 대기로 마지막 ACK 재전송과 옛 패킷 혼입 방지'
- 'RST vs 무응답: RST는 즉시 거절(닫힌 포트), 무응답은 SYN 재전송 후 타임아웃'
---

> **짧은 답변 가이드**  
> 연결을 열 때는 양쪽이 자기 초기 시퀀스 번호를 알리고 상대가 받았음을 확인합니다. 닫을 때는 각 방향의 송신을 독립적으로 끝내므로 두 FIN과 각각의 ACK가 오갈 수 있습니다.

## 3-way Handshake — 연결 수립의 3단계

클라이언트는 무작위로 고른 초기 순서 번호(ISN)를 담아 SYN을 보내고 SYN_SENT 상태가 됩니다. 서버는 그 번호에 1을 더한 값을 확인 번호로 하고, 자기 ISN을 담아 SYN-ACK을 보냅니다. 클라이언트가 서버 번호에 1을 더해 ACK하면 양쪽 모두 ESTABLISHED가 됩니다.

핸드셰이크의 목적은 "서로의 시작 번호를 알고, 상대가 그것을 받았음을 확인하는 것"입니다. 이후 모든 바이트는 이 번호를 기준으로 셉니다.

::lab(w:open)

브라우저가 서버 포트로 연결을 요청하는 과정을 단계별로 넘기며 상태 변화를 확인해 보세요.

::lab(tcp)

## 왜 2-way가 아닌 3-way인가?

양방향 통신이라 두 방향 모두 시작 번호를 확인받아야 합니다. 클라이언트 번호는 SYN-ACK으로 확인되지만, 서버 번호는 마지막 ACK가 있어야 확인됩니다. 서버의 SYN과 클라이언트에 대한 ACK를 한 패킷에 합쳤기 때문에 네 번이 아니라 세 번입니다.

두 번으로 끝내면 네트워크에 늦게 떠돌던 옛 SYN이 도착했을 때 서버가 바로 연결을 열어 버립니다. 세 번째 단계가 있으면 클라이언트가 "그런 연결을 요청한 적 없다"며 RST로 거절할 수 있습니다.

::lab(w:twoway)

## 4-way Handshake — 연결 종료의 4단계

TCP 연결은 두 방향이 독립적이라 닫을 때도 방향마다 따로 닫습니다. 먼저 끝내는 쪽이 FIN을 보내면 상대는 ACK로 받았다고 알립니다. 하지만 상대는 아직 보낼 데이터가 남아 있을 수 있어서(half-close) 다 보낸 뒤에야 자기 FIN을 보냅니다. 처음 쪽이 그 FIN에 ACK하면 끝납니다.

보낼 데이터가 없으면 ACK와 FIN을 합쳐 세 번에 끝나기도 합니다.

::lab(w:close)

## TIME_WAIT — 왜 즉시 닫지 않는가?

마지막 ACK를 보낸 쪽은 곧바로 사라지지 않고 TIME_WAIT 상태로 2MSL(패킷 최대 수명의 두 배, 보통 수십 초~2분) 동안 기다립니다. 마지막 ACK가 유실되면 상대가 FIN을 다시 보낼 텐데, 그때 다시 ACK해 줄 수 있어야 하기 때문입니다. 또 같은 포트 조합으로 새 연결을 열었을 때 이전 연결의 늦은 패킷이 섞이는 것도 막아 줍니다.

짧은 연결을 대량으로 여닫는 서버나 클라이언트에서는 TIME_WAIT 소켓이 쌓여 포트가 모자랄 수 있습니다. 해결책은 대개 연결 재사용(keep-alive, 커넥션 풀)입니다.

::lab(w:timewait)

## 비정상 종료 — RST 패킷

RST는 "이 연결은 즉시 끝"이라는 신호입니다. 닫힌 포트로 SYN이 오면 운영체제가 RST로 답하고, 클라이언트는 "Connection refused"를 받습니다. 프로세스가 비정상 종료되거나, 버퍼에 읽지 않은 데이터가 남은 채 소켓을 닫거나, 방화벽이 연결을 끊을 때도 RST가 납니다.

반대로 아무 응답도 없으면 클라이언트는 SYN을 몇 번 재전송한 뒤 타임아웃합니다. 거절(RST)과 무응답(타임아웃)은 원인이 다르므로 구분해서 봐야 합니다.

::lab(w:rst)

SYN 뒤 연결이 수립될 때, RST가 돌아올 때, 아무 응답이 없을 때 관측 결과를 비교해 보세요.

::lab(review)

### 앱에 요청 로그가 없으니 HTTP 핸들러 문제라고 볼 수 있을까?

접속 수립 전에 실패했다면 HTTP 요청이 핸들러까지 가지 않았을 수 있습니다. TCP 수립 여부를 먼저 확인합니다.

## 꼬리질문과 해설

### 마지막 ACK를 잃으면 양쪽 상태는 어떻게 될까?

서버는 ACK를 받기 전까지 연결 수립을 완료하지 못해 SYN과 ACK가 담긴 세그먼트를 다시 보낼 수 있습니다. 클라이언트의 ACK 또는 적절한 후속 데이터가 도달하면 서버가 연결 수립을 마칩니다.

### RST는 FIN과 같은 정상 종료인가?

RST는 연결을 즉시 중단시키는 신호입니다. FIN처럼 양쪽이 남은 데이터를 마저 보내며 각 송신을 닫는 절차가 아닙니다.
