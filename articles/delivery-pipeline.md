---
slug: "delivery-pipeline"
title: "코드 변경이 배포까지 어떤 검사를 거칠까?"
category: "서버"
summary: "CI는 변경을 빌드하고 검증합니다. CD는 그 결과물을 환경에 전달합니다. 어느 단계가 실패했는지 추적하고 승인·배포 규칙이 적용되는 경계를 분리합니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["CI/CD 파이프라인","서버"]
cover: "topic"
checks: ["승인을 받았어도 배포 뒤 오류가 나면 어떻게 할까 설명하기","새 커밋의 산출물과 운영 버전의 단계별 변화 비교하기"]
sources: [["GitHub Actions 워크플로","https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows"],["Kubernetes 롤아웃","https://kubernetes.io/docs/concepts/workloads/controllers/deployment/"]]
section: ["web","빌드와 배포",20]
exercise:
  title: CI/CD 파이프라인 실습
  input: 비교 조건
  labels:
    - 새 커밋의 산출물
    - 운영 버전
  scenarios:
    - option: 검증 성공
      stages:
        - action: 테스트 완료
          why: 검사 결과가 성공으로 기록됩니다.
          values:
            - 생성 대기
            - v41
        - action: 이미지 제작
          why: 검증할 동일한 다이제스트를 기록합니다.
          values:
            - v42 이미지
            - v41
        - action: 승인 후 승격
          why: 대상 환경에 같은 이미지 식별자를 적용합니다.
          values:
            - v42 배포
            - v42
    - option: 유형 검사 실패
      stages:
        - action: 검사 중 오류
          why: 후속 작업을 실행할 조건이 충족되지 않습니다.
          values:
            - 생성 안 됨
            - v41
        - action: 배포 생략
          why: 운영에 전달할 검증된 산출물이 없습니다.
          values:
            - 실패 기록
            - v41
review:
  title: 배포 뒤 오류를 발견한 시점
  requestLabel: 배포 전략과 관측
  resultLabel: 트래픽 조치
  examples:
    - condition: Canary에서 실패
      input: |-
        v2에 5% 
        오류 지표 경계 초과
      output: |-
        v2의 노출 확대 중단 
        기존 버전으로 트래픽 복원
      explanation: 영향이 먼저 공개된 일부 요청에 집중됩니다.
    - condition: Blue-Green 전환 뒤 실패
      input: |-
        준비한 그린으로 전환 
        핵심 응답 불일치
      output: 기존 블루가 살아 있으면 다시 라우팅
      explanation: 여러 환경을 운영하는 비용과 전환 전후 호환성이 고려 대상입니다.
    - condition: Rolling 중 실패
      input: |-
        일부 Pod만 v2 
        readiness 실패
      output: 교체 속도 정지 또는 롤백 정책 실행
      explanation: 한동안 두 버전이 함께 요청을 처리할 수 있습니다.
---

> **짧은 답변 가이드**  
> CI는 변경을 빌드하고 검증합니다. CD는 그 결과물을 환경에 전달합니다. 어느 단계가 실패했는지 추적하고 승인·배포 규칙이 적용되는 경계를 분리합니다.

## 동작 원리

빌드 산출물을 검증 환경과 운영 환경에서 같은 식별자로 승격하면 테스트한 것을 배포했는지 확인할 수 있습니다. 지속적 전달은 요구한 승인 뒤 배포 가능한 상태를 유지하는 방식이고, 지속적 배포는 통과한 변경을 자동으로 배포하는 방식입니다. 환경의 비밀과 권한은 필요한 작업에만 노출합니다.

## 조건을 바꿔 비교하기

리포트 서비스 커밋에서 타입 검사 실패와 정상 검증을 바꿉니다. 모델은 빌드 전 테스트와 운영 승인 단계를 가진 파이프라인입니다. 실패하면 배포 중인 버전이 어떤 상태로 유지되는지 확인하세요.

::lab(case)

## 실무에서 확인하기

한 산출물을 여러 환경으로 올리는 것과 새 버전에 트래픽을 주는 방식은 다른 결정입니다. Canary는 일부 사용자에 먼저 노출하고, Blue-Green은 두 실행 환경 사이에서 전환합니다. Rolling은 인스턴스를 조금씩 바꾸므로 이전과 새 버전이 공존할 수 있습니다.

::lab(review)

### 트래픽을 되돌리면 DB 변경도 되돌아갈까?

이전 버전과 호환되는 스키마 변경 순서를 준비해야 합니다. 라우팅을 되돌리는 것만으로 이미 적용된 데이터 변경이 취소되지는 않습니다.

## 꼬리질문과 해설

### 승인을 받았어도 배포 뒤 오류가 나면 어떻게 할까?

배포 뒤 준비 상태와 핵심 지표를 확인합니다. 재배포할 이전 산출물을 식별할 수 있어야 하며, DB 변경 호환성에 따라 즉시 롤백이 가능한지 별도로 검토합니다.
