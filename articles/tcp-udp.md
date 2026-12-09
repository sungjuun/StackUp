---
slug: "tcp-udp"
title: "메시지 유실을 누가 처리할까?"
category: "네트워크"
summary: "TCP는 순서를 갖는 바이트 스트림을 제공하고, UDP는 데이터그램 경계를 유지합니다. 기본 UDP에는 재전송과 순서 보장이 없습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["TCP와 UDP","네트워크"]
cover: "dns"
checks: ["UDP가 항상 더 빠를까 설명하기","수신 상태과 애플리케이션의 단계별 변화 비교하기"]
sources: [["TCP","https://www.rfc-editor.org/rfc/rfc9293.html"],["UDP","https://www.rfc-editor.org/rfc/rfc768.html"]]
section: ["web","전송 계층",30]
exercise:
  title: TCP와 UDP 실습
  input: 비교 조건
  labels:
    - 수신 상태
    - 애플리케이션
  scenarios:
    - option: TCP
      stages:
        - action: 첫 구간 손실
          why: 두 번째 구간이 먼저 도착해도 연속 스트림은 아직 비어 있습니다.
          values:
            - 2번 버퍼링
            - 읽을 데이터 없음
        - action: 재전송 수신
          why: 누락 구간이 채워져 애플리케이션이 연속 바이트를 읽습니다.
          values:
            - 1번과 2번 준비
            - 1번부터 읽기
    - option: UDP
      stages:
        - action: 첫 데이터그램 손실
          why: 두 번째 데이터그램은 독립적으로 앱에 전달될 수 있습니다.
          values:
            - 2번 수신
            - 2번 처리
        - action: 시간 경과
          why: 전송 계층은 첫 데이터그램을 자동 재전송하지 않습니다.
          values:
            - 추가 수신 없음
            - 1번 복구 여부는 앱 정책
review:
  title: 송신과 수신의 호출 경계
  requestLabel: 발신 조건
  resultLabel: 수신 앱이 읽은 데이터
  examples:
    - condition: TCP
      input: |-
        write("5:hello"), write("2:ok") 
        read가 4바이트씩 도착
      output: |-
        5:he → llo2 → :ok 
        파서가 hello와 ok를 복원
      explanation: write 한 번에 넘긴 바이트가 여러 번의 read로 나뉠 수 있습니다.
    - condition: UDP
      input: |-
        send("hello"), send("ok") 
        충분한 버퍼와 무손실 가정
      output: |-
        hello 
        ok
      explanation: 두 데이터그램을 한 스트림으로 연결하지 않습니다.
---

> **짧은 답변 가이드**  
> TCP는 순서를 갖는 바이트 스트림을 제공하고, UDP는 데이터그램 경계를 유지합니다. 기본 UDP에는 재전송과 순서 보장이 없습니다.

## 동작 원리

TCP의 수신자는 빠진 바이트 구간이 있으면 뒤에 도착한 데이터를 버퍼링할 수 있습니다. 같은 연결의 애플리케이션은 비어 있는 구간이 채워져야 연속된 바이트를 읽습니다. 반대로 UDP 애플리케이션은 뒤에 도착한 다른 데이터그램을 먼저 처리할 수 있습니다. 재전송과 중복 제거가 필요하면 애플리케이션이나 QUIC 같은 상위 프로토콜이 제공합니다.

## 조건을 바꿔 비교하기

두 초 간격으로 위치 스냅샷을 보내는 서비스와 누락되면 안 되는 파일 전송을 비교해 보세요. 여기서는 1번 데이터만 손실되고 2번은 먼저 도착합니다. 전송 계층의 처리만 보며 실제 전송 시간은 추정하지 않습니다.

::lab(case)

## 실무에서 확인하기

TCP는 연결에서 바이트 순서를 보장하지만 앱 메시지 경계는 길이 필드나 구분자가 맡습니다. UDP는 데이터그램 경계를 유지하므로 작은 수신 버퍼에서 잘린 뒷부분을 다음 읽기로 이어 붙일 수 없습니다.

::lab(review)

### 실시간 음성에 재전송이 항상 도움이 될까?

오디오 재생 시점을 넘긴 데이터는 유용하지 않을 수 있어 앱이 허용할 지연과 손실을 정합니다.

## 꼬리질문과 해설

### UDP가 항상 더 빠를까?

연결 수립 비용이 작을 수 있지만 지연은 손실, 혼잡, 앱의 재시도 방식에 따라 달라집니다. 허용할 유실, 데이터의 최신성, 순서 요구사항부터 정합니다.
