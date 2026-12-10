---
slug: "delivery-pipeline"
title: "코드 변경이 배포까지 어떤 검사를 거칠까?"
category: "서버"
summary: "CI는 변경을 빌드하고 검증합니다. CD는 그 결과물을 환경에 전달합니다. 어느 단계가 실패했는지 추적하고 승인·배포 규칙이 적용되는 경계를 분리합니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["CI/CD 파이프라인","서버"]
cover: "topic"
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
widgets:
  cicd:
    type: sequence
    title: 커밋에서 운영까지
    actors:
    - 개발자
    - CI
    - 저장소·레지스트리
    - 운영
    variants:
    - label: 지속적 전달
      steps:
      - from: 0
        to: 1
        label: push / PR
        note: 변경을 올리면 CI가 자동으로 시작됩니다.
      - from: 1
        to: 1
        label: 빌드·테스트
        tone: ok
        note: 합쳐도 되는지 검증합니다. 여기까지가 CI입니다.
      - from: 1
        to: 2
        label: 이미지 푸시
        note: 배포 가능한 산출물을 만들어 둡니다.
      - from: 0
        to: 3
        label: 승인 후 배포
        tone: warn
        note: 운영 반영은 사람이 결정합니다.
    - label: 지속적 배포
      steps:
      - from: 0
        to: 1
        label: push
        note: 메인에 합쳐지면 바로 시작합니다.
      - from: 1
        to: 1
        label: 빌드·테스트
        tone: ok
        note: 검증을 통과합니다.
      - from: 1
        to: 2
        label: 이미지 푸시
        note: 산출물을 저장합니다.
      - from: 2
        to: 3
        label: 자동 배포
        tone: ok
        note: 사람의 승인 없이 운영까지 나갑니다. 그만큼 자동 검사와 롤백 장치가 탄탄해야 합니다.
  stages:
    type: choice
    title: 파이프라인 단계
    prompt: 실패 지점을 바꿔 보세요.
    options:
    - label: 모두 통과
      tone: ok
      code: '✓ checkout   2s

        ✓ build      40s

        ✓ lint/type  15s

        ✓ test       1m20s

        ✓ image      50s  → registry/app@sha256:ab12…

        ✓ deploy     30s'
      note: 같은 다이제스트의 이미지가 스테이징과 운영에 차례로 나갑니다.
    - label: 타입 검사 실패
      tone: bad
      code: '✓ checkout   2s

        ✓ build      40s

        ✗ lint/type  15s  error TS2345

        - test       skipped

        - image      skipped

        - deploy     skipped'
      note: 값싼 검사에서 먼저 걸러 냈으므로 테스트와 이미지 빌드 시간을 아꼈습니다. PR에 실패가 표시되어 병합이 막힙니다.
    - label: 테스트 실패
      tone: bad
      code: '✓ checkout · build · lint/type

        ✗ test       OrderServiceTest > refund

        - image      skipped

        - deploy     skipped'
      note: 검증되지 않은 코드는 산출물로 만들지 않습니다.
  yaml:
    type: choice
    title: 워크플로 파일 읽기
    options:
    - label: 트리거
      code: "on:\n  push: { branches: [main] }\n  pull_request:"
      note: main에 푸시하거나 PR이 열리고 갱신될 때마다 실행합니다.
    - label: 검증 작업
      code: "jobs:\n  verify:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with: { node-version: 22, cache: npm }\n      - run: npm ci\n      - run: npm run lint && npm run typecheck\n      - run: npm test"
      note: 단계는 위에서 아래로 실행되고, 하나라도 실패하면 작업이 멈춥니다.
    - label: 배포 작업
      code: "deploy:\n  needs: verify\n  if: github.ref == 'refs/heads/main'\n  environment: production\n  steps:\n    - run: ./deploy.sh\n      env: { TOKEN: \"${{ secrets.DEPLOY_TOKEN }}\" }"
      note: needs로 검증 이후에만, if로 main에서만 실행합니다. environment에 승인 규칙을 걸면 지속적 전달이 됩니다.
  deploy:
    type: choice
    title: 배포 전략 비교
    options:
    - label: Rolling
      tone: info
      facts:
      - - 추가 자원
        - 적음
      - - 버전 혼재
        - 있음
      - - 롤백
        - 다시 롤링
      - - 영향 범위
        - 점점 커짐
      code: '[v1][v1][v1][v1]

        [v2][v1][v1][v1]

        [v2][v2][v1][v1]

        [v2][v2][v2][v2]'
      note: 쿠버네티스 Deployment의 기본 방식입니다. 두 버전이 동시에 요청을 받아도 문제없도록 API와 DB 스키마 호환성을 지켜야 합니다.
    - label: Blue-Green
      tone: ok
      facts:
      - - 추가 자원
        - 2배
      - - 버전 혼재
        - 없음
      - - 롤백
        - 즉시 전환
      - - 영향 범위
        - 전체(전환 후)
      code: 'LB → [Blue v1 ×4]     [Green v2 ×4] 대기

        LB ───────────────→   [Green v2 ×4]'
      note: 전환 직후 문제가 보이면 LB를 Blue로 돌리면 끝입니다. 전환 순간 전체 사용자가 새 버전을 받는다는 점은 주의합니다.
    - label: Canary
      tone: warn
      facts:
      - - 추가 자원
        - 조금
      - - 버전 혼재
        - 있음
      - - 롤백
        - 비율 0%
      - - 영향 범위
        - 일부 사용자
      code: 'v1 95% ████████████████████

        v2  5% █

        지표 정상 → 25% → 50% → 100%'
      note: 오류율과 지연을 비교하며 비율을 늘립니다. 문제를 가장 적은 사용자에게서 발견할 수 있습니다.
  dora:
    type: matrix
    title: DORA 4대 메트릭
    rows:
    - 속도
    - 안정성
    cols:
    - 지표
    - 무엇을 재나
    cells:
    - row: 0
      col: 0
      items:
      - 배포 빈도
      - 변경 리드 타임
      tone: ok
      note: 얼마나 자주 운영에 배포하는가, 커밋이 운영에 반영되기까지 얼마나 걸리는가.
    - row: 0
      col: 1
      items:
      - 처리량
      tone: ok
      note: 작은 변경을 빠르게 흘려보내는 능력입니다. 파이프라인 시간을 줄이면 리드 타임이 짧아집니다.
    - row: 1
      col: 0
      items:
      - 변경 실패율
      - 복구 시간
      tone: warn
      note: 배포가 장애나 롤백으로 이어진 비율, 장애가 났을 때 정상으로 돌아오기까지의 시간.
    - row: 1
      col: 1
      items:
      - 안정성
      tone: warn
      note: 자동 테스트와 Canary, 빠른 롤백이 이 지표를 개선합니다.
