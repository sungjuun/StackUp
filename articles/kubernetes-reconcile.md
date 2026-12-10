---
slug: "kubernetes-reconcile"
title: "쿠버네티스는 사라진 Pod를 어떻게 채울까?"
category: "서버"
summary: "Deployment와 ReplicaSet 컨트롤러는 선언한 복제 수와 현재 상태의 차이를 줄입니다. 대체 Pod가 만들어져도 준비되기 전까지 요청에 사용할 수 없을 수 있습니다."
minutes: 13
date: "2026-12-09"
published: true
tags: ["Kubernetes 조정 루프","서버"]
cover: "topic"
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
widgets:
  why:
    type: choice
    title: 서버 한 대가 죽었을 때
    options:
    - label: Docker만 사용
      badge: 사람이 대응
      tone: bad
      code: 'server-2 다운 → 컨테이너 3개 사라짐

        1. 알림 확인

        2. 다른 서버에 ssh 접속

        3. docker run ... × 3

        4. 로드 밸런서 설정 수정'
      note: 복구 시간이 사람의 반응 속도에 달려 있습니다. 서버가 많아질수록 실수 가능성도 커집니다.
    - label: 쿠버네티스
      badge: 컨트롤러가 대응
      tone: ok
      code: 'node-2 NotReady → Pod 3개 사라짐

        Deployment: 원하는 수 6, 실제 3

        스케줄러: node-1, node-3에 배치

        Service: 새 Pod IP로 자동 갱신'
      note: 사람은 원하는 상태(replicas 6)만 선언했습니다. 차이를 메우는 일은 컨트롤러가 합니다.
  arch:
    type: sequence
    title: kubectl apply부터 컨테이너 실행까지
    actors:
    - kubectl
    - API 서버
    - etcd
    - 스케줄러
    - kubelet
    variants:
    - label: Pod 생성
      steps:
      - from: 0
        to: 1
        label: apply deployment.yaml
        note: 모든 요청은 API 서버로 갑니다. 인증과 검증을 거칩니다.
      - from: 1
        to: 2
        label: 저장
        note: 원하는 상태가 etcd에 기록됩니다. 아직 아무것도 실행되지 않았습니다.
      - from: 3
        to: 1
        label: 'watch: 미배정 Pod'
        note: 컨트롤러가 만든 Pod에 노드가 비어 있는 것을 스케줄러가 발견합니다.
      - from: 3
        to: 1
        label: nodeName=node-2
        note: 자원 여유와 조건을 따져 노드를 정해 기록합니다.
      - from: 4
        to: 1
        label: 'watch: 내 Pod'
        note: node-2의 kubelet이 자기에게 배정된 Pod를 봅니다.
      - from: 4
        to: 1
        label: 'status: Running'
        tone: ok
        note: 컨테이너 런타임으로 실행한 뒤 상태를 보고합니다.
  objects:
    type: choice
    title: 오브젝트 관계
    options:
    - label: Pod
      badge: 실행 단위
      tone: info
      code: "apiVersion: v1\nkind: Pod\nmetadata: { name: web-7f9c, labels: { app: web } }\nspec:\n  containers:\n    - name: web\n      image: shop/web:1.4"
      note: 직접 만든 Pod는 죽으면 그대로 끝입니다. 그래서 보통 Deployment를 통해 만듭니다.
    - label: Deployment
      badge: 개수와 버전 관리
      tone: ok
      code: "kind: Deployment\nspec:\n  replicas: 3\n  selector: { matchLabels: { app: web } }\n  template:            # 이 템플릿으로 Pod 생성\n    metadata: { labels: { app: web } }\n    spec: { containers: [{ name: web, image: shop/web:1.4 }] }"
      note: replicas를 유지하고, 이미지를 바꾸면 롤링 업데이트를 수행합니다.
    - label: Service
      badge: 고정 주소
      tone: warn
      code: "kind: Service\nspec:\n  selector: { app: web }   # 라벨로 Pod 선택\n  ports: [{ port: 80, targetPort: 8080 }]\n→ web.default.svc.cluster.local"
      note: Pod IP는 바뀌어도 Service 이름과 ClusterIP는 그대로입니다. 준비된 Pod만 엔드포인트에 들어갑니다.
  reconcile:
    type: sequence
    title: 조정 루프
    actors:
    - 컨트롤러
    - API 서버
    - 노드
    variants:
    - label: Pod 하나 소실
      steps:
      - from: 2
        to: 1
        label: Pod 종료 보고
        tone: bad
        note: 노드에서 Pod 하나가 사라졌습니다.
      - from: 0
        to: 1
        label: '비교: 원함 3, 실제 2'
        note: ReplicaSet 컨트롤러가 차이를 발견합니다.
      - from: 0
        to: 1
        label: Pod 1개 생성
        note: 차이만큼 새 Pod 오브젝트를 만듭니다.
      - from: 1
        to: 2
        label: 스케줄 → 실행
        tone: ok
        note: 여유 있는 노드에 배치되어 다시 3개가 됩니다.
    - label: 노드 자원 부족
      steps:
      - from: 0
        to: 1
        label: Pod 1개 생성
        note: 컨트롤러는 같은 방식으로 Pod를 만듭니다.
      - from: 1
        to: 1
        label: 배치할 노드 없음
        tone: bad
        note: 요청한 CPU와 메모리를 줄 노드가 없어 Pending으로 남습니다.
      - from: 0
        to: 1
        label: 계속 재시도
        tone: warn
        note: 노드가 추가되거나 다른 Pod가 빠지면 그때 배치됩니다. 클러스터 오토스케일러가 있다면 노드를 늘립니다.
  rolling:
    type: sequence
    title: 롤링 업데이트 (replicas 3, maxSurge 1, maxUnavailable 0)
    actors:
    - Deployment
    - 새 ReplicaSet
    - 옛 ReplicaSet
    - Service
    variants:
    - label: 새 버전 정상
      steps:
      - from: 0
        to: 1
        label: v2 Pod +1
        note: 총 4개가 됩니다(옛 3 + 새 1).
      - from: 1
        to: 3
        label: Ready
        tone: ok
        note: readinessProbe 통과 후 엔드포인트에 추가됩니다.
      - from: 0
        to: 2
        label: v1 Pod -1
        note: 준비된 새 Pod가 생겼으니 옛 Pod 하나를 줄입니다.
      - from: 0
        to: 1
        label: 반복
        note: 같은 과정을 반복해 v2 3개, v1 0개가 됩니다.
      - from: 1
        to: 3
        label: 완료
        tone: ok
        note: 중단 없이 버전이 바뀌었습니다.
    - label: 새 버전 준비 실패
      steps:
      - from: 0
        to: 1
        label: v2 Pod +1
        note: 새 Pod를 하나 만듭니다.
      - from: 1
        to: 3
        label: Not Ready
        tone: bad
        note: readinessProbe가 계속 실패해 트래픽을 받지 못합니다.
      - from: 0
        to: 2
        label: 축소 보류
        tone: warn
        note: maxUnavailable 0이라 옛 Pod를 줄이지 않습니다. 서비스는 v1 3개로 계속 운영됩니다.
      - from: 0
        to: 0
        label: progressDeadline 초과
        tone: bad
        note: 롤아웃이 실패로 표시됩니다. kubectl rollout undo로 되돌립니다.
