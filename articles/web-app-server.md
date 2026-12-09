---
slug: "web-app-server"
title: "웹 서버와 애플리케이션 서버는 요청을 어떻게 나눌까?"
category: "서버"
summary: "웹 서버는 정적 파일과 프록시 같은 HTTP 경계 처리를 맡을 수 있고, 애플리케이션 서버는 요청에 따라 비즈니스 로직을 실행합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["웹 서버와 애플리케이션 서버","서버"]
cover: "topic"
checks: ["동적 경로에도 캐시된 응답이 올 수 있을까 설명하기","앞단 웹 서버과 업스트림 앱의 단계별 변화 비교하기"]
sources: [["Nginx 정적 파일과 프록시","https://nginx.org/en/docs/beginners_guide.html"],["Jakarta Servlet 컨테이너","https://jakarta.ee/specifications/servlet/6.1/"]]
section: ["web","서버로 요청 전달하기",10]
exercise:
  title: 웹 서버와 애플리케이션 서버 실습
  input: 비교 조건
  labels:
    - 앞단 웹 서버
    - 업스트림 앱
  scenarios:
    - option: 정적 파일 /menu.svg
      stages:
        - action: 경로 선택
          why: 앞단 설정이 정적 경로를 찾습니다.
          values:
            - 정적 파일 검색
            - 호출 없음
        - action: 응답 작성
          why: 파일을 읽어 클라이언트에 반환합니다.
          values:
            - SVG 반환
            - 호출 없음
    - option: 동적 /api/rooms
      stages:
        - action: 경로 선택
          why: 앞단 설정이 API 요청을 upstream으로 보냅니다.
          values:
            - 프록시 전달
            - 예약 조회 시작
        - action: 응답 반환
          why: 앱이 예약 정보를 직렬화하고 앞단이 전달합니다.
          values:
            - JSON 전달
            - 동적 응답 생성
review:
  title: 같은 사이트의 두 건강 상태
  requestLabel: 검사할 경로
  resultLabel: 관측한 결과
  examples:
    - condition: 앞단 확인
      input: |-
        GET /assets/menu.svg 
        파일은 프록시 서버에 존재
      output: |-
        200 
        앱 프로세스의 상태는 알 수 없음
      explanation: 웹 서버의 정적 응답 기능만 확인했습니다.
    - condition: 동적 경로 확인
      input: |-
        GET /api/ready 
        업스트림 연결 거절
      output: |-
        예제 프록시에서 502 
        앱 전달 경로 확인 필요
      explanation: 앞단 연결과 업스트림 연결은 분리됩니다.
---

> **짧은 답변 가이드**  
> 웹 서버는 정적 파일과 프록시 같은 HTTP 경계 처리를 맡을 수 있고, 애플리케이션 서버는 요청에 따라 비즈니스 로직을 실행합니다.

## 동작 원리

웹 서버와 WAS는 역할 구분입니다. 하나의 프로세스가 양쪽 역할을 할 수도 있고, 정적 리소스를 CDN이 제공할 수도 있습니다. 앞단이 프록시 역할을 하면 요청 경로·헤더·클라이언트 연결과 upstream 연결을 따로 처리합니다. 정적 요청이 정상이어도 동적 로직의 DB 연결 여부까지 확인한 것은 아닙니다.

## 조건을 바꿔 비교하기

회의실 서비스의 메뉴 SVG와 현재 예약 목록을 요청합니다. 정적 파일은 앞단에 있고 /api 경로는 예약 앱으로 전달됩니다. 어떤 연결이 존재하는지 표시를 읽고 [Nginx 502 글](/articles/nginx-502)과 연결해 보세요.

::lab(case)

## 실무에서 확인하기

정적 파일 성공은 웹 서버가 파일을 보내는 데 성공했다는 신호입니다. 앞단을 통과하는 준비 상태 URL이 애플리케이션과 필요한 의존성을 어디까지 확인하는지 문서에 명시하세요. 같은 페이지 안에서도 파일과 API 요청은 서로 다른 결과를 낼 수 있습니다.

::lab(review)

### 앞단의 정적 200만 확인해도 요청을 보내도 될까?

정적 경로 확인은 앞단 상태에 유용하지만 비즈니스 요청을 받을 준비는 다른 검사에 맡기는 편이 정확합니다.

## 꼬리질문과 해설

### 동적 경로에도 캐시된 응답이 올 수 있을까?

응답 정책에 따라 가능합니다. 개인 사용자 상태나 무효화 요구에 맞게 캐시 가능 여부와 키를 결정합니다.