checks:
- 'CI: 변경을 자주 합치고 매번 빌드·테스트로 검증'
- 'CD 두 의미: Delivery는 배포 가능 상태까지, Deployment는 운영 반영까지 자동'
- '단계 순서: 체크아웃 → 빌드 → 정적 검사 → 테스트 → 이미지 → 배포, 싼 검사를 앞에'
- '산출물 승격: 한 번 만든 같은 다이제스트를 스테이징과 운영에 그대로 배포'
- '배포 전략: Rolling(자원 적음), Blue-Green(즉시 롤백), Canary(일부 사용자로 검증)'
- 'DORA: 배포 빈도·리드 타임(속도), 변경 실패율·복구 시간(안정성)'
---

> **짧은 답변 가이드**  
> CI는 변경을 빌드하고 검증합니다. CD는 그 결과물을 환경에 전달합니다. 어느 단계가 실패했는지 추적하고 승인·배포 규칙이 적용되는 경계를 분리합니다.

## CI와 CD — 같은 듯 다른 두 개념

CI(지속적 통합)는 여러 사람이 만든 변경을 자주 메인 브랜치에 합치고, 합칠 때마다 빌드와 테스트를 자동으로 돌려 문제를 일찍 찾는 습관입니다. 변경을 작게 자주 합칠수록 충돌과 원인 추적이 쉬워집니다.

