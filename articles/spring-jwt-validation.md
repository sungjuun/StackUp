---
slug: "spring-jwt-validation"
title: "API는 토큰을 어떤 순서로 검증할까?"
category: "Spring"
summary: "리소스 서버는 신뢰한 키로 JWT 서명을 확인하고 만료, 발급자, 대상과 같은 정책을 검사한 뒤 인증 정보로 사용할 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring JWT 검증","Spring"]
cover: "topic"
checks: ["브라우저에 보이는 JWT는 내용을 감춰 줄까 설명하기","검증 결과과 API 인증의 단계별 변화 비교하기"]
sources: [["Spring Security OAuth2 Resource Server JWT","https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html"]]
section: ["spring","인증과 인가",30]
exercise:
  title: Spring JWT 검증 실습
  input: 비교 조건
  labels:
    - 검증 결과
    - API 인증
  scenarios:
    - option: 유효한 보고서 토큰
      stages:
        - action: 서명 확인
          why: 신뢰한 발급자의 키로 확인합니다.
          values:
            - 서명 유효
            - 대기
        - action: 시간과 대상 확인
          why: 유효 기간과 report-api 대상이 일치합니다.
          values:
            - 정책 통과
            - 인증 정보 구성
    - option: 다른 API 대상
      stages:
        - action: 서명 확인
          why: 같은 발급자의 서명이 유효합니다.
          values:
            - 서명 유효
            - 대기
        - action: 대상 불일치
          why: 이 서버의 audience 정책을 만족하지 않습니다.
          values:
            - 대상 불일치
            - '401'
    - option: 기간 만료
      stages:
        - action: 서명 확인
          why: 서명은 변하지 않았습니다.
          values:
            - 서명 유효
            - 대기
        - action: 시간 정책 실패
          why: 허용되는 시간 차이를 감안해도 만료됐습니다.
          values:
            - 기간 만료
            - '401'
review:
  title: 읽을 수 있는 클레임과 믿을 수 있는 클레임
  requestLabel: 토큰 처리 정책
  resultLabel: API가 내리는 판단
  examples:
    - condition: 클레임만 디코드
      input: |-
        sub 사용자 식별자 읽음 
        서명·정책 검증 전
      output: |-
        내용은 확인 가능 
        인증 판단 재료로 사용 불가
      explanation: 디코딩은 데이터의 출처를 증명하지 않습니다.
    - condition: 검증 정책 모두 적용
      input: 신뢰 키·issuer·audience·시간 확인
      output: |-
        해당 정책에서 주체 판단 가능 
        이후 권한 검사
      explanation: 서명이 맞아도 클레임 정책과 접근 권한을 별도로 확인합니다.
---

> **짧은 답변 가이드**  
> 리소스 서버는 신뢰한 키로 JWT 서명을 확인하고 만료, 발급자, 대상과 같은 정책을 검사한 뒤 인증 정보로 사용할 수 있습니다.

## 동작 원리

JWT를 디코딩해 JSON을 읽는 것만으로 유효성이 보장되지 않습니다. 발급자 검증, 만료와 시작 시간 정책, 서비스에 필요한 audience 검증을 명시합니다. 검증 뒤 claim을 서버 권한으로 매핑하는 단계가 이어집니다. 이 모델에서는 서버가 aud를 검증하도록 구성했고, 서명과 나머지 조건은 예시대로 고정합니다.

## 조건을 바꿔 비교하기

보고서 API가 report-api를 대상으로 발급한 토큰을 받는다고 가정합니다. 유효한 토큰과 동일한 발급자의 다른 서비스용 토큰, 만료 토큰에서 조건별 결과를 확인하세요. 자격 증명이나 실제 JWT 값은 사용하지 않습니다.

::lab(case)

## 실무에서 확인하기

JWT의 컴팩트 서명 형식은 헤더, 클레임, 서명 구간으로 나눠 볼 수 있습니다. 서명은 값을 감추기 위한 방법이 아닙니다. 발급자와 자원 서버의 검증 정책, 수명과 재발급 경계를 둡니다. 여기서는 실제 토큰이나 비밀 데이터 없이 성공 조건을 모형화합니다.

::lab(review)

### 토큰을 로그에 전부 남겨도 될까?

유효한 자격 증명을 노출할 수 있으므로 필요한 식별 정보와 검증 실패 분류만 선별해 기록합니다.

## 꼬리질문과 해설

### 브라우저에 보이는 JWT는 내용을 감춰 줄까?

서명된 일반 JWT의 payload는 읽을 수 있습니다. 비밀 정보는 넣지 않고, 토큰 전송과 보관을 정책에 맞게 보호해야 합니다.
