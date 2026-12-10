---
slug: "http-headers"
title: "같은 URL에 다른 표현이 돌아오는 이유는?"
category: "네트워크"
summary: "협상 헤더는 응답의 표현 선택에 영향을 주고, Vary는 공유 캐시에 그 선택 정보를 반영하게 합니다. 인증 헤더와 캐시 지시문은 가시 범위를 따로 제어합니다."
minutes: 15
date: "2026-12-09"
published: true
tags: ["HTTP 헤더와 캐시 변형","네트워크"]
cover: "dns"
sources: [["HTTP 콘텐츠 협상과 인증","https://www.rfc-editor.org/rfc/rfc9110.html"],["HTTP 캐시 키와 검증","https://www.rfc-editor.org/rfc/rfc9111.html"],["HSTS","https://www.rfc-editor.org/rfc/rfc6797.html"]]
section: ["web","HTTP 의미와 전송",60]
exercise:
  title: HTTP 헤더와 캐시 변형 실습
  input: 비교 조건
  labels:
    - 공유 캐시 키
    - 영어 요청 응답
  scenarios:
    - option: Vary 없음
      stages:
        - action: 한국어 응답 저장
          why: URL만 기준으로 한국어가 저장됩니다.
          values:
            - /guide
            - 대기
        - action: 영어 요청 도착
          why: 캐시가 URL이 같다고 판단해 이전 본문을 제공합니다.
          values:
            - /guide
            - 한국어 본문
    - option: 'Vary: Accept-Language'
      stages:
        - action: 한국어 응답 저장
          why: 요청의 언어 헤더가 캐시 선택에 반영됩니다.
          values:
            - /guide + ko
            - 대기
        - action: 영어 요청 도착
          why: 다른 변형으로 원본 서버에서 영어 응답을 받습니다.
          values:
            - /guide + en
            - 영어 본문
review:
  title: 저장·신선도·재검증 정책
  requestLabel: 자원과 응답 헤더
  resultLabel: 다음 요청의 처리
  examples:
    - condition: 버전이 있는 CSS
      input: |-
        /site.a831.css 
        public, max-age=31536000
      output: 신선한 동안 캐시 응답
      explanation: 내용을 배포할 때 새 이름으로 바꿉니다.
    - condition: 도움말 문서
      input: |-
        /guide 
        no-cache, ETag: "v7"
      output: |-
        If-None-Match: "v7" 
        같으면 304
      explanation: 저장된 내용은 검증한 뒤 사용합니다.
    - condition: 개인 문서
      input: |-
        /exports/current 
        no-store
      output: 캐시에 저장하지 않음
      explanation: 저장 허용과 재검증은 다른 정책입니다.
