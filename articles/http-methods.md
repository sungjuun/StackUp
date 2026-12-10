---
slug: "http-methods"
title: "같은 HTTP 메서드를 두 번 보내도 될까?"
category: "네트워크"
summary: "HTTP 메서드는 서버에 요청하는 동작의 의미를 전달합니다. 같은 요청을 다시 보내도 의도한 최종 효과가 같다면 멱등입니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["HTTP 메서드","네트워크"]
cover: "dns"
checks:
  - "핵심 성질: 안전은 상태를 바꾸지 않음, 멱등은 여러 번 보내도 최종 상태가 같음"
  - "메서드 의미: GET 조회, POST 처리 위임, PUT 전체 교체, PATCH 부분 수정, DELETE 제거"
  - "PUT vs PATCH: PUT은 빠진 필드가 사라지고, PATCH는 `Content-Type`이 정한 형식으로 일부만 변경"
  - "REST 설계: URL은 리소스(컬렉션·단건), 동작은 메서드로 표현하고 GET으로 상태를 바꾸지 않음"
  - "재시도: 멱등 요청은 그대로 재전송, POST는 Idempotency-Key로 중복 방지"
sources:
  - - HTTP 의미와 메서드
    - 'https://www.rfc-editor.org/rfc/rfc9110.html'
  - - PATCH
    - 'https://www.rfc-editor.org/rfc/rfc5789.html'
  - - JSON Merge Patch
    - 'https://www.rfc-editor.org/rfc/rfc7396.html'
section: ["web","HTTP 의미와 전송",50]
exercise:
  title: HTTP 메서드 실습
  input: 비교 조건
  labels:
    - 주소 목록
    - 응답 상태
  scenarios:
    - option: PUT 같은 ID
      stages:
        - action: 첫 요청
          why: 미리 지정한 42번 리소스에 배송지 값을 기록합니다.
          values:
            - '42: 서울'
            - 201 Created
        - action: 같은 요청 재전송
          why: 42번에 같은 표현을 쓰므로 주소가 하나로 유지됩니다.
          values:
            - '42: 서울'
            - 200 OK
    - option: POST 컬렉션
      stages:
        - action: 첫 요청
          why: 서버가 42번 주소를 생성하고 할당합니다.
          values:
            - '42: 서울'
            - 201 Created
        - action: 같은 요청 재전송
          why: 서버가 새 항목을 만드는 API이므로 43번도 생성합니다.
          values:
            - '42: 서울, 43: 서울'
            - 201 Created
review:
  title: 배송지 표현 교체와 부분 변경
  requestLabel: 요청과 현재 값
  resultLabel: 저장된 값
  examples:
    - condition: PUT 전체 교체
      input: |-
        PUT /address/8 
        현재 city=서울, room=402 
        {"city":"부산"}
      output: |-
        city=부산 
        room 없음
      explanation: 이 API는 생략한 선택 필드를 포함해 전체 표현을 교체합니다.
    - condition: Merge Patch
      input: |-
        PATCH /address/8 
        application/merge-patch+json 
        {"city":"부산"}
      output: |-
        city=부산 
        room=402
      explanation: 요청에 없는 호수에는 손대지 않습니다.
    - condition: Merge Patch에서 null
      input: '{"room":null}'
      output: |-
        city=서울 
        room 제거
      explanation: null을 멤버 삭제 지시로 해석합니다.
