---
slug: "spring-oauth-login"
title: "소셜 로그인에서 브라우저와 서버는 무엇을 주고받을까?"
category: "Spring"
summary: "브라우저는 공급자 인증 화면을 거쳐 콜백으로 돌아오고, 애플리케이션은 서버 쪽에서 인가 코드를 토큰으로 교환합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Spring OAuth 2.0 로그인","Spring"]
cover: "topic"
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
widgets:
  flow:
    type: sequence
    title: 인가 코드 교환 과정
    actors:
    - 브라우저
    - 내 서버(Client)
    - 공급자 인가 서버
    - 공급자 API
    variants:
    - label: 동의 완료
      steps:
      - from: 0
        to: 1
        label: GET /oauth2/authorization/google
        note: state와 code_verifier를 세션에 저장합니다.
      - from: 1
        to: 0
        label: 302 → 공급자 (state, code_challenge)
        note: 브라우저를 공급자로 보냅니다.
      - from: 0
        to: 2
        label: 로그인·동의
        note: 비밀번호는 공급자만 봅니다.
      - from: 2
        to: 0
        label: 302 → /login/oauth2/code/google?code&state
        note: 일회용 코드를 콜백으로 전달합니다.
      - from: 0
        to: 1
        label: 콜백
        note: state가 세션 값과 같은지 확인합니다.
      - from: 1
        to: 2
        label: POST /token (code, secret, verifier)
        tone: ok
        note: 서버 간 통신으로 토큰을 받습니다.
      - from: 1
        to: 3
        label: GET userinfo
        tone: ok
        note: Access Token으로 사용자 정보를 조회합니다.
    - label: 사용자 취소
      steps:
      - from: 0
        to: 2
        label: 동의 화면에서 취소
        note: 사용자가 권한 부여를 거절했습니다.
      - from: 2
        to: 0
        label: 302 → 콜백?error=access_denied
        tone: warn
        note: code가 없습니다.
      - from: 0
        to: 1
        label: 콜백
        tone: bad
        note: 교환할 코드가 없어 토큰 요청을 보내지 않고 실패 핸들러로 갑니다.
    - label: state 불일치
      steps:
      - from: 0
        to: 1
        label: 콜백 (위조된 state)
        tone: bad
        note: 공격자가 자기 code를 피해자 브라우저로 보낸 경우입니다.
      - from: 1
        to: 1
        label: 세션 state와 비교 실패
        tone: bad
        note: authorization_request_not_found로 거부합니다.
  providers:
    type: choice
    title: 공급자별 설정
    options:
    - label: Google
      badge: 내장
      tone: ok
      code: "spring.security.oauth2.client.registration.google:\n  client-id: ${GOOGLE_CLIENT_ID}\n  client-secret: ${GOOGLE_CLIENT_SECRET}\n  scope: openid, profile, email"
      note: CommonOAuth2Provider에 엔드포인트가 내장돼 있고 OIDC를 지원합니다.
    - label: Kakao
      badge: 직접 등록
      tone: warn
      code: "registration.kakao:\n  client-id: ${KAKAO_REST_KEY}\n  client-authentication-method: client_secret_post\n  authorization-grant-type: authorization_code\n  redirect-uri: \"{baseUrl}/login/oauth2/code/kakao\"\nprovider.kakao:\n  authorization-uri: https://kauth.kakao.com/oauth/authorize\n  token-uri: https://kauth.kakao.com/oauth/token\n  user-info-uri: https://kapi.kakao.com/v2/user/me\n  user-name-attribute: id"
      note: 이메일은 kakao_account.email 안에 있습니다.
    - label: Naver
      badge: 직접 등록
      tone: warn
      code: "provider.naver:\n  authorization-uri: https://nid.naver.com/oauth2.0/authorize\n  token-uri: https://nid.naver.com/oauth2.0/token\n  user-info-uri: https://openapi.naver.com/v1/nid/me\n  user-name-attribute: response"
      note: 사용자 정보가 response 객체로 감싸져 있어 중첩 맵을 꺼내야 합니다.
  mapping:
    type: choice
    title: 공급자 응답 정규화
    options:
    - label: 응답 비교
      code: 'google: { "sub": "1098…", "email": "a@gmail.com", "name": "…" }

        kakao:  { "id": 3141…, "kakao_account": { "email": "…" } }

        naver:  { "response": { "id": "AbC…", "email": "…" } }'
      note: 같은 정보가 공급자마다 다른 위치에 있습니다.
    - label: 서비스 코드
      tone: ok
      code: "public OAuth2User loadUser(OAuth2UserRequest req) {\n  OAuth2User raw = delegate.loadUser(req);\n  String provider = req.getClientRegistration().getRegistrationId();\n  Profile p = Profile.of(provider, raw.getAttributes()); // 공급자별 변환\n  Member m = members.findOrJoin(p.provider(), p.providerId(), p);\n  return new DefaultOAuth2User(m.authorities(), raw.getAttributes(), nameKey);\n}"
      note: 공통 Profile로 바꾼 뒤 회원과 연결하고 내 권한을 부여합니다.
    - label: 키 선택
      tone: warn
      facts:
      - - 로컬 키
        - (provider, providerId)
      - - 표시 속성
        - 이메일·이름·사진 (변경 가능)
      note: 이메일이나 이름은 바뀔 수 있으므로 식별 키로 쓰지 않습니다.
  branch:
    type: choice
    title: 회원 처리 분기
    options:
    - label: 키로 회원 있음
      badge: 로그인
      tone: ok
      note: 표시 이름·사진 같은 가변 속성만 갱신하고 로그인시킵니다.
    - label: 키 없음 · 이메일도 없음
      badge: 신규 가입
      tone: ok
      note: 회원을 만들고 필요하면 약관 동의·추가 정보 화면으로 보냅니다.
    - label: 키 없음 · 같은 이메일 회원 있음
      badge: 연결 절차
      tone: warn
      note: 자동 병합하지 않고 기존 계정 로그인 후 연결을 확인받습니다.
    - label: 이메일 미검증 공급자
      badge: 병합 금지
      tone: bad
      note: 검증되지 않은 이메일로 병합하면 계정 탈취가 가능합니다.
