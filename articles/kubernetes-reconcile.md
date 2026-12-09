---
slug: "kubernetes-reconcile"
title: "쿠버네티스는 사라진 Pod를 어떻게 채울까?"
category: "서버"
summary: "Deployment와 ReplicaSet 컨트롤러는 선언한 복제 수와 현재 상태의 차이를 줄입니다. 대체 Pod가 만들어져도 준비되기 전까지 요청에 사용할 수 없을 수 있습니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Kubernetes 조정 루프","서버"]
cover: "topic"
checks: ["replicas가 3이면 지금 요청도 반드시 세 개로 나뉠까 설명하기","Pod 상태과 트래픽 가능 수의 단계별 변화 비교하기"]
sources: [["Kubernetes Deployment","https://kubernetes.io/docs/concepts/workloads/controllers/deployment/"],["Kubernetes Pod 수명","https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/"]]
section: ["web","빌드와 배포",30]
exercise:
  title: Kubernetes 조정 루프 실습
  input: 비교 조건
  labels:
    - Pod 상태
    - 트래픽 가능 수
  scenarios:
    - option: 노드 여유 있음
      stages:
        - action: Pod 하나 삭제
          why: 관측 상태는 두 개이며 목표는 세 개입니다.
          values:
            - 2개 실행
            - '2'
        - action: 새 Pod 시작
          why: 컨트롤러가 생성한 Pod가 스케줄됩니다.
          values:
            - 2개 준비 · 1개 시작 중
            - '2'
        - action: 준비 통과
          why: 대체 Pod가 readiness를 만족합니다.
          values:
            - 3개 준비
            - '3'
    - option: 노드 여유 없음
      stages:
        - action: Pod 하나 삭제
          why: 컨트롤러가 부족한 개수를 감지합니다.
          values:
            - 2개 실행
            - '2'
        - action: 대체 Pod 대기
          why: 생성은 되었지만 필요한 자원을 제공할 노드가 없습니다.
          values:
            - 2개 준비 · 1개 Pending
            - '2'
review:
  title: 새 복제본이 준비되지 않은 롤아웃
  requestLabel: 배포 전략과 Pod
  resultLabel: 가용 복제본
  examples:
    - condition: 새 Pod 준비
      input: |-
        replicas=3 
        maxSurge=1, maxUnavailable=0 
        v2 readiness 성공
      output: |-
        새 Pod를 준비된 수에 포함 
        기존 Pod 교체 진행
      explanation: 가용 복제 목표를 지키며 교체합니다.
    - condition: 새 Pod 준비 실패
      input: |-
        같은 전략 
        v2 readiness 실패
      output: |-
        v1 세 개 유지 가능 
        새 버전 진행 정체
      explanation: 삽입 여유는 생겼어도 준비된 복제본으로 세지 않습니다.
---

> **짧은 답변 가이드**  
> Deployment와 ReplicaSet 컨트롤러는 선언한 복제 수와 현재 상태의 차이를 줄입니다. 대체 Pod가 만들어져도 준비되기 전까지 요청에 사용할 수 없을 수 있습니다.

## 동작 원리

Pod는 배치 단위이며 보통 서로 밀접한 한 개 이상의 컨테이너를 포함합니다. Deployment는 복제·롤아웃을 관리하고, ReplicaSet은 조건에 맞는 Pod 수를 맞춥니다. Pod가 만들어진 뒤에도 스케줄링, 이미지 준비, 컨테이너 실행, readiness 통과가 따로 진행됩니다. 직접 만든 독립 Pod에 Deployment와 같은 대체 동작을 기대해서는 안 됩니다.

## 조건을 바꿔 비교하기

문서 검색 Deployment의 목표가 세 복제입니다. Pod 삭제 뒤 노드 여유가 있는 조건과 없는 조건을 비교하세요. 모델은 크기 조절과 다른 장애를 제외하고 readiness에 성공한 Pod만 트래픽을 받을 수 있다고 가정합니다.

::lab(case)

## 실무에서 확인하기

Deployment의 RollingUpdate는 maxSurge와 maxUnavailable을 기준으로 새 Pod와 기존 Pod 교체를 조정합니다. 생성된 새 Pod와 트래픽을 받을 준비가 된 Pod는 구분해야 합니다. 업데이트가 진전되지 않으면 상태 조건과 이벤트를 확인합니다.

::lab(review)

### 실패한 롤아웃이 항상 자동으로 이전 버전으로 돌아갈까?

진행 제한 시간으로 멈춘 상태를 알릴 수 있지만, 롤백 정책은 사용하는 도구와 운영 방식에서 별도로 정합니다.

## 꼬리질문과 해설

### replicas가 3이면 지금 요청도 반드시 세 개로 나뉠까?

목표 개수와 지금 준비된 수가 다를 수 있고, Service 또는 외부 로드 밸런서의 분산 규칙도 영향을 줍니다. rollout 상태와 준비된 엔드포인트를 함께 봅니다.
