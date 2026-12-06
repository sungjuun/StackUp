# Phase 1 관계
```mermaid
erDiagram
 users ||--o{ attempts : submits
 categories ||--o{ lessons : classifies
 lessons ||--|{ revisions : versions
 revisions ||--o{ attempts : graded_against
 users ||--o{ audit_log : changes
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
 jsonb body }
 attempts { bigint id PK
 bigint user_id FK
 bigint revision_id FK
 date day
 timestamptz created_at }
```
콘텐츠별 공개본은 부분 유일 인덱스로 하나만 허용한다. 버전 번호와 사용자·버전·현지 일자 조합도 유일하다. 시각은 UTC 순간으로 저장하고 제출 시 현지 날짜를 확정한다. 학습 기록이 있는 버전은 삭제하지 않는다. 계정 삭제 시 개인 기록은 연쇄 삭제하고 감사 주체는 분리한다.
