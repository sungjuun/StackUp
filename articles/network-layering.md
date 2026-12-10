---
slug: "network-layering"
title: "같은 요청을 계층마다 어떻게 표현할까?"
category: "네트워크"
summary: "OSI와 TCP/IP는 통신 역할을 나눠 설명하는 모델입니다. 보낼 때는 계층별 제어 정보를 붙이고 받을 때는 이를 해석하며 제거합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["OSI와 TCP/IP 계층","네트워크"]
cover: "dns"
sources: [["OSI 참조 모델","https://www.itu.int/rec/T-REC-X.200/en"],["TCP/IP 호스트 계층","https://www.rfc-editor.org/rfc/rfc1122.html"]]
section: ["web","네트워크 기초",20]
exercise:
  title: OSI와 TCP/IP 계층 실습
  input: 비교 조건
  labels:
    - 처리 단위
    - 의미 있는 정보
  scenarios:
    - option: 송신
      stages:
        - action: HTTP 작성
          why: 애플리케이션이 요청 줄과 헤더를 만듭니다.
          values:
            - HTTP 메시지
            - GET /ready
        - action: 전송과 라우팅
          why: TCP와 IP의 정보가 더해집니다.
          values:
            - IP 패킷 속 TCP 세그먼트
            - 포트 · 목적 IP
        - action: 링크 전송
          why: 다음 홉 주소를 포함한 프레임으로 보냅니다.
          values:
            - 이더넷 프레임
            - 링크 계층 목적지
    - option: 수신
      stages:
        - action: 프레임 읽기
          why: 링크 정보가 처리되고 IP 패킷이 넘어갑니다.
          values:
            - IP 패킷
            - 수신 인터페이스
        - action: 전송 정보 읽기
          why: 목적지 포트에 해당하는 연결을 찾아 바이트를 전달합니다.
          values:
            - TCP 스트림
            - 서버 포트
        - action: HTTP 해석
          why: 서버가 요청 줄을 읽어 핸들러를 선택합니다.
          values:
            - HTTP 메시지
            - GET /ready
review:
  title: 분산 장비가 보는 요청 정보
  requestLabel: 연결 설정
  resultLabel: 분산 기준
  examples:
    - condition: TCP 전달
      input: |-
        TCP :443 
        TLS는 백엔드에서 종료
      output: |-
        연결 정보로 백엔드 선택 
        HTTP 경로 사용 불가
      explanation: 분산 장치가 암호화된 본문이나 요청 줄을 읽지 않습니다.
    - condition: HTTP 전달
      input: |-
        프록시에서 TLS 종료 
        GET /reports
      output: /reports → 보고서 서비스
      explanation: HTTP 요청을 해석한 장치가 경로에 따라 목적지를 구분합니다.
