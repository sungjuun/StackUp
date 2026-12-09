---
slug: "java-gc"
title: "어떤 객체가 가비지 컬렉션 대상이 될까?"
category: "Java"
summary: "가비지 컬렉터는 살아 있는 참조를 기준으로 객체의 도달 가능성을 판별합니다. 접근할 수 없어진 객체는 수거 대상이 될 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Java 가비지 컬렉션","Java"]
cover: "index"
checks: ["GC가 있는 언어에서도 메모리가 계속 늘어날 수 있을까 설명하기","루트에서의 경로과 수거 대상의 단계별 변화 비교하기"]
sources: [["Java 참조와 도달 가능성","https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/package-summary.html"],["JVM 힙","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5.3"]]
section: ["java","JVM과 메모리",20]
exercise:
  title: Java 가비지 컬렉션 실습
  input: 비교 조건
  labels:
    - 루트에서의 경로
    - 수거 대상
  scenarios:
    - option: 등록 유지
      stages:
        - action: 창 닫기
          why: View 지역 참조가 사라집니다.
          values:
            - Registry → Listener
            - 아직 추적 전
        - action: 참조 추적
          why: 리스너가 다시 View를 참조합니다.
          values:
            - Registry → Listener → View
            - 둘 다 도달 가능
    - option: 등록 해제
      stages:
        - action: 창 닫기와 해제
          why: 전역 레지스트리에서 리스너 참조를 지웁니다.
          values:
            - Registry에 참조 없음
            - 아직 추적 전
        - action: 참조 추적
          why: 객체 내부의 순환만 남아 루트에서 닿지 않습니다.
          values:
            - Listener ↔ View
            - 두 객체가 수거 대상
review:
  title: 서로 참조하는 두 객체의 수거
  requestLabel: 루트와 순환 참조 상태
  resultLabel: 수거 판단
  examples:
    - condition: 단순 참조 카운팅 모형
      input: |-
        외부 루트 없음 
        A → B, B → A
      output: |-
        A=1, B=1 
        자동 해제되지 않음
      explanation: 순환 자체가 카운트를 계속 유지합니다.
    - condition: 루트 추적 모형
      input: |-
        같은 참조 상태 
        루트에서 A 또는 B로 가는 경로 없음
      output: |-
        둘 다 표시되지 않음 
        수거 대상
      explanation: 객체끼리 연결돼 있어도 루트 경로를 대체하지는 않습니다.
---

> **짧은 답변 가이드**  
> 가비지 컬렉터는 살아 있는 참조를 기준으로 객체의 도달 가능성을 판별합니다. 접근할 수 없어진 객체는 수거 대상이 될 수 있습니다.

## 동작 원리

스레드 실행 상태나 클래스의 정적 참조 같은 루트에서 객체로 이어지는 경로를 따라갑니다. 서로 참조하는 객체끼리 연결돼 있어도 루트에서 갈 수 없다면 도달 가능한 객체로 남지 않습니다. 강한 참조가 유지되는 캐시나 등록된 리스너는 업무상 필요가 없어도 계속 객체를 붙들 수 있습니다. 수거 대상이 된 순간과 실제 메모리가 회수되는 시점은 다릅니다.

## 조건을 바꿔 비교하기

창 닫기 후 View와 Listener가 서로를 가리킵니다. 전역 레지스트리가 리스너를 보관하는 조건과 등록이 해제된 조건에서 도달 경로를 비교하세요. 모델은 강한 참조만 표시합니다.

::lab(case)

## 실무에서 확인하기

단순 참조 카운팅에서는 서로가 서로를 가리키면 외부 참조를 끊어도 각 카운트가 0이 되지 않습니다. 루트에서 출발하는 추적 방식은 그 순환에 도달할 수 없는 경우 두 객체가 살아 있다고 판단하지 않습니다. 세대별 수집은 젊은 객체의 생존 분포를 활용하며, 실제 JVM의 동시 수집 범위와 일시 정지 구간은 수집기와 환경마다 다릅니다.

::lab(review)

### 도달 불가능해진 순간 메모리가 즉시 비워질까?

수거 대상이 되는 것과 수집 주기에서 실제 메모리가 회수되는 시점은 다릅니다.

## 꼬리질문과 해설

### GC가 있는 언어에서도 메모리가 계속 늘어날 수 있을까?

불필요한 참조가 루트에 연결돼 있으면 여전히 사용 가능한 객체입니다. 힙 분석에서 어떤 참조가 객체를 유지하는지 찾고, 소유자가 적절한 때에 참조를 제거하도록 설계합니다.
