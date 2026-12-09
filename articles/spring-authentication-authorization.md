---
slug: "spring-authentication-authorization"
title: "누구인지 확인한 뒤 무엇을 허용할까?"
category: "Spring"
summary: "인증은 요청 주체를 확인하고, 인가는 그 주체가 특정 자원에서 할 수 있는 일을 판단합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring Security 인증·인가","Spring"]
cover: "topic"
checks: ["로그인에 성공했다는 이유로 보이는 메뉴를 전부 열어도 될까 설명하기","인증 상태과 권한 판단의 단계별 변화 비교하기"]
sources: [["Spring Security 서블릿 구조","https://docs.spring.io/spring-security/reference/servlet/architecture.html"]]
section: ["spring","인증과 인가",10]
exercise:
  title: Spring Security 인증·인가 실습
  input: 비교 조건
  labels:
    - 인증 상태
    - 권한 판단
  scenarios:
    - option: 자격 증명 없음
      stages:
        - action: 요청 수신
          why: 주체를 확인할 증명이 없습니다.
          values:
            - 확인되지 않음
            - 대기
        - action: 접근 판단
          why: 인증이 필요한 API입니다.
          values:
            - 인증 필요
            - '401'
    - option: 일반 업무 권한
      stages:
        - action: 인증 단계
          why: 유효한 자격 증명과 기본 권한이 확인됩니다.
          values:
            - 인증 완료
            - 권한 검사 전
        - action: 접근 판단
          why: 보고서 권한이 없습니다.
          values:
            - 인증 유지
            - '403'
    - option: 보고서 권한
      stages:
        - action: 인증 단계
          why: 주체와 권한을 확인합니다.
          values:
            - 인증 완료
            - 권한 검사 전
        - action: 접근 판단
          why: 보고서 읽기 정책을 만족합니다.
          values:
            - 인증 유지
            - 허용
review:
  title: 다음 요청에서도 인증 정보가 살아 있을까?
  requestLabel: 요청 사이 애플리케이션 정책
  resultLabel: 다음 요청의 주체
  examples:
    - condition: 세션 저장소 사용
      input: |-
        앞선 요청 로그인 성공 
        다음 요청에 해당 세션 쿠키
      output: 저장소에서 사용자 인증 복원
      explanation: 인증 저장 정책이 있는 요청입니다.
    - condition: 토큰만 확인하는 API
      input: |-
        앞선 요청 v1은 토큰 제공 
        다음 요청에 토큰 없음
      output: 이 요청에는 인증 없음
      explanation: 이 구성은 세션으로 이전 인증을 이어받지 않습니다.
---

> **짧은 답변 가이드**  
> 인증은 요청 주체를 확인하고, 인가는 그 주체가 특정 자원에서 할 수 있는 일을 판단합니다.

## 동작 원리

서버는 자격 증명을 검증해 인증 정보를 구성합니다. 이후 정책은 주체, 권한, 요청 자원과 맥락을 보고 접근을 판단합니다. 인증된 사용자라도 권한이 부족할 수 있습니다. 이 모델은 브라우저 로그인 리다이렉트 대신 API의 401과 403 응답을 사용합니다.

## 조건을 바꿔 비교하기

관리 보고서를 읽는 API입니다. 자격 증명 누락, 일반 업무 사용자, 보고서 권한을 가진 사용자로 전환해 어디서 판단이 갈리는지 확인하세요.

::lab(case)

## 실무에서 확인하기

요청에서 사용 가능한 인증은 SecurityContext를 통해 얻습니다. 요청 간에 이를 저장하는 방식은 구성에 달려 있습니다. API의 토큰 방식은 매 요청의 자격 증명을 확인할 수 있고, 세션 방식은 서버의 저장소를 사용할 수 있습니다.

::lab(review)

### 비동기 작업에서 현재 요청의 스레드 정보를 그대로 사용할 수 있을까?

새 실행 경계에서 필요한 인증 정보를 어떻게 전달하는지 설정과 프레임워크 계약을 확인해야 합니다.

## 꼬리질문과 해설

### 로그인에 성공했다는 이유로 보이는 메뉴를 전부 열어도 될까?

보이는 메뉴와 데이터 접근 권한은 별개입니다. 서버에서 요청마다 필요한 권한과 자원 소유권을 검사하고 UI는 이를 표현합니다.
