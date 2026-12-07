# Phase 1 관계
```mermaid
erDiagram
 users ||--o{ attempts : submits
 users ||--o{ daily_study : plans
 users ||--o{ account_challenges : confirms
 daily_study ||--o{ daily_slots : orders
 revisions ||--o{ daily_slots : assigned_version
 categories ||--o{ lessons : classifies
 lessons ||--|{ revisions : versions
 revisions ||--o{ attempts : graded_against
 users ||--o{ learning_xp : earns
 lessons ||--o{ learning_xp : qualifies
 attempts ||--o| learning_xp : source
 revisions ||--o{ revision_tags : categorized
 tags ||--o{ revision_tags : defines
 revisions ||--o| revision_reviews : reviewed
 users |o--o{ revision_reviews : reviews
 revisions ||--o{ content_reports : reported
 users |o--o{ content_reports : submits_report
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
 daily_study { bigint user_id PK, FK
 date day PK
 int goal
 string zone }
 daily_slots { bigint user_id PK, FK
 date day PK, FK
 int position PK
 bigint revision_id FK }
```
V4에서 published_at을 추가했다. 기존 공개 이벤트와 최초 내장 자료를 기준으로 채웠으며 보관 후에도 유지한다. 상위 버전이 공개된 적이 있으면 이전 검토본을 발행할 수 없다. 복원하려면 새 수정본을 검토해 공개한다.

콘텐츠별 공개본은 부분 유일 인덱스로 하나만 허용한다. 버전 번호와 사용자·버전·현지 일자 조합도 유일하다. 시각은 UTC 순간으로 저장하고 제출 시 현지 날짜를 확정한다. 학습 기록이 있는 버전은 삭제하지 않는다. 계정 삭제 시 개인 기록은 연쇄 삭제하고 감사 주체는 분리한다.

V5에서 사용자·학습일로 목표와 시간대를 고정하고, 복합 외래 키로 슬롯을 배정에 연결했다. 순번과 버전은 같은 배정에서 각각 유일하다. 슬롯의 완료는 같은 사용자·학습일·버전의 기존 시도 존재 여부로 계산한다. 과거 시도나 배정을 소급 생성하거나 변경하지 않는다. 계정 삭제 시 슬롯과 배정도 연쇄 삭제한다.

V6의 태그명은 대소문자를 무시해 유일하며, 버전·태그 조합과 회원·신고 버전 조합도 각각 유일하다. 검토 기록은 버전당 하나다. 신고는 접수 시각, 처리 시각과 처리자를 보존한다.

V7은 이메일 확인 시각과 자격 증명 버전을 계정에 추가한다. 사용자와 용도별 인증 코드 해시는 최대 1개이며 만료 시각을 저장한다. 계정 삭제 시 학습 시도·일별 배정·인증 코드·본인이 제출한 신고를 연쇄 삭제한다. 다른 회원의 신고에 남긴 처리자 참조와 검토·감사의 행위자 참조는 분리한다.

V8의 learning_xp는 사용자·학습이 기본 키다. 지급 근거인 attempt_id도 유일하며, 계정 또는 해당 제출 삭제 시 원장 항목을 함께 제거한다. 버전은 제출이 가리키는 원래 기록에서 조회한다.
