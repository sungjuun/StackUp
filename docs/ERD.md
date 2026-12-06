# Phase 1 관계
```mermaid
erDiagram
 users ||--o{ attempts : submits
 categories ||--o{ lessons : classifies
 lessons ||--|{ revisions : versions
 revisions ||--o{ attempts : graded_against
 users |o--o{ audit_log : changes
 users { bigint id PK
 string email UK
 string role
 string zone }
 categories { bigint id PK
 string name UK
 boolean active }
 lessons { bigint id PK
 bigint category_id FK }
 revisions { bigint id PK
 bigint lesson_id FK
 int version
 string status
 timestamptz published_at
 jsonb body }
 attempts { bigint id PK
 bigint user_id FK
 bigint revision_id FK
 date day
 timestamptz created_at }
```
V4에서 published_at을 추가했다. 기존 공개 이벤트와 최초 내장 자료를 기준으로 채웠으며 보관 후에도 유지한다. 상위 버전이 공개된 적이 있으면 이전 검토본을 발행할 수 없다. 복원하려면 새 수정본을 검토해 공개한다.

콘텐츠별 공개본은 부분 유일 인덱스로 하나만 허용한다. 버전 번호와 사용자·버전·현지 일자 조합도 유일하다. 시각은 UTC 순간으로 저장하고 제출 시 현지 날짜를 확정한다. 학습 기록이 있는 버전은 삭제하지 않는다. 계정 삭제 시 개인 기록은 연쇄 삭제하고 감사 주체는 분리한다.
