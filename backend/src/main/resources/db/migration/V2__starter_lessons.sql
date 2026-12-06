with c as (insert into categories(name) values ('Linux') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "디스크 여유 공간 확인하기",
  "summary": "서버에 파일을 쓸 수 없을 때 어느 파일시스템이 가득 찼는지 확인합니다.",
  "minutes": 3,
  "level": "입문",
  "concept": "df는 마운트된 파일시스템의 사용량을 보여 줍니다. 경로를 넘기면 그 경로가 속한 파일시스템만 조회합니다. -h는 1024 단위로 크기를 읽기 쉽게 표시합니다.",
  "example": "로그 저장이 실패했다면 df -h /var/log 로 해당 경로의 여유 공간부터 확인합니다. 루트와 로그가 서로 다른 볼륨일 수도 있습니다.",
  "caution": "df만으로 가장 큰 디렉터리를 알 수는 없습니다. 디렉터리별 사용량은 du로 좁혀 보세요.",
  "source": "https://www.gnu.org/software/coreutils/manual/html_node/df-invocation.html",
  "kind": "COMMAND",
  "question": "현재 마운트된 일반 파일시스템의 용량을 읽기 쉽게 표시하세요. GNU df와 한 글자 옵션 하나만 사용하세요.",
  "answer": "df -h",
  "explanation": "df에 -h를 붙이면 사용량과 남은 공간이 K, M, G 등의 단위로 표시됩니다. 대문자 -H는 1000 단위를 사용합니다.",
  "options": [],
  "reasons": []
}$body$::jsonb from l;

with c as (insert into categories(name) values ('Web Server') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "502 응답의 원인 좁히기",
  "summary": "게이트웨이 오류를 만났을 때 어느 구간의 로그부터 살펴볼지 판단합니다.",
  "minutes": 5,
  "level": "초급",
  "concept": "게이트웨이나 프록시가 요청을 처리하는 도중 상위 서버에서 유효한 응답을 얻지 못하면 502를 보낼 수 있습니다. 클라이언트가 받은 코드만으로 근본 원인을 확정할 수는 없습니다.",
  "example": "배포 직후 프록시가 502를 반환합니다. 같은 시간대의 프록시 오류 로그와 애플리케이션의 시작 로그를 대조하고 연결 대상 주소와 포트를 확인합니다.",
  "caution": "응답을 제때 받지 못하는 게이트웨이 시간 초과에는 504라는 별도 상태 코드가 있습니다.",
  "source": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/502",
  "kind": "SINGLE",
  "question": "프록시가 상위 서버에서 유효하지 않은 응답을 받았습니다. 가장 직접적으로 대응하는 상태 코드는 무엇일까요?",
  "answer": "502",
  "explanation": "502 Bad Gateway는 게이트웨이가 받은 상위 응답에 문제가 있음을 나타냅니다.",
  "options": [
    "404",
    "502",
    "504"
  ],
  "reasons": [
    "404는 요청한 리소스를 찾지 못한 경우입니다.",
    "502는 상위 서버 응답이 유효하지 않은 경우입니다.",
    "504는 상위 응답을 제때 받지 못한 경우입니다."
  ]
}$body$::jsonb from l;

with c as (insert into categories(name) values ('Git') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "커밋 전에 변경 상태 읽기",
  "summary": "짧은 상태 출력에서 스테이징 영역과 작업 트리의 차이를 구분합니다.",
  "minutes": 4,
  "level": "입문",
  "concept": "git status --short는 파일 경로 앞 두 칸에 상태를 표시합니다. 충돌이 없는 추적 파일에서는 첫 칸이 인덱스, 둘째 칸이 작업 트리의 변경입니다.",
  "example": "파일을 수정해 git add 한 뒤 같은 파일을 다시 수정하면 MM app.js처럼 두 위치 모두 M이 표시될 수 있습니다.",
  "caution": "충돌 중인 파일과 새 미추적 파일에는 별도 규칙이 적용됩니다. ??는 미추적 파일입니다.",
  "source": "https://git-scm.com/docs/git-status",
  "kind": "OX",
  "question": "충돌이 없는 상태에서 MM app.js가 보이면 마지막 수정까지 전부 스테이징되어 있다.",
  "answer": "X",
  "explanation": "둘째 M은 인덱스와 작업 트리가 다르다는 뜻입니다. git diff로 남은 변경을 확인할 수 있습니다.",
  "options": [
    "O",
    "X"
  ],
  "reasons": [
    "첫 M만 보면 추가 수정을 놓칩니다.",
    "두 번째 M이 아직 스테이징하지 않은 변경을 나타냅니다."
  ]
}$body$::jsonb from l;