checks:
- '필요성: 여러 서버의 배치·복구·롤아웃·트래픽 분배를 사람 대신 자동화'
- '구성: 컨트롤 플레인(API 서버, etcd, 스케줄러, 컨트롤러) + 워커 노드(kubelet, kube-proxy)'
- '오브젝트: Pod는 실행 단위, Deployment는 개수·버전 관리, Service는 고정 주소와 라벨 선택'
- '선언적 관리: 컨트롤러가 원하는 상태와 실제 상태의 차이를 계속 줄이는 조정 루프'
- '롤링 업데이트: readinessProbe를 통과한 새 Pod만 트래픽을 받고, 실패하면 옛 Pod 유지'
- 'HPA: 지표를 보고 replicas를 바꾸는 컨트롤러, 실제 생성은 Deployment가 담당'
---

> **짧은 답변 가이드**  
> Deployment와 ReplicaSet 컨트롤러는 선언한 복제 수와 현재 상태의 차이를 줄입니다. 대체 Pod가 만들어져도 준비되기 전까지 요청에 사용할 수 없을 수 있습니다.

## Docker만으로 부족한 이유

Docker는 한 대의 호스트에서 컨테이너를 띄우는 도구입니다. 서버가 수십 대로 늘면 "어느 서버에 띄울까", "죽으면 누가 다시 띄울까", "새 버전으로 어떻게 하나씩 바꿀까", "여러 복제본에 트래픽을 어떻게 나눌까"를 사람이 스크립트로 해결해야 합니다.

