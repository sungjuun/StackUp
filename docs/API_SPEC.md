# HTTP 계약

브라우저는 동일 출처 /api를 사용한다. 아래 경로는 이 접두사를 생략한다. 세션 쿠키를 유지하고 화면을 불러올 때 GET /me의 X-CSRF-TOKEN 응답 헤더 또는 GET /csrf의 token을 받아 변경 요청의 X-CSRF-TOKEN 헤더로 보낸다. 로그인과 로그아웃으로 토큰이 바뀐다. 로그인만 application/x-www-form-urlencoded이며 데이터가 있는 다른 요청은 JSON이다.

|메서드와 경로|접근|입력과 결과|
|---|---|---|
|GET /csrf|공개|요청 토큰|
|POST /signup|공개|email, password. 201. 비밀번호 10자 이상, UTF-8 72바이트 이하|
|POST /login|공개|email, password. 성공 204, 실패 401|
|POST /logout|세션|세션 무효화, 204|
|GET /me|공개|비회원은 mailEnabled를 받는다. 회원은 email, role, nickname, goal, zone, today와 emailVerified, mailEnabled, protectionRequired, adminVerified를 받는다. today는 설정 시간대의 달력 날짜다. 배정과 제출에는 학습 API의 day를 사용한다.|
|PUT /me|회원|nickname, goal(1~3), zone(IANA). 갱신한 프로필|
|GET /catalog|공개|활성 카테고리의 공개 카드 최대 24개. id는 버전, lessonId는 학습 ID다. category, ids(최대 3개), tag(태그 ID)로 필터링한다. 다음 커서는 after로 보낸다. done은 오늘 제출 여부다.|
|GET /catalog/categories|공개|공개 학습이 있는 활성 카테고리명|
|GET /catalog/tags|공개|활성 카테고리의 공개 자료에 연결된 태그의 id와 name|
|GET /daily|회원|day, refreshAfterMs, assigned, completed와 공개 상태인 배정 카드의 순서 목록 items. 첫 조회 때 배정을 저장한다. assigned는 완료와 현재 풀 수 있는 미완료 항목의 합이다. 비공개로 바뀐 완료 버전은 집계에만 남는다.|
|GET /lessons/{id}|회원|day, 개념, 사례, 주의, 출처, 질문, 보기. 해당 학습일의 제출 전 result는 null|
|POST /lessons/{id}/attempts|회원|answer 문자열과 선택적인 화면의 day. day가 서버의 현재 학습일과 다르면 409. 첫 제출 결과와 정답·해설·earnedXp 반환|
|POST /lessons/{id}/reports|회원|공개 버전 오류 내용 reason 1~500자. 최초 접수 201, 같은 계정·버전 재신고 409|
|GET /history?before=123|회원|원래 질문과 채점 결과를 최근 시도부터 반환. limit은 1~20, 기본 20. 다음 커서는 before로 전달|
|GET /progress|회원|로그인한 본인의 totalXp, level, xpInLevel, xpPerLevel 반환|
|GET /activity|회원|로그인한 본인의 day, currentStreak, longestStreak와 최근 365일의 days를 반환한다. 날짜별 객체는 date와 lessons를 가지며 미학습일은 0이다.|
|GET /admin|관리자|categories, tags, 정답·tagIds·reviewerId·reviewedAt을 포함하는 revisions 최대 20개, 다음 요청의 before에 쓸 next 또는 null|
|POST /admin/categories|관리자|name, active와 선택적 id. ID가 있으면 갱신|
|POST /admin/tags|관리자|name 최대 40자. 대소문자 무시 중복 금지. 선택적인 id를 보내면 이름 갱신|
|POST /admin/revisions|관리자|categoryId, body, 선택적 lessonId 및 tagIds(최대 5개). 수정본 태그를 생략하면 직전 버전 태그를 복사한다. 빈 배열은 태그 연결이 없는 초안을 만든다. 초안 ID 반환|
|PUT /admin/revisions/{id}|관리자|status 변경. 공개 시 이전 공개본 자동 보관. 이미 공개했던 상위 버전이 있으면 409|
|POST /admin/revisions/{id}/review|관리자|검토 중 버전에 최초 검토자와 시각을 기록한다. 공개할 때 기록이 없으면 발행자를 검토자로 기록한다.|
|GET /admin/reports|관리자|신고 최대 20개. resolved=true는 완료, 기본은 미처리. before로 이어서 조회한다.|
|PUT /admin/reports/{id}/resolve|관리자|처리 완료 204. 동일 요청을 반복해도 처리 기록은 한 번만 남는다.|
|GET /admin/audit|관리자|행위자 ID, 유형, 대상 ID, 처리 시각. 최대 20개. before로 이어서 조회한다.|
|POST /admin/import/preview|관리자|items 배열을 검증한다. ready, rows(행 번호·제목·오류), 빈 revisionIds 반환|
|POST /admin/import/commit|관리자|같은 items를 재검증한다. 모두 유효하면 초안 ID와 201. 오류가 있으면 저장 없이 행별 오류와 409를 반환한다.|
|POST /account/verify/request|회원|소유 확인 코드 발급 요청 202|
|POST /account/verify/confirm|회원|code 확인 후 소유 확인 완료 204|
|POST /account/reset/request|공개|email. 계정 존재 여부와 관계없이 잘 형성된 요청에는 202|
|POST /account/reset/confirm|공개|code, password. 비밀번호 갱신 및 이전 세션 전체 폐기 204|
|POST /account/admin/request|이메일 확인된 관리자|현재 세션에 쓸 인증 코드 요청 202|
|POST /account/admin/confirm|이메일 확인된 관리자|code를 현재 세션에 적용. 추가 인증 유효 기간 15분, 204|
|GET /account/sessions|회원|id, lastSeen, current. 표시용 id로 실제 세션 쿠키를 대체할 수 없다.|
|POST /account/sessions/{id}/revoke|회원|자기 세션 하나를 끝낸다. 204|
|POST /account/delete|회원|현재 password 확인 후 계정과 개인 학습 데이터 삭제, 204|

