---
slug: "tcp-udp"
title: "메시지 유실을 누가 처리할까?"
category: "네트워크"
summary: "TCP는 순서를 갖는 바이트 스트림을 제공하고, UDP는 데이터그램 경계를 유지합니다. 기본 UDP에는 재전송과 순서 보장이 없습니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["TCP와 UDP","네트워크"]
cover: "dns"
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
widgets:
  connect:
    type: sequence
    title: 첫 데이터가 나가기까지
    actors:
    - 클라이언트
    - 서버
    variants:
    - label: TCP
      steps:
      - from: 0
        to: 1
        label: SYN seq=100
        note: 연결을 열고 싶다는 신호와 함께 초기 순서 번호를 보냅니다.
      - from: 1
        to: 0
        label: SYN-ACK seq=300 ack=101
        note: 서버도 자기 번호를 정하고 클라이언트 번호를 확인합니다.
      - from: 0
        to: 1
        label: ACK ack=301
        tone: ok
        note: 양쪽 번호가 맞춰져 연결이 성립됐습니다. 여기까지 1 RTT가 걸렸습니다.
      - from: 0
        to: 1
        label: 데이터
        note: 이제야 실제 데이터가 나갑니다.
      - from: 1
        to: 0
        label: ACK
        tone: ok
        note: 받은 위치를 알려 줍니다. 오지 않으면 송신자가 재전송합니다.
    - label: UDP
      steps:
      - from: 0
        to: 1
        label: 데이터그램
        note: 준비 과정 없이 바로 보냅니다.
      - from: 1
        to: 0
        label: (응답은 앱이 결정)
        tone: warn
        note: 전송 계층은 확인 응답을 보내지 않습니다. 앱이 답을 보내지 않으면 송신자는 도착 여부를 모릅니다.
  header:
    type: choice
    title: 헤더 필드 비교
    options:
    - label: UDP (8바이트)
      badge: 4개 필드
      tone: ok
      code: '0               16              31

        +---------------+---------------+

        |  Source Port  |   Dest Port   |

        +---------------+---------------+

        |    Length     |   Checksum    |

        +---------------+---------------+'
      note: 어느 프로세스로 보낼지(포트)와 손상 여부(체크섬)만 담습니다.
    - label: TCP (20바이트~)
      badge: 신뢰성 필드 포함
      tone: info
      code: '| Source Port | Dest Port |

        | Sequence Number         |

        | Acknowledgment Number   |

        | Offset|Flags| Window    |

        | Checksum | Urgent Ptr   |

        | Options (0~40 bytes)    |'
      note: 순서 번호와 확인 번호로 재전송과 순서 복원을, 플래그로 연결 상태를, 윈도로 흐름 제어를 합니다.
  loss:
    type: choice
    title: 1번 패킷이 유실되면
    prompt: 1·2·3번을 보냈고 1번만 사라졌습니다.
    options:
    - label: TCP 수신
      badge: 기다렸다가 순서대로
      tone: info
      code: '도착: [2] [3]        → 버퍼에 보관

        ACK 1 (중복 ACK 3번)  → 송신자 빠른 재전송

        도착: [1]

        앱 전달: 1 2 3'
      note: 앱은 1번이 다시 올 때까지 2, 3번을 읽지 못합니다. 데이터는 완전하지만 그만큼 늦어집니다.
    - label: UDP 수신
      badge: 도착한 것부터
      tone: warn
      code: '도착: [2] → 앱 전달

        도착: [3] → 앱 전달

        [1]은 영영 오지 않음'
      note: 앱은 기다리지 않고 최신 데이터를 씁니다. 빠진 1번이 필요하면 앱이 직접 다시 요청해야 합니다.
  table:
    type: matrix
    title: TCP와 UDP 비교
    rows:
    - TCP
    - UDP
    cols:
    - 연결
    - 순서·재전송
    - 경계
    - 헤더
    cells:
    - row: 0
      col: 0
      items:
      - 3-way 핸드셰이크
      tone: info
      note: 연결 상태를 양 끝에서 유지합니다.
    - row: 0
      col: 1
      items:
      - 보장
      tone: ok
      note: 순서 번호와 ACK로 빠진 구간을 다시 받습니다.
    - row: 0
      col: 2
      items:
      - 바이트 스트림
      tone: warn
      note: 메시지 경계가 없어 앱이 길이 필드나 구분자로 나눕니다.
    - row: 0
      col: 3
      items:
      - 20~60B
      note: 기능이 많은 만큼 헤더도 큽니다.
    - row: 1
      col: 0
      items:
      - 없음
      tone: ok
      note: 바로 보냅니다. 서버가 상태를 거의 들고 있지 않습니다.
    - row: 1
      col: 1
      items:
      - 없음
      tone: bad
      note: 유실, 중복, 순서 뒤바뀜을 앱이 감당합니다.
    - row: 1
      col: 2
      items:
      - 데이터그램 유지
      tone: ok
      note: 보낸 단위 그대로 받습니다.
    - row: 1
      col: 3
      items:
      - 8B
      tone: ok
      note: 포트, 길이, 체크섬만 있습니다.
  pick:
    type: choice
    title: 서비스별 선택
    options:
    - label: REST API
      badge: TCP
      tone: info
      note: 요청과 응답이 완전해야 하고 순서가 중요합니다. HTTP/1.1과 HTTP/2는 TCP 위에서 동작합니다.
    - label: 파일 다운로드
      badge: TCP
      tone: info
      note: 1바이트만 빠져도 파일이 깨집니다. 재전송으로 완전성을 보장받는 편이 낫습니다.
    - label: 화상 통화
      badge: UDP
      tone: ok
      note: 0.3초 전 영상 프레임을 다시 받아도 쓸모가 없습니다. 유실은 코덱이 감추고 최신 프레임을 이어 갑니다.
    - label: DNS 질의
      badge: UDP (큰 응답은 TCP)
      tone: ok
      note: 질의 한 번, 응답 한 번이면 끝나므로 핸드셰이크 비용이 아깝습니다. 응답이 크거나 잘리면 TCP로 다시 묻습니다.
    - label: 웹 (HTTP/3)
      badge: UDP + QUIC
      tone: warn
      note: QUIC이 UDP 위에서 재전송, 혼잡 제어, 암호화를 직접 구현해 TCP의 대기 문제를 줄입니다.
