---
slug: "port-and-socket"
title: "서버 포트 하나로 여러 연결을 받는 이유는?"
category: "네트워크"
summary: "서버는 수신 소켓으로 새 연결을 받아들인 후 출발지·목적지 IP와 포트 조합으로 개별 TCP 연결을 구분합니다."
minutes: 14
date: "2026-12-09"
published: true
tags: ["포트와 소켓","네트워크"]
cover: "dns"
sources: [["TCP 연결과 소켓","https://www.rfc-editor.org/rfc/rfc9293.html"],["Linux TCP 소켓","https://man7.org/linux/man-pages/man7/tcp.7.html"]]
section: ["web","전송 계층",10]
exercise:
  title: 포트와 소켓 실습
  input: 비교 조건
  labels:
    - 수신 소켓
    - 통신용 연결
  scenarios:
    - option: 같은 기기에서 두 연결
      stages:
        - action: 첫 연결 수락
          why: 같은 443 수신 소켓에서 접속을 받습니다.
          values:
            - '서버:443'
            - '192.0.2.8:51001'
        - action: 두 번째 연결 수락
          why: 클라이언트 포트가 달라 두 연결이 공존합니다.
          values:
            - '서버:443'
            - 51001 · 51002
    - option: 다른 기기에서 두 연결
      stages:
        - action: 첫 연결 수락
          why: 첫 기기가 51001 포트를 사용합니다.
          values:
            - '서버:443'
            - '192.0.2.8:51001'
        - action: 두 번째 연결 수락
          why: 포트가 같아도 클라이언트 IP가 다릅니다.
          values:
            - '서버:443'
            - '192.0.2.8:51001 · 192.0.2.9:51001'
review:
  title: 수신 포트 하나와 통신 소켓
  requestLabel: 시스템 호출
  resultLabel: 수신 구조
  examples:
    - condition: TCP 접속 두 번
      input: 'bind(:8080) → listen → accept → accept'
      output: |-
        수신 FD 3 
        통신 FD 4, FD 5
      explanation: 기존 수신 소켓은 다음 접속을 받을 수 있습니다.
    - condition: UDP 메시지 두 개
      input: 'bind(:8080) → recvfrom → recvfrom'
      output: FD 3으로 두 데이터그램과 발신 주소 수신
      explanation: 한 수신 소켓으로 서로 다른 발신자의 메시지를 읽습니다.
