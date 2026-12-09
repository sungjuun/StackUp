---
slug: "sync-async"
title: "작업을 맡긴 뒤 호출자는 언제 돌아올까?"
category: "CS"
summary: "동기 호출은 정상적으로 완료 결과가 돌아오는 뒤에 호출 흐름을 이어갑니다. 비동기 호출은 완료 결과를 나중에 전달받을 통로를 사용합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["동기·비동기","CS"]
cover: "topic"
checks: ["비동기라면 여러 작업이 반드시 물리적으로 동시에 실행될까 설명하기","조회 처리과 호출 흐름의 단계별 변화 비교하기"]
sources:
  - - JavaScript 실행 모델
    - >-
      https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
  - - MDN Promise.all
    - >-
      https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all
section: ["systems","실행과 대기",10]
exercise:
  title: 동기·비동기 실습
  input: 비교 조건
  labels:
    - 조회 처리
    - 호출 흐름
  scenarios:
    - option: 완료까지 대기
      stages:
        - action: 조회 시작
          why: 동기 I/O가 응답을 기다립니다.
          values:
            - 요청 진행 중
            - 렌더링 대기
        - action: 조회 완료
          why: 호출이 결과를 반환한 뒤 다음 코드로 갑니다.
          values:
            - 결과 반환
            - 입력 렌더링
    - option: 완료를 나중에 통지
      stages:
        - action: 조회 시작
          why: 완료를 받는 통로를 등록하고 호출이 반환됩니다.
          values:
            - 요청 진행 중
            - 입력 렌더링
        - action: 완료 알림
          why: 실행 가능한 시점에 완료 처리가 수행됩니다.
          values:
            - 완료 통지
            - 결과 반영
review:
  title: 같은 응답을 기다리는 두 작업
  requestLabel: 비동기 함수 호출 순서
  resultLabel: 가정한 완료 시간
  examples:
    - condition: 순차 await
      input: |-
        await readProfile() · 120ms 
        await readBadges() · 80ms
      output: 200ms 예시
      explanation: 두 번째 작업은 첫 번째가 끝난 후 시작합니다.
    - condition: 둘을 시작하고 함께 대기
      input: |-
        Promise.all([readProfile(), readBadges()]) 
        같은 지연과 독립 작업
      output: 120ms 예시
      explanation: 둘 중 긴 작업 완료까지 기다립니다.
---

> **짧은 답변 가이드**  
> 동기 호출은 정상적으로 완료 결과가 돌아오는 뒤에 호출 흐름을 이어갑니다. 비동기 호출은 완료 결과를 나중에 전달받을 통로를 사용합니다.

## 동작 원리

동기·비동기는 완료 통지와 제어 흐름을 설명합니다. 블로킹·논블로킹은 자원이나 스레드가 대기에 묶이는지를 따로 봐야 합니다. 예를 들어 JavaScript의 await는 현재 async 함수의 다음 줄을 보류할 수 있지만, 실행 환경은 다른 작업을 이어갈 수 있습니다. 비동기 코드도 CPU를 오래 차지하는 계산을 같은 메인 스레드에서 실행하면 화면이 멈출 수 있습니다.

## 조건을 바꿔 비교하기

사진 메타데이터 조회와 입력 렌더링을 한 실행 흐름에 배치합니다. 첫 번째 조건에서는 호출 흐름이 I/O를 기다리고, 두 번째 조건에서는 완료 알림을 등록한 뒤 다음 작업으로 넘어갑니다. 실제 스케줄러의 시간을 재지 않습니다.

::lab(case)

## 실무에서 확인하기

Promise.all은 이미 시작할 수 있는 독립 작업의 결과를 함께 기다리는 방법입니다. await로 한 요청이 끝난 뒤 다음 요청을 시작하면 두 시간의 합이 될 수 있습니다. 아래 수치는 고정 지연을 둔 설명용 모델입니다. 서로 선후 관계가 있거나 호출량 제한이 있으면 최적 전략이 달라집니다.

::lab(review)

### Promise.all로 묶으면 첫 오류 뒤 다른 작업도 멈출까?

반환된 합성 Promise는 먼저 거부될 수 있지만 이미 시작한 작업의 취소를 자동 보장하지는 않습니다. 별도 취소 제어가 필요합니다.

## 꼬리질문과 해설

### 비동기라면 여러 작업이 반드시 물리적으로 동시에 실행될까?

아닙니다. 한 실행 스레드에서도 외부 작업을 요청해 두고 완료 통지를 나중에 처리할 수 있습니다. 병렬 실행 여부는 실행 자원과 스케줄링에 달려 있습니다.
