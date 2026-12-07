# 검증 계획
실제 PostgreSQL에 마이그레이션한 뒤 쿠키와 CSRF를 포함한 HTTP 요청으로 가입, 로그인, 권한, 비공개 차단, 정답 누출, 채점, 중복·동시 제출, 이력 격리와 버전 교체를 확인한다. 브라우저에서는 모바일 가입부터 재접속까지 확인한다. 빈 목록, 실패 재시도, 키보드, 야간 모드도 점검한다.

일별 배정은 Testcontainers에서 동시 조회, 세션 간 격리, 공개본 교체, 카테고리 비활성화, 빈 목록과 재발행, 기존 제출 연결, 목표·시간대 변경, 이전 학습일의 답 거부를 확인한다. Java 날짜 테스트는 서울 자정과 로스앤젤레스의 23·25시간 날짜를 검증한다. Playwright에서는 홈 추천과 결과의 다음 학습이 동일한 순서로 열리는지, 새로고침과 목표 변경에도 현재 배정·진행률이 유지되는지 확인한다.

콘텐츠 운영은 공개 태그 범위와 필터, 일반 회원의 운영 API 차단, 공개·보관 버전의 신고 처리, 검토 기록 유지, 신고의 중복 접수와 중복 처리, 잘못된 JSON 일괄 저장의 무변경과 동시 등록 경합을 확인한다. Playwright 관리자 흐름에서는 태그 연결부터 공개, 신고 처리와 감사 조회, 일괄 미리보기부터 초안 저장까지 실행한다.

계정 보호 통합 테스트는 보호 모드의 접근 차단, 일회 코드 재사용과 만료, 관리자 코드의 세션 경계, 세션별 폐기, 비밀번호 복구 후 이전 세션 차단, 탈퇴와 동일 주소 재가입을 검증한다. 요청 제한 테스트는 잘못된 원본 IP 헤더와 미신뢰 연결 상대를 검사한다.

XP 테스트는 첫 오답 제출과 계정 격리, 인증 차단, 같은 버전 동시 요청, 잘못된 입력, 다음 날 반복, 새 버전 발행, 레벨 경계, 트랜잭션 롤백과 계정 삭제를 확인한다. V7에 중복 학습 이력을 만든 뒤 V8의 최초 제출 이관을 비교한다. Chrome에서는 채점 결과의 지급과 홈 진행률을 확인한다.

연속 학습은 빈 이력, 연말과 연초, 오늘 제출 전과 하루 공백 이후, 시간대 변경 시 학습일 유지, 새 연속 시작을 확인한다. 날짜별 고유 학습 수는 저장된 제출과 대조하고, 개정판의 중복 제출 및 365일 이전의 최장 기록을 검증한다. 브라우저에서는 좁은 화면의 표 범위, 날짜 선택과 키보드 이동을 확인한다.

Phase 2에는 날짜 경계·서머타임, 보상 경합, 복습 간격, Redis 단절을 추가한다. Phase 3에는 악성 명령, 잘못된 입력, 상태 변화, 세션 격리와 성공 조건을 추가한다. 출시 전 k6와 백업 복구를 실행한다. 실제 실행 범위는 PROGRESS에 기록한다.
## 격리된 브라우저 테스트 재현

기본 포트와 로컬 Chrome을 가정한다. 일반 서비스 DB에 테스트 계정을 만들지 않도록 별도 DB와 서버를 쓴다. 첫 실행에만 루트에서 `docker compose exec -T db createdb -U stackup stackup_e2e`로 생성한다. 테스트 DB에는 반복 실행한 계정과 수정본이 남는다.

첫 터미널에서 JDK 21을 설정하고 다음을 실행한다.

```powershell
cd backend
.\gradlew.bat build
& "$env:JAVA_HOME\bin\java.exe" -jar build/libs/stackup.jar --server.port=8180 --spring.datasource.url=jdbc:postgresql://127.0.0.1:55438/stackup_e2e
```

두 번째 터미널에서 테스트 프록시를 시작한다. 동일 프로젝트의 다른 next dev 프로세스는 먼저 종료한다.

```powershell
cd frontend
$env:API_ORIGIN='http://127.0.0.1:8180'
npm run dev -- -p 3100
```

세 번째 터미널에서 두 테스트 대상을 실행한다.

```powershell
cd frontend
$env:E2E_URL='http://127.0.0.1:3100'
$env:STACKUP_TEST_ADMIN='1'
npx playwright test
```

테스트 기본 주소는 3100이다. 실행 전 이 주소가 반드시 8180의 stackup_e2e로 연결되는지 확인한다. 일반 서비스나 운영 URL을 지정하지 않는다. 프로덕션 빌드로 반복할 때는 같은 API_ORIGIN을 설정한 상태로 npm run build 후 npm start -- -p 3100을 실행한다. 일반 서비스로 돌아갈 때는 API_ORIGIN을 해제한 뒤 다시 빌드한다.

관리자 테스트는 Docker의 테스트 DB에서 방금 생성한 임의 계정에만 역할을 부여한다. 일반 실행에서는 이 테스트를 건너뛴다. 모바일은 Chrome 터치 뷰포트 에뮬레이션이다. 실제 iOS와 Android 기기 검수는 별도다.

실제 SMTP 흐름은 격리 DB를 그대로 사용하고 루트에서 `docker compose --profile account-mail up -d`로 로컬 Mailpit을 연다. 백엔드에서 `STACKUP_MAIL_ENABLED=true`, `STACKUP_ACCOUNT_PROTECTION=true`로 실행한다. 프런트 테스트 터미널에 `STACKUP_TEST_PROTECTION=1`을 설정한 뒤 `npm run e2e -- e2e/account-protection.spec.ts --project=desktop`을 실행한다. 이 테스트는 127.0.0.1:8025 메일함의 테스트 메시지만 읽는다. 기존 학습·CMS E2E는 보호 모드를 끈 일반 로컬 구성에서 실행한다.

관리자 테스트는 DNS 수정본 발행과 카테고리·보기 편집을 수행하고, 페이지 경계를 확인할 테스트 전용 자료와 기록 25건을 만든다. 해당 분류는 종료 시 비활성화한다. 가입·로그인 분당 한도를 유지하므로 짧은 시간에 연속 실행해 429가 발생하면 다음 분에 다시 실행한다. 빈 목록과 503 재시도 화면은 Playwright 응답 대체로 검사하며 나머지 학습·발행 요청은 실제 서버를 사용한다.

## 추가 확인
- 루트에서 PowerShell로 `Get-Content scripts/check-history.sql -Raw | docker compose exec -T db psql -U stackup -d stackup_e2e -v ON_ERROR_STOP=1`을 실행한다. 임시 테이블 10만 행의 조회 계획을 출력하고 롤백한다.
- 백엔드는 `gradlew.bat build --rerun-tasks`로 컴파일 경고와 Testcontainers 테스트를 확인한다. 프런트는 README의 빌드, 타입, 린트, Vitest와 `npm audit`을 실행한다.
- 개발 세션의 JVM 의존성 검사는 Gradle runtimeClasspath에서 해석된 Maven 좌표와 버전을 [OSV querybatch](https://google.github.io/osv.dev/api/post-v1-querybatch/)에 조회했다. 검사 결과는 해당 시점과 데이터베이스 범위에 한정된다.
