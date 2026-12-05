-- 보안 기본 규칙: 모든 public 테이블 RLS, security definer 함수의 search_path 고정, anon 은 RPC 실행 불가
begin;
select plan(5);

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'public 의 모든 테이블에 RLS 가 켜져 있다'
);

select is_empty(
  $$ select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private') and p.prosecdef
       and not exists (select 1 from unnest(p.proconfig) as c where c like 'search_path=%') $$,
  'security definer 함수는 모두 search_path 를 고정한다'
);

select is_empty(
  $$ select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') $$,
  'anon 은 public 함수(RPC)를 실행할 수 없다'
);

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and (has_table_privilege('anon', c.oid, 'insert') or has_table_privilege('anon', c.oid, 'update')
            or has_table_privilege('anon', c.oid, 'delete')) $$,
  'anon 은 어떤 테이블에도 쓰기 권한이 없다'
);

select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'v'
       and not coalesce('security_invoker=true' = any (c.reloptions), false) $$,
  '뷰는 security_invoker 로 RLS 를 우회하지 않는다'
);

select * from finish();
rollback;
