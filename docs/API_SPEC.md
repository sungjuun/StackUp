# HTTP 계약

브라우저는 동일 출처 /api를 사용한다. 아래 경로는 이 접두사를 생략한다. 세션 쿠키를 유지하고 화면을 불러올 때 GET /me의 X-CSRF-TOKEN 응답 헤더 또는 GET /csrf의 token을 받아 변경 요청의 X-CSRF-TOKEN 헤더로 보낸다. 로그인과 로그아웃으로 토큰이 바뀐다. 로그인만 application/x-www-form-urlencoded이며 데이터가 있는 다른 요청은 JSON이다.

|메서드와 경로|접근|입력과 결과|
|---|---|---|
|GET /csrf|공개|요청 토큰|
|POST /signup|공개|email, password. 201. 비밀번호 10자 이상, UTF-8 72바이트 이하|
|POST /login|공개|email, password. 성공 204, 실패 401|
|POST /logout|세션|세션 무효화, 204|
|GET /me|공개|비회원은 빈 객체. 회원은 email, role, nickname, goal, zone, today|
|PUT /me|회원|nickname, goal(1~3), zone(IANA). 갱신한 프로필|
|GET /catalog|공개|활성 카테고리의 공개 카드 최대 24개. id는 버전, lessonId는 학습 ID다. category 또는 ids(최대 3개)로 필터링한다. 다음 커서는 after로 보낸다. done은 오늘 제출 여부다.|
|GET /catalog/categories|공개|공개 학습이 있는 활성 카테고리명|
|GET /catalog/ids|회원|학습 ID 순서의 공개 버전 ID 배열. 날짜별 순환 추천에 사용|
|GET /lessons/{id}|회원|개념, 사례, 주의, 출처, 질문, 보기. 오늘 제출 전 result는 null|
|POST /lessons/{id}/attempts|회원|answer 문자열. 첫 제출 결과와 정답, 근거, 보기 해설 반환|
|GET /history?before=123|회원|원래 질문과 채점 결과를 최근 시도부터 반환. limit은 1~20, 기본 20. 다음 커서는 before로 전달|
|GET /admin|관리자|categories, 정답이 포함된 revisions 최대 20개, 다음 요청의 before에 쓸 next 또는 null|
|POST /admin/categories|관리자|name, active와 선택적 id. ID가 있으면 갱신|
|POST /admin/revisions|관리자|categoryId, body와 선택적 lessonId. 항상 새 초안 ID 반환|
|PUT /admin/revisions/{id}|관리자|status 변경. 공개 시 이전 공개본 자동 보관. 이미 공개했던 상위 버전이 있으면 409|

목록과 기록은 다음 행이 있을 때만 X-Next-Cursor 응답 헤더를 보낸다. 변경 요청에 쓰는 토큰은 해당 화면의 세션에 묶는다. 다른 탭에서 로그인 계정이 바뀌어 403이 반환되면 새로고침한다.

body는 title, summary, minutes(1~10), level, concept, example, caution, source, kind, question, options, answer, explanation, reasons를 받는다. SINGLE과 OX의 answer는 보기 문자열이다. OX 순서는 O, X다. OUTPUT과 COMMAND는 두 배열이 비어야 하며 양끝 공백을 제거한 뒤 대소문자와 내부 공백을 정확하게 비교한다.

400 입력 오류, 401 인증 필요, 403 권한 또는 CSRF 오류, 404 비공개·없는 자료, 409 중복·잘못된 전환, 413 크기 초과, 429 빈도 초과. 오류 본문이 비어 있을 수 있다. X-Request-Id로 서버 기록을 추적한다. Spring Security가 처리하는 로그인·로그아웃은 자동 생성 명세에 빠질 수 있다.
