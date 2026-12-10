---
slug: "web-app-server"
title: "웹 서버와 애플리케이션 서버는 요청을 어떻게 나눌까?"
category: "서버"
summary: "웹 서버는 정적 파일과 프록시 같은 HTTP 경계 처리를 맡을 수 있고, 애플리케이션 서버는 요청에 따라 비즈니스 로직을 실행합니다."
minutes: 11
date: "2026-12-09"
published: true
tags: ["웹 서버와 애플리케이션 서버","서버"]
cover: "topic"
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
widgets:
  roles:
    type: choice
    title: 역할별로 하는 일
    options:
    - label: 웹 서버
      badge: Nginx · Apache
      tone: info
      facts:
      - - 주 업무
        - 정적 파일, 프록시
      - - 응답
        - 미리 만들어진 파일
      - - 강점
        - 동시 연결 처리, 캐시
      - - 예
        - /index.html, /logo.svg
      note: 파일을 읽어 그대로 보내므로 CPU를 거의 쓰지 않습니다. 수만 개의 연결을 이벤트 루프로 다룰 수 있습니다.
    - label: WAS
      badge: Tomcat · Jetty
      tone: warn
      facts:
      - - 주 업무
        - 비즈니스 로직 실행
      - - 응답
        - 요청마다 생성
      - - 강점
        - DB 연동, 트랜잭션
      - - 예
        - /api/orders?user=7
      note: 요청을 스레드에 배정해 컨트롤러 코드를 실행합니다. DB 조회가 길어지면 스레드가 묶이므로 동시 처리 수에 한계가 있습니다.
    - label: 한 프로세스가 둘 다
      badge: Spring Boot 단독
      tone: ok
      facts:
      - - 구성
        - 내장 Tomcat
      - - 정적 파일
        - /static에서 서빙
      - - 장점
        - 단순한 배포
      - - 한계
        - 캐시·TLS 처리 부담
      note: 작은 서비스는 WAS 하나로 정적 파일까지 처리해도 충분합니다. 트래픽이 커지면 정적 처리와 TLS를 앞단으로 분리합니다.
  flow:
    type: sequence
    title: 경로에 따라 갈리는 요청
    actors:
    - 브라우저
    - 웹 서버
    - WAS
    - DB
    variants:
    - label: 정적 /logo.svg
      steps:
      - from: 0
        to: 1
        label: GET /logo.svg
        note: location /static 규칙에 걸립니다.
      - from: 1
        to: 1
        label: 디스크 읽기
        note: 파일을 읽어 바로 보냅니다. WAS는 관여하지 않습니다.
      - from: 1
        to: 0
        label: 200 + Cache-Control
        tone: ok
        note: 긴 캐시 수명을 붙여 다음에는 브라우저 캐시에서 끝나게 합니다.
    - label: 동적 /api/rooms
      steps:
      - from: 0
        to: 1
        label: GET /api/rooms
        note: location /api 규칙이 proxy_pass로 넘깁니다.
      - from: 1
        to: 2
        label: 프록시 요청
        note: 웹 서버가 새 연결(또는 keep-alive 연결)로 WAS에 요청합니다.
      - from: 2
        to: 3
        label: SELECT
        note: 컨트롤러가 예약 목록을 조회합니다.
      - from: 2
        to: 1
        label: 200 JSON
        note: WAS가 만든 응답을 웹 서버가 받습니다.
      - from: 1
        to: 0
        label: 200 JSON
        tone: ok
        note: 웹 서버가 그대로 클라이언트에 전달합니다.
    - label: WAS 다운
      steps:
      - from: 0
        to: 1
        label: GET /api/rooms
        note: 앞단은 정상적으로 요청을 받습니다.
      - from: 1
        to: 2
        label: 연결 거부
        tone: bad
        note: upstream 포트에 아무도 없습니다.
      - from: 1
        to: 0
        label: 502 Bad Gateway
        tone: bad
        note: 앞단은 살아 있지만 뒤쪽 응답을 얻지 못했다는 뜻입니다. 같은 시점에 /logo.svg는 여전히 200입니다.
  arch:
    type: sequence
    title: 운영 환경의 요청 경로
    actors:
    - 사용자
    - CDN
    - LB·웹 서버
    - WAS
    - DB
    variants:
    - label: 정적 리소스
      steps:
      - from: 0
        to: 1
        label: GET /app.js
        note: 가까운 엣지 서버로 갑니다.
      - from: 1
        to: 0
        label: HIT
        tone: ok
        note: 캐시에 있으면 원본 서버까지 가지 않고 끝납니다.
    - label: API 요청
      steps:
      - from: 0
        to: 1
        label: GET /api/me
        note: CDN은 캐시하지 않도록 설정된 경로를 원본으로 보냅니다.
      - from: 1
        to: 2
        label: MISS → 원본
        note: LB가 TLS를 종료하고 헬스 체크를 통과한 WAS를 고릅니다.
      - from: 2
        to: 3
        label: 프록시
        note: WAS 여러 대 중 하나에 전달됩니다.
      - from: 3
        to: 4
        label: 쿼리
        note: 사용자 정보를 조회합니다.
      - from: 3
        to: 0
        label: '200'
        tone: ok
        note: 응답은 같은 경로를 거꾸로 거쳐 돌아갑니다.
  compare:
    type: matrix
    title: 웹 서버 vs WAS
    rows:
    - 웹 서버
    - WAS
    cols:
    - 처리 대상
    - 확장 방법
    - 대표 장애 신호
    cells:
    - row: 0
      col: 0
      items:
      - 정적 파일
      - 프록시
      tone: info
      note: 디스크나 캐시에 있는 바이트를 그대로 보냅니다.
    - row: 0
      col: 1
      items:
      - 이벤트 루프
      - CDN
      tone: info
      note: 적은 스레드로 많은 연결을 다루고, 그 앞에 CDN을 두어 부하를 더 줄입니다.
    - row: 0
      col: 2
      items:
      - '404'
      - 502 · 504
      tone: warn
      note: 파일이 없으면 404, 뒤쪽 WAS가 응답하지 않으면 502나 504를 만듭니다.
    - row: 1
      col: 0
      items:
      - 동적 응답
      - 트랜잭션
      tone: warn
      note: 코드를 실행해 응답을 만들고 DB 트랜잭션을 관리합니다.
    - row: 1
      col: 1
      items:
      - 인스턴스 추가
      - 스레드 풀
      tone: warn
      note: 상태를 세션 저장소나 DB로 빼서 무상태로 만든 뒤 대수를 늘립니다.
    - row: 1
      col: 2
      items:
      - '500'
      - 응답 지연
      tone: bad
      note: 코드 예외는 500, DB 대기나 스레드 고갈은 지연으로 나타납니다.