pitfalls:
- title: redirect_uri_mismatch 오류
  symptom: 공급자 화면에서 바로 오류가 납니다.
  cause: 공급자 콘솔에 등록한 콜백 URL과 요청의 redirect-uri가 다릅니다(포트·스킴·경로 포함).
  fix: '{baseUrl}/login/oauth2/code/{registrationId} 형식을 콘솔에 정확히 등록하고, 프록시 뒤라면 forward-headers-strategy를 설정합니다.'
- title: 이메일로 계정을 찾다가 다른 사람과 합쳐짐
  symptom: 소셜 로그인 후 다른 사용자의 데이터가 보입니다.
  cause: 검증되지 않았거나 재할당된 이메일을 식별 키로 사용했습니다.
  fix: (공급자, 공급자 ID)를 키로 쓰고 계정 연결은 명시적 절차로 처리합니다.
- title: Naver 로그인 후 사용자 이름이 맵 문자열로 표시됨
  symptom: getName()이 {id=…, email=…} 같은 값을 반환합니다.
  cause: user-name-attribute가 response 객체 전체를 가리킵니다.
  fix: CustomOAuth2UserService에서 response 맵을 꺼내 id를 이름 키로 지정합니다.
quiz:
- q: OAuth 로그인에서 state 파라미터의 역할은?
  options:
  - 토큰 암호화
  - 콜백 요청이 내가 시작한 요청인지 확인(CSRF 방지)
  - 사용자 권한 범위 지정
  - 토큰 만료 시간 지정
  answer: 1
  why: 세션에 저장한 state와 콜백의 state를 비교해 위조된 콜백을 거부합니다.
- q: 인가 코드를 토큰으로 교환하는 주체는?
  options:
  - 내 서버
  - 브라우저 JavaScript
  - 공급자 API 서버
  - 사용자
  answer: 0
  why: client-secret을 가진 서버가 서버 간 요청으로 교환하므로 토큰이 브라우저에 노출되지 않습니다.
- q: 소셜 회원을 식별하는 키로 가장 적절한 것은?
  options:
  - (공급자, 공급자 내 사용자 ID)
  - 이메일
  - 닉네임
  - 프로필 사진 URL
  answer: 0
  why: 공급자가 보장하는 안정 ID만 바뀌지 않습니다.
