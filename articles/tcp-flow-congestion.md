---
slug: "tcp-flow-congestion"
title: "전송량 제한은 수신자와 네트워크 중 누가 정할까?"
category: "네트워크"
summary: "수신 윈도우는 수신자의 버퍼 여유를, 혼잡 윈도우는 송신자가 추정한 네트워크 여유를 나타냅니다. 작은 쪽이 동시에 보낼 수 있는 양을 제한합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["TCP 흐름 제어·혼잡 제어","네트워크"]
cover: "dns"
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
widgets:
  window:
    type: sequence
    title: 수신 버퍼와 윈도
    actors:
    - 송신자
    - 수신자 커널
    - 수신 앱
    variants:
    - label: 앱이 느림
      steps:
      - from: 0
        to: 1
        label: 4KB 전송
        note: 수신 버퍼 8KB 중 4KB가 찼습니다.
      - from: 1
        to: 0
        label: ACK win=4KB
        note: 남은 공간 4KB만 보내라고 알립니다.
      - from: 0
        to: 1
        label: 4KB 전송
        note: 버퍼가 가득 찼습니다.
      - from: 1
        to: 0
        label: ACK win=0
        tone: bad
        note: 송신자는 멈춥니다.
      - from: 2
        to: 1
        label: read 6KB
        note: 앱이 드디어 읽어 갑니다.
      - from: 1
        to: 0
        label: 윈도 갱신 win=6KB
        tone: ok
        note: 다시 보낼 수 있게 됐습니다. 송신자는 그동안 probe로 확인하고 있었습니다.
  cwnd:
    type: choice
    title: 혼잡 윈도 변화 (단위 MSS)
    options:
    - label: Slow Start
      tone: ok
      code: 'RTT 1: cwnd 1   █

        RTT 2: cwnd 2   ██

        RTT 3: cwnd 4   ████

        RTT 4: cwnd 8   ████████

        RTT 5: cwnd 16  ████████████████  (ssthresh 도달)'
      note: 이름과 달리 지수적으로 빠르게 늘어납니다. 사용 가능한 대역을 빨리 찾기 위해서입니다.
    - label: 혼잡 회피
      tone: info
      code: 'RTT 6: cwnd 17

        RTT 7: cwnd 18

        RTT 8: cwnd 19'
      note: 임계값 이후에는 왕복마다 1씩 늘려 조심스럽게 한계를 탐색합니다(AIMD의 가산 증가).
    - label: 중복 ACK 3번
      tone: warn
      code: 'cwnd 20 → 손실 감지 (dup ACK ×3)

        빠른 재전송

        ssthresh = 10, cwnd = 10  → 혼잡 회피 계속'
      note: 뒤 패킷은 도착하고 있으니 가벼운 혼잡으로 보고 절반으로만 줄입니다(Fast Recovery).
    - label: 타임아웃
      tone: bad
      code: 'cwnd 20 → RTO 만료

        ssthresh = 10, cwnd = 1  → Slow Start 다시'
      note: ACK가 아예 오지 않으면 심한 혼잡으로 보고 처음부터 다시 시작합니다.
  min:
    type: choice
    title: 실제 전송 한도
    options:
    - label: 느린 수신자
      tone: warn
      facts:
      - - cwnd
        - 64KB
      - - rwnd
        - 8KB
      - - 보낸 뒤 미확인
        - 8KB
      - - 더 보낼 수 있음
        - '0'
      note: 네트워크는 여유가 있지만 수신자 버퍼가 묶고 있습니다. 앱의 읽기 속도를 봐야 합니다.
    - label: 혼잡한 경로
      tone: warn
      facts:
      - - cwnd
        - 6KB
      - - rwnd
        - 64KB
      - - 보낸 뒤 미확인
        - 2KB
      - - 더 보낼 수 있음
        - 4KB
      note: 수신자는 넉넉하지만 손실 때문에 cwnd가 작아졌습니다. 경로의 혼잡이나 손실률을 봐야 합니다.
    - label: 둘 다 여유
      tone: ok
      facts:
      - - cwnd
        - 128KB
      - - rwnd
        - 256KB
      - - 보낸 뒤 미확인
        - 100KB
      - - 더 보낼 수 있음
        - 28KB
      note: min(128, 256) - 100 = 28KB. 한도는 cwnd가 정합니다.
  table:
    type: matrix
    title: 흐름 제어 vs 혼잡 제어
    rows:
    - 흐름 제어
    - 혼잡 제어
    cols:
    - 보호 대상
    - 값을 정하는 쪽
    - 신호
    cells:
    - row: 0
      col: 0
      items:
      - 수신자 버퍼
      tone: info
      note: 수신자가 감당할 수 없을 만큼 보내지 않게 합니다.
    - row: 0
      col: 1
      items:
      - 수신자 (rwnd)
      tone: info
      note: TCP 헤더의 Window 필드로 알려 줍니다.
    - row: 0
      col: 2
      items:
      - 윈도 크기 광고
      tone: info
      note: 명시적인 숫자로 전달됩니다.
    - row: 1
      col: 0
      items:
      - 네트워크 경로
      tone: warn
      note: 라우터 큐가 넘쳐 모두가 손해 보는 상황을 막습니다.
    - row: 1
      col: 1
      items:
      - 송신자 (cwnd)
      tone: warn
      note: 헤더에 없는 값으로 송신자가 혼자 추정합니다.
    - row: 1
      col: 2
      items:
      - 손실
      - 지연
      - ECN
      tone: warn
      note: 중복 ACK, 타임아웃, RTT 증가, ECN 표시를 혼잡 신호로 씁니다.