checks:
- '연결 모델: TCP는 3-way 핸드셰이크로 순서 번호를 맞추고, UDP는 준비 없이 바로 전송'
- '헤더: UDP 8바이트(포트·길이·체크섬), TCP 20바이트 이상(순서·확인 번호, 윈도, 플래그)'
- '경계: TCP는 바이트 스트림이라 앱이 메시지를 나누고, UDP는 데이터그램 경계 유지'
- '신뢰성: TCP는 재전송·순서 복원·흐름·혼잡 제어, UDP는 유실·순서 뒤바뀜을 앱이 감당'
- '선택 기준: 완전성이 중요하면 TCP(API, 파일), 최신성이 중요하면 UDP(통화, 게임, DNS)'
---

> **짧은 답변 가이드**  
> TCP는 순서를 갖는 바이트 스트림을 제공하고, UDP는 데이터그램 경계를 유지합니다. 기본 UDP에는 재전송과 순서 보장이 없습니다.

## 연결 모델 — 핸드셰이크가 있느냐 없느냐

TCP는 데이터를 보내기 전에 SYN, SYN-ACK, ACK 세 번을 주고받아 양쪽의 초기 순서 번호를 맞춥니다. 이후 오가는 모든 바이트에 번호가 붙고, 받은 쪽은 어디까지 받았는지 ACK로 알려 줍니다. 연결이라는 상태가 양 끝에 존재하는 셈입니다.