checks:
- '인가 코드 흐름: 공급자 동의 → 콜백으로 code → 서버가 secret으로 토큰 교환'
- '보안 장치: state로 위조 콜백(CSRF) 방지, PKCE로 코드 가로채기 방지'
- '공급자 설정: Google은 내장, Kakao·Naver는 provider URI와 user-name-attribute 직접 지정'
- 'CustomOAuth2UserService: 공급자별 응답을 공통 Profile로 정규화하고 회원·권한 연결'
- '가입·로그인 분기: (provider, providerId)로 조회, 같은 이메일 자동 병합 금지'
---

> **짧은 답변 가이드**  
> 브라우저는 공급자 인증 화면을 거쳐 콜백으로 돌아오고, 애플리케이션은 서버 쪽에서 인가 코드를 토큰으로 교환합니다.

## Authorization Code 흐름

소셜 로그인은 OAuth 2.0 Authorization Code 흐름을 씁니다. 사용자가 "Google로 로그인"을 누르면 내 서버는 `state`(와 PKCE의 `code_challenge`)를 만들어 세션에 저장하고 브라우저를 공급자의 인가 화면으로 보냅니다. 사용자가 동의하면 공급자는 콜백 URL로 일회용 `code`를 붙여 돌려보냅니다. 내 서버는 `state`를 대조한 뒤 서버 간 요청으로 `code`를 Access Token(OIDC라면 ID Token 포함)으로 바꿉니다. 토큰은 브라우저를 거치지 않습니다.

::lab(w:flow)

사용자가 동의를 완료했을 때와 취소했을 때, 서버가 토큰 교환을 시작할 수 있는지 비교해 보세요.

::lab(case)

## Google·Kakao·Naver 설정 차이

Spring Security는 Google, GitHub 같은 공급자의 엔드포인트를 미리 알고 있어 `client-id`와 `client-secret`만 넣으면 됩니다. Kakao와 Naver는 내장 공급자가 아니므로 인가·토큰·사용자 정보 URI와 사용자 이름 속성을 `provider` 아래에 직접 적어야 합니다. 응답 구조도 달라서 Kakao는 `kakao_account` 안에, Naver는 `response` 안에 사용자 정보가 들어 있습니다.

::lab(w:providers)

## CustomOAuth2UserService — 공급자 응답을 내 사용자로

토큰 교환이 끝나면 `OAuth2UserService`가 사용자 정보 엔드포인트를 호출해 속성 맵을 받습니다. 기본 구현을 상속하거나 위임하는 `CustomOAuth2UserService`에서 공급자별 응답을 공통 형태(공급자, 공급자 내 ID, 이메일, 이름)로 바꾸고, 내 DB의 회원과 연결한 뒤 권한을 담은 `OAuth2User`를 반환합니다. OIDC 공급자는 `OidcUserService`가 같은 역할을 합니다.

::lab(w:mapping)

공급자가 보장하는 안정 ID와 바뀔 수 있는 표시 속성을 구분해 로컬 키를 정하는 과정을 확인해 보세요.

::lab(review)

### 표시 이름이나 이메일이 바뀌면 사용자 키도 달라질까?

공급자가 보장하는 안정 ID와 파티션을 로컬 키로 삼으면 가변 표시 속성과 동일성 판단을 분리할 수 있습니다.

## 신규 가입과 기존 로그인 분기

회원을 찾는 키는 이메일이 아니라 `(공급자, 공급자 내 사용자 ID)` 쌍이어야 합니다. 이메일은 바뀔 수 있고 공급자마다 검증 여부가 다릅니다. 키로 회원이 있으면 로그인, 없으면 신규 가입으로 처리합니다. 같은 이메일의 다른 계정이 이미 있다면 자동으로 합치지 말고, 기존 계정으로 로그인한 뒤 연결하는 절차를 거치게 합니다.

::lab(w:branch)

## 꼬리질문과 해설

### 공급자가 반환한 이메일이 같으면 기존 계정을 자동으로 합쳐도 될까?

이메일 제공·검증 규칙과 변경 가능성이 공급자마다 다릅니다. 안정된 발급자·주체 식별자와 앱이 정한 본인 확인 또는 계정 연결 절차를 사용합니다.
