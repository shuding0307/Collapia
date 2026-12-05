-- 크리에이터 소개(bio) 한도를 1,000자에서 300자로 줄인다 (2026-12-05 결정, spec/profiles.md 02).
alter table public.creator_profiles
  drop constraint creator_profiles_bio_check,
  add constraint creator_profiles_bio_check check (char_length(bio) <= 300);
