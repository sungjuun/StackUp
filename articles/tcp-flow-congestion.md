---
slug: "tcp-flow-congestion"
title: "전송량 제한은 수신자와 네트워크 중 누가 정할까?"
category: "네트워크"
summary: "수신 윈도우는 수신자의 버퍼 여유를, 혼잡 윈도우는 송신자가 추정한 네트워크 여유를 나타냅니다. 작은 쪽이 동시에 보낼 수 있는 양을 제한합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["TCP 흐름 제어·혼잡 제어","네트워크"]
cover: "dns"
checks: ["수신 윈도우가 넉넉하면 송신자는 무제한으로 보낼까 설명하기","rwnd / cwnd과 미확인 데이터 상한의 단계별 변화 비교하기"]
sources: [["TCP 혼잡 제어","https://www.rfc-editor.org/rfc/rfc5681.html"],["TCP 윈도우","https://www.rfc-editor.org/rfc/rfc9293.html"]]
section: ["web","전송 계층",40]
exercise:
  title: TCP 흐름 제어·혼잡 제어 실습
  input: 비교 조건
  labels:
    - rwnd / cwnd
    - 미확인 데이터 상한
  scenarios:
    - option: 느린 수신자
      stages:
        - action: 버퍼 여유
          why: 초기 윈도우는 네트워크 제약이 더 작습니다.
          values:
            - 64 / 32 KiB
            - 32 KiB
        - action: 버퍼가 차오름
          why: 수신 윈도우가 줄어 수신자 여유가 제한값이 됩니다.
          values:
            - 8 / 32 KiB
            - 8 KiB
    - option: 혼잡한 경로
      stages:
        - action: 전송 시작
          why: 초기 제약은 혼잡 윈도우입니다.
          values:
            - 64 / 32 KiB
            - 32 KiB
        - action: 혼잡 반응
          why: 교육용 모델에서 송신자가 혼잡 윈도우를 8 KiB로 줄입니다.
          values:
            - 64 / 8 KiB
            - 8 KiB
review:
  title: 지금 더 보낼 수 있는 바이트
  requestLabel: 각 윈도우와 미확인 값
  resultLabel: 새 전송 여유
  examples:
    - condition: 느린 수신자
      input: 'rwnd=12, cwnd=48, 미확인=8 KiB'
      output: |-
        4 KiB 추가 
        수신자 여유가 제한
      explanation: 사용 가능한 작은 윈도우는 12 KiB입니다.
    - condition: 혼잡한 경로
      input: 'rwnd=48, cwnd=12, 미확인=8 KiB'
      output: |-
        4 KiB 추가 
        혼잡 제어가 제한
      explanation: 전송 여유가 같아도 관찰할 원인은 다릅니다.
    - condition: 한도까지 전송 중
      input: 'rwnd=48, cwnd=12, 미확인=12 KiB'
      output: 0 KiB 추가
      explanation: ACK나 윈도우 변화가 필요합니다.
---

> **짧은 답변 가이드**  
> 수신 윈도우는 수신자의 버퍼 여유를, 혼잡 윈도우는 송신자가 추정한 네트워크 여유를 나타냅니다. 작은 쪽이 동시에 보낼 수 있는 양을 제한합니다.

## 동작 원리

수신자가 데이터를 소비하지 못하면 광고하는 rwnd가 줄어듭니다. 송신자는 혼잡 제어의 cwnd를 별도로 유지하며 ACK나 손실 신호를 보고 조정합니다. 미확인 바이트가 있다면 더 작은 윈도우에서 그 양을 빼야 새로 보낼 수 있는 양을 알 수 있습니다. 이 예에서는 실측 알고리즘 대신 단순한 윈도우 값을 사용합니다.

## 조건을 바꿔 비교하기

전송량이 감소한 두 사례를 비교합니다. 하나는 업로드를 읽는 애플리케이션이 느리고, 다른 하나는 수신 버퍼는 충분하지만 중간 경로가 혼잡합니다. 같은 전송 상한이 나와도 병목 원인이 다른 부분을 확인하세요.

::lab(case)

## 실무에서 확인하기

미확인 바이트가 이미 전송 중이면 두 윈도우 중 작은 값 전부를 새로 보낼 수 없습니다. ACK 뒤의 새 전송 여유는 단순 모델에서 작은 한도에서 미확인량을 뺀 값입니다. 윈도우 변화의 속도는 혼잡 제어 알고리즘마다 다릅니다.

::lab(review)

### 수신 버퍼를 늘렸는데 병목이 남는다면?

혼잡 윈도우가 작은 경우에는 수신 버퍼를 늘려도 현재 상한이 유지될 수 있습니다.

## 꼬리질문과 해설

### 수신 윈도우가 넉넉하면 송신자는 무제한으로 보낼까?

혼잡 윈도우와 미확인 바이트가 별도로 제한합니다. 또한 실제 송신량은 앱이 준비한 데이터와 경로의 속도에도 좌우됩니다.