widgets:
  why:
    type: choice
    title: 한 계층만 바뀔 때
    options:
    - label: 와이파이 → LTE
      tone: ok
      code: '응용  HTTP        그대로

        전송  TCP         그대로 (새 연결)

        인터넷 IP          주소만 변경

        링크  802.11 → LTE  교체'
      note: 아래 계층이 바뀌어도 위 계층의 코드는 그대로 동작합니다.
    - label: HTTP/1.1 → HTTP/2
      tone: ok
      code: '응용  HTTP/1.1 → HTTP/2  교체

        전송  TCP               그대로

        인터넷 IP               그대로

        링크  이더넷            그대로'
      note: 응용 계층만 바뀌므로 라우터와 스위치는 아무것도 몰라도 됩니다.
  osi:
    type: choice
    title: OSI 7계층
    prompt: 계층을 고르면 역할과 대표 프로토콜이 보입니다.
    options:
    - label: 7 응용
      badge: HTTP · DNS · SMTP
      tone: info
      note: 사용자 프로그램이 쓰는 서비스를 정의합니다. 요청과 응답의 의미가 여기서 결정됩니다.
    - label: 6 표현
      badge: 인코딩 · 압축 · 암호화
      note: 데이터 형식을 맞춥니다. UTF-8, JPEG, TLS 암호화가 이 역할로 설명됩니다.
    - label: 5 세션
      badge: 대화 관리
      note: 연결의 시작과 끝, 재개를 관리합니다. 현대 프로토콜에서는 응용이나 TLS 세션 재개가 대신합니다.
    - label: 4 전송
      badge: TCP · UDP
      tone: warn
      note: 포트로 프로세스를 구분하고, TCP라면 신뢰성과 흐름 제어를 제공합니다.
    - label: 3 네트워크
      badge: IP · ICMP
      tone: ok
      note: IP 주소로 서로 다른 네트워크 사이의 경로를 정합니다. 라우터의 영역입니다.
    - label: 2 데이터 링크
      badge: Ethernet · Wi-Fi
      tone: ok
      note: 같은 네트워크 안에서 MAC 주소로 다음 장치까지 전달하고 오류를 검출합니다. 스위치의 영역입니다.
    - label: 1 물리
      badge: 신호 · 케이블
      note: 0과 1을 전압, 빛, 전파로 바꿉니다. 허브와 케이블이 여기에 속합니다.
  map:
    type: matrix
    title: OSI ↔ TCP/IP 매핑
    rows:
    - TCP/IP 응용
    - TCP/IP 전송
    - TCP/IP 인터넷
    - TCP/IP 링크
    cols:
    - OSI 계층
    - 대표 프로토콜
    cells:
    - row: 0
      col: 0
      items:
      - 7 응용
      - 6 표현
      - 5 세션
      tone: info
      note: 세 계층의 일을 애플리케이션 프로토콜이 한꺼번에 맡습니다.
    - row: 0
      col: 1
      items:
      - HTTP
      - DNS
      - TLS
      tone: info
      note: TLS는 TCP 위, HTTP 아래에 놓이지만 TCP/IP 모델에서는 응용 쪽으로 묶습니다.
    - row: 1
      col: 0
      items:
      - 4 전송
      tone: warn
      note: 두 모델이 일대일로 대응합니다.
    - row: 1
      col: 1
      items:
      - TCP
      - UDP
      - QUIC*
      tone: warn
      note: QUIC은 UDP 위에서 전송 계층 기능을 구현합니다.
    - row: 2
      col: 0
      items:
      - 3 네트워크
      tone: ok
      note: IP 주소와 라우팅의 계층입니다.
    - row: 2
      col: 1
      items:
      - IPv4
      - IPv6
      - ICMP
      tone: ok
      note: ping은 ICMP를 사용합니다.
    - row: 3
      col: 0
      items:
      - 2 데이터 링크
      - 1 물리
      note: 하드웨어와 드라이버가 처리하는 부분입니다.
    - row: 3
      col: 1
      items:
      - Ethernet
      - Wi-Fi
      - ARP
      note: ARP는 IP와 MAC을 잇는 다리 역할을 합니다.
  encap:
    type: sequence
    title: GET /index.html이 전선에 오르기까지
    actors:
    - 응용
    - 전송
    - 인터넷
    - 링크
    variants:
    - label: 송신 (캡슐화)
      steps:
      - from: 0
        to: 1
        label: '[HTTP]'
        note: '메시지: GET /index.html HTTP/1.1 ...'
      - from: 1
        to: 2
        label: '[TCP|HTTP]'
        note: '세그먼트: 출발·도착 포트(51000→443)와 순서 번호를 붙입니다.'
      - from: 2
        to: 3
        label: '[IP|TCP|HTTP]'
        note: '패킷: 출발·도착 IP 주소와 TTL을 붙입니다.'
      - from: 3
        to: 3
        label: '[ETH|IP|TCP|HTTP|FCS]'
        tone: ok
        note: '프레임: 다음 홉의 MAC 주소와 오류 검사용 FCS를 붙여 신호로 내보냅니다.'
    - label: 수신 (역캡슐화)
      steps:
      - from: 3
        to: 2
        label: ETH 제거
        note: 목적지 MAC이 자기 것인지, FCS가 맞는지 확인하고 벗깁니다.
      - from: 2
        to: 1
        label: IP 제거
        note: 목적지 IP가 자기 것인지 확인하고, 프로토콜 번호(6=TCP)를 보고 올립니다.
      - from: 1
        to: 0
        label: TCP 제거
        note: 목적지 포트 443을 듣는 소켓을 찾아 순서대로 바이트를 넘깁니다.
      - from: 0
        to: 0
        label: HTTP 해석
        tone: ok
        note: 웹 서버가 요청 줄과 헤더를 읽고 처리합니다.
  lb:
    type: choice
    title: L4와 L7 로드 밸런서
    options:
    - label: L4
      badge: IP + 포트
      tone: info
      facts:
      - - 보는 정보
        - IP, 포트
      - - 분배 단위
        - TCP 연결
      - - TLS
        - 그대로 통과
      - - 비용
        - 낮음
      code: '10.0.0.5:51000 → VIP:443

        해시(출발 IP, 포트) → 서버 B

        (URL, 쿠키는 보이지 않음)'
      note: 패킷 헤더만 보고 연결 전체를 한 서버로 보냅니다. 대량 트래픽을 싸게 나눌 수 있습니다.
    - label: L7
      badge: HTTP 내용
      tone: warn
      facts:
      - - 보는 정보
        - 경로, 헤더, 쿠키
      - - 분배 단위
        - HTTP 요청
      - - TLS
        - 종료 후 해석
      - - 비용
        - 높음
      code: 'GET /api/orders  → api 서버 그룹

        GET /images/a.png → 정적 서버 그룹

        Cookie: canary=1 → v2 서버'
      note: 요청 내용을 보고 경로별 라우팅, Canary, 헤더 추가 같은 일을 할 수 있습니다.
checks:
- '계층화 이유: 각 계층이 아래 계층 기능만 믿고 독립적으로 교체·디버깅 가능'
- 'OSI 7계층: 물리, 데이터 링크, 네트워크, 전송, 세션, 표현, 응용'
- 'TCP/IP 매핑: OSI 5~7 → 응용, 4 → 전송, 3 → 인터넷, 1~2 → 링크'
- '캡슐화: 메시지 → 세그먼트 → 패킷 → 프레임, 수신 측은 역순으로 헤더 제거'
- 'L4 vs L7 LB: L4는 IP·포트로 연결 분배, L7은 HTTP 경로·헤더로 요청 분배'
---

