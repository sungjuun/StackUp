---
slug: "container-image"
title: "같은 이미지에서 실행 환경을 맞추는 법"
category: "서버"
summary: "이미지는 실행 파일과 의존성을 배포할 단위를 정하고, 컨테이너는 그 위에 실행 상태와 쓰기 영역을 가집니다. 컨테이너를 교체해도 남겨야 할 데이터는 별도 영속 저장소에 둡니다."
minutes: 12
date: "2026-12-09"
published: true
tags: ["Docker 이미지와 저장소","서버"]
cover: "topic"
sources:
  - - Docker 이미지와 쓰기 계층
    - 'https://docs.docker.com/engine/storage/drivers/'
  - - Docker 볼륨 수명
    - 'https://docs.docker.com/engine/storage/volumes/'
  - - Docker 빌드 캐시 무효화
    - 'https://docs.docker.com/build/cache/invalidation/'
section: ["web","빌드와 배포",10]
exercise:
  title: Docker 이미지와 저장소 실습
  input: 비교 조건
  labels:
    - 데이터 위치
    - 다음 컨테이너
  scenarios:
    - option: 쓰기 레이어
      stages:
        - action: 색인 파일 생성
          why: 이미지는 그대로고 쓰기 레이어에 추가됩니다.
          values:
            - 컨테이너 A 레이어
            - 아직 실행 전
        - action: 삭제 후 교체
          why: A의 쓰기 레이어를 새 컨테이너가 이어받지 않습니다.
          values:
            - A 레이어 삭제
            - 파일 없음
    - option: 같은 볼륨 마운트
      stages:
        - action: 색인 파일 생성
          why: /data 쓰기가 볼륨에 저장됩니다.
          values:
            - search-data 볼륨
            - 아직 실행 전
        - action: 삭제 후 교체
          why: B도 같은 볼륨을 마운트합니다.
          values:
            - search-data 볼륨 유지
            - 색인 파일 읽기 가능
review:
  title: 한 줄 변경 뒤 다시 빌드되는 레이어
  requestLabel: Dockerfile 순서와 변경
  resultLabel: 재사용 범위
  examples:
    - condition: 소스를 먼저 복사
      input: |-
        COPY . . 
        RUN npm ci 
        앱 소스만 변경
      output: COPY와 이후 의존성 설치 재평가
      explanation: 의존성 파일이 그대로여도 앞 레이어가 달라졌습니다.
    - condition: 잠금 파일을 먼저 복사
      input: |-
        COPY package*.json ./ 
        RUN npm ci 
        COPY . . 
        앱 소스만 변경
      output: |-
        설치 레이어 재사용 가능 
        소스 복사 이후 갱신
      explanation: 잠금 파일이 바뀌는 경우에는 설치 캐시도 영향을 받습니다.
