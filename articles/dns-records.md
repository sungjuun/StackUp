---
slug: dns-records
title: DNS에 이름을 물으면 왜 주소 대신 다른 이름이 올까?
category: 네트워크
summary: 위임을 따라 권한 서버를 찾고 A·AAAA·CNAME·MX 응답마다 클라이언트가 다음에 할 일을 비교합니다.
minutes: 8
date: "2026-12-09"
published: true
tags: [DNS, DNS 레코드, IPv4, IPv6, CNAME, MX, NS, 재귀 질의]
cover: dns
checks:
  - 재귀 리졸버가 받은 위임과 최종 응답을 구분할 수 있다.
  - A와 AAAA, CNAME, MX의 값에서 다음 동작을 판단할 수 있다.
  - 응답에 주소가 있어도 연결을 별도로 검증해야 하는 이유를 설명할 수 있다.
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
---
> **짧은 답변 가이드**  
> DNS는 이름과 유형으로 레코드를 조회합니다. A와 AAAA는 연결에 쓸 주소를, CNAME은 이어서 확인할 대상 이름을, MX는 메일을 보낼 서버 이름과 우선순위를 제공합니다. 답을 모르는 재귀 리졸버는 NS 위임을 따라 권한 서버를 찾습니다.

## 누구에게 물어볼지 알아내는 과정

브라우저가 `www.example.net`을 열면 운영체제의 이름 해석 기능을 통해 재귀 리졸버에 질문할 수 있습니다. 리졸버에 답이 없다면 이미 알고 있는 루트 서버에서 출발합니다. 루트는 `.net`의 서버를, `.net` 서버는 `example.net`을 담당하는 권한 서버를 안내합니다. 위임에 적힌 NS 레코드의 값은 **서버 이름**입니다. 응답에 그 서버의 주소가 함께 실리거나, 리졸버가 별도로 주소를 구합니다.

**재귀 질의**를 받은 리졸버는 기기 대신 답을 찾아 줍니다. 위임을 받을 때마다 다음 서버로 직접 가서 묻는 것은 보통 리졸버의 몫입니다. 이전에 받은 주소나 위임은 TTL이 남아 있으면 재사용할 수 있습니다. 캐시에 따라 질의 경로가 얼마나 짧아지는지는 [DNS 캐시 실습](/articles/dns-cache)에서 이어서 확인할 수 있습니다.

## 같은 DNS라도 무엇을 묻느냐에 따라 값이 달라진다

- **A / AAAA**는 각각 IPv4 / IPv6 주소를 담습니다. 실제 앱은 둘을 모두 확인하고 사용 가능한 연결을 선택할 수 있습니다.
- **CNAME**은 별칭에 대응하는 대상 이름을 가리킵니다. A를 묻는 과정에서 CNAME을 만나면 리졸버는 대상 이름의 A 조회를 이어갑니다.
- **MX**에는 메일 교환 서버 이름과 선호도가 있습니다. 숫자가 작은 서버를 우선합니다. 실제로 연결하려면 해당 서버의 주소도 필요합니다.

아래에서 A와 AAAA를 한 번씩 비교한 뒤 CNAME을 골라 끝까지 진행하세요. CNAME 조건에서는 대상 이름을 추가로 조회한 뒤 연결 가능한 주소가 나타납니다. MX의 결과는 웹 요청이 연결할 주소와 어떤 점이 다른지 확인해 보세요. 장면을 쉽게 비교하도록 레코드 유형을 각각 직접 묻고, 위임과 캐시 처리 과정은 생략했습니다.

::lab(dns-records)

## 실무 예시 · 도메인 이전 때 확인할 이름

새 배포에서 `www`의 별칭만 바꿨다면, 별칭과 최종 주소를 나눠 확인합니다. 아래 이름과 주소는 교육용입니다. 실제 환경에서는 팀에서 관리하는 도메인으로 바꿔 실행하세요.

~~~
dig www.example.net CNAME
dig www.example.net A
dig www.example.net AAAA
~~~

CNAME이 새 이름을 가리켜도 그 대상에 A 또는 AAAA가 없을 수 있습니다. 반대로 주소 조회가 성공했어도 해당 포트나 TLS 인증서가 준비되었는지는 별도로 확인해야 합니다. `dig` 출력의 `ANSWER SECTION`에서 유형과 남은 TTL을 함께 기록하면 전파 문제와 연결 문제를 따로 살필 수 있습니다.

## 실무에서 확인하기

DNS 응답의 Answer는 질문의 답을 담습니다. Authority에 위임 NS가 들어가고 Additional에 그 서버의 주소가 올 수 있습니다. 재귀를 요청하는 기기와 위임을 따라가는 리졸버가 같은 응답을 받는다고 가정하면, 이름 해석 장애가 난 지점을 찾기 어렵습니다.

::lab(review)

### Additional의 주소가 웹 서버 주소일까?

다음에 질의할 네임서버의 주소일 수 있습니다. 소유자 이름과 레코드 유형을 질문과 대조하세요.

## 꼬리질문과 해설

### 메일 이전 뒤 웹은 되는데 메일만 안 들어오면?

웹의 A 응답만으로 MX 설정을 확인할 수 없습니다. 메일을 받을 도메인의 MX, 우선순위, MX가 가리키는 이름의 주소를 차례로 확인합니다.

### 응답에서 A가 비어 있으면 이름이 없다는 뜻일까?

이름은 있으나 요청한 유형의 레코드만 없을 수 있습니다. 예를 들어 AAAA만 가진 이름의 A 질의는 주소를 반환하지 않을 수 있습니다. 이름 자체가 존재하지 않을 때의 NXDOMAIN과 구분해서 보세요.
