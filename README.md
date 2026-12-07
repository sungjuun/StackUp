# StackUp

**Build Skills. Level Up.** 하루 10분, 개발 실력을 쌓아 올리다.

한국어 개발자 마이크로러닝 웹 앱이다. 이메일로 가입하고 목표와 시간대를 정한 뒤 오늘의 개념을 읽고 퀴즈를 풀 수 있다. 첫 답과 해설은 버전별로 기록되며 홈에서는 XP·레벨과 연속 학습, 최근 365일의 학습 잔디를 확인한다. 현재 로컬 Phase 2이며 공개 출시 전이다.

## 2026-12-07 검증 상태

**Phase 1의 가입부터 학습 기록까지 로컬에서 검증했다.** 일반 서비스와 테스트 DB는 분리한다. 공개 출시 전 보안·운영 과제는 [검증 보고서](docs/PROGRESS.md)에 기록했다.

|항목|현재 상태|
|---|---|
|서비스|Next.js 16.5.0, Spring Boot 4.1.3, PostgreSQL 17.12, Flyway V1~V8|
|학습|8개 주제, 개념 8개, 퀴즈 8개. 단일 선택·OX·출력 예측·명령 입력|
|운영|카테고리·태그 관리, 검토 기록과 버전 발행, 신고 처리, 감사 로그, JSON 초안 일괄 등록|
|검증|JUnit 19개, Vitest 1개, Playwright 12개 통과. 격리 PostgreSQL과 로컬 SMTP에서 실행|
|한계|Chrome 모바일 에뮬레이션 기준. 실기기, 운영 HTTPS, 침투·부하 시험은 미검증|

오늘의 학습은 서버에 저장된 일별 배정을 사용한다. 학습별 첫 유효 제출은 10 XP이며, 누적 50 XP마다 레벨이 오른다. 학습 잔디는 제출 당시의 학습일을 사용한다. 공개 목록은 주제 또는 태그별로 탐색할 수 있고, 회원은 학습 상세에서 콘텐츠 오류를 신고할 수 있다. 이메일 확인·복구, 로그인 세션 관리, 탈퇴는 계정 보안에서 확인한다. [다음 계획](docs/ROADMAP.md)은 오답 복습을 다룬다.

## 빠른 실행

Windows PowerShell에서 프로젝트 루트를 연다. Docker Desktop의 Linux 엔진, JDK 21, Node 24와 npm이 필요하다. Gradle은 Wrapper가 설치한다. `JAVA_HOME`이 이미 JDK 21을 가리키면 아래 첫 줄은 생략한다. 경로를 지정할 때는 현재 PC에서 JDK 21을 설치한 위치를 사용한다.

