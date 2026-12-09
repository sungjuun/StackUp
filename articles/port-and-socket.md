---
slug: "port-and-socket"
title: "서버 포트 하나로 여러 연결을 받는 이유는?"
category: "네트워크"
summary: "서버는 수신 소켓으로 새 연결을 받아들인 후 출발지·목적지 IP와 포트 조합으로 개별 TCP 연결을 구분합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["포트와 소켓","네트워크"]
cover: "dns"
checks: ["연결마다 서버 포트를 하나 더 열어야 할까 설명하기","수신 소켓과 통신용 연결의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 서버는 수신 소켓으로 새 연결을 받아들인 후 출발지·목적지 IP와 포트 조합으로 개별 TCP 연결을 구분합니다.

## 동작 원리

수신 소켓은 어떤 로컬 주소와 포트에서 접속을 받을지 정합니다. 접속이 성립하면 accept는 통신용 소켓을 돌려주고, 수신 소켓은 계속 다른 접속을 받습니다. 동일한 서버 IP와 포트로 연결되어도 클라이언트 IP 또는 포트가 다르면 커널이 별개 연결로 전달할 수 있습니다.

## 조건을 바꿔 비교하기

두 요청이 서버의 443 포트로 들어옵니다. 첫 번째 조건은 한 기기에서 다른 임시 포트 두 개를 쓰고, 두 번째는 서로 다른 IP의 기기가 같은 포트 번호를 씁니다. 두 경우 모두 수신 소켓과 실제 통신용 소켓 수를 비교하세요.

::lab(case)

## 실무에서 확인하기

bind는 로컬 주소를 정합니다. TCP 서버는 listen 뒤 accept로 개별 연결용 소켓을 받습니다. UDP 수신 소켓은 연결별 accept 없이 데이터그램과 발신자 주소를 읽을 수 있습니다.

::lab(review)

### UDP에서도 connect를 호출할까?

기본 원격 주소를 설정할 수 있습니다. 이 호출은 TCP 핸드셰이크를 만들지 않습니다.

## 꼬리질문과 해설

### 연결마다 서버 포트를 하나 더 열어야 할까?

로컬 포트는 그대로 유지해도 됩니다. 다만 연결 상태, 파일 디스크립터, 버퍼 같은 자원은 연결마다 소비되므로 포트 개수만으로 서버 수용량을 계산하지 않습니다.
