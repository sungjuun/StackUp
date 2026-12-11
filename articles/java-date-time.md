---
slug: "java-date-time"
title: "LocalDateTime, ZonedDateTime, Instant는 언제 무엇을 쓸까?"
category: "Java"
summary: "날짜 계산이 어려운 이유(윤년, 월 길이, 서머타임, 타임존), java.time의 LocalDateTime·ZonedDateTime·OffsetDateTime·Instant 차이, Period와 Duration, plus·with·TemporalAdjusters로 날짜를 조작하는 법, 문자열 파싱과 포맷을 단계별로 확인합니다."
minutes: 12
date: "2026-12-11"
published: true
tags: ["날짜와 시간", "Java"]
cover: "topic"
sources: [["김영한의 실전 자바 - 중급 1편 (인프런, 김영한)", "https://www.inflearn.com/course/%EA%B9%80%EC%98%81%ED%95%9C%EC%9D%98-%EC%8B%A4%EC%A0%84-%EC%9E%90%EB%B0%94-%EC%A4%91%EA%B8%89-1"], ["Java SE 21 API - java.time package", "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/package-summary.html"], ["JSR 310: Date and Time API", "https://jcp.org/en/jsr/detail?id=310"], ["The Java Tutorials - Date Time", "https://docs.oracle.com/javase/tutorial/datetime/index.html"]]
section: ["java-mid1", "날짜와 시간", 10]
exercise:
  title: 서울 10:00 회의를 뉴욕 참석자에게 알리기
  input: '2026-03-20 10:00 서울'
  labels:
  - 서울 시각
  - UTC 기준
  - 뉴욕 시각
  scenarios:
  - option: ZonedDateTime으로 변환
    stages:
    - action: ZonedDateTime.of(2026,3,20,10,0,0,0, ZoneId.of("Asia/Seoul"))
      why: 타임존 정보가 붙어 지구상 한 순간이 정해집니다. 서울은 UTC+9입니다.
      values:
      - 03-20 10:00 +09:00
      - 03-20 01:00Z
      - '-'
    - action: withZoneSameInstant(ZoneId.of("America/New_York"))
      why: 같은 순간을 뉴욕 기준으로 다시 표현합니다. 3월 둘째 일요일부터 뉴욕은 서머타임이라 UTC-4입니다.
      values:
      - 03-20 10:00 +09:00
      - 03-20 01:00Z
      - 03-19 21:00 -04:00
  - option: LocalDateTime만 사용
    stages:
    - action: LocalDateTime.of(2026,3,20,10,0)
      why: 타임존이 없는 '벽시계 시간'입니다. 어느 나라의 10시인지 모릅니다.
      values:
      - 03-20 10:00 (지역 불명)
      - 알 수 없음
      - '-'
    - action: 뉴욕 참석자에게 그대로 전달
      why: 받는 쪽은 자기 지역 10시로 읽어 13시간 차이가 납니다.
      values:
      - 03-20 10:00
      - 알 수 없음
      - 03-20 10:00로 오해
review:
  title: 날짜 계산 결과 예측
  requestLabel: 코드
  resultLabel: 결과
  examples:
  - condition: 월 더하기와 말일
    input: LocalDate.of(2026, 1, 31).plusMonths(1)
    output: '2026-02-28'
    explanation: 2월 31일이 없으므로 그 달의 마지막 날로 맞춥니다. 2028년처럼 윤년이면 29일입니다.
  - condition: 불변 객체
    input: |-
      LocalDate d = LocalDate.of(2026, 12, 11);
      d.plusDays(10);
      System.out.println(d);
    output: '2026-12-11'
    explanation: java.time 타입은 모두 불변입니다. d = d.plusDays(10); 으로 받아야 합니다.
  - condition: 기간 계산
    input: Period.between(LocalDate.of(2026,1,15), LocalDate.of(2026,12,11))
    output: P10M26D (10개월 26일)
    explanation: Period는 년·월·일 단위 차이입니다. 총 일수는 ChronoUnit.DAYS.between으로 구합니다(330일).
  - condition: 다음 금요일
    input: LocalDate.of(2026,12,11).with(TemporalAdjusters.next(DayOfWeek.FRIDAY))
    output: '2026-12-18'
    explanation: 2026-12-11은 금요일입니다. next는 오늘을 제외한 다음 금요일, nextOrSame이면 오늘(12-11)을 돌려줍니다.