with c as (insert into categories(name) values ('Database') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "트랜잭션으로 변경 묶기",
  "summary": "여러 쿼리의 변경을 한 단위로 확정하거나 취소하는 방법을 익힙니다.",
  "minutes": 5,
  "level": "초급",
  "concept": "PostgreSQL에서 BEGIN과 COMMIT 사이의 변경은 하나의 트랜잭션으로 확정됩니다. 확정하기 전 ROLLBACK을 실행하면 해당 트랜잭션의 변경을 취소할 수 있습니다.",
  "example": "계좌 이체 중 출금 처리 후 입금 대상이 없다는 사실을 발견했다면 전체 변경을 취소해 출금만 남는 상황을 막습니다.",
  "caution": "이미 커밋한 변경은 이후 별도 트랜잭션의 ROLLBACK으로 되돌릴 수 없습니다.",
  "source": "https://www.postgresql.org/docs/current/tutorial-transactions.html",
  "kind": "SINGLE",
  "question": "아직 커밋하지 않은 현재 트랜잭션 전체를 취소하는 SQL은 무엇일까요?",
  "answer": "ROLLBACK",
  "explanation": "ROLLBACK은 현재 트랜잭션을 종료하면서 확정 전 변경을 취소합니다.",
  "options": [
    "COMMIT",
    "SAVEPOINT a",
    "ROLLBACK"
  ],
  "reasons": [
    "변경을 확정합니다.",
    "부분 취소에 쓸 지점을 지정합니다.",
    "전체 변경을 취소하고 종료합니다."
  ]
}$body$::jsonb from l;

with c as (insert into categories(name) values ('Backend') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "PUT 요청과 멱등성",
  "summary": "네트워크 오류로 같은 요청을 다시 보낼 때 기대하는 효과를 살펴봅니다.",
  "minutes": 4,
  "level": "초급",
  "concept": "HTTP에서 멱등성은 동일한 요청을 여러 번 보냈을 때 서버에 의도한 효과가 한 번 보낸 경우와 같다는 성질입니다. PUT은 대상 리소스의 상태를 요청 내용으로 생성하거나 교체합니다.",
  "example": "프로필 설정 전체를 같은 표현으로 다시 PUT하면 의도한 최종 설정은 같습니다. 처음 생성할 때와 이후 교체할 때의 응답 코드는 달라질 수 있습니다.",
  "caution": "요청 로그가 여러 줄 남거나 응답 코드가 달라도 멱등성이 성립할 수 있습니다.",
  "source": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PUT",
  "kind": "OX",
  "question": "멱등적인 PUT 요청은 매번 동일한 HTTP 상태 코드를 반환해야 한다.",
  "answer": "X",
  "explanation": "판단 기준은 서버에 의도한 효과입니다. 생성 시 201, 교체 시 204를 반환하는 구현도 가능합니다.",
  "options": [
    "O",
    "X"
  ],
  "reasons": [
    "응답 동일성은 필수 조건이 아닙니다.",
    "반복 요청의 의도된 효과를 비교합니다."
  ]
}$body$::jsonb from l;

with c as (insert into categories(name) values ('Docker') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "종료된 컨테이너 찾기",
  "summary": "목록에서 사라진 컨테이너가 종료된 상태인지 확인합니다.",
  "minutes": 3,
  "level": "입문",
  "concept": "docker ps는 기본적으로 실행 중인 컨테이너를 표시합니다. -a를 지정하면 남아 있는 종료 컨테이너까지 포함합니다.",
  "example": "작업 실행 직후 목록이 비었다면 전체 목록의 STATUS와 종료 코드를 확인한 뒤 해당 컨테이너 로그를 살펴봅니다.",
  "caution": "이미 제거된 컨테이너는 전체 목록에도 나타나지 않습니다. 이미지 목록과도 구분하세요.",
  "source": "https://docs.docker.com/reference/cli/docker/container/ls/",
  "kind": "COMMAND",
  "question": "종료된 항목까지 포함해 조회하세요. docker ps 뒤에 짧은 옵션 하나를 사용하세요.",
  "answer": "docker ps -a",
  "explanation": "-a는 --all의 축약형입니다. 기본 목록에서 빠진 종료 컨테이너도 확인할 수 있습니다.",
  "options": [],
  "reasons": []
}$body$::jsonb from l;

with c as (insert into categories(name) values ('JavaScript') returning id),
l as (insert into lessons(category_id) select id from c returning id)
insert into revisions(lesson_id,version,status,body) select id,1,'PUBLISHED',$body${
  "title": "기본값을 정하는 ?? 연산자",
  "summary": "0과 빈 문자열이 유효한 설정값일 때 기본값을 안전하게 적용합니다.",
  "minutes": 3,
  "level": "입문",
  "concept": "왼쪽 값이 null 또는 undefined일 때만 ??의 오른쪽 식을 평가합니다. 0, false, 빈 문자열은 그대로 유지합니다.",
  "example": "알림 지연 시간 0이 즉시 전송을 뜻한다면 delay ?? 5로 기본 시간을 지정할 수 있습니다.",
  "caution": "||는 모든 거짓 같은 값에 기본값을 적용하므로 0도 바뀝니다.",
  "source": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing",
  "kind": "OUTPUT",
  "question": "다음 코드가 출력하는 숫자 하나를 입력하세요.\n\nconst retries = 0;\nconsole.log(retries ?? 3);",
  "answer": "0",
  "explanation": "0은 null도 undefined도 아니므로 그대로 반환됩니다. ||를 사용했다면 3이 출력됩니다.",
  "options": [],
  "reasons": []
}$body$::jsonb from l;