widgets:
  verbs:
    type: choice
    title: 메서드별 의도와 성질
    prompt: 메서드를 고르면 서버에 전달되는 의도, 안전성·멱등성, 대표 요청과 응답을 보여 줍니다.
    options:
      - label: GET
        badge: 조회
        tone: ok
        facts: [["안전", "예"], ["멱등", "예"], ["본문", "보통 없음"], ["캐시", "가능"]]
        code: |-
          GET /orders/42
          → 200 OK  {"id":42,"status":"PAID"}
        note: 리소스의 현재 표현을 달라는 요청입니다. 서버 상태를 바꾸지 않는다는 약속이 있어 브라우저와 프록시가 미리 가져오거나 캐시해도 됩니다.
      - label: POST
        badge: 처리 위임
        tone: warn
        facts: [["안전", "아니오"], ["멱등", "보장 없음"], ["본문", "있음"], ["캐시", "거의 안 함"]]
        code: |-
          POST /orders  {"item":"book"}
          → 201 Created  Location: /orders/43
        note: 본문을 대상 리소스의 규칙대로 처리해 달라는 요청입니다. 생성, 결제, 메일 발송처럼 다시 보내면 결과가 또 생길 수 있어 자동 재시도에 주의합니다.
      - label: PUT
        badge: 통째로 저장
        tone: info
        facts: [["안전", "아니오"], ["멱등", "예"], ["본문", "전체 표현"], ["URI", "클라이언트가 지정"]]
        code: |-
          PUT /orders/42  {"item":"book","qty":2}
          → 200 OK (없었다면 201 Created)
        note: 지정한 URI의 상태를 보낸 표현으로 맞춰 달라는 요청입니다. 같은 요청을 몇 번 보내도 저장된 결과는 같습니다.
      - label: PATCH
        badge: 일부 수정
        tone: warn
        facts: [["안전", "아니오"], ["멱등", "형식에 따라 다름"], ["본문", "변경 명령"], ["형식", "Content-Type으로 지정"]]
        code: |-
          PATCH /orders/42
          Content-Type: application/merge-patch+json
          {"qty":3}
        note: 리소스에 적용할 변경 사항만 보냅니다. 값을 지정하는 패치는 반복해도 같지만, 수량을 1 늘리라는 식의 명령은 반복할 때마다 결과가 달라집니다.
      - label: DELETE
        badge: 연결 제거
        tone: bad
        facts: [["안전", "아니오"], ["멱등", "예"], ["본문", "보통 없음"], ["재요청 응답", "404일 수 있음"]]
        code: |-
          DELETE /orders/42
          → 204 No Content
          DELETE /orders/42
          → 404 Not Found
        note: URI와 리소스의 연결을 끊어 달라는 요청입니다. 두 번째 응답 코드는 달라도 "42번이 없다"는 최종 상태는 같으므로 멱등입니다.
  replace:
    type: choice
    title: 같은 회원 정보에 PUT과 PATCH 보내기
    prompt: '저장된 값은 {"name":"민지","email":"m@ex.com","phone":"010-1234"}입니다. 요청 방식을 바꿔 결과를 비교해 보세요.'
    options:
      - label: PUT 이름만 보냄
        badge: 전체 교체
        tone: bad
        code: |-
          PUT /members/7
          {"name":"민지2"}

          저장 결과 → {"name":"민지2"}
        note: PUT은 보낸 표현이 곧 새 상태입니다. 이메일과 전화번호를 빠뜨리면 그 필드는 사라지거나 기본값으로 돌아갑니다.
      - label: PUT 전체 필드
        badge: 전체 교체
        tone: ok
        code: |-
          PUT /members/7
          {"name":"민지2","email":"m@ex.com","phone":"010-1234"}

          저장 결과 → 이름만 바뀜
        note: 바꾸지 않는 필드까지 모두 담아 보내야 의도한 결과가 됩니다. 클라이언트가 현재 상태 전체를 알고 있어야 한다는 뜻입니다.
      - label: PATCH merge-patch
        badge: 부분 수정
        tone: ok
        code: |-
          PATCH /members/7
          Content-Type: application/merge-patch+json
          {"name":"민지2"}

          저장 결과 → 이름만 바뀜, 나머지 유지
        note: 요청에 없는 필드는 건드리지 않습니다. 필드를 지우고 싶다면 값으로 null을 보냅니다.
      - label: PATCH json-patch
        badge: 연산 목록
        tone: info
        code: |-
          PATCH /members/7
          Content-Type: application/json-patch+json
          [{"op":"replace","path":"/name","value":"민지2"},
           {"op":"remove","path":"/phone"}]
        note: 바꾸기, 추가, 삭제, 이동 같은 연산을 순서대로 적용합니다. test 연산으로 현재 값을 검사한 뒤에만 바꾸도록 만들 수도 있습니다.
  rest:
    type: sequence
    title: 메서드 + URL 조합으로 주문 다루기
    actors: [클라이언트, "API 서버", 저장소]
    variants:
      - label: 생성 → 조회
        steps:
          - { from: 0, to: 1, label: "POST /orders", note: "컬렉션 URL에 새 주문 내용을 보냅니다. ID는 서버가 정합니다." }
          - { from: 1, to: 2, label: "INSERT", note: "서버가 43번 ID로 저장합니다." }
          - { from: 1, to: 0, label: "201 + Location", tone: ok, note: "201 Created와 함께 Location: /orders/43 헤더로 새 리소스의 주소를 알려 줍니다." }
          - { from: 0, to: 1, label: "GET /orders/43", note: "알려 준 주소로 단건을 조회합니다. 상태를 바꾸지 않으므로 몇 번이든 보내도 됩니다." }
          - { from: 1, to: 0, label: "200 OK", tone: ok, note: "주문의 현재 표현이 본문으로 돌아옵니다." }
      - label: 수정 → 삭제
        steps:
          - { from: 0, to: 1, label: "PATCH /orders/43", note: "단건 URL에 바꿀 필드(수량)만 보냅니다." }
          - { from: 1, to: 2, label: "UPDATE qty", note: "요청에 있는 필드만 갱신합니다." }
          - { from: 1, to: 0, label: "200 OK", tone: ok, note: "수정된 표현을 돌려주거나, 본문 없이 204를 줄 수도 있습니다." }
          - { from: 0, to: 1, label: "DELETE /orders/43", tone: bad, note: "같은 단건 URL에 DELETE를 보내 연결을 끊습니다." }
          - { from: 1, to: 0, label: "204 No Content", tone: ok, note: "삭제가 끝났고 돌려줄 본문이 없다는 뜻입니다." }
      - label: 잘못된 설계
        steps:
          - { from: 0, to: 1, label: "GET /deleteOrder?id=43", tone: bad, note: "동사를 URL에 넣고 GET으로 상태를 바꾸는 설계입니다." }
          - { from: 1, to: 2, label: "DELETE", tone: bad, note: "서버는 요청대로 주문을 지웁니다." }
          - { from: 1, to: 0, label: "200 OK", tone: warn, note: "링크 미리보기, 크롤러, 브라우저 프리페치가 이 URL을 열기만 해도 주문이 지워질 수 있습니다. 동작은 메서드로, 대상은 URL로 표현합니다." }
  matrix:
    type: matrix
    title: 안전성 × 멱등성
    rows: ["안전함", "안전하지 않음"]
    cols: ["멱등", "멱등 아님"]
    cells:
      - { row: 0, col: 0, items: [GET, HEAD, OPTIONS, TRACE], tone: ok, note: "서버 상태를 바꾸지 않으므로 자연히 멱등입니다. 네트워크 오류가 나면 그냥 다시 보내도 됩니다." }
      - { row: 0, col: 1, items: [], note: "상태를 바꾸지 않는데 반복 결과가 달라질 수는 없으므로 이 칸은 비어 있습니다." }
      - { row: 1, col: 0, items: [PUT, DELETE], tone: info, note: "상태는 바꾸지만 같은 요청을 여러 번 보내도 최종 상태가 같습니다. 응답이 끊겼을 때 클라이언트가 재전송해도 안전합니다." }
      - { row: 1, col: 1, items: [POST, PATCH], tone: warn, note: "반복하면 결과가 쌓일 수 있습니다. PATCH는 형식에 따라 멱등일 수도 있지만 스펙이 보장하지 않습니다. 재시도가 필요하면 멱등성 키를 씁니다." }
