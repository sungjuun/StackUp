---
slug: "spring-oauth-login"
title: "소셜 로그인에서 브라우저와 서버는 무엇을 주고받을까?"
category: "Spring"
summary: "브라우저는 공급자 인증 화면을 거쳐 콜백으로 돌아오고, 애플리케이션은 서버 쪽에서 인가 코드를 토큰으로 교환합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Spring OAuth 2.0 로그인","Spring"]
cover: "topic"
checks: ["공급자가 반환한 이메일이 같으면 기존 계정을 자동으로 합쳐도 될까 설명하기","브라우저 콜백과 서버 후속 처리의 단계별 변화 비교하기"]
sources: [["OAuth2 Login 핵심 설정","https://docs.spring.io/spring-security/reference/servlet/oauth2/login/core.html"]]
section: ["spring","인증과 인가",40]
exercise:
  title: Spring OAuth 2.0 로그인 실습
  input: 비교 조건
  labels:
    - 브라우저 콜백
    - 서버 후속 처리
  scenarios:
    - option: 동의 완료
      stages:
        - action: 공급자로 이동
          why: 사용자가 앱의 요청 범위를 확인합니다.
          values:
            - 동의 화면
            - 대기
        - action: 성공 콜백
          why: 코드가 들어오고 앱 요청과 맞는 상태를 확인합니다.
          values:
            - 인가 코드
            - 토큰 교환 요청
        - action: 앱 로그인
          why: 검증된 공급자 신원에 따라 연결할 계정을 찾습니다.
          values:
            - 앱으로 돌아옴
            - 로컬 로그인 상태 설정
    - option: 사용자 취소
      stages:
        - action: 공급자로 이동
          why: 사용자가 동의하지 않는 경우입니다.
          values:
            - 동의 화면
            - 대기
        - action: 오류 콜백
          why: 교환할 코드 없이 오류가 돌아옵니다.
          values:
            - 동의 취소
            - 취소 화면 안내
review:
  title: 같은 이메일이 오는 두 공급자
  requestLabel: 공급자와 안정 식별자
  resultLabel: 로컬 계정 연결
  examples:
    - condition: 공급자만 다름
      input: |-
        공급자 A: id 51, mail a@example.net 
        공급자 B: id 51, 같은 mail
      output: 자동 병합 없이 각 공급자의 연결을 확인
      explanation: 서로 다른 발급자의 동일 숫자는 같은 ID 영역이라는 뜻이 아닙니다.
    - condition: 기존 공급자에서 이메일 변경
      input: |-
        공급자 A: id 51 유지 
        새 mail b@example.net
      output: |-
        연결된 계정 그대로 
        표시 속성 갱신 검토
      explanation: 동일성에 사용하는 값이 이메일과 구분되어 있습니다.
---

> **짧은 답변 가이드**  
> 브라우저는 공급자 인증 화면을 거쳐 콜백으로 돌아오고, 애플리케이션은 서버 쪽에서 인가 코드를 토큰으로 교환합니다.

## 동작 원리

Spring Security의 클라이언트 등록에는 공급자와 콜백에 관한 설정이 있습니다. 앱은 요청과 콜백을 이어 주는 state를 검증하고, 지원되는 구성에서는 PKCE로 코드 교환을 시작한 쪽을 확인할 수 있습니다. OIDC 공급자에서는 ID 토큰이 서비스의 로그인 판단에 쓰일 수 있고, 다른 OAuth 2.0 로그인은 사용자 정보 조회와 계정 연결 규칙이 필요합니다. Google, Kakao, Naver의 식별자와 클레임 이름은 공급자 설정 문서에서 각각 확인합니다.

## 조건을 바꿔 비교하기

가상의 출석 앱에서 외부 계정 연결을 시작합니다. 동의 완료와 사용자 취소를 바꿔 앱 서버가 토큰 요청을 보낼 수 있는 조건을 확인하세요. 인터넷 로그인이나 실제 공급자 호출은 하지 않습니다.

::lab(case)

## 실무에서 확인하기

OAuth 2.0 액세스 토큰은 자원 접근에 사용합니다. OIDC 구성이라면 검증된 issuer와 subject를 이용해 로그인 주체를 식별할 수 있습니다. 다른 공급자의 사용자 정보 API에서는 공급자별 안정 ID를 매핑합니다. 이메일 유사성을 자동 계정 병합 조건으로 사용하면 의도치 않게 다른 주체를 합칠 수 있습니다.

::lab(review)

### 표시 이름이나 이메일이 바뀌면 사용자 키도 달라질까?

공급자가 보장하는 안정 ID와 파티션을 로컬 키로 삼으면 가변 표시 속성과 동일성 판단을 분리할 수 있습니다.

## 꼬리질문과 해설

### 공급자가 반환한 이메일이 같으면 기존 계정을 자동으로 합쳐도 될까?

이메일 제공·검증 규칙과 변경 가능성이 공급자마다 다릅니다. 안정된 발급자·주체 식별자와 앱이 정한 본인 확인 또는 계정 연결 절차를 사용합니다.
