---
slug: "http-versions"
title: "HTTP 버전이 바뀌면 동시에 받는 파일은 어떻게 달라질까?"
category: "네트워크"
summary: "HTTP 버전에 따라 요청·응답 의미는 이어지지만 연결과 스트림을 관리하는 방식은 달라집니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["HTTP 버전과 다중화","네트워크"]
cover: "dns"
checks: ["HTTP/3면 어떤 네트워크에서도 항상 빠를까 설명하기","이미지 A과 이미지 B의 단계별 변화 비교하기"]
sources:
  - - HTTP/1.1
    - 'https://www.rfc-editor.org/rfc/rfc9112.html'
  - - HTTP/2
    - 'https://www.rfc-editor.org/rfc/rfc9113.html'
  - - HTTP/3
    - 'https://www.rfc-editor.org/rfc/rfc9114.html'
  - - QPACK
    - 'https://www.rfc-editor.org/rfc/rfc9204.html'
section: ["web","HTTP 의미와 전송",70]
exercise:
  title: HTTP 버전과 다중화 실습
  input: 비교 조건
  labels:
    - 이미지 A
    - 이미지 B
  scenarios:
    - option: HTTP/1.1 순차 요청
      stages:
        - action: A를 먼저 요청
          why: 이 모델은 연결 하나와 순차 요청을 사용합니다.
          values:
            - 수신 중
            - 요청 대기
        - action: A의 일부 유실
          why: A 응답이 끝나기 전 B 요청을 보내지 않습니다.
          values:
            - 재전송 대기
            - 요청 대기 유지
    - option: HTTP/2 다중화
      stages:
        - action: 두 스트림 시작
          why: A와 B가 한 TCP 연결에서 별도 HTTP 스트림으로 전송됩니다.
          values:
            - 수신 중
            - 수신 중
        - action: 앞선 TCP 바이트 유실
          why: B 프레임의 바이트가 와도 TCP의 연속 범위에 구멍이 있습니다.
          values:
            - 재전송 대기
            - TCP 전달 대기
    - option: HTTP/3 다중화
      stages:
        - action: 두 스트림 시작
          why: 각 응답은 별도 QUIC 스트림을 씁니다.
          values:
            - 수신 중
            - 수신 중
        - action: A 데이터만 유실
          why: B 스트림의 데이터가 온전히 도착한 조건입니다.
          values:
            - 재전송 대기
            - 표시
review:
  title: HTTP/3 헤더가 디코딩을 기다릴 때
  requestLabel: QPACK 참조
  resultLabel: 수신 결과
  examples:
    - condition: 정적 참조
      input: |-
        이미 알고 있는 정적 항목 참조 
        동적 갱신 미도착
      output: 헤더 디코딩 가능
      explanation: 이 헤더는 미도착한 정보에 의존하지 않습니다.
    - condition: 동적 참조
      input: |-
        동적 항목 7을 참조 
        테이블에 항목 7 없음
      output: 항목 7을 받기까지 대기
      explanation: 독립된 스트림이어도 필요한 압축 정보는 기다립니다.
---

> **짧은 답변 가이드**  
> HTTP 버전에 따라 요청·응답 의미는 이어지지만 연결과 스트림을 관리하는 방식은 달라집니다.

## 동작 원리

HTTP/1.1의 한 연결에서는 파이프라이닝을 쓰더라도 응답 순서 제약이 있고, 브라우저는 여러 연결을 사용할 수 있습니다. HTTP/2는 한 TCP 연결에서 여러 스트림의 프레임을 섞어 보낼 수 있습니다. TCP 바이트가 빠지면 이후 바이트 전달이 대기하므로 독립 스트림도 영향을 받습니다. HTTP/3는 QUIC의 스트림을 사용해 해당 종류의 스트림 간 대기를 줄입니다.

## 조건을 바꿔 비교하기

상품 이미지 A의 조각이 빠졌고 B 데이터는 뒤이어 도착했다고 가정합니다. 같은 연결 하나를 쓰는 모델입니다. 조건 세 개를 바꿔 B가 어떤 이유로 먼저 표시되거나 대기하는지 비교하세요. 실제 브라우저의 요청 우선순위나 서버 속도는 계산하지 않습니다.

::lab(case)

## 실무에서 확인하기

HPACK은 HTTP/2 연결에서 동적 테이블을 사용할 수 있습니다. QPACK은 HTTP/3에서 갱신을 별도 스트림으로 전달합니다. 동적 참조를 사용한 헤더는 그 항목을 받기 전에 디코딩할 수 없는 경우가 남습니다.

::lab(review)

### HTTP/3의 모든 스트림은 항상 독립적으로 진행할까?

TCP 레벨의 순서 대기는 없지만 헤더 압축 상태와 같은 프로토콜 의존성, 공유 혼잡 윈도우가 영향을 줍니다.

## 꼬리질문과 해설

### HTTP/3면 어떤 네트워크에서도 항상 빠를까?

UDP 경로 지원, 연결 재사용 여부, 손실 분포, 서버 자원에 따라 달라집니다. 비교할 때 같은 페이지와 가능한 한 같은 네트워크 조건의 실측을 사용합니다.