쿠버네티스는 이 일을 클러스터 수준에서 자동화하는 오케스트레이터입니다. 사용자는 원하는 상태를 선언하고, 쿠버네티스가 실제 상태를 거기에 맞춥니다.

::lab(w:why)

## 클러스터 아키텍처

클러스터는 컨트롤 플레인과 워커 노드로 나뉩니다. 컨트롤 플레인의 API 서버는 모든 요청의 입구이고, etcd는 클러스터 상태를 저장하는 키-값 저장소입니다. 스케줄러는 새 Pod를 어느 노드에 둘지 정하고, 컨트롤러 매니저는 각종 컨트롤러를 실행해 상태를 맞춥니다.

워커 노드의 kubelet은 자기 노드에 배정된 Pod를 컨테이너 런타임으로 실행하고 상태를 보고합니다. kube-proxy(또는 CNI 구현)는 Service로 들어온 트래픽을 Pod로 전달합니다.

::lab(w:arch)

## 핵심 오브젝트 — Pod, Deployment, Service

Pod는 배포의 가장 작은 단위로, 네트워크와 저장소를 공유하는 컨테이너 묶음입니다. Pod는 언제든 사라지고 새 IP로 다시 만들어질 수 있습니다. Deployment는 "이 템플릿의 Pod를 3개 유지하라"를 선언하고, 내부적으로 ReplicaSet을 통해 개수를 맞춥니다. Service는 라벨로 Pod 묶음을 고르고 변하지 않는 가상 IP와 DNS 이름을 줍니다.

::lab(w:objects)

## Desired State 철학 — 선언적 관리

"Pod 하나 더 띄워"라는 명령 대신 "Pod가 3개여야 한다"를 선언합니다. 컨트롤러는 끝없이 루프를 돌며 원하는 상태와 실제 상태를 비교하고 차이를 줄이는 동작을 합니다. 노드가 죽어 Pod가 2개가 되면 누가 시키지 않아도 하나를 새로 만듭니다.

다만 조정은 자원이 허락하는 범위에서만 성공합니다. 새 Pod를 받을 여유가 있는 노드가 없으면 Pod는 Pending으로 남습니다.

::lab(w:reconcile)

Pod 하나가 사라졌을 때 노드에 여유가 있는 경우와 없는 경우의 조정 결과를 비교해 보세요.

::lab(case)

## 롤링 업데이트와 자동 스케일링(HPA)

Deployment의 이미지를 바꾸면 새 ReplicaSet을 만들고 새 Pod를 하나씩 늘리면서 옛 Pod를 줄입니다. `maxSurge`와 `maxUnavailable`이 한 번에 얼마나 바꿀지 정하고, readinessProbe를 통과한 Pod만 Service 트래픽을 받습니다. 새 Pod가 준비되지 못하면 롤아웃이 멈추고 옛 Pod가 계속 서비스합니다.

HorizontalPodAutoscaler는 CPU 사용률 같은 지표를 보고 replicas 값을 자동으로 바꿉니다. 결국 HPA도 원하는 상태를 고쳐 쓰는 컨트롤러일 뿐이고, 실제 Pod 생성은 Deployment가 맡습니다.

::lab(w:rolling)

새 버전 Pod가 준비에 성공할 때와 실패할 때 롤아웃이 어떻게 진행되는지 보세요.

::lab(review)

### 실패한 롤아웃이 항상 자동으로 이전 버전으로 돌아갈까?

진행 제한 시간으로 멈춘 상태를 알릴 수 있지만, 롤백 정책은 사용하는 도구와 운영 방식에서 별도로 정합니다.

## 꼬리질문과 해설

### replicas가 3이면 지금 요청도 반드시 세 개로 나뉠까?

목표 개수와 지금 준비된 수가 다를 수 있고, Service 또는 외부 로드 밸런서의 분산 규칙도 영향을 줍니다. rollout 상태와 준비된 엔드포인트를 함께 봅니다.