pitfalls:
  - title: 응답이 끊긴 POST를 다시 보냈더니 주문이 두 건 생김
    symptom: 결제나 주문 버튼을 누른 뒤 타임아웃이 나서 재시도했는데 같은 주문이 두 번 저장됩니다.
    cause: 첫 요청은 서버에서 이미 처리됐고 응답만 유실됐습니다. POST는 멱등이 아니어서 재전송이 새 처리를 만듭니다.
    fix: 클라이언트가 요청마다 Idempotency-Key를 만들어 재시도에도 같은 키를 보내고, 서버는 키별 처리 결과를 저장해 두 번째 요청에는 저장된 응답을 돌려줍니다.
  - title: PUT으로 일부 필드만 보냈다가 나머지 값이 지워짐
    symptom: 닉네임만 바꿨는데 프로필 사진과 소개글이 비어 버립니다.
    cause: PUT은 보낸 표현으로 전체를 교체합니다. 빠진 필드는 null이나 기본값으로 저장됩니다.
    fix: 일부만 바꿀 때는 PATCH(merge-patch)를 쓰거나, PUT이라면 현재 상태를 읽어 전체 필드를 채워 보냅니다.
  - title: GET 링크가 데이터를 바꿈
    symptom: 메신저에 관리 페이지 링크를 붙였더니 항목이 삭제되거나 상태가 바뀌었습니다.
    cause: GET /items/3/delete처럼 상태 변경을 GET에 맡겼고, 링크 미리보기 봇이 그 URL을 호출했습니다.
    fix: 상태를 바꾸는 동작은 POST, PUT, PATCH, DELETE로 옮기고 GET은 조회 전용으로 둡니다.
  - title: 두 번째 DELETE가 404라서 클라이언트가 오류로 처리함
    symptom: 재시도 로직이 두 번째 DELETE의 404를 실패로 보고 사용자에게 오류를 띄웁니다.
    cause: 멱등성은 응답 코드가 아니라 서버의 최종 상태에 대한 약속입니다.
    fix: 삭제 재시도에서는 404도 "이미 없음"으로 성공 처리하거나, 서버가 이미 삭제된 리소스에 204를 돌려주도록 계약을 정합니다.
