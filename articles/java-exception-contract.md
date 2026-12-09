---
slug: "java-exception-contract"
title: "어떤 예외는 반드시 선언하거나 처리해야 할까?"
category: "Java"
summary: "검사 예외가 호출자에게 전파될 수 있으면 컴파일러가 처리 또는 throws 선언을 요구합니다. RuntimeException과 Error 계열은 그 강제 규칙이 적용되지 않습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Java 검사 예외","Java"]
cover: "index"
checks: ["비검사 예외라면 try-catch로 잡을 수 없을까 설명하기","컴파일 단계과 실행 단계의 단계별 변화 비교하기"]
sources: [["JLS 예외와 컴파일 시 검사","https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html"]]
section: ["java","객체와 값",20]
exercise:
  title: Java 검사 예외 실습
  input: 비교 조건
  labels:
    - 컴파일 단계
    - 실행 단계
  scenarios:
    - option: IOException 전파 가능
      stages:
        - action: 처리 없는 호출
          why: 검사 예외가 밖으로 나갈 수 있습니다.
          values:
            - 오류 · catch 또는 throws 필요
            - 실행 전
        - action: throws 선언
          why: 이 호출자는 처리 의무를 다음 호출자에게 넘깁니다.
          values:
            - 호출 허용
            - 파일 오류 시 전파
    - option: IllegalArgumentException
      stages:
        - action: 처리 없는 호출
          why: 비검사 예외는 선언이 필수는 아닙니다.
          values:
            - 호출 허용
            - 실행 전
        - action: 잘못된 인수
          why: 메서드가 실행되다 입력 검증에서 실패합니다.
          values:
            - 추가 선언 없음
            - 예외 전파
review:
  title: 예외를 외부 계약으로 바꾸는 위치
  requestLabel: 내부 실패 경로
  resultLabel: 외부 응답
  examples:
    - condition: 문서 ID 형식 오류
      input: 입력 검증에서 InvalidDocumentId
      output: |-
        400 
        공개 메시지: 유효한 문서 번호가 필요함
      explanation: 호출자가 입력을 수정할 수 있습니다.
    - condition: 저장소 I/O 오류
      input: |-
        읽는 중 IOException 
        내부에 원인 기록
      output: |-
        500 예시 
        업무에 필요한 일반 오류 안내
      explanation: 같은 HTTP 요청도 서버 내부 실패일 수 있습니다.
---

> **짧은 답변 가이드**  
> 검사 예외가 호출자에게 전파될 수 있으면 컴파일러가 처리 또는 throws 선언을 요구합니다. RuntimeException과 Error 계열은 그 강제 규칙이 적용되지 않습니다.

## 동작 원리

예를 들어 IOException은 파일이나 스트림 실패를 호출자에게 드러낼 수 있는 검사 예외입니다. IllegalArgumentException은 호출 조건이 잘못됐을 때 사용하는 비검사 예외입니다. 검사 여부는 회복 가능성을 자동으로 판단해 주지 않습니다. 어떤 실패를 어느 경계에서 변환할지와 원래 원인을 유지할지 별도로 정합니다.

## 조건을 바꿔 비교하기

CSV 로더 호출에서 파일 없음과 필수 인수 누락을 비교해 봅니다. 두 예외를 모두 catch하지 않고 호출했을 때 컴파일러가 무엇을 요구하는지 먼저 확인하세요. 실습은 예외 메시지 출력 대신 실패 위치를 표시합니다.

::lab(case)

## 실무에서 확인하기

예외의 검사 여부는 Java 호출자의 소스 계약입니다. 외부 API 응답 코드는 도메인 실패와 서버 상태를 근거로 따로 정합니다. 체크 예외라고 해서 4xx이거나 비검사 예외라서 늘 500인 것은 아닙니다.

::lab(review)

### 예외를 감싸면 원인을 버려도 될까?

경계를 넘어서는 추적이 필요하므로 새 예외의 cause로 보존하되 HTTP 본문에는 내부 파일 경로나 스택을 그대로 내보내지 않습니다.

## 꼬리질문과 해설

### 비검사 예외라면 try-catch로 잡을 수 없을까?

잡을 수 있습니다. 컴파일러가 강제하지 않을 뿐입니다. HTTP 경계에서 입력 오류를 변환하거나 자원 정리 후 다시 던지는 상황처럼 처리 책임이 있을 때 잡습니다.
