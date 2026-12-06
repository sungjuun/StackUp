# 검증 계획
실제 PostgreSQL에 마이그레이션한 뒤 쿠키와 CSRF를 포함한 HTTP 요청으로 가입, 로그인, 권한, 비공개 차단, 정답 누출, 채점, 중복·동시 제출, 이력 격리와 버전 교체를 확인한다. 브라우저에서는 모바일 가입부터 재접속까지 확인한다. 빈 목록, 실패 재시도, 키보드, 야간 모드도 점검한다.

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
npx playwright test --project=desktop
npx playwright test learning.spec.ts --project=mobile
```

관리자 테스트는 Docker의 테스트 DB에서 방금 생성한 임의 계정에만 역할을 부여한다. 일반 실행에서는 이 테스트를 건너뛴다. 모바일은 Chrome 터치 뷰포트 에뮬레이션이다. 실제 iOS와 Android 기기 검수는 별도다.