quiz:
  - q: 다음 중 안전(safe)하지는 않지만 멱등(idempotent)인 메서드 조합은?
    options: ["GET, HEAD", "PUT, DELETE", "POST, PATCH", "GET, POST"]
    answer: 1
    why: PUT과 DELETE는 상태를 바꾸지만 같은 요청을 반복해도 최종 상태가 같습니다.
  - q: '{"a":1,"b":2}인 리소스에 PUT {"a":5}를 보냈습니다. 일반적인 결과는?'
    options: ['{"a":5,"b":2}', '{"a":5}', '{"a":1,"b":2} 그대로', "400 오류가 반드시 발생"]
    answer: 1
    why: PUT은 보낸 표현으로 리소스 전체를 교체하므로 b가 빠집니다.
  - q: DELETE /posts/9를 두 번 보내 첫 응답은 204, 두 번째는 404였습니다. 맞는 설명은?
    options: ["최종 상태가 같으므로 멱등이다", "응답 코드가 달라 멱등이 아니다", "두 번째 요청이 데이터를 다시 만들었다", "DELETE는 원래 안전한 메서드다"]
    answer: 0
    why: 멱등성은 서버 상태에 대한 약속이고, 9번 글이 없다는 최종 상태는 같습니다.
  - q: 새 리소스의 ID를 서버가 정할 때 가장 알맞은 요청은?
    options: ["PUT /orders", "GET /orders/new", "POST /orders", "PATCH /orders"]
    answer: 2
    why: 컬렉션에 POST하면 서버가 ID를 정하고 201과 Location 헤더로 주소를 알려 줍니다.
  - q: 'PATCH {"op":"increment","path":"/views"} 같은 요청의 성질은?'
    options: ["항상 멱등이다", "안전하다", "캐시해도 된다", "멱등이 아니다"]
    answer: 3
    why: 반복할 때마다 값이 늘어나므로 결과가 달라집니다. PATCH의 멱등성은 패치 형식에 달려 있습니다.
---

> **짧은 답변 가이드**  
> HTTP 메서드는 서버에 요청하는 동작의 의미를 전달합니다. 같은 요청을 다시 보내도 의도한 최종 효과가 같다면 멱등입니다.

## HTTP 메서드란? 요청에 담는 동사

URL이 "무엇을"이라면 메서드는 "어떻게 해 달라"입니다. 같은 `/orders/42`라도 GET이면 보여 달라는 뜻이고 DELETE면 없애 달라는 뜻이 됩니다. 서버뿐 아니라 브라우저, 프록시, CDN, 재시도 라이브러리도 메서드를 보고 동작을 정합니다. 그래서 메서드의 의미를 지키는 것이 곧 중간 장비와의 계약입니다.

