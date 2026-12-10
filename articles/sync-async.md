---
slug: "sync-async"
title: "작업을 맡긴 뒤 호출자는 언제 돌아올까?"
category: "CS"
summary: "동기 호출은 정상적으로 완료 결과가 돌아오는 뒤에 호출 흐름을 이어갑니다. 비동기 호출은 완료 결과를 나중에 전달받을 통로를 사용합니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["동기·비동기","CS"]
cover: "topic"
sources:
  - - JavaScript 실행 모델
    - >-
      https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model
  - - MDN Promise.all
    - >-
      https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all
section: ["systems","실행과 대기",10]
exercise:
  title: 동기·비동기 실습
  input: 비교 조건
  labels:
    - 조회 처리
    - 호출 흐름
  scenarios:
    - option: 완료까지 대기
      stages:
        - action: 조회 시작
          why: 동기 I/O가 응답을 기다립니다.
          values:
            - 요청 진행 중
            - 렌더링 대기
        - action: 조회 완료
          why: 호출이 결과를 반환한 뒤 다음 코드로 갑니다.
          values:
            - 결과 반환
            - 입력 렌더링
    - option: 완료를 나중에 통지
      stages:
        - action: 조회 시작
          why: 완료를 받는 통로를 등록하고 호출이 반환됩니다.
          values:
            - 요청 진행 중
            - 입력 렌더링
        - action: 완료 알림
          why: 실행 가능한 시점에 완료 처리가 수행됩니다.
          values:
            - 완료 통지
            - 결과 반영
review:
  title: 같은 응답을 기다리는 두 작업
  requestLabel: 비동기 함수 호출 순서
  resultLabel: 가정한 완료 시간
  examples:
    - condition: 순차 await
      input: |-
        await readProfile() · 120ms 
        await readBadges() · 80ms
      output: 200ms 예시
      explanation: 두 번째 작업은 첫 번째가 끝난 후 시작합니다.
    - condition: 둘을 시작하고 함께 대기
      input: |-
        Promise.all([readProfile(), readBadges()]) 
        같은 지연과 독립 작업
      output: 120ms 예시
      explanation: 둘 중 긴 작업 완료까지 기다립니다.
widgets:
  flow:
    type: sequence
    title: 호출자는 언제 돌아오는가
    actors:
    - 호출자
    - 파일 API
    - 디스크
    variants:
    - label: 동기 (블로킹)
      steps:
      - from: 0
        to: 1
        label: readFileSync()
        note: 호출자가 결과를 받을 때까지 멈춥니다.
      - from: 1
        to: 2
        label: 읽기 요청
        note: 디스크 응답을 기다립니다.
      - from: 2
        to: 1
        label: 데이터
        note: 디스크가 읽은 내용을 돌려줍니다.
      - from: 1
        to: 0
        label: 반환 → 다음 줄 실행
        tone: warn
        note: 기다리는 동안 다른 일을 못 했습니다.
    - label: 비동기 (논블로킹)
      steps:
      - from: 0
        to: 1
        label: readFile(cb)
        note: 요청만 등록하고 바로 돌아옵니다.
      - from: 0
        to: 0
        label: 다른 작업 계속
        tone: ok
        note: 화면 렌더링 등 다음 코드를 실행합니다.
      - from: 2
        to: 1
        label: 완료
        note: 런타임이 완료를 감지합니다.
      - from: 1
        to: 0
        label: cb(data) 호출
        tone: ok
        note: 결과는 나중에 통지됩니다.
  loop:
    type: sequence
    title: 실행 순서
    actors:
    - 콜 스택
    - Web API·libuv
    - 마이크로태스크 큐
    - 매크로태스크 큐
    variants:
    - label: setTimeout vs Promise
      steps:
      - from: 0
        to: 0
        label: console.log('A')
        note: 동기 코드가 먼저 실행됩니다.
      - from: 0
        to: 1
        label: setTimeout(cb, 0)
        note: 타이머를 런타임에 맡깁니다.
      - from: 0
        to: 2
        label: Promise.resolve().then(p)
        note: 후속 처리가 마이크로태스크로 들어갑니다.
      - from: 1
        to: 3
        label: 타이머 만료 → cb 대기
        note: 0ms여도 매크로태스크 큐로 갑니다.
      - from: 2
        to: 0
        label: 스택이 비면 p 실행
        tone: ok
        note: 마이크로태스크를 먼저 모두 비웁니다.
      - from: 3
        to: 0
        label: 그다음 cb 실행
        tone: ok
        note: 출력 순서는 A → p → cb.
    - label: 긴 계산
      steps:
      - from: 0
        to: 0
        label: for 루프 3초
        tone: bad
        note: 콜 스택을 점유합니다.
      - from: 3
        to: 3
        label: 클릭·타이머 콜백 대기
        tone: bad
        note: 화면이 멈춘 것처럼 보입니다.
      - from: 0
        to: 1
        label: Worker로 분리
        tone: ok
        note: 무거운 계산은 별도 스레드(Web Worker, worker_threads)로 옮깁니다.
  evolution:
    type: choice
    title: 같은 흐름의 세 가지 표현
    options:
    - label: 콜백
      tone: bad
      code: "getUser(id, (err, user) => {\n  if (err) return fail(err);\n  getOrders(user, (err, orders) => {\n    if (err) return fail(err);\n    render(orders);\n  });\n});"
      note: 단계마다 들여쓰기와 오류 처리가 늘어납니다.
    - label: Promise 체인
      tone: warn
      code: "getUser(id)\n  .then(user => getOrders(user))\n  .then(render)\n  .catch(fail);"
      note: 평평해지고 오류를 한곳에서 처리합니다.
    - label: async/await
      tone: ok
      code: "try {\n  const user = await getUser(id);\n  const orders = await getOrders(user);\n  render(orders);\n} catch (e) { fail(e); }"
      note: 동기 코드처럼 읽히지만 실행은 비동기입니다.
  parallel:
    type: choice
    title: 독립 요청 세 개
    options:
    - label: 순차 await
      tone: bad
      code: 'const a = await fetchProfile();   // 300ms

        const b = await fetchOrders();    // 400ms

        const c = await fetchCoupons();   // 200ms

        // 총 약 900ms'
      note: 서로 의존하지 않는데 앞 요청을 기다립니다.
    - label: Promise.all
      tone: ok
      code: "const [a, b, c] = await Promise.all([\n  fetchProfile(), fetchOrders(), fetchCoupons(),\n]);\n// 총 약 400ms"
      note: 모두 먼저 시작하고 함께 기다립니다. 하나라도 실패하면 즉시 거부됩니다.
    - label: Promise.allSettled
      tone: info
      code: 'const results = await Promise.allSettled([...]);

        results.filter(r => r.status === "fulfilled");'
      note: 일부 실패를 허용하고 각 결과를 따로 처리합니다.