widgets:
  ports:
    type: choice
    title: 포트 범위
    options:
    - label: 0–1023
      badge: Well-known
      tone: info
      code: '22   SSH

        53   DNS

        80   HTTP

        443  HTTPS'
      note: 표준 서비스용입니다. 리눅스에서는 이 범위에 bind하려면 관리자 권한이 필요합니다.
    - label: 1024–49151
      badge: Registered
      tone: ok
      code: '3306  MySQL

        5432  PostgreSQL

        6379  Redis

        8080  HTTP 대체'
      note: 특정 소프트웨어가 관례적으로 쓰는 번호입니다.
    - label: 49152–65535
      badge: Ephemeral
      tone: warn
      code: '클라이언트 connect() →

        OS가 51734 같은 빈 번호를 자동 배정'
      note: 클라이언트 쪽 포트는 보통 이 범위에서 임시로 정해지고 연결이 끝나면 반납됩니다. 리눅스 기본 범위는 32768–60999입니다.
  tuple:
    type: choice
    title: 5-튜플로 연결 구분
    options:
    - label: 연결 A
      code: TCP | 203.0.113.10:443 ↔ 198.51.100.7:51734
      note: 서버(203.0.113.10:443)와 클라이언트 1의 연결입니다.
    - label: 연결 B
      tone: ok
      code: TCP | 203.0.113.10:443 ↔ 198.51.100.7:51735
      note: 같은 클라이언트 컴퓨터의 다른 탭입니다. 원격 포트만 달라도 다른 연결입니다.
    - label: 연결 C
      tone: ok
      code: TCP | 203.0.113.10:443 ↔ 192.0.2.44:51734
      note: 다른 컴퓨터입니다. 원격 포트 번호가 A와 같아도 원격 IP가 다르므로 구분됩니다.
    - label: 같은 튜플
      tone: bad
      code: TCP | 203.0.113.10:443 ↔ 198.51.100.7:51734  (A와 동일)
      note: 다섯 값이 모두 같은 연결은 동시에 존재할 수 없습니다. 이전 연결이 TIME_WAIT로 남아 있으면 같은 조합을 바로 재사용하지 못합니다.
  calls:
    type: sequence
    title: 소켓 API 호출 순서
    actors:
    - 클라이언트 앱
    - 클라이언트 커널
    - 서버 커널
    - 서버 앱
    variants:
    - label: 연결과 통신
      steps:
      - from: 3
        to: 2
        label: socket · bind :8080 · listen
        note: 서버가 8080 포트에서 연결을 받을 준비를 합니다.
      - from: 0
        to: 1
        label: socket · connect
        note: 클라이언트가 서버 주소로 연결을 요청합니다.
      - from: 1
        to: 2
        label: 3-way handshake
        note: 커널끼리 SYN, SYN-ACK, ACK를 주고받습니다. 앱은 관여하지 않습니다.
      - from: 2
        to: 3
        label: accept() → 새 소켓
        tone: ok
        note: 완료된 연결이 대기열에서 꺼내져 새 소켓으로 반환됩니다.
      - from: 0
        to: 3
        label: write → read
        note: 데이터를 주고받습니다.
      - from: 3
        to: 0
        label: write → read
        note: 응답을 보냅니다.
      - from: 0
        to: 3
        label: close
        tone: warn
        note: 연결을 닫습니다. listen 소켓은 그대로 다음 연결을 기다립니다.
  many:
    type: sequence
    title: 443번 포트 하나에 세 연결
    actors:
    - 브라우저 A
    - 브라우저 B
    - 서버 listen :443
    - 서버 연결 소켓들
    variants:
    - label: 접속
      steps:
      - from: 0
        to: 2
        label: connect (src :51734)
        note: A의 첫 탭이 접속합니다.
      - from: 2
        to: 3
        label: 'accept → 소켓 #1'
        tone: ok
        note: 443 ↔ A:51734 연결 소켓이 생깁니다.
      - from: 0
        to: 2
        label: connect (src :51735)
        note: A의 두 번째 탭입니다. OS가 다른 임시 포트를 줬습니다.
      - from: 2
        to: 3
        label: 'accept → 소켓 #2'
        tone: ok
        note: 원격 포트가 달라 새 소켓입니다.
      - from: 1
        to: 2
        label: connect (src :51734)
        note: B는 우연히 A와 같은 포트 번호를 씁니다.
      - from: 2
        to: 3
        label: 'accept → 소켓 #3'
        tone: ok
        note: 원격 IP가 달라 또 다른 연결입니다. 세 소켓 모두 로컬 포트는 443입니다.
  tcpudp:
    type: choice
    title: 서버 코드 비교
    options:
    - label: TCP 서버
      tone: info
      code: "srv = socket(TCP); bind(srv, 8080); listen(srv)\nloop:\n  conn = accept(srv)      # 연결마다 새 소켓\n  data = read(conn)\n  write(conn, reply)\n  close(conn)"
      note: 연결 소켓마다 상대가 정해져 있습니다. 보통 연결마다 스레드나 이벤트 핸들러를 둡니다.
    - label: UDP 서버
      tone: ok
      code: "s = socket(UDP); bind(s, 5353)\nloop:\n  data, addr = recvfrom(s)  # 보낸 사람 주소 포함\n  sendto(s, reply, addr)"
      note: 소켓 하나로 모든 클라이언트를 처리합니다. 누가 보냈는지는 매 메시지마다 주소로 확인합니다.
