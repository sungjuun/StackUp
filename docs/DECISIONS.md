# 2026-12-06 결정
- 빈 폴더에서 로컬 main을 시작했다. 1인 운영 비용과 트랜잭션 경계를 고려해 단일 백엔드와 PostgreSQL을 선택했다.
- [Spring Boot 4.1.3 요구사항](https://docs.spring.io/spring-boot/4.1/system-requirements.html)에 맞춰 Java 21과 Gradle 9를 쓴다. [Next 설치 안내](https://nextjs.org/docs/app/getting-started/installation)와 [Tailwind](https://tailwindcss.com/docs/installation/framework-guides/nextjs)를 기준으로 Node 24를 사용한다.
- 서버 세션은 즉시 무효화할 수 있고 브라우저 토큰 보관이 필요 없다. 재시작 시 재로그인하는 단일 인스턴스 구성이다.
- 하루 한 버전의 첫 답을 보존한다. 추천은 날짜 기준으로 순환하며 발행 목록이 바뀌면 즉시 재계산한다. 날짜 변경과 콘텐츠 교체로 추천 구성이 달라질 수 있다.
- 실습, 그래프, 전역 상태 등 사용처 없는 패키지는 도입을 미룬다.
- 초기 8세트는 배포마다 같은 상태로 시작하도록 Flyway에서 공급한다. CMS 등록본은 DB에만 남으므로 백업에 포함한다. JSON과 SQL 달러 인용을 변수로 해석하는 문제를 막기 위해 Flyway 치환을 비활성화했다.
- 개발 환경은 PostgreSQL 17.6 Alpine, Gradle Wrapper 9.9.3과 체크섬, springdoc 3.1.1, Next 16.5.0으로 재현했다. 공개 전 보안 패치 수준을 갱신하고 재검증한다.
- 화면은 [shadcn/ui Progress](https://ui.shadcn.com/docs/components/progress)를 개별 Radix 패키지와 프로젝트 색상으로 조정했다. 서버 데이터는 TanStack Query, 폼은 React Hook Form과 Zod를 사용한다. 전역 클라이언트 상태가 필요해질 때 Zustand를 검토한다.

## 2026-12-07 검증 후 변경
- 이메일 재사용과 권한 회수에 대응해 세션 식별자를 계정 PK로 바꿨다. 관리자 작업은 DB 권한을 다시 확인한다. 프로필 저장이 권한과 비밀번호를 덮지 않게 JPA 갱신 대상에서 제외했다.
- 다른 탭의 새 세션으로 이전 화면의 입력이 넘어가지 않도록 화면을 열 때 받은 CSRF 토큰을 사용한다. 세션 변경 시 새로고침한다.
- V4는 과거 공개 시점을 보존한다. 학습별 잠금 안에서 버전 역행을 거절한다. 기존 V1~V3 체크섬은 유지했다.
- 카테고리별 24건, 기록과 CMS 20건 단위로 읽는다. 한 건을 더 조회해 다음 페이지 존재 여부를 판단한다. 추천에는 정렬된 ID와 선택한 카드만 전송한다.
- [PostgreSQL 지원 버전](https://www.postgresql.org/support/versioning/)을 확인해 같은 17 계열의 17.12로 올렸다. 업데이트 전 로컬 백업을 만들고 격리 컨테이너에 서비스 DB를 복원했다.
- OpenAPI를 통해 들어온 Jackson 2.22.1에 OSV 권고 7건이 매칭됐다. 같은 계열 BOM 2.22.4로 맞췄다. 권고 매칭만으로 실제 악용 가능 여부는 판정하지 않는다. [Jackson core 권고 예시](https://osv.dev/vulnerability/GHSA-7hhh-6rmp-j9qf)와 [databind 권고 예시](https://osv.dev/vulnerability/GHSA-cxp5-3px4-pw24)를 참고한다.
- 브라우저 테스트 기본 주소를 3100으로 분리했다. 테스트 계정·공개본이 일반 서비스에 생성되는 사고를 줄이기 위한 선택이다.
