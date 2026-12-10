---
slug: dns-records
title: DNS에 이름을 물으면 왜 주소 대신 다른 이름이 올까?
category: 네트워크
summary: 위임을 따라 권한 서버를 찾고 A·AAAA·CNAME·MX 응답마다 클라이언트가 다음에 할 일을 비교합니다.
minutes: 13
date: "2026-12-09"
published: true
tags: [DNS, DNS 레코드, IPv4, IPv6, CNAME, MX, NS, 재귀 질의]
cover: dns
sources:
  - [RFC 1034 · 재귀 질의와 위임 처리, "https://www.rfc-editor.org/rfc/rfc1034.html#section-4.3.2"]
  - [RFC 1035 · DNS 레코드 형식, "https://www.rfc-editor.org/rfc/rfc1035.html#section-3.3"]
  - [RFC 3596 · IPv6 주소 레코드, "https://www.rfc-editor.org/rfc/rfc3596.html#section-2"]
review:
  title: DNS 응답에서 답과 위임 구분하기
  requestLabel: 질문과 받은 곳
  resultLabel: 읽어야 할 영역
  examples:
    - condition: 재귀 리졸버 답
      input: |-
        lamp.example.net. IN A 
        기기 → 리졸버
      output: 'Answer: lamp.example.net. A 192.0.2.71'
      explanation: 리졸버가 최종 주소를 찾았거나 캐시에서 가져왔습니다.
    - condition: 상위 영역 위임
      input: |-
        lamp.example.net. IN A 
        리졸버 → 상위 영역
      output: |-
        Authority: example.net. NS ns.example.net. 
        Additional: ns.example.net. A 192.0.2.53
      explanation: 주소는 다음 질의에 사용할 네임서버의 위치입니다.
