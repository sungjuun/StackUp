# StackUp

하루 5~10분 동안 한 가지 개발 질문을 읽고 브라우저에서 조건을 바꿔 보는 한국어 학습 사이트입니다. 홈에서 Nginx 요청을 재생하거나 [아티클 원본](articles)을 읽을 수 있습니다. Books는 같은 글을 학습 순서로 연결합니다.

[콘텐츠 진행표](docs/PROGRESS.md)에는 공개 주제 58개의 대응 글과 분야별 검증 결과가 있습니다. 웹 요청과 서버 운영, 데이터베이스 성능, Spring, Java, 운영체제·컴퓨터과학, 설계 과정을 [Books](http://localhost:3000/books)에서 읽을 수 있습니다.

## 로컬 실행

Node.js 22.13 이상과 npm이 필요합니다. 저장소 루트에서 실행하세요. Windows에서 PowerShell이 npm 스크립트 실행을 막으면 `npm.cmd`, `npx.cmd`를 사용하세요.

~~~sh
npm ci
npm run dev
~~~

[홈](http://localhost:3000) · [아티클](http://localhost:3000/articles) · [Books](http://localhost:3000/books) · [패치노트](http://localhost:3000/patch-notes) · [사이트맵](http://localhost:3000/sitemap.xml)

프로덕션 모드는 개발 서버를 종료하고 `npm run build`, `npm start` 순으로 실행합니다. 설정 없이 로컬 실행이 가능합니다. 기본 서버는 루프백 주소에 바인딩합니다.

### 구성

- Next.js App Router, React, TypeScript, Tailwind CSS를 사용합니다. 한글 폰트는 npm 패키지에서 로컬로 제공합니다. 그림은 `components/art.tsx`의 SVG입니다.
- 현재 작업 폴더에 실행 가능한 이전 앱과 DB 설정이 없어 Next.js가 페이지와 피드백 API를 함께 제공합니다. 과거 Git 이력의 계정, 퀴즈, PostgreSQL 데이터에 접근하거나 이를 이관하지 않습니다.
- Nginx와 DNS 실습은 가상의 요청 경로입니다. 복합 인덱스 실습은 MySQL 8.4 InnoDB의 키 정렬과 단일 탐색 구간을 모델링합니다. 실제 네트워크 요청, 서버 설정 변경, SQL 실행이나 성능 측정을 하지 않습니다. 가정과 공식 참고 자료는 각 글에 있습니다.
- 체크리스트는 현재 화면에서만 표시합니다. 테마 선택은 브라우저에 보관합니다.

## 피드백 저장과 조회

`POST /api/feedback`은 공개 글의 slug와 공백을 제외하고 내용이 있는 메시지(입력 최대 1,000자)를 받습니다. JSON 요청 본문은 8 KiB까지 허용합니다. 서버에서 접수 시각(UTC)을 붙입니다. 작성자 계정, IP, 사용자 에이전트는 피드백 테이블에 저장하지 않습니다. 별도 프록시가 있다면 접근 로그 정책을 확인하세요.

기본 파일은 `.data/feedback.sqlite`입니다. 첫 저장 또는 조회 때 디렉터리와 테이블을 만듭니다. Node 내장 `node:sqlite`를 사용하므로 별도 DB 설치가 필요 없습니다. Node 버전에 따라 실험적 API 경고가 표시됩니다.

서버와 같은 파일에 접근할 수 있는 운영자가 루트에서 아래 명령을 실행하면 최신순 JSON으로 읽을 수 있습니다. 공개 조회 API는 없습니다.

~~~sh
npm run feedback -- nginx-502
npm run feedback -- dns-cache
npm run feedback -- composite-index
~~~

경로를 바꾸려면 루트의 `.env.local`에 다음처럼 설정하고 서버를 다시 시작하세요. 상대 경로는 프로젝트 루트 기준입니다. CLI도 같은 파일을 읽습니다. OS 환경 변수로 지정할 때는 서버와 조회 셸 모두에 적용하세요.

~~~dotenv
FEEDBACK_DB=.data/feedback.sqlite
SITE_URL=http://localhost:3000
~~~

DB는 공개 정적 경로 밖에 두고 파일 및 백업 접근 권한을 운영자로 제한하세요. 경로 변경만으로 기존 기록이 복사되지는 않습니다. 서버를 멈춘 뒤 파일을 안전하게 옮기거나 SQLite 백업 도구를 사용하세요.

### 다른 실행 환경에서 달라지는 점

- 대표 주소와 공유 메타데이터, 사이트맵은 빌드 시 `SITE_URL`을 사용합니다. 호스트나 포트가 다르면 실제 원점을 설정하고 다시 빌드하세요.
- 쓰기 가능한 영속 디스크가 있는 단일 Node 서버라면 해당 볼륨의 절대 경로를 `FEEDBACK_DB`에 지정합니다. 정적 파일만 호스팅하면 제출 API가 동작하지 않습니다.
- 임시 디스크나 여러 인스턴스를 쓰는 환경에서는 공유 DB가 필요합니다. 예를 들어 PostgreSQL에 자동 증가 ID, slug, message, UTC 접수 시각 열과 (slug, id) 인덱스를 만들고 서버 전용 연결 정보를 설정합니다. `lib/db.mjs`의 저장·조회와 타입 선언, API 및 CLI를 해당 드라이버의 매개변수 바인딩과 비동기 호출에 맞게 교체해야 합니다. 현재 구현은 SQLite 전용입니다. 공개 운영 전 요청 빈도 제한, 백업 및 보존 기간도 정하세요.

## 글과 가이드 편집

1. `articles/nginx-502.md`를 복사해 `articles/<slug>.md`로 저장합니다. 준비 중에는 YAML 머리말에 `published: false`를 둡니다. 저장소 자체는 비밀 저장소가 아니므로 민감한 원고는 넣지 마세요.
2. 공개할 때 파일명과 같은 영문 소문자·숫자·하이픈 slug, title, category, summary, 정수 minutes, 따옴표로 감싼 date(YYYY-MM-DD), published, tags, cover, checks, sources를 채웁니다. 숫자만 있는 태그도 따옴표로 감쌉니다. 표지는 nginx, dns, index, topic 중에서 고릅니다. sources는 [표시명, 공식 문서 URL] 쌍의 목록입니다.
3. 제목을 핵심 질문으로 쓰고 Markdown 본문에 인용문 형태의 짧은 답변, 개념과 예시, 꼬리질문과 해설을 작성합니다. 독립된 줄에 `::lab(이름)`을 넣으면 그 위치에 실습이 표시됩니다. 현재 이름은 `nginx`, `dns`, `index`, `dns-records`, `tcp`, `tls`, `http`, `http-status`입니다. 체크리스트와 참고 자료는 자동으로 붙습니다.
4. 공개 글의 `section`을 [Books slug, 챕터 이름, 챕터 내 순서]로 설정합니다. `lib/catalog.ts`의 guideChapters는 추가 챕터의 순서를 정하고 guides는 기존 챕터와 준비 중 섹션을 유지합니다. 진행률과 이전·다음 링크는 공개된 원본을 기준으로 계산합니다.
5. `published: true`가 공개 기준입니다. 날짜만으로 예약 발행하지 않습니다. 파일 편집 후 개발 서버를 재시작하고 프로덕션에서는 다시 빌드하세요. 목록, 상세, 메타데이터, 사이트맵과 API는 같은 공개 목록을 사용합니다.

## 새 시뮬레이션

상태를 여러 조건에서 비교하는 실습은 Markdown 머리말의 `exercise`와 본문의 `::lab(case)`를 사용합니다. 예시는 `articles/http-methods.md`에서 볼 수 있습니다. 조건마다 단계의 동작, 이유, 상태 값을 작성합니다. 모든 단계에서 상태 값 개수를 labels와 맞추세요. 공통 재생기와 변경 상태 표시를 이 형식에서 재사용합니다.

1. 모델 파일에 조건별 상태 계산과 단계별 설명을 작성합니다. 기존 상태 모델은 `lib/models.ts`, 네트워크 메시지 교환은 `lib/network-models.ts`에서 예시를 찾을 수 있습니다. 가정과 생략한 동작을 본문에 명시합니다.
2. `components/lab.tsx`에 주제별 화면을 추가합니다. Player에 제목, 조건 입력, 단계별 [제목, 이유], 조건 조합을 식별하는 scenario, 단계 번호를 받는 렌더 함수를 넘깁니다. 조건 변경 시 Playback만 다시 생성해 선택 입력의 초점을 유지하고 타이머를 정리합니다. 초기화 버튼은 현재 조건의 첫 단계로 돌아갑니다. 페이지를 나갔다가 다시 열면 기본 조건에서 시작합니다.
3. 전용 UI는 `components/lab.tsx`의 registry에 추가합니다. 메시지와 방향을 단계별로 보여주는 실습은 같은 파일의 networkLabs에 추가해 교환 화면을 재사용합니다. `lib/catalog.ts`의 labs에도 이름을 등록하고 본문에 삽입합니다. 조건별 모델 테스트와 브라우저 조작 테스트를 추가합니다.

## 검증

~~~sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium --only-shell
npm run e2e
~~~

브라우저 테스트는 빌드된 앱을 3187번 포트에 별도로 띄우고 `.cache/e2e.sqlite`에만 씁니다. 데스크톱과 모바일 Chromium 에뮬레이션에서 검색, 각 실습의 재생과 화면 복원, 가이드 탐색, 빈 피드백, 저장 실패와 재시도, 별도 프로세스 조회, 비공개 차단, 메타데이터, 패치노트 및 390px·320px 가로 넘침을 확인합니다. 초기 글과 목차를 변경하면 관련 테스트의 기대값도 검토하세요.
