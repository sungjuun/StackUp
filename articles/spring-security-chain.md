---
slug: "spring-security-chain"
title: "요청마다 어느 보안 필터가 실행될까?"
category: "Spring"
summary: "FilterChainProxy는 요청과 맞는 첫 SecurityFilterChain을 고릅니다. 체인 안에서 인증과 인가 필터가 설정된 순서로 동작합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring Security 필터 체인","Spring"]
cover: "topic"
checks: ["특정 체인 하나를 선언하면 나머지 경로도 자동 보호될까 설명하기","첫 매칭 체인과 인증 확인의 단계별 변화 비교하기"]
sources: [["FilterChainProxy와 SecurityFilterChain","https://docs.spring.io/spring-security/reference/servlet/architecture.html"]]
section: ["spring","인증과 인가",20]
exercise:
  title: Spring Security 필터 체인 실습
  input: 비교 조건
  labels:
    - 첫 매칭 체인
    - 인증 확인
  scenarios:
    - option: API 요청
      stages:
        - action: 매처 순서대로 비교
          why: /api 경로는 API 체인에 맞습니다.
          values:
            - API 체인
            - 대기
        - action: 체인 실행
          why: 정해진 인증 필터가 자격 증명을 확인합니다.
          values:
            - API 체인
            - Bearer 토큰 확인
    - option: 페이지 요청
      stages:
        - action: 매처 순서대로 비교
          why: API 체인은 건너뛰고 페이지 체인이 선택됩니다.
          values:
            - 페이지 체인
            - 대기
        - action: 체인 실행
          why: 페이지 구성의 인증 상태를 확인합니다.
          values:
            - 페이지 체인
            - 세션 확인
review:
  title: 토큰 상태와 권한 실패를 구분하기
  requestLabel: 첫 체인과 인증 상태
  resultLabel: 프레임워크 응답 계약
  examples:
    - condition: API에 인증이 없음
      input: |-
        /api/reports 
        API 체인 매칭 
        인증 정보 없음
      output: |-
        API 인증 진입점 
        401
      explanation: 이 체인은 로그인 페이지로 안내하지 않습니다.
    - condition: '인증은 유효, 권한 부족'
      input: |-
        /api/reports 
        API 체인 
        인증 유효, REPORT_READ 없음
      output: |-
        접근 거부 처리 
        403
      explanation: 주체 확인에 성공해도 자원 정책을 만족해야 합니다.
---

> **짧은 답변 가이드**  
> FilterChainProxy는 요청과 맞는 첫 SecurityFilterChain을 고릅니다. 체인 안에서 인증과 인가 필터가 설정된 순서로 동작합니다.

## 동작 원리

여러 체인을 선언하면 API와 페이지가 서로 다른 방식으로 인증할 수 있습니다. 체인을 선택하는 매처와 선택된 체인 안에서 접근을 판단하는 규칙은 구분합니다. 여기서는 API 전용 체인을 앞에 두고 그 다음에 일반 페이지 체인이 있는 구성을 사용합니다.

## 조건을 바꿔 비교하기

/api/report와 /workspace를 비교해 요청이 어떤 체인과 정책으로 넘어가는지 확인하세요. 예시는 API에 토큰을, 페이지에 세션 기반 로그인을 쓰는 구성을 보여 줍니다.

::lab(case)

## 실무에서 확인하기

SecurityFilterChain이 선택되면 체인 내부의 인증 필터와 접근 결정 단계가 이어집니다. 인증 실패 진입점과 인증된 주체의 접근 거부 처리는 분리할 수 있습니다. 아래는 API에 HTTP 상태를 쓰도록 구성한 예입니다.

::lab(review)

### 브라우저에서는 인증이 없을 때 302가 올 수도 있을까?

로그인 페이지를 안내하는 진입점이면 리다이렉트가 가능합니다. 응답 방식은 체인 구성을 봐야 합니다.

## 꼬리질문과 해설

### 특정 체인 하나를 선언하면 나머지 경로도 자동 보호될까?

어떤 체인이 실제로 각 경로를 담당하는지 확인해야 합니다. 의도한 전체 범위에 매처가 있는지 통합 테스트로 검증합니다.
