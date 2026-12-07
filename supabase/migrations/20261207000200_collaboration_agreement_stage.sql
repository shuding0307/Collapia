-- 협업 단계에 "조건 확인"(agreement) 을 더한다 (ADR-0021). 선정하면 협업이 이 단계로 생기고, 크리에이터가 동의하면 다음으로 넘어간다.
-- 새 enum 값은 값을 더한 트랜잭션 안에서 쓸 수 없어서, 이 값을 쓰는 테이블·함수는 다음 마이그레이션(20261207000300)에 둔다.

alter type public.collaboration_stage add value if not exists 'agreement' before 'warmup';
