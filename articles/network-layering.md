---
slug: "network-layering"
title: "같은 요청을 계층마다 어떻게 표현할까?"
category: "네트워크"
summary: "OSI와 TCP/IP는 통신 역할을 나눠 설명하는 모델입니다. 보낼 때는 계층별 제어 정보를 붙이고 받을 때는 이를 해석하며 제거합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["OSI와 TCP/IP 계층","네트워크"]
cover: "dns"
checks: ["네트워크 문제는 한 계층만 확인하면 해결될까 설명하기","처리 단위과 의미 있는 정보의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> OSI와 TCP/IP는 통신 역할을 나눠 설명하는 모델입니다. 보낼 때는 계층별 제어 정보를 붙이고 받을 때는 이를 해석하며 제거합니다.

## 동작 원리

OSI는 물리, 데이터 링크, 네트워크, 전송, 세션, 표현, 응용의 일곱 계층을 구분합니다. 흔히 쓰는 인터넷 모델은 링크, 인터넷, 전송, 응용 네 계층으로 묶습니다. TLS처럼 역할이 여러 계층에 걸치는 기술도 있어 이 둘을 완전히 일대일로 대입할 필요는 없습니다.

HTTP 메시지가 TCP 바이트 스트림에 들어가면 전송 계층은 포트와 시퀀스 번호를 처리합니다. IP는 목적지 주소로 전달하고, 이더넷은 같은 링크의 이웃으로 프레임을 보냅니다.

## 조건을 바꿔 비교하기

로컬 상태 페이지의 평문 HTTP/1.1 요청을 예시로 합니다. 실제로는 여러 세그먼트로 나뉠 수 있지만 여기서는 한 세그먼트에 들어간다고 가정합니다. 송신과 수신을 전환하며 언제 포트나 IP 주소를 읽는지 확인하세요.

::lab(case)

## 실무에서 확인하기

TCP 연결만 전달하는 분산 장비와 HTTP 요청을 종료해 전달하는 프록시에는 읽을 수 있는 정보가 다릅니다. 동일 목적 포트가 쓰여도 프록시에서 TLS를 종료하면 경로별 서비스를 선택할 수 있습니다.

::lab(review)

### TLS가 백엔드까지 그대로 이어지면 경로로 분산할 수 있을까?

중간 장치가 HTTP 평문을 해석하지 않는 구성에서는 URL 경로가 그 장치의 입력이 되지 않습니다.

## 꼬리질문과 해설

### 네트워크 문제는 한 계층만 확인하면 해결될까?

증상을 기준으로 범위를 좁힐 수 있습니다. IP까지 도달하지만 TCP 연결이 성립하지 않는 경우에는 수신 포트와 서비스 상태를 함께 확인합니다.