checks:
- '역할 차이: 웹 서버는 정적 파일·프록시, WAS는 요청마다 코드를 실행해 동적 응답 생성'
- '경로 분기: 앞단이 `/static`은 직접 응답, `/api`는 upstream WAS로 프록시'
- '표준 구성: CDN → LB·웹 서버(TLS 종료) → WAS 여러 대 → DB'
- '장애 신호: 앞단 정상 + WAS 다운이면 정적은 200, API는 502'
- '헬스 체크: 정적 경로만 보면 WAS 장애를 놓치므로 동적 경로·의존성까지 확인'
---

> **짧은 답변 가이드**  
> 웹 서버는 정적 파일과 프록시 같은 HTTP 경계 처리를 맡을 수 있고, 애플리케이션 서버는 요청에 따라 비즈니스 로직을 실행합니다.

## WS와 WAS, 무엇이 다른가?

웹 서버(Web Server)는 HTTP 요청을 받아 이미 만들어진 파일을 돌려주는 데 특화돼 있습니다. HTML, CSS, 이미지 같은 정적 리소스를 디스크나 메모리에서 읽어 바로 보내고, TLS 종료, 압축, 캐시 헤더, 리버스 프록시 같은 HTTP 경계 처리를 맡습니다. Nginx와 Apache httpd가 대표적입니다.

애플리케이션 서버(WAS)는 요청마다 코드를 실행해 응답을 만들어 냅니다. 로그인 사용자의 주문 목록처럼 DB를 조회하고 비즈니스 규칙을 적용해야 하는 동적 응답이 여기서 나옵니다. 자바 진영에서는 서블릿 컨테이너인 Tomcat이, 스프링 부트에서는 내장 Tomcat이 이 역할을 합니다. 둘은 제품 구분이 아니라 역할 구분이라서, 하나의 프로세스가 둘 다 할 수도 있습니다.

::lab(w:roles)

## 요청이 처리되는 방식

앞단 웹 서버는 URL 경로를 보고 요청을 나눕니다. `/static/logo.svg`처럼 파일로 존재하는 경로는 자기가 바로 응답하고, `/api/...`처럼 코드 실행이 필요한 경로는 뒤쪽 WAS로 프록시합니다. 프록시할 때는 클라이언트와의 연결과 upstream과의 연결이 따로 존재합니다.

이 구분 때문에 같은 페이지 안에서도 결과가 갈립니다. 정적 파일은 200으로 잘 오는데 API만 502가 날 수 있습니다. 앞단이 살아 있다는 사실이 WAS나 DB가 살아 있다는 뜻은 아닙니다.

::lab(w:flow)

정적 파일과 동적 API를 각각 요청했을 때 어떤 연결이 만들어지는지 비교해 보세요.

::lab(case)

## 프로덕션 표준 아키텍처

운영 환경에서는 보통 "CDN → 로드 밸런서 → 웹 서버(리버스 프록시) → WAS 여러 대 → DB" 순서로 둡니다. 정적 리소스는 CDN 캐시에서 끝나고, 동적 요청만 안쪽까지 들어옵니다. 웹 서버는 TLS 종료, 요청 크기 제한, 느린 클라이언트 버퍼링을 맡아 WAS의 스레드가 네트워크 대기에 묶이지 않게 합니다.

WAS를 여러 대 두면 한 대가 죽어도 로드 밸런서가 나머지로 보냅니다. 이때 헬스 체크가 무엇을 확인하는지가 중요합니다. 정적 파일만 확인하면 WAS가 죽어도 정상으로 보입니다.

::lab(w:arch)

같은 사이트에서 앞단만 확인하는 헬스 체크와 동적 경로까지 확인하는 헬스 체크가 어떤 차이를 만드는지 보세요.

::lab(review)

### 앞단의 정적 200만 확인해도 요청을 보내도 될까?

정적 경로 확인은 앞단 상태에 유용하지만 비즈니스 요청을 받을 준비는 다른 검사에 맡기는 편이 정확합니다.

## 핵심 특성 비교

둘을 나누는 기준은 "응답을 미리 만들어 둘 수 있는가"입니다. 미리 만들 수 있으면 웹 서버나 CDN이 빠르고 싸게 처리하고, 요청마다 달라지면 WAS가 처리합니다. 장애가 났을 때도 어느 쪽의 문제인지 이 기준으로 좁혀 갑니다.

::lab(w:compare)

## 꼬리질문과 해설

### 동적 경로에도 캐시된 응답이 올 수 있을까?

응답 정책에 따라 가능합니다. 개인 사용자 상태나 무효화 요구에 맞게 캐시 가능 여부와 키를 결정합니다.