widgets:
  flow:
    type: sequence
    title: shop.example.com 조회 (캐시 없음)
    actors:
    - 클라이언트
    - 재귀 리졸버
    - 루트
    - .com TLD
    - 권한 서버
    variants:
    - label: 첫 조회
      steps:
      - from: 0
        to: 1
        label: shop.example.com A?
        note: OS가 설정된 리졸버에 재귀 질의를 보냅니다.
      - from: 1
        to: 2
        label: A?
        note: 리졸버가 루트 서버에 묻습니다.
      - from: 2
        to: 1
        label: .com NS 위임
        tone: info
        note: 루트는 .com을 담당하는 서버 목록을 줍니다.
      - from: 1
        to: 3
        label: A?
        note: 리졸버가 .com 서버에 묻습니다.
      - from: 3
        to: 1
        label: example.com NS 위임
        tone: info
        note: example.com의 권한 네임서버를 알려 줍니다.
      - from: 1
        to: 4
        label: A?
        note: 권한 서버에 직접 묻습니다.
      - from: 4
        to: 1
        label: A 203.0.113.10 TTL 300
        tone: ok
        note: 최종 답입니다. 리졸버는 300초 동안 캐시합니다.
      - from: 1
        to: 0
        label: 203.0.113.10
        tone: ok
        note: 클라이언트는 이 주소로 TCP 연결을 시작합니다.
    - label: 캐시 적중
      steps:
      - from: 0
        to: 1
        label: shop.example.com A?
        note: 다른 사용자가 1분 전에 같은 이름을 물었습니다.
      - from: 1
        to: 0
        label: 203.0.113.10 TTL 240
        tone: ok
        note: 남은 TTL과 함께 캐시에서 바로 답합니다. 외부 질의는 없습니다.
  modes:
    type: choice
    title: 질의 방식과 응답 섹션
    options:
    - label: 재귀 (클라이언트→리졸버)
      badge: 최종 답 요청
      tone: ok
      code: ';; flags: qr rd ra

        ;; QUESTION  shop.example.com. IN A

        ;; ANSWER    shop.example.com. 300 IN A 203.0.113.10'
      note: rd(재귀 요청)와 ra(재귀 가능) 플래그가 켜져 있고 Answer에 바로 주소가 있습니다.
    - label: 반복 (리졸버→TLD)
      badge: 위임 응답
      tone: info
      code: ';; flags: qr

        ;; ANSWER     (비어 있음)

        ;; AUTHORITY  example.com. 172800 IN NS ns1.example.net.

        ;; ADDITIONAL ns1.example.net. 172800 IN A 198.51.100.53'
      note: 답을 모르니 다음에 물을 곳을 알려 줍니다. Additional의 주소는 웹 서버가 아니라 네임서버의 주소입니다.
  types:
    type: choice
    title: 질의 종류별 응답 값
    prompt: example.com에 유형을 바꿔 질의합니다.
    options:
    - label: A
      code: example.com.  300  IN  A  203.0.113.10
      note: IPv4 주소입니다. 여러 개를 두면 클라이언트가 그중 하나를 고릅니다.
    - label: AAAA
      code: example.com.  300  IN  AAAA  2001:db8::10
      note: IPv6 주소입니다. 클라이언트는 A와 AAAA를 모두 받아 연결 가능한 쪽을 씁니다.
    - label: CNAME
      tone: warn
      code: 'www.example.com.  3600 IN CNAME  example.cdn.net.

        example.cdn.net.    60 IN A      198.51.100.7'
      note: www는 다른 이름의 별칭입니다. 리졸버가 대상 이름을 이어서 조회해 주소까지 함께 줍니다. 영역 꼭대기(example.com 자체)에는 CNAME을 둘 수 없습니다.
    - label: MX
      code: example.com.  3600  IN  MX  10 mail.example.com.
      note: 메일 서버와 우선순위입니다. 숫자가 작을수록 먼저 시도합니다.
    - label: TXT
      code: example.com.  3600  IN  TXT  "v=spf1 include:_spf.mail.net ~all"
      note: 임의 문자열을 담아 SPF, 도메인 소유 인증 같은 용도로 씁니다.
    - label: NS
      tone: info
      code: example.com.  172800  IN  NS  ns1.example.net.
      note: 이 영역의 권한 네임서버입니다. 상위 영역이 위임할 때도 같은 레코드를 씁니다.
  ttl:
    type: sequence
    title: 주소 변경과 TTL
    actors:
    - 운영자
    - 권한 서버
    - 리졸버 캐시
    - 사용자
    variants:
    - label: TTL 86400 그대로
      steps:
      - from: 0
        to: 1
        label: A → 새 IP
        note: 서버를 옮기고 레코드를 바꿨습니다.
      - from: 3
        to: 2
        label: 조회
        note: 리졸버는 어제 받은 옛 주소를 아직 캐시하고 있습니다.
      - from: 2
        to: 3
        label: 옛 IP
        tone: bad
        note: 최대 24시간 동안 일부 사용자는 옛 서버로 갑니다.
    - label: 미리 300으로 낮춤
      steps:
      - from: 0
        to: 1
        label: TTL 300 (이틀 전)
        note: 기존 긴 TTL이 만료될 만큼 미리 낮춰 둡니다.
      - from: 0
        to: 1
        label: A → 새 IP
        note: 이제 레코드를 바꿉니다.
      - from: 3
        to: 2
        label: 조회
        note: 캐시는 길어야 5분 전 값입니다.
      - from: 2
        to: 3
        label: 새 IP
        tone: ok
        note: 5분 안에 대부분이 새 주소로 갑니다. 안정되면 TTL을 다시 늘립니다.
pitfalls:
- title: 주소를 바꿨는데 일부 사용자만 옛 서버로 접속
  symptom: 레코드 수정 후 몇 시간이 지나도 특정 지역·통신사 사용자가 옛 IP로 갑니다.
  cause: 리졸버와 OS 캐시가 이전 TTL이 끝날 때까지 옛 값을 씁니다.
  fix: 변경 전에 TTL을 미리 낮추고, 옛 서버를 TTL 이상 유지하며 요청을 새 서버로 넘깁니다.
