# 2026-12-06 결정
- 빈 폴더에서 로컬 main을 시작했다. 1인 운영 비용과 트랜잭션 경계를 고려해 단일 백엔드와 PostgreSQL을 선택했다.
- [Spring Boot 4.1.3 요구사항](https://docs.spring.io/spring-boot/4.1/system-requirements.html)에 맞춰 Java 21과 Gradle 9를 쓴다. [Next 설치 안내](https://nextjs.org/docs/app/getting-started/installation)와 [Tailwind](https://tailwindcss.com/docs/installation/framework-guides/nextjs)를 기준으로 Node 24를 사용한다.
- 서버 세션은 즉시 무효화할 수 있고 브라우저 토큰 보관이 필요 없다. 재시작 시 재로그인하는 단일 인스턴스 구성이다.
- 하루 한 버전의 첫 답을 보존한다. 추천은 날짜 기준으로 순환하며 발행 목록이 바뀌면 즉시 재계산한다. 날짜 변경과 콘텐츠 교체로 추천 구성이 달라질 수 있다.
- 실습, 그래프, 전역 상태 등 사용처 없는 패키지는 도입을 미룬다.
- 초기 8세트는 배포마다 같은 상태로 시작하도록 Flyway에서 공급한다. CMS 등록본은 DB에만 남으므로 백업에 포함한다. JSON과 SQL 달러 인용을 변수로 해석하는 문제를 막기 위해 Flyway 치환을 비활성화했다.
- 개발 환경은 PostgreSQL 17.6 Alpine, Gradle Wrapper 9.9.3과 체크섬, springdoc 3.1.1, Next 16.5.0으로 재현했다. 공개 전 보안 패치 수준을 갱신하고 재검증한다.
- 화면은 [shadcn/ui Progress](https://ui.shadcn.com/docs/components/progress)를 개별 Radix 패키지와 프로젝트 색상으로 조정했다. 서버 데이터는 TanStack Query, 폼은 React Hook Form과 Zod를 사용한다. 전역 클라이언트 상태가 필요해질 때 Zustand를 검토한다.