widgets:
  cc:
    type: choice
    title: Cache-Control 지시어
    options:
    - label: max-age=3600
      tone: ok
      code: '0~3600초: 서버에 묻지 않고 캐시 사용

        3600초 이후: 재검증 필요'
      note: 신선도 수명을 정합니다. 그 사이에 서버에서 바뀌어도 클라이언트는 모릅니다.
    - label: no-cache
      tone: info
      code: '저장: O

        사용 전 재검증: 매번'
      note: 저장은 하지만 쓸 때마다 ETag로 확인합니다. 바뀌지 않았으면 304로 가볍게 끝납니다.
    - label: no-store
      tone: bad
      code: '저장: X (브라우저·CDN 모두)'
      note: 민감한 데이터에 씁니다. 뒤로 가기에서도 다시 요청합니다.
    - label: private
      tone: warn
      code: '브라우저 캐시: O

        CDN·프록시: X'
      note: 사용자별 응답을 공유 캐시가 저장하지 않게 합니다.
    - label: public, s-maxage=600
      tone: ok
      code: '브라우저: max-age 따름

        CDN: 600초'
      note: 공유 캐시에는 따로 수명을 줄 수 있습니다.
  etag:
    type: sequence
    title: 조건부 요청
    actors:
    - 브라우저
    - 브라우저 캐시
    - 서버
    variants:
    - label: 바뀌지 않음
      steps:
      - from: 2
        to: 0
        label: '200 ETag: "v7" max-age=60'
        note: 첫 응답에 내용 식별자를 붙여 줍니다.
      - from: 0
        to: 1
        label: 저장
        note: 60초 동안은 서버에 묻지 않습니다.
      - from: 0
        to: 2
        label: 'If-None-Match: "v7"'
        note: 60초가 지나 재검증합니다.
      - from: 2
        to: 0
        label: 304 Not Modified
        tone: ok
        note: 본문 없이 헤더만 옵니다. 캐시 수명도 새로 갱신됩니다.
      - from: 1
        to: 0
        label: 캐시 본문 사용
        tone: ok
        note: 다운로드는 거의 없습니다.
    - label: 바뀜
      steps:
      - from: 0
        to: 2
        label: 'If-None-Match: "v7"'
        note: 재검증합니다.
      - from: 2
        to: 0
        label: '200 ETag: "v8" + 본문'
        tone: info
        note: 내용이 바뀌어 새 본문과 새 ETag를 줍니다.
      - from: 0
        to: 1
        label: 교체
        note: 캐시를 새 버전으로 바꿉니다.
  strategy:
    type: choice
    title: 콘텐츠별 캐시 설정
    options:
    - label: 해시 붙은 정적 파일
      tone: ok
      code: '/assets/app.3f9a1c.js

        Cache-Control: public, max-age=31536000, immutable'
      note: 내용이 바뀌면 파일 이름이 바뀌므로 영원히 캐시해도 됩니다.
    - label: HTML
      tone: info
      code: '/index.html

        Cache-Control: no-cache

        ETag: "b12"'
      note: 새 해시 파일 이름을 담은 HTML을 바로 받아야 하므로 매번 재검증합니다.
    - label: 공개 API 목록
      tone: warn
      code: '/api/products

        Cache-Control: public, max-age=30, stale-while-revalidate=60'
      note: 짧게 캐시하고, 만료 직후에는 옛 값을 주면서 뒤에서 갱신합니다.
    - label: 개인 정보
      tone: bad
      code: '/api/me

        Cache-Control: private, no-store'
      note: 공유 캐시는 물론 디스크에도 남기지 않습니다.
  authz:
    type: choice
    title: Authorization 스킴
    options:
    - label: Basic
      tone: warn
      code: 'Authorization: Basic YWxpY2U6czNjcmV0

        (= base64("alice:s3cret"))'
      note: 디코딩하면 비밀번호가 그대로 보입니다. HTTPS 없이 쓰면 안 됩니다.
    - label: Bearer
      tone: ok
      code: 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI3In0.Qm…'
      note: 토큰 소지자에게 권한을 줍니다. 짧은 만료와 HTTPS가 필수이고, 로그나 URL에 남기지 않습니다.
    - label: 실패 응답
      tone: bad
      code: 'HTTP/1.1 401 Unauthorized

        WWW-Authenticate: Bearer realm="api", error="invalid_token"'
      note: 어떤 방식으로 다시 인증해야 하는지 알려 줍니다.
  negotiate:
    type: sequence
    title: 언어 협상과 Vary
    actors:
    - 한국어 사용자
    - CDN
    - 원본 서버
    - 영어 사용자
    variants:
    - label: Vary 있음
      steps:
      - from: 0
        to: 1
        label: 'Accept-Language: ko'
        note: 한국어를 원합니다.
      - from: 1
        to: 2
        label: MISS
        note: 캐시에 없어 원본에 묻습니다.
      - from: 2
        to: 1
        label: 'Content-Language: ko, Vary: Accept-Language'
        tone: ok
        note: 언어별로 따로 캐시하라고 알립니다.
      - from: 3
        to: 1
        label: 'Accept-Language: en'
        note: 영어 사용자의 요청입니다.
      - from: 1
        to: 2
        label: MISS (다른 캐시 키)
        tone: ok
        note: 언어가 달라 별도 항목으로 봅니다. 영어 응답을 받아 옵니다.
    - label: Vary 없음
      steps:
      - from: 0
        to: 1
        label: 'Accept-Language: ko'
        note: 한국어 페이지가 캐시됩니다.
      - from: 3
        to: 1
        label: 'Accept-Language: en'
        note: 같은 URL이라 캐시 키가 같습니다.
      - from: 1
        to: 3
        label: 한국어 페이지
        tone: bad
        note: 영어 사용자가 한국어 페이지를 받습니다.
  security:
    type: choice
    title: 보안 헤더
    options:
    - label: HSTS
      tone: ok
      code: 'Strict-Transport-Security: max-age=31536000; includeSubDomains'
      note: 1년 동안 이 도메인은 HTTPS로만 접속합니다. 공용 와이파이에서 HTTP로 끌어내리는 공격을 막습니다.
    - label: CSP
      tone: ok
      code: 'Content-Security-Policy: default-src ''self''; script-src ''self'' https://cdn.example.com'
      note: 허용한 출처의 스크립트만 실행합니다. 주입된 인라인 스크립트가 실행되지 않습니다.
    - label: frame-ancestors
      tone: info
      code: 'Content-Security-Policy: frame-ancestors ''none''

        X-Frame-Options: DENY'
      note: 다른 사이트의 iframe에 들어가지 못하게 해 투명 버튼을 덮는 클릭재킹을 막습니다.
    - label: nosniff
      tone: info
      code: 'X-Content-Type-Options: nosniff'
      note: Content-Type과 다른 형식으로 추측해 실행하지 않습니다.