UDP에는 이런 준비 과정이 없습니다. 목적지 주소와 포트를 적은 데이터그램을 바로 보내고 끝입니다. 첫 바이트가 나가기까지 기다릴 왕복이 없지만, 상대가 받을 준비가 됐는지, 받았는지도 알 수 없습니다.

::lab(w:connect)

## 헤더 구조 — 신뢰성의 대가는 헤더 크기

UDP 헤더는 출발 포트, 도착 포트, 길이, 체크섬 네 칸, 8바이트가 전부입니다. TCP 헤더는 여기에 순서 번호, 확인 번호, 플래그, 윈도 크기 등을 더해 최소 20바이트이고 옵션이 붙으면 더 커집니다. 헤더의 각 필드가 곧 TCP가 제공하는 기능입니다.

TCP는 바이트 스트림이라 메시지 경계가 없습니다. 보낸 쪽이 두 번 write해도 받는 쪽은 한 번에 읽을 수 있습니다. UDP는 데이터그램 하나가 메시지 하나라서 경계가 유지됩니다.

::lab(w:header)

같은 데이터를 보낼 때 TCP와 UDP에서 send와 recv 호출의 경계가 어떻게 다른지 확인해 보세요.

::lab(review)

### 실시간 음성에 재전송이 항상 도움이 될까?

오디오 재생 시점을 넘긴 데이터는 유용하지 않을 수 있어 앱이 허용할 지연과 손실을 정합니다.

## 흐름 제어와 혼잡 제어 — TCP가 네트워크를 지키는 방법

TCP는 받는 쪽이 감당할 수 있는 만큼만 보냅니다. 수신자는 남은 버퍼 크기를 윈도로 알려 주고(흐름 제어), 송신자는 손실이 보이면 네트워크가 붐빈다고 보고 보내는 양을 줄입니다(혼잡 제어). 손실된 구간은 재전송하고, 순서가 바뀐 데이터는 버퍼에 모았다가 순서대로 앱에 넘깁니다.

UDP는 이 중 아무것도 하지 않습니다. 손실, 중복, 순서 뒤바뀜이 그대로 앱에 전달됩니다. 필요하면 앱이나 QUIC 같은 상위 프로토콜이 직접 구현합니다.

::lab(w:loss)

1번 데이터가 유실되고 2번이 먼저 도착했을 때 TCP와 UDP의 수신 쪽에서 무슨 일이 생기는지 비교해 보세요.

::lab(case)

## 핵심 차이 비교표 — 한눈에 정리

두 프로토콜의 차이는 "전송 계층이 얼마나 많은 일을 대신해 주는가"로 요약됩니다. TCP는 순서, 재전송, 속도 조절을 맡고 그만큼 지연과 상태를 늘립니다. UDP는 최소한만 하고 나머지를 앱에 맡깁니다.

::lab(w:table)

## 언제 무엇을 쓸까 — 실무 선택 가이드

데이터 하나라도 빠지면 안 되고 순서가 중요하면 TCP를 씁니다. 웹 페이지, API, 파일 전송, DB 연결이 여기에 해당합니다. 오래된 데이터보다 최신 데이터가 중요하거나, 짧은 질의 응답 한 번이면 끝나는 경우 UDP가 어울립니다. 실시간 음성·영상, 게임 위치 동기화, DNS 질의가 대표적입니다.

요즘은 "UDP 위에 필요한 신뢰성만 얹는" 방식이 늘었습니다. HTTP/3가 쓰는 QUIC이 그 예입니다.

::lab(w:pick)

## 꼬리질문과 해설

### UDP가 항상 더 빠를까?

연결 수립 비용이 작을 수 있지만 지연은 손실, 혼잡, 앱의 재시도 방식에 따라 달라집니다. 허용할 유실, 데이터의 최신성, 순서 요구사항부터 정합니다.
