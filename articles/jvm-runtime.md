---
slug: "jvm-runtime"
title: "클래스 파일은 JVM에서 어떻게 실행될까?"
category: "Java"
summary: "JVM은 클래스 파일을 로드하고 검증·준비·해결 등 링킹을 수행합니다. 능동적 사용 시 클래스 초기화가 필요할 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["JVM 로딩과 실행","Java"]
cover: "index"
checks: ["로드된 클래스를 보면 정적 초기화도 끝난 걸까 설명하기","클래스 상태과 실행 흐름의 단계별 변화 비교하기"]
sources: [["JVM 실행 데이터 영역","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html"],["로딩·링킹·초기화","https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html"]]
section: ["java","JVM과 메모리",10]
exercise:
  title: JVM 로딩과 실행 실습
  input: 비교 조건
  labels:
    - 클래스 상태
    - 실행 흐름
  scenarios:
    - option: 초기화 없이 찾기
      stages:
        - action: 클래스 로드
          why: 이름으로 정의를 찾고 Class 객체를 얻습니다.
          values:
            - 정의 로드됨
            - 초기화 없음
        - action: 조회 종료
          why: 초기화를 지시하지 않는 조회입니다.
          values:
            - 정의 확인 가능
            - 정적 초기화 보류
    - option: 정적 메서드 사용
      stages:
        - action: 클래스 준비
          why: 링킹 규칙에 따라 검증과 준비가 진행됩니다.
          values:
            - 사용 전 준비
            - 메서드 호출 대기
        - action: 초기화 후 호출
          why: 첫 능동적 사용이 초기화를 요구합니다.
          values:
            - 정적 초기화 완료
            - 호출 프레임 생성
review:
  title: 메서드 호출에서 생기는 실행 프레임
  requestLabel: 바이트코드의 실행 지점
  resultLabel: 스택과 값
  examples:
    - condition: 호출 전
      input: main이 doubleValue(4) 호출 직전
      output: |-
        main 프레임 
        호출 인수 4
      explanation: 아직 새 프레임이 생성되기 전입니다.
    - condition: 타깃이 실행 중
      input: doubleValue(int n)에서 n * 2 계산
      output: |-
        main 아래 보존 
        doubleValue 프레임의 지역 변수 n=4
      explanation: 현재 호출의 프레임에서 실행합니다.
    - condition: 반환 직후
      input: doubleValue가 8 반환
      output: |-
        doubleValue 프레임 제거 
        main이 8을 받음
      explanation: 호출자의 다음 명령이 값을 사용합니다.
---

> **짧은 답변 가이드**  
> JVM은 클래스 파일을 로드하고 검증·준비·해결 등 링킹을 수행합니다. 능동적 사용 시 클래스 초기화가 필요할 수 있습니다.

## 동작 원리

클래스의 메타데이터, 객체가 사는 힙, 스레드마다 있는 JVM 스택의 역할이 다릅니다. 메서드 호출은 지역 변수와 피연산자 스택을 갖는 프레임을 만듭니다. 실행 엔진이 인터프리터나 JIT를 어떻게 활용할지는 구현의 선택입니다. 상수 풀의 기호 참조 해석이 항상 모든 실행에 앞서 끝난다고 가정하면 안 됩니다.

## 조건을 바꿔 비교하기

클래스 존재 여부를 확인하는 경로와 정적 메서드를 실제로 호출하는 경로를 비교합니다. 전자는 Class.forName의 초기화 인수를 false로 두며, 이미 초기화된 클래스는 없다고 가정합니다.

::lab(case)

## 실무에서 확인하기

JVM 스택 프레임은 메서드마다 생성되고 지역 변수와 피연산자 스택 등을 포함합니다. 힙에서 객체를 읽는 일과 프레임이 사용하는 값을 분리해 봅니다. 인터프리터와 JIT는 해당 코드를 어떤 방식으로 실행할지에 관한 구현 선택입니다.

::lab(review)

### 메서드가 반환되면 그 안에서 참조한 객체도 바로 사라질까?

프레임은 종료되지만 공유 객체가 다른 참조로 도달 가능하면 수명을 이어갈 수 있습니다.

## 꼬리질문과 해설

### 로드된 클래스를 보면 정적 초기화도 끝난 걸까?

로드와 초기화는 다른 단계입니다. 로딩 API의 옵션과 프로그램의 첫 능동적 사용이 초기화 조건을 결정합니다.