```powershell
$env:JAVA_HOME = '<현재 PC의 JDK 21 설치 폴더>'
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

이미 서버가 실행 중이면 바로 접속한다. 백엔드를 재시작했다면 다시 로그인한다. 같은 브라우저에서는 127.0.0.1로 통일한다. 서버는 각 터미널에서 Ctrl+C로 중지하고 루트에서 `docker compose stop`으로 DB를 중지한다. 데이터는 이름 있는 볼륨에 남는다.

다른 PC에서 처음 실행하면 설정 스크립트가 새 로컬 DB를 준비한다. 기존 PC의 계정·학습 기록을 가져오려면 해당 DB의 백업이 필요하다. [백업과 복원 절차](docs/OPERATIONS.md)

### 계정 보호 모드 실행

기본 로컬 구성으로도 로그인 세션과 탈퇴를 쓸 수 있다. 이메일 확인·복구와 관리자 추가 인증까지 검증하려면 루트에서 로컬 테스트 메일함을 시작한다.

```powershell
docker compose --profile account-mail up -d
```

백엔드를 실행하는 PowerShell에 `$env:STACKUP_MAIL_ENABLED='true'`와 `$env:STACKUP_ACCOUNT_PROTECTION='true'`를 설정하고 서버를 시작한다. 테스트 이메일의 코드는 [로컬 Mailpit](http://127.0.0.1:8025)에서 확인한다. 브라우저에서는 설정 → 계정 보안, 비밀번호 재설정 또는 관리자 추가 인증 화면에 입력한다. 기존 계정도 처음 한 번 이메일을 확인해야 한다. 운영 SMTP와 프록시 설정은 [배포 경계](docs/DEPLOYMENT.md)에 기록했다.

## 환경 변수

setup.ps1은 루트 .env가 없을 때만 임의 DB 비밀번호를 생성하고 DB와 npm 의존성을 준비한다. 수동 설정은 .env.example을 복사하고 POSTGRES_PASSWORD에 긴 난수를 넣은 뒤 루트에서 `docker compose up -d --wait`, frontend에서 `npm ci`를 실행한다. 생성된 DB의 비밀번호는 파일만 바꿔도 자동 변경되지 않는다.

|키|용도|
|---|---|
|POSTGRES_PASSWORD|로컬 DB 전용 비밀. Git 제외|
|DB_PORT|127.0.0.1에 노출할 DB 포트. 기본 55438|
|COOKIE_SECURE|로컬 HTTP에서만 false. 배포 시 true|
|API_DOCS|개발 문서 활성화. 배포 시 false|
|API_ORIGIN|Next 개발 실행 또는 프로덕션 빌드 시 지정한다. 기본 http://127.0.0.1:8080이며 프로덕션 대상 변경 시 다시 빌드한다|

## 첫 사용자와 관리자

1. 무료 시작에서 가입하고 닉네임, 하루 1~3개 목표, 시간대를 저장한다.
2. 홈 추천이나 학습 목록에서 개념을 읽고 문제를 제출한다. 학습 기록에서 당시의 답과 해설을 다시 연다.
3. 관리가 필요하면 본인 계정을 확인하고 루트에서 `.\scripts\admin.ps1 -Email '가입한 이메일'`을 실행한다. 결과가 INSERT 0 1이면 로그아웃 후 다시 로그인한다. 0건이면 이메일과 기존 권한을 확인한다. 기본 관리자나 공용 비밀번호는 없다.
4. 콘텐츠 관리에서 카테고리와 태그를 관리하고 새 학습 또는 수정본을 작성한다. 미리보기, 초안 저장, 검토 요청, 검토 완료 기록, 공개 순서로 진행한다. 여러 새 학습은 [JSON 일괄 등록](docs/CONTENT_GUIDE.md)에서 미리보기 후 초안으로 저장한다. 공개본 교체는 같은 트랜잭션에서 이전 버전을 보관한다.

## 구성과 검증

- frontend는 Next.js App Router, TypeScript, Tailwind, shadcn/ui 방식의 Radix 진행 표시, TanStack Query, React Hook Form, Zod, Lucide를 사용한다. 한국어 반응형 화면과 밝은 테마·어두운 테마를 제공한다.
- backend는 Java 21, Spring Boot, Security 세션, Validation, JPA와 JDBC, Flyway, Actuator, springdoc을 사용하는 모듈형 모놀리스다. 동일 출처 /api를 거쳐 PostgreSQL에 저장한다.
- 초기 8개 개념과 8개 퀴즈는 backend/src/main/resources/db/migration의 V2·V3에 있다. 이후 편집은 CMS에서 한다. 실습, 랭킹, 결제는 후속 단계다.

```powershell
# backend에서 실행. Docker 필요
.\gradlew.bat build
# frontend에서 실행
npm run build
npm run typecheck
npm run lint
npm test
```

브라우저 검증은 테스트 계정과 기록을 만들고 콘텐츠를 변경한다. 기본 테스트 주소는 3100이며 별도 API 8180과 stackup_e2e DB를 먼저 준비한다. 관리자 검증을 포함하려면 테스트 전용 터미널에서 `$env:STACKUP_TEST_ADMIN='1'`을 설정한다. [격리 E2E 실행법](docs/TEST_PLAN.md)을 따른다. 서버 빌드 산출물은 backend/build/libs/stackup.jar다. backend에서 `java -jar build/libs/stackup.jar`, frontend에서 빌드 후 `npm start`로 로컬 실행할 수 있다.

## 운영 시 주의

- Git에서 제외한 .env와 DB 덤프도 클라우드 동기화와 공유 범위를 별도로 확인한다. 기존 볼륨을 업그레이드하기 전에는 백업하고 별도 DB에서 복원을 검증한다.
- 같은 브라우저의 다른 탭에서 계정이 바뀌면 이전 화면의 제출이 차단된다. 새로고침하고 계정을 확인한다.
- 공개 저장소의 초기 SQL에는 예제 해답이 있다. 평가·랭킹용 비공개 문제는 CMS에서 관리한다.
- 추천은 당일 버전과 순서를 고정하고, 보관된 완료 항목은 진행률에 남긴다. 새 목표와 시간대는 새 배정부터 적용한다. 개인 취약점 추천, 복습, 보상은 후속 단계다.

## 배포와 문서

공개 배포 자동화는 Phase 4 범위다. [배포 전 조건](docs/DEPLOYMENT.md)과 [운영 절차](docs/OPERATIONS.md)를 충족한 뒤 별도 승인으로 진행한다.

[진척](docs/PROGRESS.md) · [로드맵](docs/ROADMAP.md) · [설계](docs/ARCHITECTURE.md) · [ERD](docs/ERD.md) · [API](docs/API_SPEC.md) · [보안](docs/SECURITY.md) · [콘텐츠](docs/CONTENT_GUIDE.md)
