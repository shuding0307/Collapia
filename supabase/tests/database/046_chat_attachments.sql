-- 채팅 첨부: 경로 + 원래 파일 이름·형식·크기
begin;
select plan(8);
select tests.create_fixtures();

select tests.authenticate_as('owner_v');
create temp table conv as select (public.send_chat_request(tests.uid('org_v'), tests.uid('creator_b'), 'Hello') ->> 'conversationId')::uuid as id;
grant select on conv to authenticated, anon;
select tests.authenticate_as('creator_b');
select public.respond_to_chat_request((select id from conv), true);

create function pg_temp.file(path text, name text default 'quote.pdf', type text default 'application/pdf', size int default 1000)
returns jsonb language sql as $$ select jsonb_build_object('path', path, 'name', name, 'type', type, 'size', size) $$;
create temp table good as select (select id from conv)::text || '/' || gen_random_uuid() || '.pdf' as path;
grant select on good to authenticated;

create temp table sent as select public.send_message((select id from conv), null,
  jsonb_build_array(pg_temp.file((select path from good), ' 견적서.pdf ', 'application/pdf', 1234) || '{"extra": 1}')) as id;
select is((select attachments from public.messages where id = (select id from sent)),
  jsonb_build_array(jsonb_build_object('path', (select path from good), 'name', '견적서.pdf', 'type', 'application/pdf', 'size', 1234)),
  '파일 이름·형식·크기를 함께 저장 (이름 앞뒤 공백·다른 키는 버림)');
select lives_ok($$ select public.send_message((select id from conv), 'old', jsonb_build_array((select path from good))) $$,
  '예전 형식(경로 문자열)도 받는다');

select throws_ok($$ select public.send_message((select id from conv), null,
  jsonb_build_array(pg_temp.file(gen_random_uuid() || '/' || gen_random_uuid() || '.pdf'))) $$, 'P0001', 'VALIDATION_FAILED',
  '다른 방 경로 → 실패');
select throws_ok($$ select public.send_message((select id from conv), null,
  jsonb_build_array(pg_temp.file((select path from good), 'a.zip', 'application/zip'))) $$, 'P0001', 'VALIDATION_FAILED',
  '허용하지 않는 형식 → 실패');
select throws_ok($$ select public.send_message((select id from conv), null,
  jsonb_build_array(pg_temp.file((select path from good), repeat('a', 201)))) $$, 'P0001', 'VALIDATION_FAILED',
  '파일 이름 200자 초과 → 실패');
select throws_ok($$ select public.send_message((select id from conv), null,
  jsonb_build_array(pg_temp.file((select path from good), 'big.pdf', 'application/pdf', 10485761))) $$, 'P0001', 'VALIDATION_FAILED',
  '10MB 초과 → 실패');
select throws_ok($$ select public.send_message((select id from conv), null,
  (select jsonb_agg(pg_temp.file((select path from good))) from generate_series(1, 6))) $$, 'P0001', 'VALIDATION_FAILED',
  '6개 이상 → 실패');
select throws_ok($$ select public.send_message((select id from conv), '  ', '[]') $$, 'P0001', 'VALIDATION_FAILED',
  '글도 첨부도 없으면 실패');

select * from finish();
rollback;