목록과 기록은 다음 행이 있을 때만 X-Next-Cursor 응답 헤더를 보낸다. 변경 요청에 쓰는 토큰은 해당 화면의 세션에 묶는다. 다른 탭에서 로그인 계정이 바뀌어 403이 반환되면 새로고침한다.

공개 카드, 일별 배정 카드, 학습 상세는 태그 이름 배열 tags를 반환한다. 일괄 등록은 새 학습 초안 1~20개를 UTF-8 64 KiB 이하의 요청으로 받는다. 각 행은 categoryId, 선택적인 tagIds, body를 받는다. 제목 양끝 공백과 대소문자를 무시해 같은 카테고리의 기존 버전 및 묶음 안의 제목과 비교한다. 기존 학습의 수정은 수정본 API를 이용한다.

body는 title, summary, minutes(1~10), level, concept, example, caution, source, kind, question, options, answer, explanation, reasons를 받는다. SINGLE과 OX의 answer는 보기 문자열이다. OX 순서는 O, X다. OUTPUT과 COMMAND는 두 배열이 비어야 하며 양끝 공백을 제거한 뒤 대소문자와 내부 공백을 정확하게 비교한다.

400 입력 오류, 401 인증 필요, 403 권한 또는 CSRF 오류, 404 비공개·없는 자료, 409 중복·잘못된 전환, 413 크기 초과, 429 빈도 초과. 오류 본문이 비어 있을 수 있다. X-Request-Id로 서버 기록을 추적한다. Spring Security가 처리하는 로그인·로그아웃은 자동 생성 명세에 빠질 수 있다.

보호 모드에서는 학습·이력·신고 인증 경로가 이메일 확인을 요구하며 관리자 경로는 현재 세션의 추가 인증도 확인한다. 이메일 코드 계열은 메일 사용이 꺼져 있거나 큐가 찼을 때 503을 반환한다. 사용됨·만료·불일치 코드는 동일한 400이다. 모든 POST에는 세션 또는 방문자 CSRF 토큰이 필요하다.

`earnedXp`는 해당 제출에 연결된 원장의 지급액이다. 학습 상세의 기존 result와 학습 이력에도 포함된다. 같은 제출을 다시 요청하면 원래 지급액을 반환하며, 이전에 보상된 학습의 다른 제출에는 0을 반환한다.

`/activity`의 day는 일별 배정과 같은 서버 학습일이다. 잔디의 lessons는 같은 학습일에 제출한 서로 다른 학습 수다. 현재 연속은 오늘 또는 어제까지 이어진 일수다. 최장 연속은 현재 학습일까지의 전체 저장 이력에서 계산한다.