- title: 영역 꼭대기에 CNAME을 넣었더니 메일이 끊김
  symptom: example.com 자체를 CDN 주소로 CNAME 했더니 MX와 TXT 조회가 실패합니다.
  cause: CNAME은 같은 이름의 다른 레코드와 함께 있을 수 없습니다. 영역 꼭대기에는 SOA와 NS가 반드시 있습니다.
  fix: 루트 도메인에는 A/AAAA를 쓰거나 DNS 제공자의 ALIAS·ANAME(평탄화) 기능을 씁니다.
- title: 없는 이름을 조회한 결과가 오래 남음
  symptom: 레코드를 새로 추가했는데 한동안 NXDOMAIN이 돌아옵니다.
  cause: 존재하지 않는다는 답도 SOA의 negative TTL만큼 캐시됩니다.
  fix: 새 이름은 미리 만들어 두거나 SOA 최소 TTL을 짧게 설정합니다.
quiz:
- q: 리졸버가 루트·TLD·권한 서버에 차례로 묻는 방식은?
  options:
  - 재귀 질의
  - 역방향 질의
  - 반복 질의
  - 영역 전송
  answer: 2
  why: 각 서버가 아는 만큼만 답하고 다음 서버를 알려 주는 방식이 반복(iterative) 질의입니다.
- q: www.example.com의 A를 물었는데 CNAME이 먼저 돌아왔습니다. 의미는?
  options:
  - www가 다른 이름의 별칭이다
  - 조회 실패
  - IPv6만 있다
  - 메일 서버다
  answer: 0
  why: CNAME은 별칭이며 리졸버가 대상 이름을 이어서 조회합니다.
- q: 응답의 Answer가 비어 있고 Authority에 NS가 있습니다. 이 응답은?
  options:
  - 오류 응답
  - 캐시된 최종 답
  - 다음 질의 대상을 알려 주는 위임
  - DNSSEC 서명
  answer: 2
  why: 권한이 없는 서버가 하위 영역의 네임서버를 알려 주는 위임입니다.
- q: 서버 이전 전에 TTL을 낮추는 이유는?
  options:
  - 옛 값이 캐시에 남는 시간을 줄이려고
  - 조회 속도를 높이려고
  - DNSSEC를 켜려고
  - MX 우선순위를 바꾸려고
  answer: 0
  why: 캐시는 TTL만큼 옛 값을 쓰므로 미리 낮춰 두면 전환이 빨라집니다.
checks:
- '질의 흐름: 캐시 → 재귀 리졸버 → 루트 → TLD → 권한 서버 순으로 찾아감'
- '재귀 vs 반복: 클라이언트→리졸버는 재귀, 리졸버→각 서버는 반복(위임을 따라감)'
- '응답 섹션: 최종 답은 Answer, 위임은 Authority의 NS와 Additional의 네임서버 주소'
- '레코드 유형: A/AAAA 주소, CNAME 별칭, MX 메일, TXT 문자열, NS 위임'
- 'TTL: 캐시 수명이자 변경 전파 시간, 이전 전에 미리 낮춰 둠'
---

> **짧은 답변 가이드**  
> DNS는 이름과 유형으로 레코드를 조회합니다. A와 AAAA는 연결에 쓸 주소를, CNAME은 이어서 확인할 대상 이름을, MX는 메일을 보낼 서버 이름과 우선순위를 제공합니다. 답을 모르는 재귀 리졸버는 NS 위임을 따라 권한 서버를 찾습니다.

## DNS 질의 흐름 — 도메인이 IP가 되기까지