pitfalls:
- title: 서버 재시작 시 "Address already in use"
  symptom: 서버를 껐다 바로 켜면 bind가 실패합니다.
  cause: 이전 프로세스의 연결이 TIME_WAIT로 남아 있거나 다른 프로세스가 아직 그 포트를 잡고 있습니다.
  fix: 서버 소켓에 SO_REUSEADDR를 설정하고, lsof -i :8080 또는 ss -ltnp로 점유 프로세스를 확인합니다.
- title: 부하가 높을 때 클라이언트 연결이 실패
  symptom: 외부 API를 짧은 연결로 대량 호출하는 서버에서 "Cannot assign requested address" 오류가 납니다.
  cause: 같은 목적지로 연결을 너무 자주 열고 닫아 임시 포트가 TIME_WAIT로 모두 묶였습니다.
  fix: HTTP keep-alive와 커넥션 풀로 연결을 재사용하고, 필요하면 임시 포트 범위를 넓힙니다.
- title: 로컬에서는 되는데 다른 기기에서 접속 불가
  symptom: localhost:3000은 열리는데 같은 네트워크의 휴대폰에서는 접속이 안 됩니다.
  cause: 서버가 127.0.0.1에만 bind되어 있어 외부 인터페이스로 들어온 연결을 받지 않습니다.
  fix: 0.0.0.0(모든 인터페이스)에 bind하고 방화벽에서 포트를 허용합니다. 노출 범위는 의도한 만큼만 엽니다.
quiz:
- q: 서버가 443번 하나로 여러 클라이언트를 구분할 수 있는 이유는?
  options:
  - 포트가 여러 개로 복제되기 때문
  - 클라이언트가 모두 같은 포트를 쓰기 때문
  - 연결이 출발지·목적지 IP와 포트 조합으로 구분되기 때문
  - UDP를 쓰기 때문
  answer: 2
  why: 원격 IP나 포트가 다르면 서로 다른 연결로 구분됩니다.
- q: TCP 서버에서 accept()가 돌려주는 것은?
  options:
  - listen 소켓 자체
  - 클라이언트의 IP 문자열
  - 새 연결 전용 소켓
  - UDP 소켓
  answer: 2
  why: 완료된 연결마다 새 소켓이 생기고 listen 소켓은 계속 대기합니다.
- q: UDP 서버가 응답할 상대를 아는 방법은?
  options:
  - accept로 받은 소켓
  - listen 대기열
  - TCP 헤더의 ACK
  - recvfrom이 돌려준 주소
  answer: 3
  why: UDP는 연결이 없으므로 메시지마다 보낸 사람의 주소를 함께 받습니다.
- q: 클라이언트 쪽 포트는 보통 어떻게 정해지나?
  options:
  - 항상 80
  - 서버가 지정
  - OS가 임시 포트 범위에서 배정
  - IP 주소의 끝자리
  answer: 2
  why: connect 시 OS가 사용하지 않는 임시 포트를 자동으로 고릅니다.
checks:
- '포트: 한 호스트 안에서 프로세스를 구분하는 16비트 번호(잘 알려진·등록·임시)'
- '소켓: 프로토콜 + 로컬 IP·포트 + 원격 IP·포트로 식별되는 통신 끝점'
- '호출 흐름: socket → bind → listen → accept → read/write → close'
- '다중 접속: 원격 IP나 포트가 다르면 다른 연결이라 포트 하나로 수천 연결 처리'
- 'TCP vs UDP 소켓: TCP는 연결마다 소켓, UDP는 소켓 하나로 recvfrom·sendto'
---

> **짧은 답변 가이드**  
> 서버는 수신 소켓으로 새 연결을 받아들인 후 출발지·목적지 IP와 포트 조합으로 개별 TCP 연결을 구분합니다.

## 포트(Port) — 프로세스를 찾아가는 번호

