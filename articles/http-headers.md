---
slug: "http-headers"
title: "같은 URL에 다른 표현이 돌아오는 이유는?"
category: "네트워크"
summary: "협상 헤더는 응답의 표현 선택에 영향을 주고, Vary는 공유 캐시에 그 선택 정보를 반영하게 합니다. 인증 헤더와 캐시 지시문은 가시 범위를 따로 제어합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["HTTP 헤더와 캐시 변형","네트워크"]
cover: "dns"
checks: ["Vary만 지정하면 개인 정보가 든 응답도 안전하게 공유할 수 있을까 설명하기","공유 캐시 키과 영어 요청 응답의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 협상 헤더는 응답의 표현 선택에 영향을 주고, Vary는 공유 캐시에 그 선택 정보를 반영하게 합니다. 인증 헤더와 캐시 지시문은 가시 범위를 따로 제어합니다.

## 동작 원리

Accept-Language는 클라이언트의 언어 선호를 표현합니다. 서버가 요청 헤더에 따라 서로 다른 응답을 보낸다면 Vary로 관련 필드를 알릴 수 있습니다. 요청의 Authorization을 처리하는 응답을 공유 캐시가 재사용할 때는 표준의 별도 제한을 지켜야 합니다. 개인 응답에는 해당 제품 계약에 맞는 Cache-Control 정책을 명시합니다.

보안 헤더의 역할도 다릅니다. 예를 들어 HSTS는 이후 요청에 HTTPS를 쓰도록 브라우저에 정책을 기억하게 하는 기능이며, 현재 응답의 본문 변형을 고르는 협상 헤더는 아닙니다.

## 조건을 바꿔 비교하기

공개 도움말 사이트가 같은 URL에서 한국어와 영어를 제공합니다. 한국어 응답이 공유 캐시에 먼저 들어간 후 영어 요청을 보냅니다. 최종 언어가 바뀌는 이유를 캐시 키와 비교해 보세요. 실습은 같은 URL과 두 요청만 두고 만료를 생략합니다.

::lab(case)

## 실무에서 확인하기

no-cache는 저장한 응답을 검증 후 쓰라는 뜻입니다. no-store는 해당 교환의 저장을 금합니다. 내용 해시를 포함한 정적 파일은 내용이 바뀔 때 URL도 바뀌므로 긴 신선도 정책과 잘 맞습니다.

::lab(review)

### ETag가 같으면 전체 본문을 다시 보내야 할까?

조건부 조회에서 서버가 304를 반환하면 클라이언트는 저장한 본문을 재사용할 수 있습니다.

## 꼬리질문과 해설

### Vary만 지정하면 개인 정보가 든 응답도 안전하게 공유할 수 있을까?

Vary는 표현을 고르는 요청 필드를 알려 줍니다. 응답을 공유 캐시에 저장해도 되는지는 Cache-Control과 인증 관련 규칙을 따로 판단해야 합니다.