브라우저에 `shop.example.com`을 입력하면 먼저 브라우저와 OS의 캐시를 봅니다. 없으면 설정된 재귀 리졸버(통신사나 8.8.8.8 같은 공용 리졸버)에 묻습니다. 리졸버도 모르면 루트 서버부터 차례로 내려갑니다. 루트는 `.com`을 담당하는 서버를, `.com` 서버는 `example.com`의 권한 있는 네임서버를 알려 주고, 마지막으로 권한 서버가 실제 주소를 답합니다.

리졸버는 받은 답을 TTL 동안 기억해 두고 다음 질문에 바로 답합니다. 대부분의 질의는 이 캐시에서 끝납니다.

::lab(w:flow)

## Recursive vs Iterative — 두 가지 질의 방식

클라이언트가 리졸버에게 묻는 방식은 재귀(recursive)입니다. "최종 답을 찾아서 달라"는 요청이라 리졸버가 끝까지 대신 찾아 줍니다. 리졸버가 루트, TLD, 권한 서버에 묻는 방식은 반복(iterative)입니다. 각 서버는 자기가 아는 만큼만 답하고, 모르면 "다음에는 저 서버에 물어보라"는 위임 정보(NS 레코드)를 돌려줍니다.

응답 패킷에서 이 차이가 보입니다. 최종 답이면 Answer 섹션에 레코드가 있고, 위임이면 Answer는 비고 Authority 섹션에 NS가, Additional 섹션에 그 네임서버의 주소가 들어 있습니다.

::lab(w:modes)

재귀 리졸버가 준 최종 답과 상위 영역이 준 위임 응답을 섹션별로 비교해 보세요.

::lab(review)

### Additional의 주소가 웹 서버 주소일까?

다음에 질의할 네임서버의 주소일 수 있습니다. 소유자 이름과 레코드 유형을 질문과 대조하세요.

## DNS 레코드 유형

DNS는 주소만 저장하지 않습니다. A와 AAAA는 IPv4·IPv6 주소, CNAME은 다른 이름의 별칭, MX는 메일 서버, TXT는 도메인 소유 확인이나 SPF 같은 임의 문자열, NS는 영역을 위임받은 네임서버를 담습니다. 같은 이름이라도 어떤 유형을 묻느냐에 따라 답이 달라집니다.

CNAME을 만나면 리졸버는 별칭 대상 이름으로 다시 조회합니다. 그래서 주소를 물었는데 다른 이름이 먼저 돌아오는 것입니다.

::lab(w:types)

같은 도메인에 레코드 유형을 바꿔 질의하고 어떤 값이 돌아오는지 확인해 보세요.

::lab(dns-records)

## TTL과 캐싱 계층

모든 레코드에는 TTL(초)이 붙어 있어 그 시간 동안 캐시해도 된다고 알려 줍니다. 캐시는 브라우저, OS, 사내 리졸버, 공용 리졸버처럼 여러 층에 있고 각자 남은 TTL만큼 기억합니다. TTL이 길면 조회가 빠르고 권한 서버 부하가 줄지만, 주소를 바꿨을 때 전파가 늦습니다.

서버 이전을 앞두고는 며칠 전에 TTL을 짧게(예 300초) 낮춰 두고, 이전 후 안정되면 다시 늘리는 것이 일반적입니다.

::lab(w:ttl)

## 꼬리질문과 해설

### 메일 이전 뒤 웹은 되는데 메일만 안 들어오면?

웹의 A 응답만으로 MX 설정을 확인할 수 없습니다. 메일을 받을 도메인의 MX, 우선순위, MX가 가리키는 이름의 주소를 차례로 확인합니다.

### 응답에서 A가 비어 있으면 이름이 없다는 뜻일까?

이름은 있으나 요청한 유형의 레코드만 없을 수 있습니다. 예를 들어 AAAA만 가진 이름의 A 질의는 주소를 반환하지 않을 수 있습니다. 이름 자체가 존재하지 않을 때의 NXDOMAIN과 구분해서 보세요.