widgets:
  types:
    type: matrix
    title: java.time 주요 타입 비교
    rows:
    - LocalDate / LocalTime / LocalDateTime
    - ZonedDateTime
    - OffsetDateTime
    - Instant
    cols:
    - 담는 정보
    - 예
    - 쓰는 곳
    cells:
    - row: 0
      col: 0
      items:
      - 날짜·시간만, 타임존 없음
      note: 사람이 보는 달력과 시계의 값입니다.
    - row: 0
      col: 1
      items:
      - '2026-12-11T09:30'
      note: 어느 나라 기준인지 정보가 없습니다.
    - row: 0
      col: 2
      items:
      - 생일, 영업 시간, 국내 전용 서비스
      tone: ok
      note: 타임존을 고려할 필요가 없는 값에 씁니다.
    - row: 1
      col: 0
      items:
      - LocalDateTime + ZoneId + 오프셋
      note: Asia/Seoul 같은 지역 규칙을 알고 있어 서머타임 변경을 반영합니다.
    - row: 1
      col: 1
      items:
      - '2026-12-11T09:30+09:00[Asia/Seoul]'
      note: 지역 ID까지 함께 표시됩니다.
    - row: 1
      col: 2
      items:
      - 국제 일정, 사용자 지역 표시
      tone: ok
      note: 사람에게 지역 시간으로 보여 줘야 할 때 씁니다.
    - row: 2
      col: 0
      items:
      - LocalDateTime + 고정 오프셋
      note: +09:00 같은 숫자 차이만 알고 지역 규칙은 모릅니다.
    - row: 2
      col: 1
      items:
      - '2026-12-11T09:30+09:00'
      note: 서머타임 전환을 계산하지 않습니다.
    - row: 2
      col: 2
      items:
      - DB·API 전송 형식
      tone: info
      note: 순간을 정확히 표현하면서 사람이 읽기도 쉽습니다.
    - row: 3
      col: 0
      items:
      - '1970-01-01T00:00Z 이후 초와 나노초'
      note: UTC 기준 한 순간을 숫자로만 표현합니다.
    - row: 3
      col: 1
      items:
      - '2026-12-11T00:30:00Z'
      note: 항상 UTC로 출력됩니다.
    - row: 3
      col: 2
      items:
      - 로그 타임스탬프, 이벤트 순서, 경과 시간
      tone: ok
      note: 기계가 시간 순서를 비교할 때 씁니다.
  amount:
    type: choice
    title: 시간의 '양'을 표현하는 Period와 Duration
    options:
    - label: Period
      badge: 년·월·일
      tone: info
      code: |-
        Period p = Period.ofMonths(3);
        LocalDate due = LocalDate.of(2026,1,31).plus(p);   // 2026-04-30
        Period.between(start, end).getMonths();
      note: 달력 단위 차이입니다. 월마다 일수가 달라도 '3개월'로 계산합니다. 대여 기간, 나이 계산에 씁니다.
    - label: Duration
      badge: 시·분·초·나노
      tone: info
      code: |-
        Duration d = Duration.ofMinutes(90);
        LocalTime end = LocalTime.of(9,0).plus(d);         // 10:30
        Duration.between(t1, t2).toMillis();
      note: 정확한 시간 길이입니다. 회의 시간, 처리 시간 측정에 씁니다. 하루를 항상 24시간으로 셉니다.
    - label: ChronoUnit.between
      badge: 단일 단위 총량
      tone: ok
      code: 'long days = ChronoUnit.DAYS.between(start, end);'
      note: D-day처럼 '총 며칠'이 필요하면 Period 대신 이것을 씁니다. Period.getDays()는 개월을 뺀 나머지 일수일 뿐입니다.
  ops:
    type: sequence
    title: 날짜를 바꾸는 세 가지 방법 (기준 2026-12-11 금)
    actors:
    - 원본 LocalDate
    - plus/minus
    - with
    - TemporalAdjusters
    variants:
    - label: 이번 달 마지막 날
      steps:
      - from: 0
        to: 2
        label: with(ChronoField.DAY_OF_MONTH, 1)
        note: with는 특정 필드를 지정한 값으로 바꾼 새 객체를 돌려줍니다. 2026-12-01이 됩니다.
      - from: 0
        to: 3
        label: with(TemporalAdjusters.lastDayOfMonth())
        tone: ok
        note: 달마다 다른 말일 계산을 맡깁니다. 2026-12-31입니다.
    - label: 한 달 뒤와 다음 월요일
      steps:
      - from: 0
        to: 1
        label: plusMonths(1)
        tone: info
        note: 2027-01-11이 됩니다. 원본은 변하지 않습니다.
      - from: 1
        to: 3
        label: with(TemporalAdjusters.next(DayOfWeek.MONDAY))
        tone: ok
        note: 2027-01-11은 월요일이므로 next는 일주일 뒤 2027-01-18을 돌려줍니다. 같은 날을 포함하려면 nextOrSame을 씁니다.