checks:
- '흐름 제어: 수신자가 rwnd로 남은 버퍼를 알리고 송신자가 그 안에서만 전송'
- '혼잡 제어: 송신자가 cwnd를 Slow Start로 키우고 임계값 이후 1씩 증가'
- '손실 대응: 중복 ACK 3번은 절반으로(Fast Recovery), 타임아웃은 cwnd 1부터'
- '전송 한도: min(cwnd, rwnd)에서 확인 대기 중인 양을 뺀 만큼 추가 전송'
- '구분: 흐름 제어는 수신자 보호(헤더 값), 혼잡 제어는 네트워크 보호(송신자 추정)'
---

> **짧은 답변 가이드**  
> 수신 윈도우는 수신자의 버퍼 여유를, 혼잡 윈도우는 송신자가 추정한 네트워크 여유를 나타냅니다. 작은 쪽이 동시에 보낼 수 있는 양을 제한합니다.

## 흐름 제어 — Sliding Window로 수신자를 보호한다

수신자는 받은 데이터를 버퍼에 두고 애플리케이션이 읽어 갈 때까지 기다립니다. 앱이 느리게 읽으면 버퍼가 차오릅니다. 그래서 수신자는 ACK마다 남은 버퍼 크기를 윈도(rwnd)로 알려 주고, 송신자는 확인받지 않은 데이터가 그 크기를 넘지 않게 보냅니다.

ACK가 오면 윈도가 오른쪽으로 미끄러지며 새 데이터를 보낼 자리가 생깁니다. 윈도가 0이 되면 송신자는 멈추고, 주기적으로 작은 탐색 패킷(zero window probe)을 보내 다시 열렸는지 확인합니다.

::lab(w:window)

## 혼잡 제어 — Slow Start부터 Fast Recovery까지

흐름 제어가 수신자를 지킨다면 혼잡 제어는 중간 네트워크를 지킵니다. 송신자는 혼잡 윈도(cwnd)를 스스로 관리합니다. 처음에는 작게 시작해 ACK를 받을 때마다 두 배씩 늘리고(Slow Start), 임계값(ssthresh)에 닿으면 왕복마다 1씩만 늘립니다(혼잡 회피).

손실이 보이면 줄입니다. 중복 ACK 세 번으로 손실을 감지하면 빠른 재전송 후 cwnd를 절반으로 줄여 이어 가고(Fast Recovery), 타임아웃이 나면 더 심한 혼잡으로 보고 cwnd를 처음부터 다시 키웁니다.

::lab(w:cwnd)

## cwnd와 rwnd의 관계 — 실제 전송량은 어떻게 결정되나

송신자가 한 번에 내보낼 수 있는 양은 `min(cwnd, rwnd)`입니다. 수신자가 넉넉해도 네트워크가 붐비면 cwnd가 제한하고, 네트워크가 한가해도 수신자가 느리면 rwnd가 제한합니다. 여기서 이미 보냈지만 아직 ACK를 받지 못한 양을 빼면 지금 더 보낼 수 있는 양이 나옵니다.

::lab(w:min)

느린 수신자와 혼잡한 경로에서 어느 윈도가 전송량을 묶는지 비교해 보세요.

::lab(case)

세 가지 상황에서 지금 당장 더 보낼 수 있는 바이트를 직접 계산해 보세요.

::lab(review)

### 수신 버퍼를 늘렸는데 병목이 남는다면?

혼잡 윈도우가 작은 경우에는 수신 버퍼를 늘려도 현재 상한이 유지될 수 있습니다.

## 핵심 비교표 — 흐름 제어 vs 혼잡 제어

둘은 이름이 비슷하지만 누구를 보호하는지, 누가 값을 정하는지가 다릅니다. 흐름 제어의 값은 수신자가 헤더로 알려 주고, 혼잡 제어의 값은 송신자가 손실과 지연을 보고 추정합니다.

::lab(w:table)

## 꼬리질문과 해설

### 수신 윈도우가 넉넉하면 송신자는 무제한으로 보낼까?

혼잡 윈도우와 미확인 바이트가 별도로 제한합니다. 또한 실제 송신량은 앱이 준비한 데이터와 경로의 속도에도 좌우됩니다.