widgets:
  vmc:
    type: choice
    title: 가상 머신과 컨테이너 비교
    prompt: 실행 방식을 고르면 같은 웹 앱을 띄울 때의 구조와 비용을 보여 줍니다.
    options:
    - label: 가상 머신
      badge: 게스트 OS 포함
      tone: info
      facts:
      - - 격리 단위
        - 하드웨어 가상화
      - - 커널
        - VM마다 따로
      - - 이미지 크기
        - 수 GB
      - - 시작 시간
        - 수십 초
      code: '[ 앱 A ][ 앱 B ]

        [ 게스트 OS ][ 게스트 OS ]

        [   하이퍼바이저   ]

        [   호스트 하드웨어 ]'
      note: OS를 통째로 가상화하므로 다른 OS(예 리눅스 위 윈도우)도 띄울 수 있고 격리가 강합니다. 대신 VM마다 커널과 시스템 프로세스가 메모리를 차지합니다.
    - label: 컨테이너
      badge: 커널 공유
      tone: ok
      facts:
      - - 격리 단위
        - 네임스페이스 + cgroup
      - - 커널
        - 호스트와 공유
      - - 이미지 크기
        - 수십~수백 MB
      - - 시작 시간
        - 1초 안팎
      code: '[ 앱 A ][ 앱 B ]

        [ 컨테이너 런타임 ]

        [  호스트 OS 커널  ]

        [   호스트 하드웨어 ]'
      note: 앱과 라이브러리만 묶어 프로세스처럼 실행합니다. 하나의 호스트에 훨씬 많은 인스턴스를 띄울 수 있지만 커널 수준 격리는 VM보다 약합니다.
  layers:
    type: choice
    title: Dockerfile과 이미지 레이어
    prompt: 수정한 파일을 고르면 다시 빌드되는 레이어가 표시됩니다.
    options:
    - label: 아무것도 안 바꿈
      badge: 전부 캐시
      tone: ok
      code: 'FROM node:22-slim          ✓ cache

        WORKDIR /app               ✓ cache

        COPY package*.json ./      ✓ cache

        RUN npm ci                 ✓ cache

        COPY . .                   ✓ cache

        CMD ["node","server.js"]   ✓ cache'
      note: 모든 입력이 같으면 각 레이어를 캐시에서 그대로 가져와 몇 초 만에 끝납니다.
    - label: src/app.js 수정
      badge: 마지막만 재빌드
      tone: ok
      code: 'FROM node:22-slim          ✓ cache

        WORKDIR /app               ✓ cache

        COPY package*.json ./      ✓ cache

        RUN npm ci                 ✓ cache

        COPY . .                   ✗ rebuild

        CMD ["node","server.js"]   ✗ rebuild'
      note: 잠금 파일을 먼저 복사해 둔 덕분에 오래 걸리는 npm ci는 캐시를 씁니다. 소스 복사부터만 다시 만듭니다.
    - label: package.json 수정
      badge: 의존성부터 재빌드
      tone: warn
      code: 'FROM node:22-slim          ✓ cache

        WORKDIR /app               ✓ cache

        COPY package*.json ./      ✗ rebuild

        RUN npm ci                 ✗ rebuild

        COPY . .                   ✗ rebuild

        CMD ["node","server.js"]   ✗ rebuild'
      note: 의존성이 바뀌었으니 설치부터 다시 하는 것이 맞습니다. 한 레이어가 바뀌면 그 아래 레이어는 모두 무효가 됩니다.
    - label: 순서가 나쁜 Dockerfile
      badge: 매번 전체 설치
      tone: bad
      code: 'FROM node:22-slim          ✓ cache

        WORKDIR /app               ✓ cache

        COPY . .                   ✗ rebuild (소스 변경)

        RUN npm ci                 ✗ rebuild

        CMD ["node","server.js"]   ✗ rebuild'
      note: 소스 전체를 먼저 복사하면 코드 한 줄만 바꿔도 의존성 설치가 다시 실행됩니다.
  lifecycle:
    type: sequence
    title: 컨테이너 상태 전이
    actors:
    - 사용자
    - 도커 엔진
    - 컨테이너
    variants:
    - label: 기본 흐름
      steps:
      - from: 0
        to: 1
        label: docker create
        note: 이미지 위에 쓰기 레이어와 설정을 준비합니다. 상태는 created이고 프로세스는 아직 없습니다.
      - from: 1
        to: 2
        label: start
        tone: ok
        note: 메인 프로세스(PID 1)가 실행되어 running 상태가 됩니다.
      - from: 0
        to: 1
        label: docker stop
        note: SIGTERM을 보내고, 유예 시간 안에 끝나지 않으면 SIGKILL을 보냅니다.
      - from: 2
        to: 1
        label: exited
        tone: warn
        note: 프로세스가 끝나 exited 상태입니다. 쓰기 레이어는 아직 남아 있어 다시 start할 수 있습니다.
      - from: 0
        to: 1
        label: docker rm
        tone: bad
        note: 컨테이너와 쓰기 레이어가 삭제됩니다. 볼륨에 쓴 데이터만 남습니다.
    - label: 일시 정지
      steps:
      - from: 0
        to: 1
        label: docker run
        note: create와 start를 한 번에 합니다.
      - from: 0
        to: 1
        label: docker pause
        note: cgroup freezer로 프로세스를 얼립니다. 메모리는 그대로 유지됩니다.
      - from: 1
        to: 2
        label: paused
        tone: warn
        note: 프로세스가 CPU를 받지 못해 요청에 응답하지 않습니다.
      - from: 0
        to: 1
        label: docker unpause
        tone: ok
        note: 멈췄던 지점부터 다시 실행됩니다.
  compose:
    type: sequence
    title: docker compose up이 하는 일
    actors:
    - compose
    - 네트워크
    - db
    - web
    variants:
    - label: healthcheck 사용
      steps:
      - from: 0
        to: 1
        label: 네트워크 생성
        note: 프로젝트 이름으로 기본 브리지 네트워크를 만듭니다. 서비스 이름이 DNS 이름이 됩니다.
      - from: 0
        to: 2
        label: db 시작
        note: depends_on 대상인 db를 먼저 시작합니다.
      - from: 2
        to: 0
        label: healthy
        tone: ok
        note: healthcheck(pg_isready 등)가 통과해야 healthy로 표시됩니다.
      - from: 0
        to: 3
        label: web 시작
        note: 'condition: service_healthy 조건이 충족된 뒤 web을 시작합니다.'
      - from: 3
        to: 2
        label: db:5432 연결
        tone: ok
        note: web은 db라는 호스트명으로 접속합니다. 컨테이너 IP를 알 필요가 없습니다.
    - label: 순서만 지정
      steps:
      - from: 0
        to: 2
        label: db 시작
        note: db 컨테이너 프로세스가 실행됐습니다. 하지만 DB 초기화는 아직 진행 중입니다.
      - from: 0
        to: 3
        label: web 시작
        note: depends_on만 있으면 db가 running이 되자마자 web을 시작합니다.
      - from: 3
        to: 2
        label: 연결 거부
        tone: bad
        note: DB가 아직 포트를 열지 않아 연결이 실패합니다. 앱에 재시도가 없으면 그대로 종료됩니다.
