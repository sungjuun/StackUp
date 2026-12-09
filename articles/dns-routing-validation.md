---
slug: "dns-routing-validation"
title: "DNS가 검증 정보와 여러 응답을 제공하는 이유는?"
category: "네트워크"
summary: "DNSSEC은 DNS 데이터의 출처와 무결성을 검증합니다. 여러 주소를 응답하는 DNS 분산과 CDN 목적지 선택은 별도의 운영 정책입니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["DNSSEC와 DNS 응답 분산","네트워크"]
cover: "dns"
checks: ["DNSSEC을 쓰면 HTTPS 인증서 검증은 필요 없어질까 설명하기","서명 검사과 접속 후보의 단계별 변화 비교하기"]
sources:
  - - DNSSEC 개요
    - 'https://www.rfc-editor.org/rfc/rfc4033.html'
  - - DNS 기본과 레코드 배치
    - 'https://www.rfc-editor.org/rfc/rfc1034.html'
  - - DNS 응답 순서와 부하 분산 사례
    - 'https://www.rfc-editor.org/rfc/rfc1794.html'
  - - DNS over TLS
    - 'https://www.rfc-editor.org/rfc/rfc7858.html'
  - - DNS over HTTPS
    - 'https://www.rfc-editor.org/rfc/rfc8484.html'
section: ["web","DNS와 트래픽 분산",30]
exercise:
  title: DNSSEC와 DNS 응답 분산 실습
  input: 비교 조건
  labels:
    - 서명 검사
    - 접속 후보
  scenarios:
    - option: 유효한 서명
      stages:
        - action: 주소 레코드 수신
          why: 권한 영역이 두 주소를 같은 RRset으로 돌려줍니다.
          values:
            - 검증 전
            - 미확정
        - action: 신뢰 경로 확인
          why: DS와 DNSKEY가 이어지고 레코드 서명이 유효합니다.
          values:
            - 성공
            - 192.0.2.31 · 192.0.2.32
    - option: 서명 불일치
      stages:
        - action: 주소 레코드 수신
          why: 같은 주소가 들어 있어도 신뢰 경로와 서명을 확인하기 전입니다.
          values:
            - 검증 전
            - 미확정
        - action: 검증 거부
          why: 검증하는 리졸버는 이 응답을 유효한 주소 정보로 반환할 수 없습니다.
          values:
            - 실패
            - 주소 사용 중단
review:
  title: DNS 질의와 응답을 보호하는 경계
  requestLabel: 리졸버 설정
  resultLabel: 보호 범위
  examples:
    - condition: 검증만 사용
      input: 일반 DNS + 리졸버 DNSSEC 검증
      output: |-
        응답의 서명 검증 
        기기 질의는 평문 가능
      explanation: 데이터의 무결성과 전송의 기밀성은 다른 속성입니다.
    - condition: 암호화만 사용
      input: DoH + DNSSEC 검증 비활성
      output: |-
        리졸버까지 질의 암호화 
        DNSSEC 신뢰 사슬 확인 없음
      explanation: HTTPS로 리졸버에 연결하는 일은 전체 영역의 서명 검증을 대신하지 않습니다.
---

> **짧은 답변 가이드**  
> DNSSEC은 DNS 데이터의 출처와 무결성을 검증합니다. 여러 주소를 응답하는 DNS 분산과 CDN 목적지 선택은 별도의 운영 정책입니다.

## 동작 원리

검증 리졸버는 신뢰 앵커에서 시작해 상위 영역의 DS와 하위 영역의 DNSKEY를 연결하고 RRset의 서명을 확인합니다. 서명이 올바르면 응답의 무결성을 판단할 수 있지만, 질의 내용을 암호화하거나 해당 웹 서버의 상태를 검사하는 동작은 아닙니다.

여러 A·AAAA 응답, 지역별 응답, CDN 위임은 클라이언트가 연결할 주소 후보를 바꿉니다. TTL과 리졸버 위치에 따라 주소 교체가 보이는 시점이 다르고, 최종 주소 선택은 클라이언트 정책에도 의존합니다.

## 조건을 바꿔 비교하기

CDN에 붙은 보고서 사이트의 두 주소를 예로 듭니다. 검증이 성공해도 두 주소가 모두 도달 가능한지는 별도로 검사해야 합니다. 검증 실패 조건으로 바꾸면 기존 주소 후보가 사용자에게 쓰이지 않는 시점을 살펴보세요.

::lab(case)

## 실무에서 확인하기

DoH와 DoT는 각각 HTTPS와 TLS로 질의를 전송합니다. DNSSEC은 서명과 신뢰 사슬을 이용해 응답 데이터를 검증합니다. CDN 주소를 고르는 정책과 두 보호 방식은 별도로 설정할 수 있습니다.

::lab(review)

### 리졸버가 DoH를 제공하면 리졸버 이후의 모든 구간도 암호화될까?

기기와 설정한 리졸버 사이의 연결을 보호하며, 그 리졸버의 외부 질의는 별도 정책입니다.

## 꼬리질문과 해설

### DNSSEC을 쓰면 HTTPS 인증서 검증은 필요 없어질까?

일반 HTTPS 브라우저에서는 DNS 결과가 유효해도 TLS 계층에서 서비스 이름과 인증서를 따로 검증합니다. 주소 정보의 무결성과 웹 연결의 상대 인증은 검증 대상이 다릅니다.
