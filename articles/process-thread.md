---
slug: "process-thread"
title: "하나의 프로세스 안에서 무엇을 공유할까?"
category: "운영체제"
summary: "프로세스는 일반적으로 독립된 가상 주소 공간을 갖습니다. 한 프로세스의 스레드는 그 주소 공간을 공유하면서 각자의 실행 상태와 스택을 갖습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["프로세스와 스레드","운영체제"]
cover: "topic"
checks: ["프로세스가 다르면 파일 변경도 서로 보이지 않을까 설명하기","워커 A의 카운터과 워커 B가 읽는 카운터의 단계별 변화 비교하기"]
sources: [["POSIX 스레드 개요","https://man7.org/linux/man-pages/man7/pthreads.7.html"],["Linux 주소 공간","https://man7.org/linux/man-pages/man5/proc_pid_maps.5.html"]]
section: ["systems","실행과 대기",20]
exercise:
  title: 프로세스와 스레드 실습
  input: 비교 조건
  labels:
    - 워커 A의 카운터
    - 워커 B가 읽는 카운터
  scenarios:
    - option: 같은 프로세스의 스레드
      stages:
        - action: 초기 상태
          why: 두 스레드가 같은 힙 객체를 참조합니다.
          values:
            - '0'
            - '0'
        - action: A가 저장
          why: B가 동기화된 뒤 같은 객체를 읽습니다.
          values:
            - '1'
            - '1'
    - option: 서로 다른 프로세스
      stages:
        - action: 초기 상태
          why: 같은 이름이어도 각 가상 메모리의 값입니다.
          values:
            - '0'
            - '0'
        - action: A가 저장
          why: 공유 메모리나 IPC가 없다면 B의 값은 그대로입니다.
          values:
            - '1'
            - '0'
review:
  title: 두 워커의 +1이 왜 하나만 반영될까?
  requestLabel: 증가의 실행 순서
  resultLabel: 공유 카운터
  examples:
    - condition: 분리한 읽기와 쓰기
      input: |-
        초기 8 
        A read=8, B read=8, A write=9, B write=9
      output: |-
        최종 9 
        증가 한 건 유실
      explanation: 두 작업이 읽은 근거가 같았습니다.
    - condition: 임계 구간에서 증가
      input: |-
        초기 8 
        A lock/read/write/unlock 
        B lock/read/write/unlock
      output: 최종 10
      explanation: B는 A의 기록이 끝난 값을 읽습니다.
---

> **짧은 답변 가이드**  
> 프로세스는 일반적으로 독립된 가상 주소 공간을 갖습니다. 한 프로세스의 스레드는 그 주소 공간을 공유하면서 각자의 실행 상태와 스택을 갖습니다.

## 동작 원리

스레드 A와 B는 같은 힙 객체와 열린 파일을 공유할 수 있습니다. 자신의 스택, 레지스터, 스레드 지역 저장소는 별개입니다. 프로세스끼리 데이터를 공유하려면 IPC나 공유 메모리 같은 수단이 필요합니다. 자원을 공유하는 편리함만큼 동시 수정과 장애 범위도 고려합니다.

## 조건을 바꿔 비교하기

채점이 아닌 문서 변환 작업에서 두 워커가 카운터를 갱신합니다. 공유 프로세스의 스레드와 별도 프로세스를 바꿔 B의 기본 가시성을 비교하세요. 예시는 수정이 안전하게 전달되는 순서를 가정하므로 데이터 경쟁 자체를 시연하지 않습니다.

::lab(case)

## 실무에서 확인하기

스레드가 같은 주소 공간을 공유하더라도 읽고 계산하고 쓰는 세 연산이 묶여서 실행되는 것은 아닙니다. 순서가 섞이면 두 스레드 모두 같은 옛 값을 읽을 수 있습니다. 프로세스는 상태 공유를 명시적으로 설계해야 하며, 공유 메모리를 쓰면 동시 접근 문제는 여전히 존재합니다.

::lab(review)

### 한 번 실행해서 값이 맞으면 스레드 안전한 걸까?

스케줄링 순서에 따라 문제가 재현되지 않을 수 있습니다. 코드가 어떤 연산 단위를 보호하는지 검증합니다.

## 꼬리질문과 해설

### 프로세스가 다르면 파일 변경도 서로 보이지 않을까?

주소 공간 격리와 파일 시스템 공유는 별개입니다. 같은 파일을 열면 내용을 공유할 수 있으며 동시성 제어는 여전히 필요합니다.