checks:
- 'VM vs 컨테이너: VM은 게스트 OS까지 가상화, 컨테이너는 호스트 커널을 공유하고 네임스페이스·cgroup으로 격리'
- '레이어: Dockerfile의 COPY·RUN마다 읽기 전용 레이어가 쌓이고 내용 해시로 공유·캐시'
- '캐시 순서: 잠금 파일 복사와 의존성 설치를 소스 복사보다 앞에 두어 재빌드 범위를 줄임'
- '상태 전이: created → running → exited, `docker rm`하면 쓰기 레이어도 삭제'
- '영속 데이터: 컨테이너 교체 후에도 남길 데이터는 볼륨이나 바인드 마운트에 저장'
- 'Compose: `depends_on`은 시작 순서만, 준비 여부는 healthcheck + `service_healthy`로 확인'
---

> **짧은 답변 가이드**  
> 이미지는 실행 파일과 의존성을 배포할 단위를 정하고, 컨테이너는 그 위에 실행 상태와 쓰기 영역을 가집니다. 컨테이너를 교체해도 남겨야 할 데이터는 별도 영속 저장소에 둡니다.

## 가상 머신과 컨테이너, 무엇이 다른가?

가상 머신은 하이퍼바이저 위에 게스트 OS 전체를 올립니다. 커널까지 따로 부팅하므로 격리는 강하지만 이미지가 수 GB에 이르고 시작에 수십 초가 걸립니다. 컨테이너는 호스트의 커널을 함께 쓰고, 리눅스 네임스페이스로 보이는 범위(프로세스, 네트워크, 파일시스템)를, cgroup으로 쓸 수 있는 자원(CPU, 메모리)을 나눕니다. 그래서 프로세스 하나를 띄우는 비용에 가깝게 시작합니다.