IP 주소는 패킷을 어느 컴퓨터로 보낼지 정하지만, 그 컴퓨터 안에는 웹 서버, DB, SSH 같은 여러 프로세스가 동시에 돌고 있습니다. 포트는 그중 어느 프로세스에 전달할지 가리키는 16비트 번호(0~65535)입니다. IP가 건물 주소라면 포트는 호실 번호입니다.

0~1023은 잘 알려진 포트로 HTTP(80), HTTPS(443), SSH(22) 같은 표준 서비스에 쓰고, 1024~49151은 등록 포트, 그 위는 클라이언트가 연결할 때 OS가 임시로 고르는 동적(에페메랄) 포트입니다.

::lab(w:ports)

## 소켓(Socket) = IP + Port + 프로토콜

소켓은 프로그램이 네트워크와 데이터를 주고받기 위해 OS에 요청해 만드는 통신 끝점입니다. 프로그램은 파일을 읽고 쓰듯 소켓에 read/write하고, OS가 그 아래의 TCP/IP 처리를 맡습니다.

소켓을 구분하는 정보는 프로토콜, 로컬 IP, 로컬 포트, 원격 IP, 원격 포트의 다섯 가지입니다. 이 5-튜플 중 하나라도 다르면 다른 연결입니다.

::lab(w:tuple)

## 소켓 통신 흐름 — socket → bind → listen → accept → read/write → close

서버는 `socket()`으로 소켓을 만들고, `bind()`로 IP와 포트를 붙이고, `listen()`으로 연결을 받을 준비를 합니다. 클라이언트가 `connect()`를 호출하면 커널이 3-way 핸드셰이크를 처리해 완료된 연결을 대기열에 넣습니다. 서버의 `accept()`는 그 대기열에서 연결 하나를 꺼내 새 소켓으로 돌려줍니다.

이후 데이터는 새로 받은 소켓으로 주고받고, 끝나면 `close()`로 닫습니다. 처음 만든 listen 소켓은 계속 다음 연결을 기다립니다.

::lab(w:calls)

## 하나의 포트에 여러 클라이언트가 접속 가능한 이유

서버는 443번 포트 하나만 열었는데 수천 명이 동시에 접속합니다. 가능한 이유는 연결이 5-튜플로 구분되기 때문입니다. 서버 쪽 IP와 포트는 같아도 클라이언트 IP나 포트가 다르면 서로 다른 연결입니다. 같은 컴퓨터에서 탭 두 개를 열어도 OS가 서로 다른 임시 포트를 주므로 구분됩니다.

accept가 돌려준 연결 소켓들은 모두 로컬 포트 443을 공유합니다. 포트는 대기 창구, 소켓은 각각의 대화라고 보면 됩니다.

::lab(w:many)

같은 기기에서 연결 두 개를 열 때와 다른 기기에서 열 때 서버가 각 연결을 어떻게 구분하는지 확인해 보세요.

::lab(case)

## TCP 소켓 vs UDP 소켓

TCP 서버는 listen 소켓 하나와 연결마다 생기는 소켓 여러 개를 가집니다. 각 소켓은 상대가 정해져 있어 그냥 read/write하면 됩니다. UDP 서버는 소켓 하나로 모든 상대와 통신합니다. 연결 개념이 없으므로 `recvfrom()`으로 메시지와 보낸 사람 주소를 함께 받고, `sendto()`로 답할 주소를 매번 지정합니다.

::lab(w:tcpudp)

TCP 접속 두 번과 UDP 메시지 두 개가 서버에서 어떤 소켓으로 처리되는지 비교해 보세요.

::lab(review)

### UDP에서도 connect를 호출할까?

기본 원격 주소를 설정할 수 있습니다. 이 호출은 TCP 핸드셰이크를 만들지 않습니다.

## 꼬리질문과 해설

### 연결마다 서버 포트를 하나 더 열어야 할까?

로컬 포트는 그대로 유지해도 됩니다. 다만 연결 상태, 파일 디스크립터, 버퍼 같은 자원은 연결마다 소비되므로 포트 개수만으로 서버 수용량을 계산하지 않습니다.
