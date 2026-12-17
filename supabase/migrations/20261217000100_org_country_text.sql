-- 브랜드 국가를 목록에 없으면 직접 적게 한다 (2026-12-17, 수현). 국가 코드(country)는 목록에 있는 나라만 받는다는 제약 때문에
-- "목록에 없음" 을 코드 ZZ(ISO 의 알 수 없는 지역) 로 저장하고, 적은 국가명은 country_text 에 둔다.
-- country_text 는 country 가 ZZ 일 때만 값을 갖는다. 화면은 ZZ 이면 country_text 를 그대로 보여준다.
alter table public.organizations
  add column country_text text check (char_length(country_text) between 1 and 60),
  add constraint organizations_country_text_only_other check (country_text is null or country = 'ZZ');

comment on column public.organizations.country_text is '직접 적은 국가명 (country = ZZ 일 때만)';

-- 브랜드 owner · admin 이 고친다 (country 와 같은 권한)
grant update (country_text) on public.organizations to authenticated;