메서드를 고를 때 보는 성질은 두 가지입니다. **안전(safe)** 은 서버 상태를 바꾸지 않는다는 약속이고, **멱등(idempotent)** 은 같은 요청을 여러 번 보내도 최종 상태가 한 번 보낸 것과 같다는 약속입니다. 접근 로그나 통계처럼 요청마다 생기는 부수 효과는 이 약속에 포함되지 않습니다.

::lab(w:verbs)

## PUT vs PATCH: 통째로 바꿀까, 일부만 바꿀까

PUT은 "이 URI의 상태를 이 표현으로 맞춰라"입니다. 본문이 곧 새 상태이므로 빠진 필드는 사라집니다. 대신 같은 PUT을 몇 번 보내도 결과가 같아서 재시도하기 쉽습니다. 리소스가 없을 때 PUT으로 만들면 201, 이미 있으면 200이나 204를 돌려줄 수 있습니다. 응답 코드가 달라도 저장된 상태는 같습니다.

PATCH는 "이 변경을 적용하라"입니다. 어떤 문법으로 변경을 적는지는 `Content-Type`이 정합니다. JSON Merge Patch는 보낸 필드만 덮어쓰고 null을 삭제로 해석합니다. JSON Patch는 연산 목록을 순서대로 실행합니다. 값을 지정하는 패치는 반복해도 같지만, 값을 늘리거나 배열에 추가하는 패치는 멱등이 아닙니다.

::lab(w:replace)

PUT의 전체 교체와 Merge Patch의 null 처리를 같은 데이터로 비교해 보면 차이가 분명해집니다.

::lab(review)

## REST API 실습: 메서드와 URL의 조합

REST 스타일 API는 URL로 리소스를 가리키고 메서드로 동작을 표현합니다. 컬렉션(`/orders`)과 단건(`/orders/43`)을 구분하면 대부분의 기능을 다섯 가지 메서드로 표현할 수 있습니다. 목록 조회는 컬렉션에 GET, 생성은 컬렉션에 POST, 단건 조회·교체·수정·삭제는 단건 URL에 GET·PUT·PATCH·DELETE를 씁니다.

URL에 `create`, `delete` 같은 동사를 넣고 GET 하나로 모든 일을 처리하면 메서드가 주던 정보가 사라집니다. 캐시와 크롤러는 GET을 안전하다고 믿기 때문에 상태를 바꾸는 GET은 사고로 이어집니다. 아래에서 정상 흐름과 잘못된 설계를 단계별로 넘겨 보세요.

::lab(w:rest)

## 안전성 × 멱등성 매트릭스

두 성질을 축으로 놓으면 메서드가 네 칸에 나뉩니다. 안전한 메서드는 상태를 바꾸지 않으므로 모두 멱등입니다. 따라서 "안전하지만 멱등이 아닌" 칸은 비어 있습니다. 실무에서 이 표가 쓰이는 곳은 재시도 정책입니다. 응답이 끊겼을 때 멱등 칸의 요청은 그대로 다시 보내도 되고, 멱등이 아닌 칸의 요청은 중복을 막을 장치가 있어야 합니다.

::lab(w:matrix)

응답이 끊긴 상황에서 PUT과 POST를 두 번씩 보내 저장 결과를 비교해 보세요.

::lab(case)

### 같은 PUT에서 첫 응답은 201, 다음은 200이면 멱등성이 깨질까?

깨지지 않습니다. 처음에는 리소스를 만들었고 다음에는 같은 값으로 갱신했을 뿐, 저장된 최종 상태는 같습니다. 멱등성은 응답 코드가 아니라 서버 상태에 대한 약속입니다.

## 꼬리질문과 해설

### POST를 재시도해야 할 때 중복을 어떻게 줄일까?

서버가 지원하는 멱등성 키를 동일한 논리적 요청에 재사용합니다. 키와 요청의 내용, 완료 결과를 서버 저장소에서 일관되게 관리해야 여러 서버나 타임아웃 뒤에도 같은 결과를 돌려줄 수 있습니다.