> **짧은 답변 가이드**  
> OSI와 TCP/IP는 통신 역할을 나눠 설명하는 모델입니다. 보낼 때는 계층별 제어 정보를 붙이고 받을 때는 이를 해석하며 제거합니다.

## 왜 계층을 나누는가

통신에는 비트를 전기 신호로 바꾸는 일부터 사용자의 요청을 해석하는 일까지 수많은 문제가 얽혀 있습니다. 이를 계층으로 나누면 각 계층은 바로 아래 계층이 제공하는 기능만 믿고 자기 문제에 집중할 수 있습니다. HTTP는 TCP가 바이트를 순서대로 전달한다는 것만 알면 되고, 그 아래가 와이파이인지 광케이블인지는 몰라도 됩니다.

덕분에 한 계층을 바꿔도 다른 계층은 그대로입니다. 유선에서 LTE로 바꿔도 브라우저 코드는 수정할 필요가 없습니다. 장애를 찾을 때도 "어느 계층까지 정상인가"로 범위를 좁힐 수 있습니다.

::lab(w:why)

## OSI 7계층 — 각 계층의 역할

OSI 모델은 통신을 일곱 단계로 나눈 참조 모델입니다. 아래에서부터 물리(신호), 데이터 링크(같은 네트워크 안 전달, MAC), 네트워크(네트워크 간 경로, IP), 전송(프로세스 간 전달, TCP/UDP), 세션(대화 관리), 표현(인코딩·암호화), 응용(HTTP 같은 서비스) 계층입니다.

실제 프로토콜이 이 칸에 정확히 맞아떨어지지는 않습니다. TLS는 세션과 표현 계층에 걸쳐 있다고 보기도 합니다. OSI는 구현보다는 문제를 설명하고 대화할 때 쓰는 공통 언어에 가깝습니다.

::lab(w:osi)

## TCP/IP 4계층 — OSI와의 매핑

실제 인터넷은 TCP/IP 모델로 동작합니다. 링크(네트워크 접근), 인터넷, 전송, 응용의 네 계층이며, OSI의 1~2계층이 링크에, 5~7계층이 응용 하나에 묶입니다. 세션 관리와 인코딩은 애플리케이션이 알아서 처리한다는 실용적 선택입니다.

::lab(w:map)

## 캡슐화와 역캡슐화 — 헤더가 쌓이고 벗겨지는 과정

보내는 쪽에서는 위 계층의 데이터를 아래 계층이 자기 헤더로 감쌉니다. HTTP 메시지에 TCP 헤더가 붙어 세그먼트가 되고, IP 헤더가 붙어 패킷이 되고, 이더넷 헤더와 트레일러가 붙어 프레임이 됩니다. 받는 쪽은 반대로 아래에서부터 헤더를 하나씩 확인하고 벗겨 위로 올립니다.

중간 라우터는 프레임을 벗겨 IP 헤더까지만 보고 다음 홉을 정한 뒤, 새 링크에 맞는 프레임으로 다시 감쌉니다. TCP와 HTTP 내용은 건드리지 않습니다.

::lab(w:encap)

송신 쪽과 수신 쪽에서 계층을 지날 때마다 데이터 모양이 어떻게 바뀌는지 단계별로 확인해 보세요.

::lab(case)

## 계층별 장비와 PDU — L4 vs L7 로드밸런서

각 계층의 데이터 단위(PDU)는 이름이 다릅니다. 물리 계층은 비트, 링크 계층은 프레임, 네트워크 계층은 패킷, 전송 계층은 세그먼트(UDP는 데이터그램), 응용 계층은 메시지입니다. 장비도 어디까지 읽느냐로 나뉩니다. 스위치는 L2, 라우터는 L3까지 봅니다.

로드 밸런서는 이 차이가 실무에서 드러나는 대표 예입니다. L4 로드 밸런서는 IP와 포트만 보고 연결 단위로 나눕니다. 빠르지만 URL을 모릅니다. L7 로드 밸런서는 HTTP를 해석해 경로, 헤더, 쿠키로 요청마다 다른 서버에 보낼 수 있지만 TLS를 풀고 메시지를 읽는 비용이 듭니다.

::lab(w:lb)

TCP 수준에서 전달하는 장비와 HTTP 수준에서 전달하는 장비가 각각 어떤 정보를 볼 수 있는지 비교해 보세요.

::lab(review)

### TLS가 백엔드까지 그대로 이어지면 경로로 분산할 수 있을까?

중간 장치가 HTTP 평문을 해석하지 않는 구성에서는 URL 경로가 그 장치의 입력이 되지 않습니다.

## 꼬리질문과 해설

### 네트워크 문제는 한 계층만 확인하면 해결될까?

증상을 기준으로 범위를 좁힐 수 있습니다. IP까지 도달하지만 TCP 연결이 성립하지 않는 경우에는 수신 포트와 서비스 상태를 함께 확인합니다.