pitfalls:
- title: 결과를 대입하지 않음
  symptom: plusDays를 호출했는데 날짜가 그대로입니다.
  cause: java.time 객체는 불변이라 새 객체를 반환합니다.
  fix: d = d.plusDays(1); 처럼 받습니다.
- title: 서버 기본 타임존에 의존
  symptom: 로컬에서는 맞는데 해외 리전 서버에서 9시간 어긋납니다.
  cause: LocalDateTime.now()는 JVM 기본 타임존의 벽시계 시간입니다.
  fix: 저장과 전송은 Instant나 OffsetDateTime으로, 화면 표시 시점에 사용자 ZoneId로 변환합니다. Clock을 주입하면 테스트도 쉬워집니다.
- title: 패턴 문자 대소문자 혼동
  symptom: 2026-12-11을 포맷했더니 2026-00-11 같은 엉뚱한 값이 나옵니다.
  cause: MM은 월, mm은 분입니다. yyyy와 YYYY(주 기준 연도)도 다릅니다.
  fix: DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")처럼 정확히 씁니다.
quiz:
- q: 전 세계 사용자 이벤트를 시간 순서대로 저장할 때 알맞은 타입은?
  options:
  - LocalDateTime
  - Instant
  - LocalDate
  answer: 1
  why: Instant는 UTC 기준 한 순간이라 지역과 무관하게 순서를 비교할 수 있습니다.
- q: 'ZonedDateTime과 OffsetDateTime의 차이는?'
  options:
  - 차이 없음
  - ZonedDateTime만 지역 규칙(서머타임)을 안다
  - OffsetDateTime만 날짜를 담는다
  answer: 1
  why: OffsetDateTime은 고정된 숫자 오프셋만 가집니다.
checks:
- '윤년·월 길이·서머타임·타임존 때문에 날짜 계산은 라이브러리에 맡긴다'
- 'Local*: 타임존 없음, Zoned: 지역 규칙, Offset: 고정 오프셋, Instant: UTC 순간'
- 'Period는 년월일, Duration은 시분초, 총량은 ChronoUnit.between'
- 'plus·with·TemporalAdjusters 모두 새 객체 반환(불변)'
- 'parse/format은 DateTimeFormatter, MM(월)과 mm(분) 구분'
---