pitfalls:
- title: 배포했는데 사용자는 옛 화면을 봄
  symptom: 새 버전을 배포했지만 일부 사용자는 강력 새로고침 전까지 옛 JS를 씁니다.
  cause: 파일 이름에 버전이 없는 app.js에 긴 max-age를 줬습니다.
  fix: 빌드 산출물 이름에 내용 해시를 넣고, HTML은 no-cache로 재검증합니다.
- title: 다른 사용자의 개인 정보가 보임
  symptom: CDN 뒤에서 내 정보 페이지에 다른 사람 이름이 나옵니다.
  cause: 인증된 응답에 public 캐시가 허용돼 CDN이 저장하고 다른 사용자에게 돌려줬습니다.
  fix: 사용자별 응답에는 private 또는 no-store를 붙이고 CDN에서 Authorization·Cookie 요청을 캐시하지 않게 설정합니다.
- title: no-cache를 붙였는데 캐시가 됨
  symptom: no-cache인데 브라우저 개발자 도구에 캐시 항목이 보입니다.
  cause: no-cache는 저장 금지가 아니라 사용 전 재검증 요구입니다.
  fix: 저장 자체를 막으려면 no-store를 씁니다.
quiz:
- q: 응답을 아예 저장하지 못하게 하는 지시어는?
  options:
  - no-cache
  - private
  - max-age=0
  - no-store
  answer: 3
  why: no-store만 저장 자체를 금지합니다.
- q: If-None-Match 요청에 리소스가 바뀌지 않았다면 응답은?
  options:
  - '304'
  - 200 + 본문
  - '204'
  - '412'
  answer: 0
  why: 304 Not Modified로 캐시된 본문을 쓰라고 알립니다.
- q: 같은 URL을 언어별로 다르게 응답할 때 꼭 필요한 헤더는?
  options:
  - 'Vary: Accept-Language'
  - ETag
  - Content-Length
  - Location
  answer: 0
  why: Vary가 캐시 키에 Accept-Language를 포함시켜 언어별로 따로 저장하게 합니다.
- q: HTTP 접속을 HTTPS로 강제하는 헤더는?
  options:
  - Content-Security-Policy
  - Strict-Transport-Security
  - X-Frame-Options
  - Access-Control-Allow-Origin
  answer: 1
  why: HSTS가 일정 기간 HTTPS만 사용하도록 강제합니다.
checks:
- 'Cache-Control: max-age 신선도, no-cache 매번 재검증, no-store 저장 금지, private 브라우저만'
- '재검증: `ETag`·`If-None-Match`로 변경이 없으면 304, 본문 재전송 없음'
- '캐시 전략: 해시 파일은 1년 immutable, HTML은 no-cache, 개인 데이터는 private·no-store'
- '인증: Basic은 Base64일 뿐(HTTPS 필수), Bearer는 토큰 소지자 권한, 실패 시 401 + WWW-Authenticate'
- '콘텐츠 협상: Accept 계열로 요청하고 `Vary`로 캐시 키를 나눔'
- '보안 헤더: HSTS 다운그레이드, CSP XSS, frame-ancestors 클릭재킹, nosniff 형식 추측 방지'
---

> **짧은 답변 가이드**  
> 협상 헤더는 응답의 표현 선택에 영향을 주고, Vary는 공유 캐시에 그 선택 정보를 반영하게 합니다. 인증 헤더와 캐시 지시문은 가시 범위를 따로 제어합니다.

## Cache-Control — 캐시를 지배하는 단 하나의 헤더

응답을 저장해도 되는지, 얼마 동안 그대로 써도 되는지는 `Cache-Control`이 정합니다. `max-age=3600`이면 1시간 동안 서버에 묻지 않고 재사용합니다. `no-cache`는 이름과 달리 저장은 하되 쓸 때마다 서버에 확인하라는 뜻이고, 아예 저장하지 말라는 것은 `no-store`입니다. `private`은 브라우저에만, `public`은 CDN 같은 공유 캐시에도 저장을 허용합니다.

같은 URL이라도 요청 헤더에 따라 다른 표현을 돌려준다면 `Vary`로 어떤 헤더가 캐시 키에 들어가는지 알려야 합니다. 그렇지 않으면 공유 캐시가 한 사용자의 표현을 다른 사용자에게 줄 수 있습니다.

