# 배포 경계
현재는 README의 루프백 개발 구성만 지원한다. 공개 배포 전 별도 운영 계정과 최소 권한 DB, 비밀 저장소, TLS 종료와 동일 호스트 /api 라우팅, Secure 쿠키, 문서 비공개, 프록시 요청 크기·시간·빈도 제한을 적용한다.

백업과 복구 리허설 후 호환 가능한 스키마부터 적용한다. 상태 확인과 가입·학습 점검을 통과한 빌드만 트래픽에 연결한다. 실패 시 직전 호환 빌드로 복귀한다. 파괴적 변경은 별도 승인과 복원 계획이 필요하다.

공개 환경은 `STACKUP_MAIL_ENABLED=true`와 `STACKUP_ACCOUNT_PROTECTION=true`를 함께 적용한다. `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_AUTH=true`, `SMTP_STARTTLS=true`, `STACKUP_MAIL_FROM`을 운영 비밀 관리 방법으로 설정한다. 로컬 Mailpit은 운영 구성에서 제외한다. 진입 프록시는 원본 IP 헤더를 외부 값에서 그대로 전달하지 않고 신뢰 가능한 연결 주소로 덮어쓴다. 기존 사용자에게 이메일 확인이 적용되므로 활성화 전에 실제 메일 도달과 복구를 검증한다.