커널을 공유한다는 점은 장점이자 한계입니다. 리눅스 컨테이너는 리눅스 커널이 필요하고, 커널 취약점은 모든 컨테이너에 영향을 줍니다. "가볍다"와 "격리가 덜 강하다"는 같은 설계의 양면입니다.

::lab(w:vmc)

## Dockerfile 한 줄이 레이어 하나가 된다

이미지는 읽기 전용 레이어를 차례로 쌓은 것입니다. `FROM`이 바닥 레이어를 정하고, 파일 시스템을 바꾸는 `COPY`, `RUN` 같은 명령이 각각 새 레이어를 만듭니다. 각 레이어는 내용 해시로 식별되기 때문에 여러 이미지가 같은 베이스 레이어를 공유하고, 레지스트리에서도 없는 레이어만 내려받습니다.

빌드 캐시도 레이어 단위로 동작합니다. 어떤 명령의 입력이 바뀌면 그 레이어와 그 아래에 쌓인 모든 레이어를 다시 만듭니다. 그래서 자주 바뀌는 소스 복사는 뒤로, 잘 바뀌지 않는 의존성 설치는 앞으로 둡니다.

::lab(w:layers)

소스 한 줄을 고쳤을 때 복사 순서에 따라 어느 레이어부터 다시 빌드되는지 비교해 보세요.

::lab(review)

### 이미지가 만들어졌으면 DB가 바로 준비됐다는 뜻일까?

DB 준비는 실행 단계에서 헬스 체크나 재시도 정책으로 확인합니다. 이미지 빌드 결과와 서비스 시작 상태는 별개입니다.

## 컨테이너는 어떤 상태를 거치는가?

컨테이너는 이미지 위에 얇은 쓰기 레이어를 하나 더 얹은 실행 단위입니다. `create`로 만들어지고, `start`로 메인 프로세스가 실행되며, 프로세스가 끝나거나 `stop`을 받으면 종료 상태가 됩니다. 종료된 컨테이너는 다시 시작할 수 있지만 `rm`으로 지우면 쓰기 레이어도 함께 사라집니다.

그래서 컨테이너 안에 쓴 데이터는 "컨테이너를 교체해도 남는가"를 따로 따져야 합니다. 업로드 파일이나 DB 데이터처럼 남겨야 할 것은 볼륨이나 바인드 마운트로 바깥에 둡니다.

::lab(w:lifecycle)

색인 파일을 쓰기 레이어에 둘 때와 볼륨에 둘 때, 컨테이너를 지우고 새로 만든 뒤 무엇이 남는지 확인해 보세요.

::lab(case)

## 여러 컨테이너를 한 번에 — Docker Compose

실제 서비스는 웹 앱, DB, 캐시처럼 여러 컨테이너로 이뤄집니다. Compose는 이 구성을 `docker-compose.yml` 하나에 선언하고 `docker compose up` 한 번으로 띄웁니다. 같은 파일 안의 서비스는 기본 네트워크를 공유하므로 서비스 이름(`db`, `redis`)을 호스트명처럼 씁니다.

`depends_on`은 시작 순서만 정할 뿐, DB가 연결을 받을 준비가 됐다는 보장은 아닙니다. 준비 상태가 필요하면 `healthcheck`와 `condition: service_healthy`를 함께 쓰거나 앱이 재시도해야 합니다.

::lab(w:compose)

## 꼬리질문과 해설

### 바꿀 때마다 새 이미지를 다시 빌드해야 할까?

앱 코드나 빌드 입력이 바뀌면 새 이미지가 필요할 수 있습니다. 실행 환경에 따라 달라지는 설정은 배포 시 주입하고, 영속 데이터는 이미지 빌드에 넣지 않습니다.