::lab(w:cc)

Vary가 없을 때와 Accept-Language로 표현을 나눌 때, 공유 캐시가 두 사용자에게 무엇을 돌려주는지 비교해 보세요.

::lab(case)

## 캐시 재검증 — ETag로 304를 이끌어내는 법

신선도 시간이 지난 캐시는 바로 버리지 않고 서버에 "아직 유효한가"를 묻습니다. 서버가 처음 응답에 `ETag: "v7"`(내용 식별자)이나 `Last-Modified`를 붙여 주면, 브라우저는 다음 요청에 `If-None-Match: "v7"`이나 `If-Modified-Since`를 보냅니다. 바뀌지 않았다면 서버는 본문 없이 `304 Not Modified`만 돌려주고 브라우저는 캐시된 본문을 다시 씁니다.

본문을 다시 받지 않으니 대역폭이 크게 줄지만 왕복 한 번은 여전히 듭니다.

::lab(w:etag)

## 캐시 전략 패턴 — 콘텐츠 유형별 최적 설정

파일 이름에 내용 해시가 들어간 정적 파일(`app.3f9a1c.js`)은 내용이 바뀌면 이름도 바뀌므로 1년짜리 `max-age`와 `immutable`을 붙여도 안전합니다. 반대로 HTML은 새 배포를 바로 반영해야 하므로 `no-cache`로 매번 재검증합니다. 로그인한 사용자의 개인 데이터는 `private`이나 `no-store`로 공유 캐시를 막습니다.

::lab(w:strategy)

버전이 붙은 CSS, 도움말 문서, 개인 문서에 각각 어떤 저장·신선도·재검증 정책이 맞는지 비교해 보세요.

::lab(review)

### ETag가 같으면 전체 본문을 다시 보내야 할까?

조건부 조회에서 서버가 304를 반환하면 클라이언트는 저장한 본문을 재사용할 수 있습니다.

## HTTP 인증 — Authorization 헤더 완전 해부

클라이언트는 `Authorization: <스킴> <자격 증명>` 형태로 자신을 증명합니다. Basic 스킴은 `아이디:비밀번호`를 Base64로 인코딩할 뿐 암호화가 아니라서 반드시 HTTPS 위에서만 씁니다. Bearer 스킴은 로그인 과정에서 발급받은 토큰(JWT 같은)을 그대로 실어 보내며, 토큰을 가진 사람은 누구든 그 권한을 쓸 수 있습니다.

인증이 없거나 잘못됐을 때 서버는 401과 함께 `WWW-Authenticate` 헤더로 어떤 방식으로 인증해야 하는지 알려 줍니다.

::lab(w:authz)

## 콘텐츠 협상 — Accept 헤더로 원하는 형식 요청하기

같은 리소스를 여러 형식이나 언어로 제공할 때 클라이언트는 원하는 것을 요청 헤더로 알립니다. `Accept`는 미디어 타입, `Accept-Language`는 언어, `Accept-Encoding`은 압축 방식입니다. `q` 값으로 선호도를 표시할 수 있습니다. 서버는 가능한 것 중 가장 알맞은 표현을 고르고, 응답의 `Content-Type`, `Content-Language`, `Content-Encoding`으로 무엇을 골랐는지 밝힙니다.

협상 결과에 따라 같은 URL의 응답이 달라지므로 `Vary`에 사용한 요청 헤더를 꼭 적어야 합니다.

::lab(w:negotiate)

## 보안 헤더 — 한 줄로 방어하는 XSS·Clickjacking·다운그레이드

브라우저는 응답 헤더로 받은 보안 정책을 강제합니다. `Strict-Transport-Security`는 이후 일정 기간 HTTP 접속을 HTTPS로 강제해 다운그레이드 공격을 막습니다. `Content-Security-Policy`는 스크립트를 불러올 수 있는 출처를 제한해 XSS 피해를 줄입니다. `X-Frame-Options`나 CSP의 `frame-ancestors`는 다른 사이트가 내 페이지를 iframe에 넣지 못하게 해 클릭재킹을 막습니다. `X-Content-Type-Options: nosniff`는 브라우저가 형식을 추측하지 않게 합니다.

::lab(w:security)

## 꼬리질문과 해설

### Vary만 지정하면 개인 정보가 든 응답도 안전하게 공유할 수 있을까?

Vary는 표현을 고르는 요청 필드를 알려 줍니다. 응답을 공유 캐시에 저장해도 되는지는 Cache-Control과 인증 관련 규칙을 따로 판단해야 합니다.
