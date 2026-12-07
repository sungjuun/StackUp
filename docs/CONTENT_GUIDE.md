# 발행 절차
한 학습은 한 판단을 연습한다. 개념, 실제 사례, 흔한 오류, 단일 질문, 정답 근거와 공식 HTTPS 출처를 작성한다. 선택형은 각 보기의 이유를 추가한다. 명령 입력은 인정하는 표기를 명시하고 실행하지 않는다. 타사 문제 복제 금지.

초안 → 검토 중 → 공개 → 보관 순서로 관리한다. 검토자는 원문, 버전, 정답과 오답 근거, 모바일 줄바꿈을 확인한다. 공개 후 수정은 새 버전으로 발행한다. 기존 Flyway 파일은 변경하지 않는다. 초기 자료의 출처 대조와 독립 편집 검수는 구분한다.

검토가 끝나면 콘텐츠 관리에서 **검토 완료 기록**을 남긴다. 단일 관리자가 검토와 공개를 함께 진행할 때는 **공개하기**에서 두 활동을 기록한다. **신고 검토**에서 어떤 버전에 대한 신고인지 확인하고, 수정을 반영하거나 근거를 확인한 뒤 처리 완료로 표시한다.

## JSON 일괄 등록

콘텐츠 관리의 **JSON 일괄 등록**에서 카테고리를 골라 양식을 넣을 수 있다. `items` 배열에 문서당 1~20개 항목을 넣고, 전체 요청은 64 KiB 이하로 나눈다. 각 항목에는 카테고리 ID와 본문을 넣고 태그 ID는 최대 5개까지 선택해 추가한다. 미리보기에서 형식·본문·중복을 확인한 뒤 모두 등록 가능할 때 초안으로 저장한다. [본문과 응답 형식](API_SPEC.md)
## 최초 자료의 근거

2026-12-06에 다음 자료에서 각 정답의 핵심 근거를 대조했다. 독립 검수자의 승인과 전체 브라우저별 문서 접근성은 확인하지 않았다.

|주제|참고 자료|
|---|---|
|파일시스템 용량 표시|[GNU Coreutils df](https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html)|
|게이트웨이 응답|[MDN 502](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/502)|
|짧은 상태 출력|[Git status](https://git-scm.com/docs/git-status)|
|변경 취소|[PostgreSQL Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)|
|멱등성|[MDN PUT](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT)|
|종료 컨테이너|[Docker container ls](https://docs.docker.com/reference/cli/docker/container/ls/)|
|기본값|[MDN null 병합](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing)|
|IPv6 주소|[RFC 3596 §2](https://www.rfc-editor.org/rfc/rfc3596.html#section-2)|

## 2026-12-07 초기 자료 재검수

V2·V3의 8세트를 공식 문서와 다시 대조했다. 코드에 저장된 문항·정답·오답 해설의 기술적 오류는 발견하지 않았다. 별도 편집자의 출시 승인은 남아 있다.

|문항|확인 내용과 출처|
|---|---|
|GNU df|짧은 옵션 `-h`는 1024 단위, `-H`는 1000 단위다. 경로를 넘기면 해당 파일시스템을 조회한다. [GNU Coreutils](https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html)|
|502|502는 게이트웨이의 유효하지 않은 상위 응답, 504는 시간 초과, 404는 리소스 확인 실패에 대응한다. [RFC 9110 응답 상태](https://www.rfc-editor.org/rfc/rfc9110.html#name-status-codes)|
|Git MM|첫 M은 인덱스, 둘째 M은 작업 트리 상태다. 미추적 파일은 `??`다. [git-status](https://git-scm.com/docs/git-status#_short_format)|
|ROLLBACK|COMMIT은 확정하고 SAVEPOINT는 트랜잭션 안의 지점을 표시한다. 트랜잭션 전체 취소 정답은 ROLLBACK이다. [PostgreSQL 17](https://www.postgresql.org/docs/17/tutorial-transactions.html)|
|PUT|멱등성의 판단 기준은 서버에 의도한 효과다. 생성과 교체의 응답 상태는 달라질 수 있다. [RFC 9110 멱등성](https://www.rfc-editor.org/rfc/rfc9110.html#name-idempotent-methods), [PUT](https://www.rfc-editor.org/rfc/rfc9110.html#name-put)|
|Docker ps|기본 목록은 실행 중인 컨테이너를 보여 주며 `-a`가 종료 항목까지 포함한다. [Docker CLI](https://docs.docker.com/reference/cli/docker/container/ls/)|
|JavaScript ??|왼쪽 값이 null 또는 undefined일 때 오른쪽을 평가하므로 0은 유지된다. [ECMAScript 명세](https://tc39.es/ecma262/multipage/ecmascript-language-expressions.html#sec-binary-logical-operators)|
|AAAA|AAAA는 IPv6 주소를, A는 IPv4 주소를, CNAME은 별칭의 대상 이름을 저장한다. [RFC 3596](https://www.rfc-editor.org/rfc/rfc3596.html#section-2), [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-3.3.1)|
