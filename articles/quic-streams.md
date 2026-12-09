---
slug: "quic-streams"
title: "QUIC은 UDP 위에서 어떻게 스트림을 제공할까?"
category: "네트워크"
summary: "QUIC은 UDP 데이터그램 위에서 스트림, 손실 복구, 혼잡 제어와 암호화된 연결을 제공합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["QUIC 스트림","네트워크"]
cover: "dns"
checks: ["한 UDP 패킷의 유실은 항상 스트림 하나에만 영향을 줄까 설명하기","지도 스트림과 아이콘 스트림의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> QUIC은 UDP 데이터그램 위에서 스트림, 손실 복구, 혼잡 제어와 암호화된 연결을 제공합니다.

## 동작 원리

QUIC 패킷 안의 STREAM 프레임은 스트림 ID와 스트림 내 오프셋을 가집니다. 수신자는 각 스트림의 데이터를 따로 정렬할 수 있습니다. 한 스트림에 필요한 데이터가 빠져도 다른 스트림의 완료를 항상 막지는 않습니다. 손실된 패킷을 같은 번호로 다시 보내는 대신 아직 필요한 정보를 새 패킷에 담습니다.

## 조건을 바꿔 비교하기

화면이 지도와 아이콘을 두 스트림에서 요청합니다. 패킷 하나에는 지도 조각만 들어 있다고 가정하고 유실 여부를 전환하세요. 두 스트림이 한 경로의 혼잡 제어 자원을 공유한다는 점은 남습니다.

::lab(case)

## 실무에서 확인하기

QUIC은 TLS 1.3을 통합합니다. 재개에 필요한 정보와 서버 정책이 맞으면 조기 데이터를 보낼 수 있지만 수락 여부는 보장되지 않습니다. 재생 가능성을 감안해 중복 효과가 민감한 요청은 따로 다룹니다.

::lab(review)

### 0-RTT를 지원하면 모든 쓰기 요청을 보내도 될까?

조기 데이터가 재생될 가능성을 고려해 서버 정책과 작업 계약을 확인해야 합니다.

## 꼬리질문과 해설

### 한 UDP 패킷의 유실은 항상 스트림 하나에만 영향을 줄까?

패킷에 여러 스트림의 프레임이 함께 있으면 여러 스트림의 데이터가 빠질 수 있습니다. 공용 혼잡 윈도우 축소도 스트림 전체에 영향을 줄 수 있습니다.
