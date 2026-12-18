-- 제품 배송은 기본값 없이 직접 고른다: 임시저장은 비워 둘 수 있고, 게시하려면 있어야 한다
begin;
select plan(4);
select tests.create_fixtures();

select tests.authenticate_as('owner_u');
select lives_ok($$ select public.save_job_draft(tests.uid('org_u'),
  '{"title_en":"Ship test","brief_en":"b","job_type":"single_ugc","headcount":1,"pay_type":"fixed","pay_amount":10,"currency":"USD","video_length_sec":30,"video_count_text":"1","platforms":["tiktok"],"face_requirement":"any","sample_required":false,"usage_rights":"organic","is_rolling":true,"languages":["ko"]}'::jsonb) $$,
  '제품 배송을 비워도 임시저장된다');
select ok((select product_shipping is null from public.jobs where title_en = 'Ship test'), '비워 둔 값은 null 로 남는다');
select throws_ok($$ select public.publish_job((select id from public.jobs where title_en = 'Ship test')) $$, 'P0001', 'VALIDATION_FAILED', '제품 배송이 없으면 게시할 수 없다');
select lives_ok($$ update public.jobs set product_shipping = false where title_en = 'Ship test' $$, '고르면');

select * from finish();
rollback;
