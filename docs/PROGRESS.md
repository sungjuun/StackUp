# StackUp 콘텐츠 진행표

## 데브레터 공개 목록 확인 · 2026-12-09

| 대분류 | 화면 표시 | 카테고리에서 확인한 고유 글 |
| --- | --- | ---: |
| Foundations · 원리 | 54개 | 54 |
| Code Craft · 코드 다듬기 | 준비 중 | 0 |
| System Design · 시스템 설계 | 4개 | 4 |
| AI Workflow · AI 협업 | 준비 중 | 0 |
| 전체 | 58개 | 58 |

- [전체 아티클](https://dev-letter.kr/articles)의 두 공개 분류를 펼쳐 링크를 수집했습니다. 화면 링크와 페이지의 구조화된 아티클 목록의 URL 집합이 같았습니다. 아래 번호와 제목은 해당 목록을 따릅니다.
- 58개 `/posts/` 주소가 모두 HTTP 200을 반환했고 서로 다른 본문 제목을 확인했습니다. 이 중 12개 페이지의 canonical 메타데이터가 홈을 가리켰으므로 실제 아티클 목록의 개별 `/posts/` 주소를 대표 식별자로 사용했습니다.
- Books의 [Spring 가이드](https://dev-letter.kr/book/spring) 20개와 [네트워크 가이드](https://dev-letter.kr/book/network) 16개는 개별 아티클과 slug 및 본문 제목이 모두 일치해 한 번씩만 집계했습니다. 네트워크 가이드에서 링크 없이 준비 중으로 표시된 14개 섹션은 공개 아티클 집계에서 제외했습니다.
- 접근 범위는 공개 목록, 링크, 페이지 제목 및 주제 정보입니다. 프리미엄 표시가 있는 섹션도 공개 메타데이터로 대조했습니다. 기술 근거는 각 StackUp 글에 연결한 표준과 공식 문서에서 확인할 수 있습니다.

## 대응 상태 읽는 법

`기존 글로 충족`은 현재 공개된 StackUp 글로 표의 주제를 학습할 수 있다는 뜻입니다. 이번에 공개한 글도 여기에 포함합니다. `기존 글 보완 필요`는 공개 글에 남은 범위가 있다는 뜻입니다. `신규 작성 필요`는 제안 제목·slug·실습이며 실제 경로는 아직 없습니다. `확인 보류`는 원문 또는 매핑의 근거를 확인할 수 없을 때 사용합니다. 이번 목록에는 해당 항목이 없습니다.

## Foundations · 원리

| 번호 | 데브레터 제목 | 원문 URL | 핵심 기술 주제 | StackUp 카테고리 | StackUp 제목·slug | 대응 상태 | 시각화 방식 | Books 위치 |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Spring @Controller vs @RestController | [원문](https://dev-letter.kr/posts/spring-controller-vs-rest-controller) | MVC 뷰와 본문 변환 | Spring | [@Controller와 @RestController는 같은 값을 어떻게 응답으로 만들까?](../articles/mvc-controller-returns.md) · `mvc-controller-returns` | 기존 글로 충족 | 5단계 요청 경로, Java 코드 대조, JSON·406 응답 비교, 소비자별 구현 선택 | Spring 애플리케이션 · 웹 요청 처리 |
| 2 | 동일성과 동등성의 차이 | [원문](https://dev-letter.kr/posts/identity-vs-equality) | 참조 동일성·값 동등성 | Java | [주소와 값은 언제 같다고 판단할까?](../articles/java-equality.md) · `java-equality` | 기존 글로 충족 | Java 동일성·동등성 · 조건별 단계와 변경 상태 비교 | Java와 런타임 · 객체와 값 |
| 3 | 동기와 비동기, 코드가 시간을 다루는 두 가지 방법 | [원문](https://dev-letter.kr/posts/sync-vs-async) | 완료 통지와 호출 대기 | CS | [작업을 맡긴 뒤 호출자는 언제 돌아올까?](../articles/sync-async.md) · `sync-async` | 기존 글로 충족 | 동기·비동기 · 조건별 단계와 변경 상태 비교 | 운영체제와 컴퓨터과학 · 실행과 대기 |
| 4 | Docker: 컨테이너로 "내 환경에선 됐는데" 문제 끝내기 | [원문](https://dev-letter.kr/posts/docker) | 이미지·계층·컨테이너 | 서버 | [같은 이미지에서 실행 환경을 맞추는 법](../articles/container-image.md) · `container-image` | 기존 글로 충족 | Docker 이미지와 저장소 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 빌드와 배포 |
| 5 | 프로세스와 스레드의 차이 | [원문](https://dev-letter.kr/posts/process-vs-thread) | 주소 공간·스레드 | 운영체제 | [하나의 프로세스 안에서 무엇을 공유할까?](../articles/process-thread.md) · `process-thread` | 기존 글로 충족 | 프로세스와 스레드 · 조건별 단계와 변경 상태 비교 | 운영체제와 컴퓨터과학 · 실행과 대기 |
| 6 | WS vs WAS — 웹 서버와 웹 애플리케이션 서버의 차이 | [원문](https://dev-letter.kr/posts/ws-vs-was) | 정적 응답·애플리케이션 실행 | 서버 | [웹 서버와 애플리케이션 서버는 요청을 어떻게 나눌까?](../articles/web-app-server.md) · `web-app-server` | 기존 글로 충족 | 웹 서버와 애플리케이션 서버 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 서버로 요청 전달하기 |
| 7 | 트랜잭션과 ACID — 데이터베이스가 신뢰를 지키는 방법 | [원문](https://dev-letter.kr/posts/transaction-acid) | 원자성·일관성·격리성·지속성 | 데이터베이스 | [송금 도중 실패하면 저장 상태는 어떻게 될까?](../articles/transaction-acid.md) · `transaction-acid` | 기존 글로 충족 | 트랜잭션과 ACID · 조건별 단계와 변경 상태 비교 | 데이터베이스 성능 · 트랜잭션 |
| 8 | HTTP Method — GET, POST, PUT, PATCH, DELETE를 제대로 이해하기 | [원문](https://dev-letter.kr/posts/http-method) | 메서드·안전성·멱등성 | 네트워크 | [같은 HTTP 메서드를 두 번 보내도 될까?](../articles/http-methods.md) · `http-methods` | 기존 글로 충족 | HTTP 메서드 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · HTTP 의미와 전송 |
| 9 | 데이터베이스 인덱스 — B-Tree부터 실행 계획까지 | [원문](https://dev-letter.kr/posts/database-index) | 단일 인덱스·B-tree·실행 계획 | 데이터베이스 | [복합 인덱스를 만들었는데 쿼리는 왜 여전히 느릴까?](../articles/composite-index.md) · `composite-index` | 기존 글로 충족 | 단일 열 B-tree 페이지 탐색, 기존 복합 키 실습과 재현 SQL · 조건별 단계와 변경 상태 비교 | 데이터베이스 성능 · 인덱스 탐색 |
| 10 | 가비지 컬렉션 — 런타임이 메모리를 대신 치우는 방법 | [원문](https://dev-letter.kr/posts/garbage-collection) | 도달 가능성·객체 회수 | Java | [어떤 객체가 가비지 컬렉션 대상이 될까?](../articles/java-gc.md) · `java-gc` | 기존 글로 충족 | Java 가비지 컬렉션 · 조건별 단계와 변경 상태 비교 | Java와 런타임 · JVM과 메모리 |
| 11 | TCP vs UDP — 신뢰성과 속도, 무엇을 선택할까 | [원문](https://dev-letter.kr/posts/tcp-vs-udp) | TCP·UDP 전송 특성 | 네트워크 | [메시지 유실을 누가 처리할까?](../articles/tcp-udp.md) · `tcp-udp` | 기존 글로 충족 | TCP와 UDP · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 전송 계층 |
| 12 | 비관적 락 vs 낙관적 락 — 동시성 문제를 해결하는 두 가지 전략 | [원문](https://dev-letter.kr/posts/pessimistic-vs-optimistic-lock) | 락 대기·버전 충돌 | 데이터베이스 | [동시에 예약을 수정하면 누가 기다릴까?](../articles/locking-strategies.md) · `locking-strategies` | 기존 글로 충족 | 비관적 락과 낙관적 락 · 조건별 단계와 변경 상태 비교 | 데이터베이스 성능 · 트랜잭션 |
| 13 | 데드락(Deadlock) — 교착 상태의 모든 것 | [원문](https://dev-letter.kr/posts/deadlock) | 교착 상태·대기 순환 | 운영체제 | [서로 기다리는 작업을 어떻게 찾을까?](../articles/deadlock.md) · `deadlock` | 기존 글로 충족 | 교착 상태 · 조건별 단계와 변경 상태 비교 | 운영체제와 컴퓨터과학 · 실행과 대기 |
| 14 | Spring AOP — 횡단 관심사를 분리하는 프록시 마법 | [원문](https://dev-letter.kr/posts/spring-aop) | 횡단 관심사·어드바이스·프록시 | Spring | [메서드 주변 동작은 언제 실행될까?](../articles/spring-aop.md) · `spring-aop` | 기존 글로 충족 | Spring AOP · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · AOP와 프록시 |
| 15 | JVM 구조 — 클래스 로딩부터 실행 엔진까지 | [원문](https://dev-letter.kr/posts/jvm-structure) | 클래스 로딩·메모리·실행 엔진 | Java | [클래스 파일은 JVM에서 어떻게 실행될까?](../articles/jvm-runtime.md) · `jvm-runtime` | 기존 글로 충족 | JVM 로딩과 실행 · 조건별 단계와 변경 상태 비교 | Java와 런타임 · JVM과 메모리 |
| 16 | Spring 트랜잭션 전파 — REQUIRED부터 NESTED까지 | [원문](https://dev-letter.kr/posts/spring-transaction-propagation) | 트랜잭션 전파·저장점 | Spring | [트랜잭션 안에서 다른 서비스를 부르면 무슨 일이 생길까?](../articles/spring-transaction-propagation.md) · `spring-transaction-propagation` | 기존 글로 충족 | Spring 트랜잭션 전파 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 트랜잭션 경계 |
| 17 | 데이터베이스 정규화 — 1NF부터 BCNF, 역정규화까지 | [원문](https://dev-letter.kr/posts/database-normalization) | 함수 종속·정규형·분해 | 데이터베이스 | [같은 데이터가 여러 행에 있을 때 어떤 문제가 생길까?](../articles/database-normalization.md) · `database-normalization` | 기존 글로 충족 | 정규화와 함수 종속 · 조건별 단계와 변경 상태 비교 | 데이터베이스 성능 · 스키마 설계 |
| 19 | Checked vs Unchecked Exception — Java 예외를 제대로 다루는 법 | [원문](https://dev-letter.kr/posts/checked-vs-unchecked-exception) | 예외 계층·컴파일러 검사 | Java | [어떤 예외는 반드시 선언하거나 처리해야 할까?](../articles/java-exception-contract.md) · `java-exception-contract` | 기존 글로 충족 | Java 검사 예외 · 조건별 단계와 변경 상태 비교 | Java와 런타임 · 객체와 값 |
| 21 | Spring Bean 라이프사이클 — 생성부터 소멸까지 | [원문](https://dev-letter.kr/posts/spring-bean-lifecycle) | 빈 생성·초기화·소멸 | Spring | [빈이 준비되었다고 말할 수 있는 시점은 언제일까?](../articles/spring-bean-lifecycle.md) · `spring-bean-lifecycle` | 기존 글로 충족 | Spring 빈 생명주기 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 22 | 일급 컬렉션 — 컬렉션을 객체로 다루는 법 | [원문](https://dev-letter.kr/posts/first-class-collection) | 컬렉션과 도메인 불변식 | 설계 | [목록을 객체로 감싸면 어떤 규칙을 맡길 수 있을까?](../articles/collection-invariants.md) · `collection-invariants` | 기존 글로 충족 | 컬렉션과 도메인 규칙 · 조건별 단계와 변경 상태 비교 | 소프트웨어와 시스템 설계 · 애플리케이션 설계 |
| 24 | 스택, 큐, 덱 — 자료구조의 세 얼굴 | [원문](https://dev-letter.kr/posts/stack-queue-deque) | LIFO·FIFO·양방향 큐 | 자료구조 | [꺼낼 위치를 바꾸면 같은 데이터도 어떻게 처리될까?](../articles/stack-queue-deque.md) · `stack-queue-deque` | 기존 글로 충족 | 스택·큐·덱 · 조건별 단계와 변경 상태 비교 | 운영체제와 컴퓨터과학 · 자료구조 |
| 25 | Spring @ControllerAdvice — 전역 예외 처리의 모든 것 | [원문](https://dev-letter.kr/posts/controller-advice) | MVC 예외 변환·전역 처리 | Spring | [컨트롤러 예외가 HTTP 응답이 되는 경로는?](../articles/mvc-error-handling.md) · `mvc-error-handling` | 기존 글로 충족 | Spring MVC 예외 처리 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 웹 요청 처리 |
| 26 | DNS 동작 원리에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/dns-resolution) | 재귀 조회·위임·A·AAAA·CNAME·MX | 네트워크 | [DNS에 이름을 물으면 왜 주소 대신 다른 이름이 올까?](../articles/dns-records.md) · `dns-records` | 기존 글로 충족 | 레코드 요청·응답과 별칭 후속 조회, DNS 캐시 실습의 위임·캐시 경로 재사용 | 웹 요청과 서버 운영 · 주소를 찾는 과정 |
| 27 | DNS 심화 (DNSSEC, Round Robin, CDN 연계) | [원문](https://dev-letter.kr/posts/dns-advanced) | DNSSEC·응답 분산·CDN | 네트워크 | [DNS가 검증 정보와 여러 응답을 제공하는 이유는?](../articles/dns-routing-validation.md) · `dns-routing-validation` | 기존 글로 충족 | DNSSEC와 DNS 응답 분산 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · DNS와 트래픽 분산 |
| 28 | 전략 패턴(Strategy Pattern)에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/design-pattern-strategy) | 전략 교체·인터페이스 | 설계 | [조건을 바꿀 때 계산 규칙을 어떻게 교체할까?](../articles/strategy-pattern.md) · `strategy-pattern` | 기존 글로 충족 | 전략 패턴 · 조건별 단계와 변경 상태 비교 | 소프트웨어와 시스템 설계 · 애플리케이션 설계 |
| 29 | 해시 테이블에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/hash-table) | 해시 함수·충돌·버킷 | 자료구조 | [서로 다른 키가 같은 버킷에 오면 무슨 일이 생길까?](../articles/hash-table-collision.md) · `hash-table-collision` | 기존 글로 충족 | 해시 테이블 충돌 · 조건별 단계와 변경 상태 비교 | 운영체제와 컴퓨터과학 · 자료구조 |
| 30 | Spring Security의 인증과 인가에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/spring-security-basics) | 인증·인가·보안 컨텍스트 | Spring | [누구인지 확인한 뒤 무엇을 허용할까?](../articles/spring-authentication-authorization.md) · `spring-authentication-authorization` | 기존 글로 충족 | Spring Security 인증·인가 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 인증과 인가 |
| 31 | IoC 컨테이너에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/ioc-container) | IoC·객체 생성·의존성 그래프 | Spring | [누가 객체를 만들고 의존성을 연결할까?](../articles/spring-ioc.md) · `spring-ioc` | 기존 글로 충족 | Spring IoC · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 33 | Spring Bean 등록 방법 4가지에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/spring-bean-registration) | 빈 등록 방식·설정 | Spring | [애플리케이션의 구성 요소는 어떻게 등록할까?](../articles/spring-bean-registration.md) · `spring-bean-registration` | 기존 글로 충족 | Spring 빈 등록 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 34 | BeanFactory와 ApplicationContext의 차이를 설명해주세요 | [원문](https://dev-letter.kr/posts/beanfactory-vs-applicationcontext) | BeanFactory·ApplicationContext | Spring | [컨테이너 인터페이스에 따라 쓸 수 있는 기능은?](../articles/spring-container-interfaces.md) · `spring-container-interfaces` | 기존 글로 충족 | BeanFactory와 ApplicationContext · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 35 | Spring Bean Scope에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/spring-bean-scope) | 빈 스코프·생명주기 | Spring | [요청 두 개가 같은 빈 인스턴스를 받을까?](../articles/spring-bean-scope.md) · `spring-bean-scope` | 기존 글로 충족 | Spring 빈 스코프 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 36 | JDK Dynamic Proxy vs CGLIB — Spring AOP가 프록시를 만드는 두 가지 방식 | [원문](https://dev-letter.kr/posts/jdk-dynamic-proxy-vs-cglib) | 인터페이스·클래스 프록시 | Spring | [프록시가 구현을 감싸는 방법은 어떻게 다를까?](../articles/spring-proxy-types.md) · `spring-proxy-types` | 기존 글로 충족 | JDK·클래스 프록시 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · AOP와 프록시 |
| 37 | DispatcherServlet 요청 흐름에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/dispatcher-servlet) | DispatcherServlet·핸들러 매핑 | Spring | [HTTP 요청은 어떻게 컨트롤러 메서드로 연결될까?](../articles/dispatcher-servlet-flow.md) · `dispatcher-servlet-flow` | 기존 글로 충족 | DispatcherServlet 요청 흐름 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 웹 요청 처리 |
| 38 | Filter vs Interceptor vs AOP — Spring에서 요청을 가로채는 3가지 방법 | [원문](https://dev-letter.kr/posts/filter-interceptor-aop) | 필터·인터셉터·AOP 실행 범위 | Spring | [요청 전후 검사를 어느 위치에 둘까?](../articles/spring-request-interception.md) · `spring-request-interception` | 기존 글로 충족 | Filter·Interceptor·AOP · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 웹 요청 처리 |
| 39 | @Transactional은 어떻게 동작하나요? — 프록시 원리부터 self-invocation까지 | [원문](https://dev-letter.kr/posts/transactional-proxy) | 트랜잭션 프록시·자기 호출 | Spring | [같은 빈의 내부 호출에서 트랜잭션 경계는 어디일까?](../articles/spring-transactional-proxy.md) · `spring-transactional-proxy` | 기존 글로 충족 | Spring @Transactional 프록시 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 트랜잭션 경계 |
| 40 | 의존성 주입 3가지 방식에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/spring-di-methods) | 생성자·세터·필드 주입 | Spring | [필수 의존성을 어떤 시점에 전달할까?](../articles/spring-injection-styles.md) · `spring-injection-styles` | 기존 글로 충족 | Spring 의존성 주입 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 41 | 트랜잭션 격리 수준과 동시성 문제를 설명해주세요 | [원문](https://dev-letter.kr/posts/transaction-isolation-levels) | 격리 수준·동시성 이상 | 데이터베이스 | [두 트랜잭션이 같은 행을 읽으면 무엇을 보게 될까?](../articles/transaction-isolation.md) · `transaction-isolation` | 기존 글로 충족 | PostgreSQL 격리 수준 · 조건별 단계와 변경 상태 비교 | 데이터베이스 성능 · 트랜잭션 |
| 42 | Spring SecurityFilterChain 구조에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/security-filter-chain) | 보안 필터 체인·경로 매칭 | Spring | [요청마다 어느 보안 필터가 실행될까?](../articles/spring-security-chain.md) · `spring-security-chain` | 기존 글로 충족 | Spring Security 필터 체인 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 인증과 인가 |
| 43 | Spring Security JWT 인증 구현에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/jwt-authentication) | JWT 검증·인증 컨텍스트 | Spring | [API는 토큰을 어떤 순서로 검증할까?](../articles/spring-jwt-validation.md) · `spring-jwt-validation` | 기존 글로 충족 | Spring JWT 검증 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 인증과 인가 |
| 44 | Spring OAuth2 소셜 로그인 — Google, Kakao, Naver 연동까지 | [원문](https://dev-letter.kr/posts/oauth2-social-login) | OAuth 2.0·인가 코드·사용자 정보 | Spring | [소셜 로그인에서 브라우저와 서버는 무엇을 주고받을까?](../articles/spring-oauth-login.md) · `spring-oauth-login` | 기존 글로 충족 | Spring OAuth 2.0 로그인 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 인증과 인가 |
| 45 | @ComponentScan 동작 원리에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/component-scan) | 컴포넌트 스캔·등록 범위 | Spring | [스캔 시작 위치를 바꾸면 어떤 빈이 등록될까?](../articles/spring-component-scan.md) · `spring-component-scan` | 기존 글로 충족 | Spring 컴포넌트 스캔 · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 컨테이너와 빈 |
| 46 | 네트워크란 무엇인가 — 완벽 가이드 Ch.1 | [원문](https://dev-letter.kr/posts/network-basics) | 노드·링크·라우터·인터넷 | 네트워크 | [서로 다른 네트워크의 장치는 어떻게 연결될까?](../articles/internet-path.md) · `internet-path` | 기존 글로 충족 | 네트워크 경로 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 네트워크 기초 |
| 47 | OSI 7계층과 TCP/IP 4계층의 차이를 설명해주세요 | [원문](https://dev-letter.kr/posts/osi-7-layer) | OSI·TCP/IP·캡슐화 | 네트워크 | [같은 요청을 계층마다 어떻게 표현할까?](../articles/network-layering.md) · `network-layering` | 기존 글로 충족 | OSI와 TCP/IP 계층 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 네트워크 기초 |
| 48 | 소켓이 무엇인지 설명하고, 하나의 서버 포트에 여러 클라이언트가 동시에 접속할 수 있는 이유를 설명해주세요 | [원문](https://dev-letter.kr/posts/port-and-socket) | 수신 소켓·TCP 연결 식별자 | 네트워크 | [서버 포트 하나로 여러 연결을 받는 이유는?](../articles/port-and-socket.md) · `port-and-socket` | 기존 글로 충족 | 포트와 소켓 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 전송 계층 |
| 49 | IP 주소 체계 — IPv4, 사설 IP, NAT, ARP 완전 정복 | [원문](https://dev-letter.kr/posts/ip-address) | IPv4·사설 주소·NAT·ARP | 네트워크 | [사설 주소의 기기가 외부 서버에 닿는 과정은?](../articles/ip-address-routing.md) · `ip-address-routing` | 기존 글로 충족 | IP·NAT·ARP · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 네트워크 기초 |
| 50 | TCP 3-way / 4-way Handshake — 완벽 가이드 Ch.2 Section 2 | [원문](https://dev-letter.kr/posts/tcp-handshake) | TCP 수립·종료·시퀀스 번호 | 네트워크 | [TCP는 연결을 열 때 왜 세 번, 닫을 때 왜 네 번 주고받을까?](../articles/tcp-handshake.md) · `tcp-handshake` | 기존 글로 충족 | SYN·ACK·FIN 방향과 시퀀스 번호 비교 | 웹 요청과 서버 운영 · 연결을 수립하는 과정 |
| 51 | TCP 흐름 제어와 혼잡 제어 — 완벽 가이드 Ch.2 Section 3 | [원문](https://dev-letter.kr/posts/tcp-flow-congestion-control) | 수신 윈도우·혼잡 윈도우 | 네트워크 | [전송량 제한은 수신자와 네트워크 중 누가 정할까?](../articles/tcp-flow-congestion.md) · `tcp-flow-congestion` | 기존 글로 충족 | TCP 흐름 제어·혼잡 제어 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 전송 계층 |
| 52 | UDP와 QUIC — 완벽 가이드 Ch.2 Section 4 | [원문](https://dev-letter.kr/posts/udp-and-quic) | UDP 위 QUIC·스트림·HTTP/3 | 네트워크 | [QUIC은 UDP 위에서 어떻게 스트림을 제공할까?](../articles/quic-streams.md) · `quic-streams` | 기존 글로 충족 | QUIC 스트림 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 전송 계층 |
| 53 | HTTP 기본 — Stateless, 비연결성, 메시지 구조 | [원문](https://dev-letter.kr/posts/http-basics) | HTTP 메시지·무상태성·연결 유지 | 네트워크 | [HTTP 요청이 끝난 뒤에도 같은 연결을 다시 쓸 수 있을까?](../articles/http-messages.md) · `http-messages` | 기존 글로 충족 | 요청·응답 경계와 다음 연결 비교 | 웹 요청과 서버 운영 · HTTP 요청과 응답 |
| 54 | HTTP 상태 코드 — 1xx부터 5xx까지 완벽 정리 | [원문](https://dev-letter.kr/posts/http-status-code) | 1xx~5xx·조건부 응답·재시도 | 네트워크 | [HTTP 상태 코드를 받은 뒤 클라이언트는 무엇을 해야 할까?](../articles/http-status.md) · `http-status` | 기존 글로 충족 | 201·304·404·503에서 후속 동작 비교 | 웹 요청과 서버 운영 · HTTP 요청과 응답 |
| 55 | HTTP 헤더 심화 — 캐시, 인증, 콘텐츠 협상, 보안 | [원문](https://dev-letter.kr/posts/http-headers) | HTTP 헤더·캐시·인증·협상 | 네트워크 | [같은 URL에 다른 표현이 돌아오는 이유는?](../articles/http-headers.md) · `http-headers` | 기존 글로 충족 | HTTP 헤더와 캐시 변형 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · HTTP 의미와 전송 |
| 56 | HTTP/1.1 vs HTTP/2 vs HTTP/3 — 버전별 핵심 차이 | [원문](https://dev-letter.kr/posts/http-versions) | HTTP 버전·다중화·전송 | 네트워크 | [HTTP 버전이 바뀌면 동시에 받는 파일은 어떻게 달라질까?](../articles/http-versions.md) · `http-versions` | 기존 글로 충족 | HTTP 버전과 다중화 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · HTTP 의미와 전송 |
| 57 | HashMap과 ConcurrentHashMap에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/hashmap-vs-concurrenthashmap) | HashMap·ConcurrentHashMap·원자적 갱신 | Java | [동시에 맵을 갱신할 때 어떤 연산을 써야 할까?](../articles/java-concurrent-maps.md) · `java-concurrent-maps` | 기존 글로 충족 | Java 동시 맵 갱신 · 조건별 단계와 변경 상태 비교 | Java와 런타임 · 컬렉션과 동시성 |
| 58 | Servlet은 무엇이고, Spring은 어떻게 그 위에 올라타나요? | [원문](https://dev-letter.kr/posts/spring-servlet) | 서블릿·컨테이너·Spring MVC | Spring | [서블릿 컨테이너와 Spring은 어디서 만날까?](../articles/servlet-spring-mvc.md) · `servlet-spring-mvc` | 기존 글로 충족 | 서블릿과 Spring MVC · 조건별 단계와 변경 상태 비교 | Spring 애플리케이션 · 웹 요청 처리 |

## System Design · 시스템 설계

| 번호 | 데브레터 제목 | 원문 URL | 핵심 기술 주제 | StackUp 카테고리 | StackUp 제목·slug | 대응 상태 | 시각화 방식 | Books 위치 |
| ---: | --- | --- | --- | --- | --- | --- | --- | --- |
| 18 | 분산 트랜잭션 — 2PC, Saga, Transactional Outbox | [원문](https://dev-letter.kr/posts/distributed-transaction) | 2PC·Saga·Outbox | 시스템 설계 | [서비스를 나누면 실패한 주문을 어떻게 정리할까?](../articles/distributed-transactions.md) · `distributed-transactions` | 기존 글로 충족 | 2PC·Saga·Outbox · 조건별 단계와 변경 상태 비교 | 소프트웨어와 시스템 설계 · 분산 서비스 |
| 20 | 쿠버네티스 기초 — Pod부터 Desired State까지 | [원문](https://dev-letter.kr/posts/kubernetes-basics) | Pod·Deployment·상태 조정 | 서버 | [쿠버네티스는 사라진 Pod를 어떻게 채울까?](../articles/kubernetes-reconcile.md) · `kubernetes-reconcile` | 기존 글로 충족 | Kubernetes 조정 루프 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 빌드와 배포 |
| 23 | CI/CD 파이프라인: 코드 한 줄이 서비스에 닿기까지 | [원문](https://dev-letter.kr/posts/ci-cd-pipeline) | 빌드·테스트·릴리스 단계 | 서버 | [코드 변경이 배포까지 어떤 검사를 거칠까?](../articles/delivery-pipeline.md) · `delivery-pipeline` | 기존 글로 충족 | CI/CD 파이프라인 · 조건별 단계와 변경 상태 비교 | 웹 요청과 서버 운영 · 빌드와 배포 |
| 32 | 로드 밸런싱에 대해서 설명해주세요 | [원문](https://dev-letter.kr/posts/load-balancing) | 분산 알고리즘·헬스 체크 | 시스템 설계 | [로드 밸런서는 다음 요청을 어디로 보낼까?](../articles/load-balancer-selection.md) · `load-balancer-selection` | 기존 글로 충족 | 로드 밸런싱과 헬스 체크 · 조건별 단계와 변경 상태 비교 | 소프트웨어와 시스템 설계 · 분산 서비스 |

## StackUp 기존 공개 글과 이번 공개 범위

| StackUp 원본 | 확인 상태 | 대응 및 집필 메모 |
| --- | --- | --- |
| [DNS 캐시가 있으면 어떤 단계가 줄어들까?](../articles/dns-cache.md) · `/articles/dns-cache` | 기존 공개 글 재사용 및 보완 | 26번의 재귀 리졸버와 위임 경로, 캐시 적중·미스를 담당합니다. 새 DNS 레코드 글에서 A·AAAA·CNAME·MX의 의미와 후속 동작을 다룹니다. 두 글을 주소 챕터에 연결했습니다. |
| [복합 인덱스를 만들었는데 쿼리는 왜 여전히 느릴까?](../articles/composite-index.md) · `/articles/composite-index` | 기존 공개 글 보완 완료 | 9번의 복합 키 실습을 유지하고, 단일 키 B-tree 페이지 탐색과 MySQL 실행 계획 비교용 SQL을 추가했습니다. |
| [배포 직후 Nginx 502가 발생하면 어디부터 확인할까?](../articles/nginx-502.md) · `/articles/nginx-502` | 기존 공개 글 유지, 독립 주제 | 데브레터 목록에 upstream 포트 불일치 진단을 직접 다루는 글이 없습니다. 웹 서버와 WAS의 역할 전반을 다루는 6번과는 범위가 다릅니다. 서버 필터 및 Books의 서버로 요청 전달하기에서 계속 열립니다. |

리눅스 디스크 장애 글은 작업 폴더의 Markdown 원본과 공개 목록에서 확인되지 않아 구현 수에 포함하지 않았습니다. 기존 `tls.md`는 비공개 편집 메모입니다.

### 첫 네트워크 작업에서 공개한 글

- 26번 DNS 레코드, 50번 TCP 수립·종료, 53번 HTTP 메시지, 54번 HTTP 상태 코드.
- [HTTPS는 어떤 확인을 마쳐야 HTTP 요청을 보낼까?](../articles/tls-handshake.md) · `/articles/tls-handshake`. 데브레터 네트워크 Books에 준비 중으로 표시된 주제입니다. 공개 원문 58편에는 포함하지 않았습니다. StackUp에서는 TCP와 HTTP 사이에 넣고 이름이 맞는 인증서와 이름이 다른 인증서의 진행 결과를 비교합니다.

### 집필 범위 완료

확인한 원문 58편을 모두 공개 StackUp 글로 연결했습니다. 기존 공개 글 8편 가운데 복합 인덱스 1편을 보완하고 신규 53편을 추가했습니다. 공개 글은 총 61편입니다. Books 6권에서 같은 Markdown 원본을 읽습니다.

진행표의 58개 항목에는 보류가 없습니다. 데브레터의 링크 없는 준비 중 섹션과 기존 StackUp Books의 별도 준비 중 섹션은 이 목록 밖에 있습니다.

## 분야별 검증 기록

- 네트워크 · 8, 11, 27, 46–49, 51–52, 55–56번 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 11개 통과.

- 데이터베이스 · 7, 12, 17, 41번 공개 및 9번에 단일 열 B-tree 실습과 실행 계획 비교 SQL 추가. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 5개 통과. MySQL 서버를 사용할 수 없어 예제 SQL은 이 환경에서 실행하지 못했습니다.

- Spring · 빈 및 AOP, 트랜잭션, MVC, 인증과 인가 20편 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 20개 통과.

- Java · 동일성·동등성, 검사 예외, JVM, GC, 동시 맵 5편 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 5개 통과.

- CS·운영체제·자료구조 · 3, 5, 13, 24, 29번 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 5개 통과.

- 서버 · Docker, 웹 서버와 WAS, Kubernetes, CI/CD 4편 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 4개 통과.

- 설계·시스템 설계 · 일급 컬렉션, 전략 패턴, 분산 트랜잭션, 로드 밸런싱 4편 공개. 프로덕션 빌드와 390px Chromium 콘텐츠 테스트 4개 통과.

- 전체 회귀 · ESLint, 타입 검사, 단위 테스트 5개, 프로덕션 빌드, 데스크톱·390px 모바일 Chromium 테스트 128개 통과. 58개 진행표 링크를 공개 상세·Books·사이트맵과 대조했고, 공식 참고 자료 URL 81개가 HTTP 200을 반환했습니다.

## 아티클 학습 경험 재검토

데브레터 공개 화면 58개에서 제목, 학습 섹션, 조작 요소를 확인했습니다. 대응하는 MVC 대표 글은 앞선 작업에서 원고와 실습 네 개를 재작성했습니다. 나머지 57편은 아래에 각 참고 글에서 확인한 보완 지점과 추가한 StackUp 실습을 기록합니다. DNS 캐시, TLS, Nginx 502도 같은 기준으로 보완했습니다.

모든 글은 기존 실습과 상세 주소를 유지했습니다. 추가한 실습에서 조건을 선택하면 예제 입력과 결과가 바뀌고 여러 조건의 결과를 나란히 볼 수 있습니다. 브라우저에서 교육용 예제의 상태를 보여주는 방식입니다.

검증 결과 lint, 타입 검사, 단위 테스트 5개, 프로덕션 빌드, Playwright 250개가 통과했습니다. 새 비교 실습 60개는 데스크톱과 390px 모바일 Chromium 양쪽에서 조건 전환, 결과 비교, 가로 넘침을 확인했습니다.

| 원문 번호 | StackUp 글 | 보완 지점 | 새 실습 |
| ---: | --- | --- | --- |
| 2 | [java-equality](../articles/java-equality.md) | 핵심 비교 외에 HashMap 키 변경 실무 사례 부족 | Map에 넣은 뒤 키를 고치면? |
| 3 | [sync-async](../articles/sync-async.md) | 이벤트 루프 외에 연속 await와 독립 작업 시작 시점 비교 부족 | 같은 응답을 기다리는 두 작업 |
| 4 | [container-image](../articles/container-image.md) | 컨테이너 교체 외에 Dockerfile 레이어 무효화와 Compose 준비 상태 부족 | 한 줄 변경 뒤 다시 빌드되는 레이어 |
| 5 | [process-thread](../articles/process-thread.md) | 격리 사례 외에 공유 상태 경쟁 조건 재현 부족 | 두 워커의 +1이 왜 하나만 반영될까? |
| 6 | [web-app-server](../articles/web-app-server.md) | 단순 분기 외에 프록시 앞뒤 헬스 체크와 장애 관측 부족 | 같은 사이트의 두 건강 상태 |
| 7 | [transaction-acid](../articles/transaction-acid.md) | 원자성 외에 WAL과 내구성 경계의 사례 부족 | 커밋 직전과 직후의 장애 |
| 8 | [http-methods](../articles/http-methods.md) | PUT·PATCH와 반복 요청의 저장 상태 비교 부족 | 배송지 표현 교체와 부분 변경 |
| 9 | [composite-index](../articles/composite-index.md) | 클러스터·보조 인덱스에서 커버 여부에 따른 행 접근 비교 부족 | 보조 인덱스로 어느 열까지 읽을 수 있을까? |
| 10 | [java-gc](../articles/java-gc.md) | 도달성 외에 참조 카운팅·추적·수거 시점 차이 부족 | 서로 참조하는 두 객체의 수거 |
| 11 | [tcp-udp](../articles/tcp-udp.md) | 메시지 경계와 실무 전송 선택이 유실 사례에 치우침 | 송신과 수신의 호출 경계 |
| 12 | [locking-strategies](../articles/locking-strategies.md) | 경합 처리에 필요한 재시도·시간 제한의 판단 근거 부족 | 예약 충돌에서 두 요청의 대기 비용 |
| 13 | [deadlock](../articles/deadlock.md) | 락 순서 예방 외에 안전 상태 판정 사례 부족 | 자원을 지금 빌려줘도 작업을 끝낼 수 있을까? |
| 14 | [spring-aop](../articles/spring-aop.md) | Advice 다섯 종류 가운데 반환·예외·항상 실행의 관측 비교 부족 | 정상 반환과 예외에서 동작하는 advice |
| 15 | [jvm-runtime](../articles/jvm-runtime.md) | 메서드 프레임과 호출 스택을 따라가는 관측 부족 | 메서드 호출에서 생기는 실행 프레임 |
| 16 | [spring-transaction-propagation](../articles/spring-transaction-propagation.md) | 전파 세 종류 외에 호출 전제 조건을 검사하는 방식 부족 | 기존 트랜잭션 유무에 따라 실행 가능 여부 |
| 17 | [database-normalization](../articles/database-normalization.md) | 정규형의 결정자와 읽기 최적화의 분해 사례 부족 | 등록 기록에서 누구의 사실인지 찾기 |
| 18 | [distributed-transactions](../articles/distributed-transactions.md) | Saga 오케스트레이션·코레오그래피의 장애 진단 비교 부족 | 보상 단계의 다음 실행 주체 |
| 19 | [java-exception-contract](../articles/java-exception-contract.md) | 컴파일러 차이 외에 API 경계에서의 예외 매핑 부족 | 예외를 외부 계약으로 바꾸는 위치 |
| 20 | [kubernetes-reconcile](../articles/kubernetes-reconcile.md) | 대체 Pod 외에 롤링 업데이트의 준비 상태 확인 부족 | 새 복제본이 준비되지 않은 롤아웃 |
| 21 | [spring-bean-lifecycle](../articles/spring-bean-lifecycle.md) | 초기화 콜백과 BeanPostProcessor의 경계 부족 | 초기화 뒤 호출자는 어떤 객체를 받을까? |
| 22 | [collection-invariants](../articles/collection-invariants.md) | 업무 메서드 외에 얕은 읽기 전용 뷰와 스냅숏 비교 부족 | 돌려준 목록은 언제 값을 바꿔 보일까? |
| 23 | [delivery-pipeline](../articles/delivery-pipeline.md) | 산출물 승격 외에 Blue-Green·Canary·Rolling의 실패 시 영향 범위 부족 | 배포 뒤 오류를 발견한 시점 |
| 24 | [stack-queue-deque](../articles/stack-queue-deque.md) | 끝에서 제거하는 차이 외에 순환 큐와 단조 덱의 사용 사례 부족 | 슬라이딩 윈도우에서 후보를 줄이는 덱 |
| 25 | [mvc-error-handling](../articles/mvc-error-handling.md) | 여러 Advice 선택 및 오류 계약을 검증할 실무 사례 부족 | 같은 예외가 다른 공개 응답으로 매핑될 때 |
| 26 | [dns-records](../articles/dns-records.md) | Answer와 위임 응답의 예시 추가 필요 | DNS 응답에서 답과 위임 구분하기 |
| 27 | [dns-routing-validation](../articles/dns-routing-validation.md) | DoH·DoT와 DNSSEC의 역할 비교 부족 | DNS 질의와 응답을 보호하는 경계 |
| 28 | [strategy-pattern](../articles/strategy-pattern.md) | 규칙 교체 예시 외에 Spring DI에서 정책을 고르는 구조 부족 | 조건을 한곳에서 규칙으로 연결 |
| 29 | [hash-table-collision](../articles/hash-table-collision.md) | 체이닝 외에 개방 주소와 삭제 표시의 동작 부족 | 충돌한 키를 어디에서 계속 찾을까? |
| 30 | [spring-authentication-authorization](../articles/spring-authentication-authorization.md) | 인증 성립 뒤 SecurityContext와 요청 종료의 범위가 부족 | 다음 요청에서도 인증 정보가 살아 있을까? |
| 31 | [spring-ioc](../articles/spring-ioc.md) | 객체 조립 외에 후보 수에 따른 의존성 선택 비교 부족 | 같은 인터페이스에 공급자가 두 개라면? |
| 32 | [load-balancer-selection](../articles/load-balancer-selection.md) | 가중치 외에 연결 수·세션 유지를 관측하는 선택 기준 부족 | 짧은 요청과 오래 열리는 연결을 분배하기 |
| 33 | [spring-bean-registration](../articles/spring-bean-registration.md) | @Bean 직접 호출과 설정 프록시에서의 빈 재사용 차이 부족 | 팩토리 메서드를 누가 부르는가 |
| 34 | [spring-container-interfaces](../articles/spring-container-interfaces.md) | 이벤트 및 후처리기의 등록 차이를 사례로 확인하기 어려움 | 후처리 준비 전후의 빈 생성 |
| 35 | [spring-bean-scope](../articles/spring-bean-scope.md) | 요청과 세션 스코프 및 싱글턴의 prototype 공급자 예시 부족 | 같은 사용자, 서로 다른 HTTP 요청 |
| 36 | [spring-proxy-types](../articles/spring-proxy-types.md) | 프록시 유형 외에 final 메서드와 계약의 제한을 보기 어려움 | 프록시 타입과 가로챌 수 있는 호출 |
| 37 | [dispatcher-servlet-flow](../articles/dispatcher-servlet-flow.md) | 정상 경로 외에 interceptor 후처리와 예외 경로 부족 | 핸들러가 정상 반환하거나 예외를 던질 때 |
| 38 | [spring-request-interception](../articles/spring-request-interception.md) | HTTP·스케줄 경계 외에 어디에 상관관계 ID를 둘지 지침 부족 | 요청 전체와 서비스 메서드에서 기록 범위 |
| 39 | [spring-transactional-proxy](../articles/spring-transactional-proxy.md) | 자기 호출뿐 아니라 체크 예외와 롤백 규칙 비교 부족 | 예외 타입이 바뀌면 DB 변경은? |
| 40 | [spring-injection-styles](../articles/spring-injection-styles.md) | 생성자 순환 의존과 조립 테스트 사례 부족 | 객체 두 개의 생성 순서 비교 |
| 41 | [transaction-isolation](../articles/transaction-isolation.md) | MySQL·PostgreSQL 가시성 범위와 쓰기 왜곡 예시 부족 | 당직 두 사람의 교차 갱신 |
| 42 | [spring-security-chain](../articles/spring-security-chain.md) | 체인 선택 뒤 인증·인가 예외 응답의 분기 부족 | 토큰 상태와 권한 실패를 구분하기 |
| 43 | [spring-jwt-validation](../articles/spring-jwt-validation.md) | 토큰 헤더·본문·서명의 노출과 검증 책임 비교 부족 | 읽을 수 있는 클레임과 믿을 수 있는 클레임 |
| 44 | [spring-oauth-login](../articles/spring-oauth-login.md) | 공급자마다 다른 로컬 식별자와 계정 연결 규칙 부족 | 같은 이메일이 오는 두 공급자 |
| 45 | [spring-component-scan](../articles/spring-component-scan.md) | 패키지 범위 외에 include/exclude 필터와 후보 등록 비교 부족 | 클래스패스에 있어도 빈 후보에서 빠지는 경우 |
| 46 | [internet-path](../articles/internet-path.md) | 패킷 교환에서 같은 링크를 공유할 때의 지연 예시 부족 | 여러 장치가 공유하는 출력 링크 |
| 47 | [network-layering](../articles/network-layering.md) | 계층별 장비가 실제로 읽을 수 있는 정보 비교 부족 | 분산 장비가 보는 요청 정보 |
| 48 | [port-and-socket](../articles/port-and-socket.md) | bind·listen·accept의 소켓 상태와 UDP 차이 부족 | 수신 포트 하나와 통신 소켓 |
| 49 | [ip-address-routing](../articles/ip-address-routing.md) | IPv4 프리픽스를 직접 비교하며 ARP 대상을 추론할 예시 부족 | 프리픽스 차이로 결정하는 첫 홉 |
| 50 | [tcp-handshake](../articles/tcp-handshake.md) | 정상 수립·종료 외에 실패 관측을 구분할 자료 부족 | SYN 뒤의 연결 상태 읽기 |
| 51 | [tcp-flow-congestion](../articles/tcp-flow-congestion.md) | cwnd·rwnd와 미확인 바이트를 함께 계산하는 비교 부족 | 지금 더 보낼 수 있는 바이트 |
| 52 | [quic-streams](../articles/quic-streams.md) | 스트림 비교 외에 신규 연결과 조기 데이터 재개의 조건 부족 | QUIC에서 가능한 첫 요청 시점 |
| 53 | [http-messages](../articles/http-messages.md) | 무상태성과 연결 재사용의 차이를 요청 데이터로 확인할 비교 부족 | 연결이 바뀌어도 유지되는 앱의 상태 |
| 54 | [http-status](../articles/http-status.md) | 3xx에서 메서드를 바꾸는 계약과 오류 비교가 부족 | POST 뒤 303과 307 비교 |
| 55 | [http-headers](../articles/http-headers.md) | 캐시 정책과 ETag를 응답 유형별로 비교할 예시 부족 | 저장·신선도·재검증 정책 |
| 56 | [http-versions](../articles/http-versions.md) | QUIC 전송 비교와 별도로 헤더 압축의 전달 의존성 설명 부족 | HTTP/3 헤더가 디코딩을 기다릴 때 |
| 57 | [java-concurrent-maps](../articles/java-concurrent-maps.md) | 원자적 증가 외에 읽기→초기화 경쟁과 computeIfAbsent 부족 | 캐시 초기화 작업이 몇 번 실행될까? |
| 58 | [servlet-spring-mvc](../articles/servlet-spring-mvc.md) | 서블릿 수명과 요청 동시성이 응답 변환 예에 가려짐 | 서블릿의 공유 필드와 요청 스코프 |
| 별도 | [dns-cache](../articles/dns-cache.md) | DNS 원문의 캐싱 범위를 주소 전환 실무 조건으로 확장 | 전환 뒤 두 리졸버의 주소 |
| 별도 | [tls-handshake](../articles/tls-handshake.md) | 직접 원문 없음. 공식 TLS 문서로 새 연결과 재개 범위 비교 | TLS 첫 연결과 세션 재개 |
| 별도 | [nginx-502](../articles/nginx-502.md) | 직접 대응 원문 없음. WS·WAS 글 및 HTTP 상태 코드에서 502·504 진단 범위 보완 | 502와 504가 생긴 요청 구간 |
