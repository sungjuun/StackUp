---
slug: "container-image"
title: "같은 이미지에서 실행 환경을 맞추는 법"
category: "서버"
summary: "이미지는 실행 파일과 의존성을 배포할 단위를 정하고, 컨테이너는 그 위에 실행 상태와 쓰기 영역을 가집니다. 컨테이너를 교체해도 남겨야 할 데이터는 별도 영속 저장소에 둡니다."
minutes: 8
date: "2026-12-09"
published: true
tags: ["Docker 이미지와 저장소","서버"]
cover: "topic"
checks: ["바꿀 때마다 새 이미지를 다시 빌드해야 할까 설명하기","데이터 위치과 다음 컨테이너의 단계별 변화 비교하기"]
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
---

> **짧은 답변 가이드**  
> 이미지는 실행 파일과 의존성을 배포할 단위를 정하고, 컨테이너는 그 위에 실행 상태와 쓰기 영역을 가집니다. 컨테이너를 교체해도 남겨야 할 데이터는 별도 영속 저장소에 둡니다.

## 동작 원리

같은 이미지 다이제스트는 같은 플랫폼에서 동일한 이미지 내용을 가리킵니다. 환경 변수, 마운트, CPU 아키텍처, 외부 서비스는 실행 시점에 따로 결정되므로 같은 이미지라도 결과가 달라질 수 있습니다. 컨테이너의 쓰기 가능한 레이어는 이미지의 읽기 전용 레이어와 분리됩니다. 볼륨은 지정한 컨테이너보다 오래 유지될 수 있습니다.

## 조건을 바꿔 비교하기

문서 관리 앱이 /data에 색인 파일을 저장합니다. 한 조건은 기본 쓰기 레이어를, 다른 조건은 동일한 볼륨을 명시해서 재사용합니다. 컨테이너의 단순 재시작이 아니라 삭제 후 교체하는 경우를 비교하세요.

::lab(case)

## 실무에서 확인하기

빌드 캐시는 명령과 입력이 바뀌면 영향을 받습니다. 소스가 자주 바뀌고 의존성 잠금 파일은 덜 바뀐다면 두 복사를 분리할 수 있습니다. Compose 서비스의 시작 순서는 앱이 요청을 처리할 준비가 되었는지와도 구분합니다.

::lab(review)

### 이미지가 만들어졌으면 DB가 바로 준비됐다는 뜻일까?

DB 준비는 실행 단계에서 헬스 체크나 재시도 정책으로 확인합니다. 이미지 빌드 결과와 서비스 시작 상태는 별개입니다.

## 꼬리질문과 해설

### 바꿀 때마다 새 이미지를 다시 빌드해야 할까?

앱 코드나 빌드 입력이 바뀌면 새 이미지가 필요할 수 있습니다. 실행 환경에 따라 달라지는 설정은 배포 시 주입하고, 영속 데이터는 이미지 빌드에 넣지 않습니다.