> **짧은 답변 가이드**  
> 날짜 계산은 월마다 다른 일수, 윤년, 서머타임, 타임존 때문에 직접 구현하면 거의 틀립니다. 자바 8의 `java.time`은 타임존이 없는 `LocalDateTime`, 지역 규칙까지 아는 `ZonedDateTime`, 고정 오프셋의 `OffsetDateTime`, UTC 기준 한 순간인 `Instant`로 역할을 나눴습니다. 모두 **불변**이라 `plus`, `with`는 새 객체를 돌려줍니다.

이 장은 『김영한의 실전 자바 - 중급 1편』 6장(날짜와 시간)의 주제를 따라 예제를 바꿔 직접 다시 정리했습니다.

## 날짜 계산이 어려운 이유

"1월 31일에서 한 달 뒤"는 2월 28일일까요, 3월 3일일까요? 4년마다 오는 윤년(100년 단위 예외와 400년 단위 예외까지), 나라마다 다른 표준시, 봄가을에 한 시간씩 당기고 미는 서머타임까지 겹치면 단순한 덧셈이 아닙니다. 예전 `Date`, `Calendar`는 가변이고 월이 0부터 시작하는 등 실수를 부르는 설계였고, 이를 대체하기 위해 Joda-Time을 바탕으로 한 표준(JSR-310)이 `java.time`입니다.

## 어떤 타입을 고를까

가장 먼저 "이 값에 지역 정보가 필요한가"를 묻습니다. 네 가지 타입을 표에서 눌러 비교해 보세요.

::lab(w:types)

타임존이 없는 시간을 국제 일정에 쓰면 어떻게 되는지 따라가 보세요.

::lab(case)

## 시간의 양: Period와 Duration

특정 시점이 아니라 "3개월", "90분" 같은 길이를 표현하는 타입도 있습니다. 둘의 차이와, D-day처럼 총량이 필요할 때 쓰는 방법을 눌러 보세요.

::lab(w:amount)

## 날짜 조작: plus, with, TemporalAdjusters

`plusDays`, `minusMonths`는 상대적으로 이동하고, `with`는 특정 필드를 원하는 값으로 바꿉니다. "이번 달 마지막 날", "다음 월요일"처럼 복잡한 규칙은 `TemporalAdjusters`에 이미 만들어져 있습니다. 시간 필드는 `ChronoField`(연, 월, 요일, 시 등), 시간 단위는 `ChronoUnit`(DAYS, HOURS 등)으로 지정합니다.

::lab(w:ops)

결과를 예측해 보세요.

::lab(review)

## 문자열 파싱과 포맷

```java
DateTimeFormatter f = DateTimeFormatter.ofPattern("yyyy년 MM월 dd일 HH:mm");
String text = LocalDateTime.of(2026, 12, 11, 9, 5).format(f);   // 2026년 12월 11일 09:05
LocalDateTime back = LocalDateTime.parse("2026년 12월 11일 09:05", f);
LocalDate iso = LocalDate.parse("2026-12-11");                    // ISO 형식은 포맷터 생략
```

`format`은 날짜를 문자열로, `parse`는 문자열을 날짜로 바꿉니다. 패턴이 맞지 않으면 `DateTimeParseException`이 납니다.

## 꼬리질문과 해설

### DB에는 어떤 타입으로 저장하나?

서비스가 한 지역에서만 쓰이고 앞으로도 그렇다면 `LocalDateTime`도 충분합니다. 여러 지역에 걸친다면 UTC 기준(`Instant` 또는 `OffsetDateTime`)으로 저장하고, 화면에 보여 줄 때 사용자의 `ZoneId`로 바꾸는 것이 안전합니다.

### 처리 시간 측정에 LocalDateTime.now() 차이를 써도 되나?

벽시계 시간은 NTP 동기화나 사용자의 시계 조정으로 뒤로 갈 수도 있습니다. 경과 시간은 `System.nanoTime()` 차이를 쓰고, 결과를 `Duration.ofNanos`로 감싸면 읽기 쉽습니다.