checks:
- '동기 vs 비동기: 결과를 기다린 뒤 진행 vs 요청 후 바로 반환하고 나중에 통지'
- '블로킹 vs 논블로킹: 기다리는 동안 스레드가 묶이는지 여부로 별개 축'
- '이벤트 루프: 콜 스택이 비면 마이크로태스크 전부 → 매크로태스크 하나 순으로 실행'
- '비동기 패턴: 콜백 → Promise 체인 → async/await, 오류는 try/catch로'
- 'Promise.all: 독립 요청은 동시에 시작해 함께 기다림, 부분 실패 허용은 allSettled'
---

> **짧은 답변 가이드**  
> 동기 호출은 정상적으로 완료 결과가 돌아오는 뒤에 호출 흐름을 이어갑니다. 비동기 호출은 완료 결과를 나중에 전달받을 통로를 사용합니다.

## 동기 vs 비동기 — 실행 흐름의 차이

동기 호출은 작업을 맡긴 뒤 결과가 나올 때까지 호출자가 다음 줄로 넘어가지 않습니다. 비동기 호출은 작업을 맡기고 바로 돌아오며, 결과는 나중에 콜백·Promise·이벤트로 통지받습니다. 이와 별개로 블로킹·논블로킹은 기다리는 동안 스레드가 묶이는지를 말합니다. 동기이면서 논블로킹(폴링)이거나, 비동기 API를 쓰면서 결과를 블로킹으로 기다리는 조합도 가능합니다.

::lab(w:flow)

사진 메타데이터 조회와 입력 렌더링을 한 흐름에 배치할 때, 호출이 I/O를 기다리는 경우와 완료 통지를 나중에 받는 경우를 비교해 보세요.

::lab(case)

## 이벤트 루프 — 단일 스레드로 비동기를 처리하는 방법

JavaScript는 콜 스택이 하나뿐인 단일 스레드에서 실행됩니다. 타이머, 네트워크 요청 같은 작업은 브라우저나 Node.js 런타임(libuv)에 맡기고, 완료되면 콜백이 큐에 들어갑니다. 이벤트 루프는 콜 스택이 비면 먼저 마이크로태스크 큐(Promise 후속 처리)를 모두 비우고, 그다음 매크로태스크 큐(setTimeout, I/O 콜백)에서 하나를 꺼내 실행합니다. 콜 스택에서 오래 걸리는 계산을 하면 그동안 다른 콜백이 전혀 실행되지 않습니다.

::lab(w:loop)

## 콜백 지옥에서 async/await까지

비동기 작업을 순서대로 이으려면 처음에는 콜백 안에 콜백을 중첩했고, 오류 처리가 단계마다 흩어졌습니다. Promise는 결과를 값처럼 반환해 `.then()` 체인으로 평평하게 만들고 `.catch()` 하나로 오류를 모았습니다. async/await는 Promise 위에서 동작하는 문법으로, 비동기 코드를 동기 코드처럼 위에서 아래로 읽히게 하고 `try/catch`로 오류를 처리합니다.

::lab(w:evolution)

## await를 잘못 쓰면 왜 느릴까 — Promise.all 병렬화

서로 독립적인 요청 세 개를 `await`로 하나씩 기다리면, 앞 요청이 끝나야 다음 요청을 시작하므로 총 시간이 세 요청의 합이 됩니다. 요청을 먼저 모두 시작한 뒤 `Promise.all`로 함께 기다리면 총 시간은 가장 느린 요청 하나 정도가 됩니다. `Promise.all`은 하나라도 실패하면 즉시 거부되므로, 일부 실패를 허용하려면 `Promise.allSettled`를 씁니다.

::lab(w:parallel)

독립된 요청을 순서대로 await할 때와 함께 기다릴 때의 총 시간을 비교해 보세요.

::lab(review)

### Promise.all로 묶으면 첫 오류 뒤 다른 작업도 멈출까?

반환된 합성 Promise는 먼저 거부될 수 있지만 이미 시작한 작업의 취소를 자동 보장하지는 않습니다. 별도 취소 제어가 필요합니다.

## 꼬리질문과 해설

### 비동기라면 여러 작업이 반드시 물리적으로 동시에 실행될까?

아닙니다. 한 실행 스레드에서도 외부 작업을 요청해 두고 완료 통지를 나중에 처리할 수 있습니다. 병렬 실행 여부는 실행 자원과 스케줄링에 달려 있습니다.
