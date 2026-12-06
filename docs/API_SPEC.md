# HTTP 계약

브라우저는 동일 출처 /api를 사용한다. 아래 경로는 이 접두사를 생략한다. 세션 쿠키를 유지하고 변경 요청 직전에 GET /csrf의 token을 X-CSRF-TOKEN 헤더로 보낸다. 로그인과 로그아웃으로 토큰이 바뀐다. 로그인만 application/x-www-form-urlencoded이며 데이터가 있는 다른 요청은 JSON이다.

|메서드와 경로|접근|입력과 결과|
|---|---|---|
|GET /csrf|공개|요청 토큰|
|POST /signup|공개|email, password. 201. 비밀번호 10자 이상, UTF-8 72바이트 이하|
|POST /login|공개|email, password. 성공 204, 실패 401|
|POST /logout|세션|세션 무효화, 204|
|GET /me|공개|비회원은 빈 객체. 회원은 email, role, nickname, goal, zone, today|
|PUT /me|회원|nickname, goal(1~3), zone(IANA). 갱신한 프로필|
|GET /catalog|공개|활성 카테고리의 공개 버전 카드. id는 버전 ID, done은 오늘 본인 제출 여부|
|GET /lessons/{id}|회원|개념, 사례, 주의, 출처, 질문, 보기. 오늘 제출 전 result는 null|
|POST /lessons/{id}/attempts|회원|answer 문자열. 첫 제출 결과와 정답, 근거, 보기 해설 반환|
|GET /history?before=123|회원|본인 결과 최신 ID부터 20개. 다음 페이지는 마지막 시도 ID를 before에 전달|
|GET /admin|관리자|categories와 정답을 포함한 revisions|
|POST /admin/categories|관리자|name, active와 선택적 id. ID가 있으면 갱신|
|POST /admin/revisions|관리자|categoryId, body와 선택적 lessonId. 항상 새 초안 ID 반환|
|PUT /admin/revisions/{id}|관리자|status 변경. 공개 시 이전 공개본 자동 보관|

body는 title, summary, minutes(1~10), level, concept, example, caution, source, kind, question, options, answer, explanation, reasons를 받는다. SINGLE과 OX의 answer는 보기 문자열이다. OX 순서는 O, X다. OUTPUT과 COMMAND는 두 배열이 비어야 하며 양끝 공백을 제거한 뒤 대소문자와 내부 공백을 정확하게 비교한다.

400 입력 오류, 401 인증 필요, 403 권한 또는 CSRF 오류, 404 비공개·없는 자료, 409 중복·잘못된 전환, 413 크기 초과, 429 빈도 초과. 오류 본문이 비어 있을 수 있다. X-Request-Id로 서버 기록을 추적한다. Spring Security가 처리하는 로그인·로그아웃은 자동 생성 명세에 빠질 수 있다.
