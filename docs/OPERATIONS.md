# 로컬 운영과 출시 준비
상태 확인은 백엔드 /actuator/health, DB는 docker compose ps와 pg_isready를 사용한다. 접속 실패 시 포트, 환경 변수, Flyway 오류 순으로 확인한다. 체크섬 불일치 시 원본을 복원하고 새 마이그레이션을 추가한다. 볼륨 삭제로 해결하지 않는다.

백업 예시로 DB 컨테이너에서 pg_dump -U stackup -Fc -f /tmp/stackup.dump stackup을 실행한 후 docker compose cp db:/tmp/stackup.dump ./stackup.dump로 별도 암호화 저장소에 옮긴다. 복원은 빈 별도 DB에 pg_restore --exit-on-error로 수행하고 버전·행 수·로그인을 대조한다. 백업 파일은 커밋하지 않는다.

출시 전 일일 백업과 복구 목표를 정하고 오류율, 지연, 디스크, 커넥션, 로그인 실패를 경보에 연결한다. 유출 의심 시 접근 차단, 세션 폐기, 키 교체, 영향 조사와 통지 절차를 수행한다.