CD는 두 가지 뜻으로 쓰입니다. 지속적 전달(Delivery)은 검증을 통과한 결과물을 언제든 배포할 수 있는 상태로 만들어 두고, 실제 운영 반영은 사람이 버튼으로 승인합니다. 지속적 배포(Deployment)는 그 승인까지 자동화해 검사를 통과하면 곧바로 운영에 나갑니다.

::lab(w:cicd)

## 파이프라인의 6단계

일반적인 파이프라인은 소스 체크아웃, 빌드, 정적 검사(린트·타입), 테스트, 산출물 패키징(이미지 빌드와 푸시), 배포 순서로 흐릅니다. 앞 단계가 실패하면 뒤 단계는 실행하지 않습니다. 빠르고 값싼 검사를 앞에 두어 실패를 일찍 알립니다.

한 번 만든 산출물을 모든 환경에 그대로 승격시키는 것이 원칙입니다. 스테이징에서 테스트한 이미지와 운영에 나가는 이미지가 같은 다이제스트여야 검증이 의미가 있습니다.

::lab(w:stages)

모든 검사가 통과할 때와 유형 검사에서 실패할 때 파이프라인이 어디까지 진행되는지 비교해 보세요.

::lab(case)

## GitHub Actions로 보는 파이프라인 코드

파이프라인은 저장소 안의 코드로 관리합니다. GitHub Actions에서는 `.github/workflows/*.yml`에 트리거(`on`), 작업(`jobs`), 단계(`steps`)를 적습니다. 작업 사이의 순서는 `needs`로 정하고, 비밀 값은 `secrets`로 주입합니다. 파이프라인도 리뷰와 이력 관리 대상이 되는 셈입니다.

::lab(w:yaml)

## 무중단 배포 전략 — Blue-Green, Canary, Rolling

Rolling은 인스턴스를 몇 대씩 차례로 새 버전으로 바꿉니다. 추가 자원이 적게 들지만 배포 중에는 두 버전이 섞여 있습니다. Blue-Green은 새 버전 환경을 통째로 따로 띄운 뒤 트래픽을 한 번에 전환합니다. 되돌리기가 빠르지만 두 배의 자원이 필요합니다. Canary는 일부 사용자에게만 새 버전을 보내 지표를 확인한 뒤 비율을 늘립니다.

어떤 전략이든 "문제를 언제 알아차리고 얼마나 빨리 되돌릴 수 있는가"가 핵심입니다.

::lab(w:deploy)

배포 뒤 오류를 발견한 시점이 전략마다 어떻게 다르고, 영향받는 사용자가 얼마인지 비교해 보세요.

::lab(review)

### 트래픽을 되돌리면 DB 변경도 되돌아갈까?

이전 버전과 호환되는 스키마 변경 순서를 준비해야 합니다. 라우팅을 되돌리는 것만으로 이미 적용된 데이터 변경이 취소되지는 않습니다.

## DevOps 성과 측정 — DORA 4대 메트릭

파이프라인이 잘 돌아가는지는 네 가지 지표로 봅니다. 배포 빈도와 변경 리드 타임은 속도를, 변경 실패율과 복구 시간은 안정성을 나타냅니다. 둘은 서로 맞바꾸는 관계가 아니라 함께 좋아지는 경향이 있습니다. 작게 자주 배포하면 한 번에 바뀌는 양이 적어 실패도 줄고 원인 찾기도 빨라지기 때문입니다.

::lab(w:dora)

## 꼬리질문과 해설

### 승인을 받았어도 배포 뒤 오류가 나면 어떻게 할까?

배포 뒤 준비 상태와 핵심 지표를 확인합니다. 재배포할 이전 산출물을 식별할 수 있어야 하며, DB 변경 호환성에 따라 즉시 롤백이 가능한지 별도로 검토합니다.
