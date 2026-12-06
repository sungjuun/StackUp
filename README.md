# StackUp

**Build Skills. Level Up.** 하루 10분, 개발 실력을 쌓아 올리다.

한국어 개발자 마이크로러닝 웹 앱이다. 이메일로 가입하고 목표와 시간대를 정한 뒤 오늘의 개념을 읽고 퀴즈를 풀 수 있다. 첫 답과 해설은 버전별로 기록된다. 현재 로컬 Phase 1이며 공개 출시 전이다.

## 빠른 실행

Windows PowerShell에서 프로젝트 루트를 연다. Docker Desktop의 Linux 엔진, JDK 21, Node 24와 npm이 필요하다. Gradle은 Wrapper가 설치한다. 이 PC의 JDK 경로는 아래와 같다. 다른 PC에서는 설치 경로로 바꾼다.

```powershell
$env:JAVA_HOME = "$HOME\.jdks\temurin-21.0.11"
.\scripts\setup.ps1
cd backend
.\gradlew.bat bootRun
```

두 번째 터미널에서 실행한다.

```powershell
cd frontend
npm run dev
```

[StackUp 열기](http://127.0.0.1:3000) · [서버 상태](http://127.0.0.1:8080/actuator/health) · [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) · [OpenAPI JSON](http://127.0.0.1:8080/v3/api-docs)

이미 서버가 실행 중이면 바로 접속한다. 같은 브라우저에서는 127.0.0.1로 통일한다. 서버는 각 터미널에서 Ctrl+C로 중지하고 루트에서 `docker compose stop`으로 DB를 중지한다. 데이터는 이름 있는 볼륨에 남는다.

## 환경 변수

setup.ps1은 루트 .env가 없을 때만 임의 DB 비밀번호를 생성하고 DB와 npm 의존성을 준비한다. 수동 설정은 .env.example을 복사하고 POSTGRES_PASSWORD에 긴 난수를 넣은 뒤 루트에서 `docker compose up -d --wait`, frontend에서 `npm ci`를 실행한다. 생성된 DB의 비밀번호는 파일만 바꿔도 자동 변경되지 않는다.

|키|용도|
|---|---|
|POSTGRES_PASSWORD|로컬 DB 전용 비밀. Git 제외|
|DB_PORT|127.0.0.1에 노출할 DB 포트. 기본 55438|
|COOKIE_SECURE|로컬 HTTP에서만 false. 배포 시 true|
|API_DOCS|개발 문서 활성화. 배포 시 false|
|API_ORIGIN|Next 실행 또는 빌드 시 지정하는 서버 주소. 기본 http://127.0.0.1:8080|

## 첫 사용자와 관리자

1. 무료 시작에서 가입하고 닉네임, 하루 1~3개 목표, 시간대를 저장한다.
2. 홈 추천이나 학습 목록에서 개념을 읽고 문제를 제출한다. 학습 기록에서 당시의 답과 해설을 다시 연다.
3. 관리가 필요하면 본인 계정을 확인하고 루트에서 `.\scripts\admin.ps1 -Email '가입한 이메일'`을 실행한다. 결과가 INSERT 0 1이면 로그아웃 후 다시 로그인한다. 0건이면 이메일과 기존 권한을 확인한다. 기본 관리자나 공용 비밀번호는 없다.
4. 콘텐츠 관리에서 카테고리를 관리하고 새 학습 또는 수정본을 작성한다. 미리보기, 초안 저장, 검토 요청, 공개 순서로 진행한다. 공개본 교체는 같은 트랜잭션에서 이전 버전을 보관한다.

## 구성과 검증

- frontend는 Next.js App Router, TypeScript, Tailwind, shadcn/ui 방식의 Radix 진행 표시, TanStack Query, React Hook Form, Zod, Lucide를 사용한다. 한국어 반응형 화면과 밝은 테마·어두운 테마를 제공한다.
- backend는 Java 21, Spring Boot, Security 세션, Validation, JPA와 JDBC, Flyway, Actuator, springdoc을 사용하는 모듈형 모놀리스다. 동일 출처 /api를 거쳐 PostgreSQL에 저장한다.
- 초기 8개 개념과 8개 퀴즈는 backend/src/main/resources/db/migration의 V2·V3에 있다. 이후 편집은 CMS에서 한다. 실습, XP, 랭킹, 결제는 미구현이다.

```powershell
# backend에서 실행. Docker 필요
.\gradlew.bat build
# frontend에서 실행
npm run build
npm run typecheck
npm run lint
npm test
```

브라우저 검증은 테스트 계정과 기록을 만든다. [격리 E2E 실행법](docs/TEST_PLAN.md)을 따른다. 서버 빌드 산출물은 backend/build/libs/stackup.jar다. backend에서 `java -jar build/libs/stackup.jar`, frontend에서 빌드 후 `npm start`로 로컬 실행할 수 있다.

## 배포와 문서

공개 배포 자동화는 Phase 4 범위다. [배포 전 조건](docs/DEPLOYMENT.md)과 [운영 절차](docs/OPERATIONS.md)를 충족한 뒤 별도 승인으로 진행한다.

[진척](docs/PROGRESS.md) · [로드맵](docs/ROADMAP.md) · [설계](docs/ARCHITECTURE.md) · [ERD](docs/ERD.md) · [API](docs/API_SPEC.md) · [보안](docs/SECURITY.md) · [콘텐츠](docs/CONTENT_GUIDE.md)
