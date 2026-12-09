---
slug: "http-methods"
title: "같은 HTTP 메서드를 두 번 보내도 될까?"
category: "네트워크"
summary: "HTTP 메서드는 서버에 요청하는 동작의 의미를 전달합니다. 같은 요청을 다시 보내도 의도한 최종 효과가 같다면 멱등입니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["HTTP 메서드","네트워크"]
cover: "dns"
checks: ["POST를 재시도해야 할 때 중복을 어떻게 줄일까 설명하기","주소 목록과 응답 상태의 단계별 변화 비교하기"]
sources:
  - - HTTP 의미와 메서드
    - 'https://www.rfc-editor.org/rfc/rfc9110.html'
  - - PATCH
    - 'https://www.rfc-editor.org/rfc/rfc5789.html'
  - - JSON Merge Patch
    - 'https://www.rfc-editor.org/rfc/rfc7396.html'
section: ["web","HTTP 의미와 전송",50]
exercise:
  title: HTTP 메서드 실습
  input: 비교 조건
  labels:
    - 주소 목록
    - 응답 상태
  scenarios:
    - option: PUT 같은 ID
      stages:
        - action: 첫 요청
          why: 미리 지정한 42번 리소스에 배송지 값을 기록합니다.
          values:
            - '42: 서울'
            - 201 Created
        - action: 같은 요청 재전송
          why: 42번에 같은 표현을 쓰므로 주소가 하나로 유지됩니다.
          values:
            - '42: 서울'
            - 200 OK
    - option: POST 컬렉션
      stages:
        - action: 첫 요청
          why: 서버가 42번 주소를 생성하고 할당합니다.
          values:
            - '42: 서울'
            - 201 Created
        - action: 같은 요청 재전송
          why: 서버가 새 항목을 만드는 API이므로 43번도 생성합니다.
          values:
            - '42: 서울, 43: 서울'
            - 201 Created
review:
  title: 배송지 표현 교체와 부분 변경
  requestLabel: 요청과 현재 값
  resultLabel: 저장된 값
  examples:
    - condition: PUT 전체 교체
      input: |-
        PUT /address/8 
        현재 city=서울, room=402 
        {"city":"부산"}
      output: |-
        city=부산 
        room 없음
      explanation: 이 API는 생략한 선택 필드를 포함해 전체 표현을 교체합니다.
    - condition: Merge Patch
      input: |-
        PATCH /address/8 
        application/merge-patch+json 
        {"city":"부산"}
      output: |-
        city=부산 
        room=402
      explanation: 요청에 없는 호수에는 손대지 않습니다.
    - condition: Merge Patch에서 null
      input: '{"room":null}'
      output: |-
        city=서울 
        room 제거
      explanation: null을 멤버 삭제 지시로 해석합니다.
---

> **짧은 답변 가이드**  
> HTTP 메서드는 서버에 요청하는 동작의 의미를 전달합니다. 같은 요청을 다시 보내도 의도한 최종 효과가 같다면 멱등입니다.

## 동작 원리

GET은 조회에 쓰는 안전한 메서드입니다. PUT은 지정한 URI의 표현을 만들거나 대체하며 DELETE는 연결을 제거합니다. POST의 처리 방식은 대상 리소스가 정의하고, PATCH는 수정 명령을 적용합니다. 값 지정 패치와 증가 연산의 재시도 결과는 다를 수 있습니다.

멱등성은 상태 변화에 대한 약속입니다. 첫 DELETE가 204, 두 번째가 404여도 목표 상태인 삭제는 같습니다. 접근 로그처럼 요청마다 생기는 부수 효과도 별도로 고려합니다.

## 조건을 바꿔 비교하기

배송지 저장 API에서 응답이 끊긴 경우를 모델링했습니다. 첫 요청이 서버에서 이미 성공했다는 가정으로, 같은 값의 PUT과 서버가 매번 새 주소를 만드는 POST를 두 번 보내 보세요. 어떤 조건에서 레코드 수가 변하는지 확인한 다음, 자동 재시도 정책을 고를 때 어떤 정보가 필요한지 생각해 보세요.

::lab(case)

## 실무에서 확인하기

PUT은 지정 URI의 표현을 대체하고, JSON Merge Patch는 빠진 필드를 남기며 null을 제거로 취급합니다. PATCH가 언제나 같은 종류의 수정이라는 가정은 위험합니다. API 계약과 요청의 Content-Type을 먼저 확인합니다.

::lab(review)

### 같은 PUT에서 첫 응답은 201, 다음은 200이면 멱등성이 깨질까?

새 리소스 생성과 갱신의 결과 코드는 달라도 최종 저장 효과는 같을 수 있습니다.

## 꼬리질문과 해설

### POST를 재시도해야 할 때 중복을 어떻게 줄일까?

서버가 지원하는 멱등성 키를 동일한 논리적 요청에 재사용합니다. 키와 요청의 내용, 완료 결과를 서버 저장소에서 일관되게 관리해야 여러 서버나 타임아웃 뒤에도 같은 결과를 돌려줄 수 있습니다.
