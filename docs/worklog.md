# 작업 기록

> 날짜별로 한 일 · 정한 것 · 남은 것을 적는다. 새 날짜가 위.
> 지금 지켜야 할 규칙과 숫자는 [policy/](./policy/README.md) 가 기준이고, 여기는 "그날 무슨 일이 있었나"만 남긴다. 바뀐 내용의 세부는 git 이력과 [ADR](./adr/README.md) 에 있다.
> 쓰는 법: 작업을 마칠 때 오늘 날짜 항목에 추가한다. 코드 변경 목록처럼 git 으로 알 수 있는 건 길게 적지 않고, **결정 · 이유 · 남은 일**을 적는다. 예전 기록은 당시 기준이라 고치지 않고, 바뀌었으면 새 날짜에 "변경"으로 적는다.

---

## 2026-12-18

### 공고 등록: 비어 있는 필수 항목 안내

- **정한 것 (수현)**: 필수 항목이 비어서 "다음"이 안 넘어갈 때 어떤 항목이 비었는지 알려 줌. 맨 위 안내에 "채워야 할 항목: 브랜드, 모집 인원…" 을 나열하고, 처음 막힌 칸으로 스크롤함 (`FIELD_NAME_KEYS`, `Field` 의 `data-field-error`).
- **추가 (수현)**: 공고 등록의 필수 항목 옆에 빨간 별(*) 을 모두 붙임. 제목 · 브리프 · 공고 유형 · 보수 방식 · 플랫폼 · 언어 · 사용 권한이 빠져 있었음. 묶음 칸(`FieldGroup`)에 `isRequired` 를 추가해 직접 넣던 별을 대신함.
- **추가 (수현)**: 공고를 게시하면 안내만 보여 주지 않고 게시된 공고 페이지(`/jobs/[id]`)로 이동. 미리보기 역할은 공고가 만들어지지 않아 이동 없이 안내만 남음.
- **확인한 것**: 공고 작성의 브랜드 목록이 비는 건 인증 여부와 상관없었음. 원격 개발 DB(`collapia-dev`)에 마이그레이션 `20261217000100`(`organizations.country_text`)이 아직 안 들어가서, 브랜드를 읽는 조회가 실패해 목록에서 빠짐. 로컬 DB 에서는 미인증 브랜드도 정상으로 나옴.
- **남은 것**: 원격 개발 DB 에 `supabase db push --remote` 로 `20261217000100`, `20261217000200` 적용 (사용자 몫).

## 2026-12-17

### 회사 국가 직접 입력

- **한 것**: 회사 가입과 브랜드 설정의 국가 선택에 "직접 입력" 추가(`CountrySelect`). DB 는 국가 코드를 대문자 2글자로 제한해서 `ZZ` 로 저장하고 적은 이름은 `organizations.country_text`(60자, ZZ 일 때만) 에 둠. 브랜드 페이지 · 카드는 적은 이름을 그대로 보여줌.
- **정한 것 (수현)**: 국가 직접 입력. 2단계 인증은 "나중에 하기"를 잠깐 만들었다가 뺌 — 회사 대표(owner)는 지금처럼 필수, 브랜드 멤버(매니저·사원)는 원래 요구하지 않음.
- **남은 것**: 브랜드 추가(NewBrandForm) 의 국가는 아직 목록만. 브랜드 둘러보기의 국가 필터는 ZZ 브랜드를 걸러내지 못함(필터 목록 7개국만). 가입 직후 국가명 저장이 실패하면 ZZ 만 남고 화면에는 국가가 비어 보임.

### 회사 가입: 브랜드 대표 권한 동의

- **한 것**: 회사 가입 화면에 "이 회사를 대표해 브랜드 페이지를 만들고 관리할 권한이 있습니다" 체크(필수) 추가. 동의 시각을 `organizations.authority_ack_at` 에 저장. 사용자에게는 쓰기 권한을 주지 않고 앱(service role)만 씀 (pgTAP 078).
- **정한 것**: 링크드인 회사 페이지처럼 회사와 관련된 사람이면 누구나 브랜드를 만들 수 있고, 만든 사람이 owner. 남의 회사를 사칭했을 때 책임을 물을 근거로 동의 시각을 남김.
- **남은 것**: `authority_ack_at` 은 `organizations` 의 테이블 단위 select 권한 때문에 읽기는 공개됨(시각만이라 민감하진 않음). 브랜드 추가(NewBrandForm) 에는 아직 이 동의가 없음. 가입 직후 동의 시각 저장이 실패해도 가입은 진행됨.
- **추가 (수현)**: 브랜드 추가(NewBrandForm, 매니저)에도 같은 동의 체크(필수). `create_organization` 이 돌려주는 브랜드 id 로 동의 시각을 남김. 위 "브랜드 추가에는 아직 없음" 은 이걸로 해소.

### 회사 가입: 새 브랜드 만들기 · 기존 브랜드에 합류

- **정한 것 (수현)**: 가입 때 직책을 따로 고르게 하지 않고, 회사 가입 안에서 "새 브랜드 만들기"와 "기존 브랜드에 합류"로 나눔. 합류는 대표 권한 동의 · 2단계 인증 없이 요청만 보내고, 그 브랜드 owner · admin 이 수락하면 사원(권한 `manager`, 직함 `employee`)이 됨. 결정 기록은 policy/README, 상세는 policy/accounts · spec/onboarding.
- **한 것**: `complete_onboarding` 에 `p_org_join_id` 추가(마이그레이션 `20261217000300`, 인자가 늘어 옛 함수를 지우고 다시 만듦, pgTAP 079). 가입 화면 맨 위 탭으로 두 방식을 고르고, 합류는 내 이름 + 브랜드 검색 + 협업 조건 동의. 요청을 보내면 `/me/brand-pending`(승인 대기 안내, 수락되면 스튜디오 버튼).
- **내가 정한 것 (확인 필요)**: 사원 권한은 기존 `manager` 와 같게 둠(공고 게시 · 지원자 관리 가능 여부는 그 권한을 따름). 사원이 공고를 올려도 되는지 따로 막을지 수현이 정해 주세요.
- **남은 것**: 합류 요청이 브랜드 쪽 "받은 요청" 탭에 매니저 요청처럼 보임(이름만, 유형 개인). 요청이 들어와도 owner · admin 에게 알림은 안 감. 수락 전 `/studio` 에 들어가면 빈 화면(대기 안내로 보내지 않음). 거절되면 행이 지워져서 대기 화면에 요청이 없다고만 나옴(다른 브랜드에 다시 요청하는 길은 없음). 합류 사원이 브랜드를 만들 방법 없음(새 브랜드는 가입 때만).

### 브랜드 둘러보기: 목업 제거, 버튼은 준비 중

- **한 것**: `/brands` 목록에 섞여 나오던 목업 브랜드 24곳(`mockBrandDirectory`)을 빼고 DB 브랜드만 보여줌. 브랜드 랜딩의 "브랜드 둘러보기" 버튼은 이동하지 않고 누르면 "준비 중이에요" 문구를 보여줌 (`BrowseBrandsButton`).
- **정한 것 (수현)**: 브랜드 둘러보기는 일단 준비 중으로 둠.
- **남은 것**: `/brands` 주소 자체와 헤더 탭은 그대로 열려 있음(주소로 들어가면 DB 브랜드가 보임). `/brands/snacko` 같은 목업 브랜드 상세(`MOCK_ORGS`)와 `searchBrands.query` 의 `compareBrands` · `matchesBrandFilters` 는 아직 남아 있음.

### 검색·공유 메타데이터 (SEO)

- **한 것**: 사이트 대표 주소(`NEXT_PUBLIC_SITE_URL`, 없으면 Vercel 운영 주소) 를 `metadataBase` 로 두고, 랜딩 · 사전 신청 · 공고 상세 · 브랜드 · 크리에이터 화면에 canonical · 언어별 주소(hreflang, `x-default` = 한국어) · Open Graph · 트위터 카드를 붙임. 공유 이미지는 `app/[locale]/opengraph-image.tsx` 가 한국어 · 영어로 1200x630 PNG(로고 + 소개 문구, Pretendard)를 만들고, 한글 글리프 때문에 폰트를 `assets/fonts/` 에 둠. 공고 상세의 공유 설명은 브리프 앞 140자.
- **정한 것**: 한국어 공유 이미지는 접두사 없는 주소(`/opengraph-image`) 를 가리킴(`/ko/…` 는 307 이라 크롤러가 못 따라갈 수 있음). `openGraph` 를 직접 지정한 화면은 파일 기반 이미지를 상속받지 못해서 `pageMetadata` 가 이미지를 명시함.
- **남은 것**: 운영 도메인이 정해지면 Vercel 에 `NEXT_PUBLIC_SITE_URL` 을 넣고 재배포(빌드 때 박힘). 공고 · 브랜드마다 다른 공유 이미지(브랜드 로고 등) 는 하지 않음. sitemap 에 hreflang 은 아직 없음.

### 공고 찾기 금액 필터 삭제

- **정한 것 (수현)**: 공고 찾기(08) 필터에서 금액 범위(최소 · 최대, 달러 환산)를 뺌. 보수 방식(영상당 / 고정) 필터와 보수 높은 순 정렬은 그대로. 예전 주소의 `min` · `max` 쿼리는 무시됨.

### 비밀번호 보기 토글

- **정한 것 (수현)**: 가입 · 로그인 비밀번호 칸 오른쪽에 눈 아이콘. 누르면 입력한 비밀번호가 보이고 다시 누르면 가려짐. 칸마다 따로 동작. 같은 칸을 쓰는 비밀번호 재설정 화면에도 넣음 (`shared/ui/PasswordInput`).

## 2026-12-15

### 공고 영어 · 한국어 버전

- **정한 것 (수현, MVP)**: 공고 작성 화면에서 제목 · 브리프를 "English | 한국어" 탭으로 나눔. **둘 중 하나 이상**만 쓰면 게시됨 (처음엔 영어 필수로 만들었다가 수현이 "둘 중에 선택"으로 정정). 한 언어만 있으면 관리자가 공고 관리(A3)에서 빈 언어로 직접 번역을 올림. 사용자에게는 화면 언어의 버전, 없으면 다른 언어 버전. 자동 번역은 하지 않음.
- **정한 것 (문서 기준으로 정함)**: `jobs` 에 언어별 칸 `title_en` · `brief_en` · `title_ko` · `brief_ko` 와 출처(`en_source` · `ko_source`: brand / admin) 추가. 기존 `title` · `brief` 는 "대표 글"로 남겨 트리거가 채움(영어 있으면 영어) → 알림 · 채팅 · 지원 목록 등 한 버전만 쓰는 곳은 그대로 동작. 사용자는 대표 글을 직접 못 씀. 관리자 번역은 회사가 쓰지 않은 언어만, 게시 뒤 공고에도 가능, `set_job_translation` RPC 로 감사 로그에 남김. 기존 공고는 마이그레이션이 한글 여부로 언어 칸에 옮김. 검색은 두 제목 모두.
- **남은 일**: 마이그레이션 `20261215000100_job_lang_versions.sql` 을 로컬 `db:reset` · `test:db` · `db:types` 로 확인 (이 작업 환경에 Docker 가 없어 `database.ts` 는 손으로 맞춤). 지원서 질문 · 웜업 단계는 아직 한 버전만. ESLint 는 이 환경에서 실행 못 함.

### 공고 작성 화면 정리

- **정한 것 (수현)**: 공고 등록을 두 단계로 (1~4 공고 내용 → "다음" → 5 지원서 질문 · 6 웜업 · 동의 · 게시). 1인당 영상 수는 글자로 입력(`jobs.video_count_text`, 숫자만 쓰면 `video_count` 에도). 사용 권한 "직접 입력"(`usage_rights = custom` + `usage_rights_detail.text`, 협업 조건에도 담음). 기타 플랫폼은 플랫폼 칩 옆 "+ 기타" 버튼, 추가한 칸은 필수. 상시모집 규칙은 마우스를 올리면 보임. 안내 문구 몇 개 삭제(상시모집 회색 설명, 플랫폼 안내 2개, 지원서 질문 안내, 웜업 비워 둘 수 있다는 안내). 누를 수 있는 모든 것에 손가락 커서(`globals.css`).
- **바꾼 문구**: 웜업의 "활동 계정 등록은 … 지울 수 없어요" 가 무슨 뜻인지 모호하다는 의견 → "선정된 크리에이터는 웜업 전에 이 공고의 플랫폼마다 활동할 계정을 먼저 등록해요. 이 단계는 자동으로 들어가요" 로 바꿈.
- **추가 (수현)**: 얼굴 노출은 기본값 없이 직접 골라야 게시됨 (임시저장은 비워 둘 수 있게 `jobs.face_requirement` null 허용, 게시된 공고는 체크 제약으로 막음). 금액의 통화 단위 안내 · 영상 길이 버튼 안내 삭제. 버튼 줄 안내 글을 버튼 바로 왼쪽 한 줄로 줄임. 웜업 안내 박스 대신 섹션 제목 옆 ⓘ 에 마우스를 올리면 설명(활동 계정 = 크리에이터가 공고 플랫폼마다 계정 링크를 올리는 단계, 웜업 = 필요할 때만 넣는 선택).
- **추가 (수현)**: 샘플 영상 필수 여부도 기본값("예") 없이 직접 골라야 게시됨 (`jobs.sample_required` 도 임시저장은 null, 게시된 공고는 체크 제약).
- **남은 일**: 마이그레이션 `20261215000200_job_free_text_terms.sql` 로컬 확인(`db:reset` · `test:db` · `db:types`). 협업 조건 변경안은 영상 수를 숫자로만 받음(글자로 적은 공고도 변경할 때는 숫자).

### 사전 신청 중 회사 가입만 열기

- **정한 것 (수현)**: 사전 신청 모드(`NEXT_PUBLIC_PRELAUNCH_MODE=true`)를 유지한 채 `NEXT_PUBLIC_COMPANY_SIGNUP_OPEN=true` 를 켜면 회사 쪽만 열림. 크리에이터 · 매니저는 아직 사전 신청만.
- **열리는 화면**: 가입 · 로그인 · 비밀번호 찾기 · 온보딩 · 스튜디오 · 내 정보 · 메시지 · 알림 · 관리자 · 브랜드 · 공고 상세. 닫힌 채: 공고 목록 `/jobs`, 크리에이터 · 매니저 프로필, 사전 신청 폼(그대로 열려 있음). 열리면 헤더에 로그인 · 메뉴가 다시 나오고, 브랜드 랜딩의 버튼이 사전 신청 대신 가입으로 바뀜.
- **막는 방법**: 온보딩에서 회사만 고르게 하고, 크리에이터 · 매니저로 가는 주소는 역할 선택으로 돌려보냄. 서버 액션(`completeCreatorOnboarding` · `completeManagerOnboarding`)도 거절. 확인: 새 계정으로 화면 · 직접 호출 모두 막히고, 회사 가입은 프로필과 브랜드까지 만들어짐.
- **한계**: 막는 곳은 Next 서버뿐이라, 가입한 사람이 Supabase 에 `complete_onboarding` 을 직접 호출하면 역할을 크리에이터로 정할 수 있음(DB 는 모드를 모름). 필요하면 DB 쪽 스위치를 따로 둘 것.
- **남은 일**: 가입 화면 동의의 `/terms` · `/privacy` 페이지가 아직 없음(Claude 앱 스레드에서 작성 중). 열기 전에 필요. 사전 신청 모드 푸터는 약관 링크를 계속 숨김.
- 배포: Vercel 환경변수 `NEXT_PUBLIC_COMPANY_SIGNUP_OPEN=true` 추가 후 다시 배포(빌드 때 들어감).

## 2026-12-14

### 출시용 robots.txt · sitemap.xml, 랜딩 후기 문구

- **robots.txt**: 사전 신청 모드가 꺼지면 공개 화면은 열고(`Allow: /`), 로그인 뒤 화면(`/admin` `/studio` `/messages` `/me` `/notifications` `/managers` 등)·로그인·가입·`/api/` 는 막음. AI 학습·수집 크롤러 19종(GPTBot, ClaudeBot, CCBot, Google-Extended, Bytespider, PerplexityBot 등)은 사이트 전체를 막음. robots.txt 는 규칙을 지키는 봇만 따르므로 방화벽 봇 차단(수현 몫)이 같이 필요 ([policy/crawling](./policy/crawling.md)).
- **sitemap.xml**: 랜딩 · `/jobs` · `/brands` + 열린 공고 + 브랜드 페이지 + "검색엔진에 내 프로필 노출"을 켠 공개 크리에이터만(매니저 프로필 제외), 한국어·영어 주소 모두. 익명 클라이언트로 읽어 RLS 가 비공개·숨김 공고를 거르고, 1시간 캐시. 한 종류당 5,000개까지(두 언어 합쳐도 sitemap 한 파일 한도 5만 안). 5,000개를 넘기면 나눠서 내야 함.
- 사전 신청 모드의 본문은 그대로이고, 모드가 꺼져 있을 때만 새 본문이 나옴(예전엔 404).
- **랜딩 후기 문구**: 후기를 MVP 이후로 미뤘는데 크리에이터·브랜드 랜딩의 "안전한 협업" 섹션에 후기 항목이 남아 있었음. `REVIEWS_ENABLED` 가 꺼져 있는 동안 두 섹션에서 숨김(문구는 남겨 둠, 켜면 돌아옴).
- 확인: 로컬 DB 에서 sitemap 22개(고정 3 + 공고 3 + 브랜드 3 + 검색 노출 크리에이터 2, 두 언어)가 DB 수와 일치.
- **남은 일**: 배포 뒤 Google Search Console · 네이버 서치어드바이저에 sitemap 제출(dev-plan 배포 후 할 일). 페이지별 `hreflang` 대체 링크는 sitemap 에 넣지 않았음(필요하면 따로).

## 2026-12-13

### 보관 기간 정리: 샘플 링크 · 웜업 사진 · 증빙 · 연결 안 된 업로드

- **마이그레이션 `20261209002500_file_retention`**: 공고가 닫히면(직접 마감·마감일·정원 충족) 트리거가 샘플 링크 기록에 삭제 예정일을 걺(선정 안 된 지원 30일, 선정된 지원 90일). `purge_sample_links()` 가 예정일이 지난 링크 기록을 지우고 크리에이터에게 "이제 드라이브에서 그 파일을 지워도 돼요"(`application.sample_purged`)를 알림, pg_cron 매일 등록. 파일 정리 대상 함수 `due_file_cleanups`(웜업 사진 협업 종료 90일 뒤, 증빙 결정 90일 뒤) · `finish_file_cleanup` · `orphan_storage_objects`(24시간 넘게 어디에도 연결 안 된 업로드)는 service role 전용. pgTAP `075_file_retention` 14개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 파일 삭제는 `/api/cron/cleanup-files`(Vercel Cron 매일, `CRON_SECRET`)가 Storage API 로 함. 대상 목록은 DB 가 정하고, **파일을 지운 뒤에만** DB 의 경로 목록을 비움(지우다 실패하면 다음에 다시).
- 정한 것: 문서에는 Supabase Edge Function 이라고 돼 있었는데 메일 발송과 같은 이유로 **Next.js 서버 코드 + Vercel Cron**으로 함(별도 배포·시크릿 설정 없이 `CRON_SECRET` 하나). Vercel Hobby 는 크론 2개·하루 1번까지라 지금 2개(메일 재전송, 파일 정리)를 다 씀. 나중에 Supabase Edge Function 으로 옮기려면 `cleanupFiles()` 를 그대로 옮기면 됨.
- 확인: 로컬 Storage 에 실제 파일을 올려 확인 — 연결된 사진·새로 올린 사진은 남고, 연결 안 된 오래된 파일·90일 지난 증빙은 지워지고 DB 경로 목록이 비워짐, 두 번째 실행은 아무것도 안 함, 비밀값 없으면 401.
- 남은 것: 탈퇴 회원 파일 삭제는 탈퇴 기능이 없어서 아직. `refresh_admin_daily_stats`는 통계를 바로 집계하게 해서 만들지 않음. 공고 종료 때 알림(`application.sample_purged`)은 지원마다 한 번.
### 매니저 프로필 편집 (04)

- **마이그레이션 `20261209002400_save_manager_profile`**: `save_manager_profile` RPC(security invoker, 본인 행만) — 이름·언어(profiles)와 소속·유형·활동 국가·전문 분야(manager_profiles)를 한 트랜잭션으로 저장. pgTAP `074_save_manager_profile` 7개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 화면 `/me/manager-profile`(매니저만): 사진, 이름, 소속 에이전시(선택), 유형(개인 매니저 / 에이전시), 활동 국가, 사용 언어, 전문 분야. 프로필 카드의 "프로필 편집" 버튼이 여기로 감. 매니저 프로필 카드에 프로필 사진이 나옴.
- 사진 올리기·섹션 저장 카드·저장 상태 훅(`AvatarUploader`, `ProfileSection`, `useSectionSave`)을 크리에이터 편집에서 shared 로 옮겨 두 편집 화면이 같이 씀(동작 변화 없음).
- 남은 것: 브랜드 연결(`/me/brands`)은 이미 있음. 매니저 프로필은 계속 검색엔진에 올리지 않음(`noindex`).
### 알림·수신 동의 설정을 DB 와 연결

- **마이그레이션 `20261209002300_update_notification_setting`**: `update_notification_setting(key, value, 문서 버전, IP, 기기)` — 브랜드 의견 메일(progress 그룹 메일 켜기·끄기, 동의 없음), 공고·지원 소식(동의 `job_info_email` 기록 + activity · recommendation 그룹 메일을 같이 켜고 끔), 마케팅 이용(동의 `marketing_use` 기록). 동의 항목은 켜기·끄기마다 `consent_records` 에 한 줄(일시·문서 버전·출처 settings·IP·기기)이 쌓이고 지우지 않음. 관리자는 못 씀. pgTAP `073_update_notification_setting` 13개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 설정 화면(`/me/settings/notifications`)이 실제 계정은 DB 의 설정을 읽고 저장함(미리보기 역할은 목업). 메일 발송 규칙(`outbox_allows_email`)과 맞물림: 브랜드 의견 메일을 끄면 안 가고, 공고·지원 소식을 끄면(동의 철회) 채팅 요청 메일이 안 감.
- `LEGAL_DOCUMENT_VERSION` 을 shared/config 로 옮겨 가입과 설정이 같은 문서 버전을 남김.
- 정한 것(수현, 2026-12-13): **채팅 안 연락처 가림은 추후 결정으로 둠**(`docs/policy/README.md` 열린 결정에 후보 두 가지와 지금 상태를 적음). 지금은 정책 그대로(채팅 안 연락처는 가리지 않음).
- 남은 것: 설정 화면의 "푸시 알림"·"언어" 부분은 따로(이번 범위 아님), 동의 변경 알림 메일은 광고 메일을 시작할 때.

## 2026-12-10

### 메일 발송 (Resend)

- **마이그레이션 `20261209002200_email_outbox`**: `claim_email_outbox` · `finish_email_outbox`(service role 전용) — 보낼 줄 가져오기(동의·설정이 없으면 건너뜀, 멈춘 줄은 다시), 결과 기록(1분 → 5분 → 30분 재시도, 3번째 실패면 failed), 한 달 지난 줄 정리. pgTAP `072_email_outbox` 15개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 발송 코드: `shared/api/email/resend.ts`(Resend API, 키가 없으면 건너뜀) · `entities/notification` 의 `renderEmail`(한국어·영어, 인라인 스타일 HTML + 일반 글) · `dispatchPendingEmails`. 받은 채팅 요청·받은 브랜드 의견 액션이 끝난 직후 `after()` 로 바로 보내고, 안전망으로 `/api/cron/dispatch-notifications`(Vercel Cron 하루 1번, `CRON_SECRET` 필요)가 남은 줄을 다시 보냄. 비밀번호 변경 보안 알림 메일(`account.security`)은 대기열 없이 바로.
- 가입 인증·비밀번호 재설정 메일 템플릿(한국어·영어): `supabase/templates/`, 로컬 `config.toml` 에 연결. 클라우드는 대시보드에 붙여 넣기.
- 정한 것: Edge Function 대신 **Next.js 서버 코드**로 보냄(설정이 환경 변수만이라서, 정확한 이유는 NOTIFICATIONS 1-1장). 알림 설정 화면이 아직 목업이라 설정 행이 없으면 "켜진 것"으로 봄(채팅 요청 메일은 `job_info_email` 동의가 있어야 보냄).
- **켜는 법 (배포 때)**: ① Resend 에서 보내는 도메인 인증(SPF · DKIM) + API 키 ② Vercel 환경 변수 `RESEND_API_KEY`, `RESEND_FROM`(예: `COLLAPIA <noreply@도메인>`), `CRON_SECRET`(아무 긴 문자열, Vercel Cron 이 이 값으로 호출) ③ Supabase 대시보드 Authentication → SMTP 에 Resend(`smtp.resend.com`, 포트 465, 사용자 `resend`, 비밀번호 = API 키, 보내는 사람 = `RESEND_FROM`) 연결 ④ 같은 곳 Emails 에서 가입 확인·비밀번호 재설정 템플릿을 `supabase/templates/*.html` 내용으로 바꾸고 제목도 `config.toml` 과 같게. 키가 없으면 아무 메일도 안 나가고 대기열은 "건너뜀"으로 남음.
- 확인: 가짜 Resend 서버로 확인 — 동의 없는 크리에이터는 건너뜀(`not_allowed`), 동의 있으면 즉시 발송(제목·보내는 사람·재전송 방지 키·`List-Unsubscribe`), 크론 주소는 비밀값 없으면 401. Mailpit 으로 한국어·영어 비밀번호 재설정 템플릿 확인. 실제 Resend 로의 발송은 키를 넣은 배포에서 한 번 확인 필요.
- 남은 것: 알림 설정 화면을 DB 와 연결(지금은 목업이라 켜고 끄기가 저장되지 않음), 초대 메일(`org.invite_received` 메일), 같은 지원 하루 1통 규칙은 이미 DB 에 있음.

### 이용 한도: 지원·업로드 시간당 20건, 로그인·가입·비밀번호 찾기 IP 분당 5회

- **마이그레이션 `20261209002100_usage_limits`**: 지원(`apply_to_job`) 사용자당 시간당 20건(넘으면 `RATE_LIMITED`), 업로드 토큰 발급 사용자당 시간당 20건(`upload_requests` + `consume_upload_slot`, 오래된 기록은 `purge_old_logs` 가 지움). 제안(하루 30건)·메시지(분당 30건)·신고(하루 10건)·의견(하루 10건)·열람은 이미 있었음 → 정책의 이용 한도 표가 모두 구현됨. pgTAP `071_usage_limits` 8개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- `/api/uploads/sign` 이 토큰을 발급하기 전에 `consume_upload_slot` 을 부름. 한도를 넘으면 429 `RATE_LIMITED`, 화면에는 기존 "잠시 뒤 다시 시도" 업로드 실패 안내로 보임(보통 사용으로는 닿지 않아 따로 문구 안 둠).
- 로그인 · 가입 · 비밀번호 찾기 · 인증 메일 다시 보내기: IP 당 분당 5회(행동마다 따로)를 서버 액션에서 셈(`allowAuthAttempt`). **서버 인스턴스 메모리라 인스턴스마다 따로 셈**: 서버리스에서는 전체 합산 한도가 아니라 보조 장치이고, 실제 한도는 Vercel 방화벽 규칙(dev-plan 7-1 ② 로그인·가입·비밀번호 찾기 한도, ① 공개 페이지 IP 한도)이 맡음 → **배포 때 대시보드에서 설정 필요**.
- 정한 것: 공개 페이지 IP 한도(1분 60페이지)는 코드가 아니라 방화벽 규칙으로만 함(요청마다 DB 를 부르지 않기 위해, 정책도 처음 몇 주는 기록만).
- 이 브랜치는 Turnstile(#137)의 로그인·가입·비밀번호 찾기 액션 변경 위에 쌓음.

### Turnstile (봇 차단): 가입 · 로그인 · 비밀번호 찾기 · 인증 메일 다시 보내기

- 새 마이그레이션 없음. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` 가 있을 때만 위젯을 그리고 CSP(script·frame·connect)에 Cloudflare 를 엶. 키가 없으면 아무것도 안 바뀜(로컬·프리뷰는 그대로).
- 서버 액션(`signUpWithEmail`, `resendSignupEmail`, `logInWithEmail`, `requestPasswordReset`)이 토큰을 `captchaToken` 으로 Supabase Auth 에 넘기고, Supabase 가 Cloudflare 에 확인함(`captcha_failed` → "사람인지 확인하지 못했어요"). 토큰은 한 번만 써서 제출 뒤 위젯을 다시 풂.
- 정한 것: Supabase 의 CAPTCHA 는 가입·비밀번호 찾기만 고를 수 없고 **로그인도 함께 막음**이라 로그인 화면에도 위젯을 넣음(정책 문서는 가입·비밀번호 찾기만 적었음). 카카오 로그인은 해당 없음.
- **켜는 법 (배포 때)**: ① Cloudflare 에서 Turnstile 사이트를 만들어 사이트 키·시크릿 키 발급 ② Vercel 환경 변수 `NEXT_PUBLIC_TURNSTILE_SITE_KEY` ③ Supabase 대시보드 Authentication → Attack Protection → CAPTCHA 켜고 Turnstile 시크릿 키 입력 (dev · prod 따로). ②와 ③을 같이 해야 함: ③만 켜면 모든 로그인이 막히고, ②만 하면 위젯만 보임.
- 확인: 로컬 Supabase 에 Cloudflare 테스트 키(항상 통과)로 CAPTCHA 를 켜고 확인 — 토큰 없이 로그인·비밀번호 찾기는 거절, 토큰이 있으면 통과, CSP 에 Cloudflare 포함. 실제 위젯 렌더는 브라우저 + 실제 키로 배포 환경에서 한 번 확인 필요.
- 남은 것: 크리에이터 열람 한도의 "사람인지 확인(챌린지)"는 아직 임시 차단(이 위젯을 열람 한도 화면에 붙이는 건 따로), 사전 신청 폼은 기존 함정 입력칸·제출 속도 검사만.

### 관리자 · 회사 owner MFA (2단계 인증)

- 수현 결정: 관리자와 회사(owner)부터 MFA 를 건다. 인증 앱(TOTP) 6자리 숫자 방식.
- **마이그레이션 `20261209002000_admin_mfa`**: `private.is_admin()` 이 "admins 행 + 세션이 MFA 를 마침(aal2)"을 요구 → `is_admin` 을 쓰는 모든 관리자 정책·RPC(회원 처리, 연락처 열람, 샘플 보기, 통계, 공고·신고 처리 등)가 한꺼번에 MFA 를 요구함. MFA 전 관리자는 자기 `admins` 행만 읽게 해서(정책 변경) 인증 화면으로 보낼 수 있게 함. pgTAP `069_admin_mfa` 8개, 테스트 도우미 `authenticate_as` 는 aal2, `authenticate_as_aal1` 추가. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 화면: `/me/security`(인증 앱 등록: QR · 직접 입력 키 · 6자리 확인), `/login/mfa`(로그인 뒤 6자리 확인). 관리자 화면 7개와 회사 owner 화면 3개(브랜드 설정, 담당 매니저 관리, 인증 신청)는 MFA 를 안 마쳤으면 등록 상태에 따라 위 두 화면으로 보내고 끝나면 돌아옴. `requireMfa` 가드(entities/viewer). 미리보기 역할(가짜 계정)은 건너뜀. `safeNextPath` 를 shared 로 옮김.
- 정한 것: 회사 owner 는 **브랜드 설정 · 담당 매니저 관리 · 인증 신청**에서만 MFA 를 요구(공고 올리기·지원자 관리는 그대로). owner 는 앱 가드만이고(DB 는 안 막음), 관리자는 DB 도 막음. 브랜드 `admin` 역할·매니저는 요구하지 않음.
- **원격에서 할 일**: Supabase 대시보드 Authentication → MFA 에서 TOTP 의 enroll · verify 를 켜기(로컬은 `config.toml` 로 켬). 마이그레이션을 올리면 **기존 관리자는 `/me/security` 에서 인증 앱을 먼저 등록해야 관리자 기능을 씀**(등록 화면은 MFA 없이도 열림).
- 남은 것: 분실한 기기 복구(지금은 Supabase 대시보드에서 그 계정의 factor 를 지워야 함, 화면 없음), 등록 해제 화면, 복구 코드, 회사 owner 의 DB 쪽 강제.

### 스튜디오에서 숨김·수정 요청 사유 다시 보기

- 새 마이그레이션 없음: 등록자(그 브랜드 멤버)는 이미 `job_moderation` 을 읽을 수 있음. 스튜디오 공고 목록의 카드와 공고 상세에 "운영팀이 숨긴 공고예요 / 수정을 요청했어요"와 사유를 보여줌. 수정 요청은 "게시한 공고는 고칠 수 없어서 마감하고 고쳐서 새로 올려 달라"는 안내를 같이 보여주고, 공고를 마감하면 사라짐. 사유 없이 숨긴 공고(신고 처리로 숨김)는 "자세한 사유는 알림을 확인해 주세요".
- 남은 것: 숨김·수정 요청 알림에서 바로 공고로 가는 링크는 이미 있음. 지원자에게는 사유를 안 보여줌(내려갔다는 안내만).

### 크리에이터 프로필 열람 한도

- **마이그레이션 `20261209001900_creator_view_limits`**: `open_creator_profile(handle)` RPC + `can_view_full_creator` 변경. 인증된 회사·매니저가 지원·채팅 관계 없는 크리에이터의 프로필 전체를 읽으려면 **오늘(서울) 열람 기록**이 있어야 하고, 기록은 이 RPC 만 만들며 **하루 100명 · 1분 20명**을 넘으면 만들어 주지 않음 → 앱이 아니라 DB(RLS)가 한도를 지켜서 PostgREST 로 직접 읽어도 못 가져감. 같은 날 다시 보는 건 안 셈. 내 브랜드 공고에 지원했거나 열린 채팅방이 있는 크리에이터는 한도와 무관하게 읽음(정책의 "채팅 중인 크리에이터 안 셈" 반영). 누가 누구를 봤는지 `creator_profile_views` 에 남음. pgTAP `068_creator_view_limits` 14개(+ 030·040 테스트는 "프로필을 열면"으로 고침). **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 화면: 한도에 도달하면 프로필이 기본 정보 + "오늘 볼 수 있는 크리에이터 프로필을 다 봤어요" 안내.
- 정한 것: 정책의 "1분 20명 초과 → 사람인지 확인(챌린지)"는 봇 차단(Turnstile 등)이 아직 없어서 **임시로 막기**로 대신함. 챌린지·반복 시 계정 잠금·관리자 상향 요청은 봇 차단과 함께.
- 남은 것: 비공개(`is_public` 끈) 크리에이터는 한도에 도달한 회사에게 404 로 보임(기본 정보도 못 읽기 때문). 검색 50페이지 한도는 이미 있음. 이 한도는 초안 값(출시 전 확정).

### 신고된 샘플 영상 보기 (A5)

- **마이그레이션 `20261209001800_view_reported_sample`**: `view_reported_sample(reportId, reason)` RPC — 관리자만, **협업 분쟁(신고 대상이 collaboration)** 이 접수된 지원의 샘플만, 사유 필수(200자)·관리자당 시간당 20회, 열 때마다 감사 로그(`report.view_sample`: 누가·언제·어떤 지원·왜). 평소에는 관리자도 `application_samples` 를 직접 못 읽음(브랜드 멤버·지원자만). `report_has_sample`(service role 전용)로 신고 목록에 "샘플 보기" 표시. 팀 메모는 열지 않음. pgTAP `067_view_reported_sample` 12개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 샘플이 붙는 신고는 협업 분쟁(협업 → 지원 → 샘플). 지원 단계에서 바로 신고하는 길은 아직 없어서(신고 대상에 지원이 없음) 선정 전 지원의 샘플은 신고로 열 수 없음. 샘플이 여러 개면 링크를 모두 보여줌.
- 남은 것: 관리자 MFA(aal2) 확인은 MFA 등록 화면과 함께(연락처 열람과 동일).

### 정지 계정의 공고 숨김

- 정책의 "정지 = 쓰기 차단 + 공개 프로필·공고 숨김" 중 남아 있던 공고 쪽을 구현. 공개 프로필(크리에이터·매니저)은 이미 `is_profile_active` 로 숨고 있었음.
- **마이그레이션 `20261209001700_hide_suspended_jobs`**: 공고 공개 조건에 "올린 사람이 정지 아님" 추가(`jobs_select`), 지원·제안(`apply_to_job`, `send_offer`)도 막음, 브랜드 게시 중 공고 수·최근 공고 시각에서 뺌(정지·해제 때 트리거가 다시 셈). 정지가 풀리면 공고가 그대로 돌아옴(`hidden_at` 을 건드리지 않음). pgTAP `066_hide_suspended_jobs` 9개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 공고를 숨기는 기준은 **올린 사람(`posted_by`)** 이 정지됐는지. 같은 브랜드의 다른 멤버 공고는 그대로. 이미 지원해 진행 중인 협업·채팅은 건드리지 않음(공고 상세는 지원자·협업 상대에게 계속 보임).
- 남은 것: 정지한 계정이 진행 중인 협업·채팅 처리 정책(지금은 쓰기 차단만).

### 공고 상세 조회 기록 (화면에 안 보임)

- 수현 결정: 조회수는 **넣되 화면에 보여주지 않음**, 나중에 회사(그 브랜드 멤버)만 열람(이건 나중에). 정책 `accounts.md` 조회수와 결정 기록에 반영. 통계(A6) 공고 성과의 조회·지원 전환 열은 뺌.
- **마이그레이션 `20261209001600_job_views`**: `job_views` 테이블(읽는 권한 없음) + `record_job_view` RPC. 로그인한 사람만, 같은 공고는 하루(서울) 1번, 그 브랜드 멤버·숨긴·임시저장 공고는 안 셈. 공고 상세에서 클라이언트 컴포넌트가 열 때 한 번 호출. pgTAP `065_job_views` 7개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 남은 것: 회사 열람 화면·집계 RPC, 오래된 기록 정리(보관 기간 미정).
- **논의 필요 (수현)**: "공고에 카테고리 입력"과 "단건인지만 토글"을 어떻게 할지(아래 질문) 정해야 구현 시작. 통계의 "유형별 공고"는 그 결과에 맞춰 다시 바꿈.

### 관리자 통계(A6) DB 연결

- 실제 관리자 계정은 `/admin/stats` 에서 DB 집계를 봄. 미리보기 역할은 목업 그대로.
- **마이그레이션 `20261209001500_admin_stats`**: `admin_stats(from, to)` RPC (관리자만, 개수·비율만) 한 번으로 날짜별 가입·공고·지원·선정·인증 브랜드 누적, 합계, 크리에이터 전환 흐름, 가입 경로, 첫 응답 평균, 유형·플랫폼·국가 분포, 채팅·운영, 수신 동의 비율, 공고 성과 상위를 돌려줌. 날짜는 서울 기준, 관리자 계정은 회원으로 안 셈. pgTAP `064_admin_stats` 9개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 공고에는 카테고리가 없어서 "카테고리별 공고"를 **공고 유형별**(캔버스·단건·리뷰)로 바꿈. 기간의 "오늘"은 서울 기준(목업은 목업 날짜).
- 남은 것: 공고 성과의 **조회·지원 전환은 조회수를 안 모아서 "—"** 로 나옴 (열린 결정). 수신 동의 비율은 전체 회원 대비 현재 동의한 비율. 선정 수는 지금 선정 상태인 지원 기준.

### 관리자 대시보드(A1) DB 연결

- 실제 관리자 계정은 `/admin` 에서 DB 숫자를 봄. 미리보기 역할은 목업 그대로. 새 마이그레이션 없음.
- 처리할 일 · 현황 카드는 각 관리 화면(인증·공고·회원·신고·의견함)의 목록에서 만들어 두 화면의 숫자가 맞음 (`buildAdminDashboard` 를 목업과 같이 씀). 흐름(새 가입·공고·지원·선정·열린 채팅방)은 기간(서울 기준 오늘 0시부터)으로 개수만 세고, 관리자 계정은 가입자로 안 셈. 최근 처리 기록은 감사 로그의 경고·정지(회원 관리와 신고 처리)·인증 승인 10건.
- 이 브랜치는 회원 관리(#128) 위에 쌓음(정지 검토 대상을 회원 목록에서 가져옴).
- 남은 것: 경고 3회 정지 검토·"보수를 못 받았어요" 분쟁은 각 목록이 채워지는 만큼만 나옴, 통계(A6)는 아직 목업.

## 2026-12-09

### 관리자 회원 관리(A4) DB 연결

- 실제 관리자 계정은 `/admin/users` 에서 DB 의 회원(관리자 계정 제외)을 보고 처리함. 미리보기 역할은 목업 그대로.
- **마이그레이션 `20261209001400_moderate_user`**: `moderate_user` RPC — 경고 / 정지(7일·30일·기간 없음) / 정지 해제 / 인증 취소(그 회원이 속한 인증된 브랜드의 배지 취소, 승인된 신청은 `revoked`), `reveal_user_contact` RPC — 사유 필수·관리자당 시간당 20회·`contact_reveal_logs` 기록, `admin_user_facts`(service role 전용) — 이메일·가입 경로·활동 수. 목록의 이메일은 `mark@●●●.com` 처럼 가려서 내려보냄. 처리 이력은 `user_warnings` + `audit_logs`(`user.*`, 신고로 정지한 `report.suspend`) 에서 합쳐 읽음. pgTAP `063_moderate_user` 25개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 직접 처리하면 사유를 회원 알림에 그대로 보냄(신고 처리는 신고자 보호 때문에 보내지 않음). 정지 해제는 알림 없음.
- 남은 것: 관리자 MFA(aal2) 확인은 MFA 등록 화면이 없어 아직 안 검(연락처 열람 정책의 "MFA 를 마친 관리자만"). 정지된 계정의 공개 프로필·공고 숨김 미구현. 경고 3회 정지 검토의 대시보드(A1) 연결은 A1 에서.

### 관리자 공고 관리(A3) DB 연결

- 실제 관리자 계정은 `/admin/jobs` 에서 DB 의 모든 공고(임시저장 포함)를 보고 처리함. 미리보기 역할은 목업 그대로.
- **마이그레이션 `20261209001300_moderate_job`**: `moderate_job` RPC (관리자만) — 문제 없음 / 수정 요청 / 숨김 / 숨김 해제 / 삭제, 모두 감사 로그. 처리 사유·수정 요청 표시·"문제 없음" 시각은 `job_moderation` 에 둠 (jobs 는 누구나 읽어서 거기 두지 않음, 그 브랜드 멤버와 관리자만 읽음). 숨기면 등록자에게 사유와 함께, 지원자에게는 "공고가 내려갔어요" 알림. 삭제는 협업이 시작된 공고는 막고(숨김을 쓰도록 안내) 등록자·지원자에게 알림. 숨김 해제 때 마감일이 지났으면 마감으로. pgTAP `062_moderate_job` 17개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검토 필요는 읽을 때 계산함: 제목·브리프의 전화번호·이메일·메신저 아이디, 보수 0원 (정규식, 초안), "문제 없음"을 누른 뒤에 접수된 신고만 다시 검토 사유가 됨. 정규식은 `entities/admin/model/jobModeration.ts` 에 있어 다듬을 수 있음.
- 확인한 것: 게시한 공고는 고칠 수 없으므로(2026-12-09) "수정 요청"은 등록자에게 "마감하고 고쳐서 새로 올려 달라"는 알림이 감. 알림 4종(`job.edit_requested`·`job.hidden`·`job.deleted`·`job.taken_down`) 한국어·영어 문구 추가.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 목록(검토 필요 사유: 이메일·메신저, 신고)과 서버 액션 확인 — 회사 계정 호출 FORBIDDEN, 임시저장·이미 숨긴 공고 INVALID_TRANSITION, 사유 없는 숨김 거절, 수정 요청·숨김·해제·삭제 반영과 알림·감사 로그. typecheck·lint·check:messages·test:db·build 통과.
- 남은 일: 회원 관리(A4), 대시보드(A1), 통계(A6). 숨긴 공고 사유를 등록자가 스튜디오에서 다시 보는 화면(지금은 알림으로만).

### 예약 작업(pg_cron) 등록 (10단계 일부)

- **마이그레이션 `20261209001200_scheduled_jobs`**: pg_cron 을 켜고 6개를 등록함 (시각은 UTC). 매시간: `close_expired_jobs`(마감일 지난 공고 닫기 + 지원자 알림), `expire_chat_requests`(14일 지난 채팅 요청), `expire_agreements`(조건서·변경안, 7단계에서 만든 함수), `lift_expired_suspensions`(기간 정지 해제, 신고 처리 PR). 매일: `expire_rolling_applications`(상시모집 90일 무응답 지원 만료 + 이력 + 샘플 삭제 예정 + 새 알림 `application.expired`), `purge_old_logs`(7일 지난 크리에이터 찾기 열람 기록). pgTAP `061_scheduled_jobs` 11개. **원격 DB 적용 필요 (`supabase db push --remote`), Supabase 의 Database → Extensions 에서 pg_cron 이 켜져 있어야 함**. 돌았는지는 `cron.job_run_details` 에서 확인.
- 정한 것: 후기 공개(`process_reviews`)는 후기가 MVP 이후라 만들지 않고 등록하지 않음 (켤 때 함께). 채팅 요청 "하루 전 알림"(`chat_request.expiring`)은 아직 없음.
- 남은 예약 작업: Edge Function 으로 하는 파일 정리(`purge-warmup-photos`, `cleanup-files`), 샘플 링크 기록 삭제 `purge_sample_links`, 관리자 통계 뷰 `refresh_admin_daily_stats`, 알림 outbox 재처리(메일).
- 검증: 로컬 DB 에서 `cron.job` 6개 등록, 각 함수를 테스트에서 직접 실행해 확인. typecheck·lint·check:messages·test:db 통과.

### 로그인한 뒤 보던 화면으로 돌아오기

- 변경: 위 "정한 것"의 "로그인한 뒤 보던 공고로 돌아오게 함"을 했음. 로그인은 원래 `next` 를 받았는데 대부분의 화면이 `/login` 만 붙여 보냈음.
- 로그인이 필요한 화면 23곳이 보던 주소를 `next` 로 붙여 보냄 (`loginHref`). 공고 상세의 "로그인하고 지원하기"는 지원 화면으로, "저장"은 그 공고로, 헤더의 "로그인"과 신고 창의 로그인 링크는 지금 보는 화면으로. 이미 로그인한 사람이 로그인 화면을 열면 가려던 곳(없으면 홈)으로 보냄. `next` 는 같은 사이트 안의 경로만 받음 (`//evil` 은 홈).
- 검증: 로컬에서 비로그인(미리보기 역할 guest)으로 화면마다 `/login?next=…` 로 가는 것, 공고 상세·헤더 링크, 로그인 서버 액션이 `next` 로 보내는 것과 `//evil.example` 을 홈으로 돌리는 것을 확인. typecheck·lint·build 통과.
- 정한 것 (수현): 새로 가입한 사람은 보던 화면으로 돌려보내지 않고 온보딩 뒤 메인(홈)으로 보냄. 가입 링크·인증 메일·온보딩에 `next` 를 잇지 않음.
- 확인 방법: 로컬·Preview 에서 아무 쿠키 없는 요청은 비로그인이 아니라 미리보기 역할이 적용되므로 `collapia-preview-role=guest` 를 씀.
- 남은 일: 가입 → 이메일 인증 → 온보딩을 거치는 새 사용자는 보던 공고로 돌아오지 않고 온보딩 뒤 홈으로 감 (가입 링크·인증 메일·온보딩에 `next` 를 이어 줘야 함). 로컬·Preview 에서 아무 쿠키 없는 요청은 비로그인이 아니라 미리보기 역할이 적용되므로 확인할 때 `collapia-preview-role=guest` 를 씀.
### 매니저 프로필(04) DB 연결

- 확인한 것: 실제 매니저 계정의 프로필 링크(`/managers/<uuid>`, 헤더·브랜드 페이지의 담당 매니저·공고 상세의 담당 매니저)가 있었는데 화면은 목업만 읽어서 404 였음.
- 이제 uuid 매니저는 DB 에서 읽음 (마이그레이션 없음). 누구나 보는 것: 이름·소속·유형·활동 국가·언어·전문 분야와 **연결된** 대행 브랜드 (멤버 목록은 RLS 로 브랜드 멤버에게만 보여서 연결된 브랜드 slug 만 service role 로 읽음, 브랜드 페이지의 담당 매니저와 같은 공개 정보). 본인에게만: 연결 요청 중인 브랜드와 내 공고(임시저장·게시 중)는 로그인 세션(RLS)으로 읽어 Suspense 안에서 붙임. 정지된 계정·매니저가 아닌 id 는 404. 목업 매니저는 그대로.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 비로그인은 연결된 브랜드만, 본인은 연결 요청 중 브랜드와 내 공고까지 보임, 없는 id·크리에이터 id 는 404. typecheck·lint·build 통과.
- 남은 일: 프로필 편집(`/me/profile` 링크만 있음), 브랜드 추가·연결 요청 화면은 이 PR 범위 밖.

### 크리에이터 찾기(06) DB 연결

- 실제 인증 회사·매니저 계정은 `/creators` 에서 DB 의 크리에이터를 검색함. 미리보기 역할은 목업 그대로.
- **마이그레이션 `20261209001100_search_creators`**: `search_creators` RPC (인증 브랜드 멤버만, "찾기 노출"(is_public)을 켠 활성 크리에이터의 기본 정보만, 키워드·카테고리·플랫폼(등록한 SNS 계정 기준)·국가·언어·얼굴 노출 필터, 20명씩, 범위를 넘은 페이지는 마지막 페이지), `count_creators` (모바일 필터의 "n명 보기", 숫자만), 공통 필터 `private.found_creators`, 열람 기록 `creator_search_log`. 정책의 "하루 50페이지"를 서울 날짜 기준으로 적용해 넘으면 `RATE_LIMITED`, 화면은 안내 문구를 보여줌 (n명 보기는 한도에 세지 않음). pgTAP `059_search_creators` 15개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 검색(전체·카테고리·키워드), 크리에이터 계정 접근, 50페이지 한도 안내를 확인. typecheck·lint·check:messages·test:db·build 통과.
- 남은 일: 프로필 전체 열람 하루 100명·분당 20명 한도와 열람 기록(`creator_profile_views`), 크리에이터 찾기 속도 제한(분당), `creator_search_log` 오래된 행 정리 (10단계 예약 작업).

### 정한 것 (수현)

- 브랜드 페이지의 후기는 로그인한 사람에게만 보이게 함 (공고·브랜드 정보는 그대로 공개). 10단계에서 적용, policy/feedback-and-reviews 와 결정 기록에 반영.
- 공고는 누구나 보지만 지원은 로그인해야 함. 지금도 지원 화면(로그인으로 보냄)·서버 액션·`apply_to_job` RPC 모두 로그인이 필요한 것을 확인함. 10단계에서 다시 확인하고, 로그인한 뒤 보던 공고로 돌아오게 함 (지금은 `/login` 으로만 보냄).

### 관리자 신고 처리(A5) DB 연결 (10단계 관리자 작업 일부)

- 실제 관리자 계정은 `/admin/reports` 에서 DB 의 신고를 보고 처리함. 미리보기 역할은 목업 그대로.
- **마이그레이션 `20261209001000_resolve_report`**: `resolve_report` RPC (관리자만, 열린 신고만, 메모 필수 500자). 기각·경고(`user_warnings`)·정지(7일·30일·기간 없음)·공고 숨김(`jobs.hidden_at`)·후기 숨김. `reports.outcome` 열 추가. 신고 대상에서 경고·정지 받을 계정과 관련 공고를 찾는 `private.report_subject` 와 관리자 화면용 `report_subjects`(service role 만). 기간 정지 해제 `private.lift_expired_suspensions()` (pg_cron 등록은 10단계 예약 작업 때). pgTAP `058_resolve_report` 19개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 처리 메모는 신고자에게만, 신고당한 사람에게는 경고·정지 사실만 알림. 브랜드 쪽 대상은 그 일을 한 계정이 경고·정지를 받음. policy/reports-and-sanctions 와 결정 기록에 반영.
- 신고된 내용은 해당 부분만: 메시지는 신고된 것과 앞 2개, 대화방은 신고 전 마지막 3개, 공고·브랜드·크리에이터 소개는 앞 300자, 후기는 별점과 내용.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 관리자 화면과 서버 액션을 HTTP 로 확인. 공고 숨김 → 공고 상세 404, 7일 정지 → 대상 `suspended`, 신고자 알림에 메모 표시, 크리에이터 호출 → FORBIDDEN, 이미 처리한 신고 → "이미 처리된 신고", 후기 아닌 신고에 후기 숨김 → 쓸 수 없는 처리. typecheck·lint·check:messages·test:db·build 통과.

- 변경 (수현 요청): 숨긴 공고의 상세는 404 대신 "운영팀이 숨긴 공고예요" 안내 화면을 보여줌. 브랜드 멤버·지원자는 공고를 그대로 보고 위에 숨김 안내가 붙음. 숨김 여부만 service role 로 읽음 (`readJobIsHidden`, 공고 내용은 읽지 않음). 없는 공고는 그대로 404. 검색엔진용 메타는 게시 중인 공고만이라 숨긴 공고는 노출되지 않음.

### 남은 일 (신고 처리)

- 샘플 보기(`view_reported_sample`)는 아직 목업. DB 신고 대상에 지원(application)이 없어서, 콘텐츠 무단 사용 분쟁에서 지원 샘플을 어떻게 이을지 정해야 함.
- 정지된 계정의 공개 프로필·공고 숨김(정책 "정지: 공개 프로필·공고 숨김")은 아직 안 함. 지금은 쓰기만 막힘.
- 대시보드(A1)의 미처리 신고 수·경고 3회 정지 후보, 회원 관리(A4)의 경고 수는 아직 목업.

### 신고 · 분쟁 접수 DB 연결

- 신고하기(공고·크리에이터 프로필·채팅방·후기)와 협업 "문제 신고"(분쟁)가 실제 대상이면 `reports` 에 저장됨. 지금까지는 성공으로 보이지만 저장되지 않았음. 목업 대상은 그대로.
- **마이그레이션 `20261208000600_submit_report`**: 신고를 RPC `submit_report` 로만 받음 (ADR-0013, 직접 insert 권한·정책 제거). 대상이 있고 볼 수 있는지(채팅방은 참여자만, 자기 자신은 안 됨), 분쟁은 그 협업의 당사자(크리에이터 또는 그 브랜드 멤버)인지, 사유가 맞는지(분쟁 사유는 분쟁에만), 기타·분쟁은 설명이 있는지 검사. 하루 10건 한도는 기존 트리거. 화면에 있던 대상(대화방 `conversation`, 분쟁 `collaboration`)과 분쟁 사유(`unpaid`·`terms_mismatch`·`content_misuse`)를 enum 에 더함. pgTAP `048_reports` 14개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 화면 값 → DB 값: 채팅 신고는 대화방 단위(`message` → `conversation`), 브랜드는 `organization`, 사유 이름(`fraud` → `scam` 등). 크리에이터 신고는 프로필 주소로 크리에이터 id 를 찾음.
- 정한 것: 접수 확인 알림은 운영팀이 확인한 뒤 보냄 (자동 알림 없음, policy 의 "3영업일 안 접수 확인"). 신고당한 사람에게는 알리지 않음.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션을 HTTP 로 호출. 공고·크리에이터(주소)·채팅방 신고 저장, 남의 채팅방·없는 협업 → NOT_FOUND, 11번째 → RATE_LIMITED. typecheck·lint·prettier·test:db·build 통과.

### 남은 일

- 관리자 신고 처리 화면(A5)은 아직 목업 (10단계 관리자 작업 때 `reports` 읽기·처리).

### 관심 공고 저장 · 공고 상세 마감 버튼

- 공고 상세의 "관심 공고 저장"이 실제 크리에이터·공고면 `saved_jobs` 에 저장·해제됨 (본인 행만, RLS). 처음 상태를 서버가 읽어 넘기고, 누르면 바로 바뀌고 실패하면 되돌림. 지금까지는 화면 안에서만 바뀌었음. 회사·매니저는 저장할 수 없음.
- 공고 상세의 회사·매니저용 "마감" 버튼이 아무 동작이 없었음 → 내 공고 목록에서 쓰던 `CloseJobButton`(확인 창 + `close_job` RPC, 진행 중 지원자에게 알림)을 그대로 씀. 게시 중일 때만 보임. 버튼 너비를 맞추려고 `ConfirmActionButton` 에 `className` 을 더함.
- 마이그레이션 없음.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션을 HTTP 로 호출. 저장 → 행 1개·상세의 `aria-pressed=true`, 다시 저장 → 그대로 1개, 회사가 저장 → FORBIDDEN, 해제 → 0개, 다른 브랜드가 마감 → NOT_FOUND, 마감 → closed, 다시 마감 → INVALID_TRANSITION. typecheck·lint·build 통과.
- 관심 공고 목록 화면은 명세에 없어서 만들지 않음 (저장은 마감 하루 전 알림 `job.deadline_soon` 대상, 10단계 예약 작업).

### 후기 표시 DB 연결

- 브랜드 페이지(03)의 크리에이터 → 브랜드 후기, 크리에이터 프로필(06-1)의 브랜드 → 크리에이터 후기, 브랜드 둘러보기(17) 카드의 후기 수·평균이 실제 공개 후기를 보여줌. 목업 브랜드·크리에이터는 그대로.
- **마이그레이션 `20261209000100_review_lists`**: 읽기 전용 `security definer` 함수 3개 (`list_org_reviews`, `list_creator_reviews`, `org_review_stats`). 후기에 붙는 공고 이름·상대 이름은 지원·협업 행에 있어 방문자가 직접 읽을 수 없어서, 공개된·숨기지 않은 후기의 보여줄 칸만 돌려줌 (보수 응답 없음). 크리에이터 후기는 함수 안에서 `can_view_full_creator` 로 프로필 전체를 볼 수 있는 사람만. pgTAP `049_review_lists` 10개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 보안 기준(001_security_baseline, SECURITY 3장 "anon 에게 execute 회수")은 그대로 두고 함수는 `authenticated` 에게만 열었음. 비로그인 방문자도 봐야 하는 브랜드 후기·카드 통계는 서버가 service role 로 이 함수를 부름 (함수가 공개 칸만 돌려줘서 노출 범위는 같음). 크리에이터 후기는 보는 사람이 누구인지가 중요해서 로그인 세션으로 부름.
- 검증: 로컬에서 hana 의 캔버스 협업을 만들어 양쪽 후기를 공개한 뒤 빌드한 `next start` 로 확인. 브랜드 페이지는 비로그인도 후기·공고 이름을 봄, 둘러보기 카드 "후기 1개", 크리에이터 프로필의 브랜드 후기는 인증 브랜드·본인만 보고 비로그인·다른 크리에이터·미인증 브랜드는 못 봄. typecheck·lint·test:db·build 통과.

### 남은 일

- 한쪽만 쓴 후기를 종료 14일 뒤 공개하는 예약 작업 `process_reviews()` (10단계 pg_cron).
- 07 웜업 단계 템플릿.

### 브랜드 기본 웜업 템플릿 (07 · 브랜드 설정)

- 브랜드 설정(`/studio/brands/[orgId]/settings`)에 "기본 웜업 템플릿" 섹션 추가 (spec/creator-management "브랜드 설정에 추가"). owner · admin 이 07 과 같은 편집기로 고쳐 `warmup_templates` 에 저장. 매니저는 읽기만.
- 공고 등록(07)의 "브랜드 기본 템플릿 불러오기"가 저장한 템플릿을 불러옴. 저장한 적이 없거나 목업 브랜드면 기본 항목 4개.
- **고친 것**: 코드의 기본 웜업 항목이 정책(하루 이용 시간·좋아요·팔로우·리포스트 4개)과 달리 "프로필 세팅·첫 3일 시청·첫 영상 업로드" 3개였음 → 정책대로 4개로 바꿈.
- 정한 것: 목표 수치는 단계 설명 글에 적음 (숫자 칸 없음, policy 에 "화면·DB 작업 때 정함"으로 남아 있던 것). 예시 수치를 넣어 두고 회사가 고침. 인증은 사진.
- 웜업 단계 편집기·모양·한도·기본 항목을 `entities/job` 으로 옮겨 07 과 브랜드 설정이 같이 씀 (entities 끼리는 import 할 수 없어서 플랫폼 목록이 있는 job 에 둠).
- **마이그레이션 `20261209000200_warmup_template_admin_only`**: 템플릿 저장 RLS 를 멤버 → owner · admin 으로 (API 3-10 👑 와 맞춤, 읽기는 멤버 모두). pgTAP `049b_warmup_templates` 5개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 확인. 설정 화면에 기본 4개, 저장 전 불러오기 → null(기본 4개 사용), 매니저 저장 → FORBIDDEN, 빈 제목 → 칸 오류, owner 저장 → DB 저장, 매니저가 07 에서 불러오기 → 저장한 단계, 매니저의 설정 화면은 읽기 전용. typecheck·lint·check:messages·check:rls·test:db·build 통과. 로컬 DB 를 한 번 `db reset` 함 (지난 후기 확인용 데이터가 예전 테스트를 깨서).

### 의견 보내기 · 관리자 의견함(A7) DB 연결 (9단계 일부)

- 의견 보내기(PC 플로팅 버튼·모바일 메뉴)가 `service_feedback` 에 저장됨 (본인 행만, 하루 10건은 DB 트리거). 스크린샷은 비공개 버킷 `feedback-attachments` 에 올리고(웜업·채팅과 같은 업로드 흐름, 재인코딩·EXIF 제거) 경로를 저장. 보낸 사람은 다시 읽을 수 없고 운영팀만 봄. 내 폴더 경로만 받음.
- 내 의견(`/me/feedback`)이 DB 에서 읽힘. 내부 메모는 컬럼 권한으로 안 읽힘.
- 관리자 의견함이 DB 에서 읽힘 (내부 메모 때문에 관리자 확인 뒤 service role, 스크린샷은 5분 서명 URL). 상태·내부 메모·답변이 저장됨.
- **마이그레이션 `20261209000300_feedback_admin_rpc`**: `update_feedback`(상태·메모), `reply_to_feedback`(답변 + 보낸 사람 알림 `feedback.replied` + `audit_logs`). 관리자만. pgTAP `051_service_feedback` 11개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 답변은 의견 하나에 하나 (DB `reply` 칸 하나). 다시 쓰면 바뀜. 화면의 답변 목록은 0~1개로 보임.
- 인증 배지(도메인 메일 코드)는 메일 발송(Resend, 10단계)이 필요해서 이번에 하지 않음. 서류 인증·관리자 승인은 다음.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 업로드 → 의견 보내기 → 관리자 처리 → 보낸 사람 확인까지 HTTP 로 호출. 남의 업로드 경로·남의 complete → 거절, 관리자 화면 스크린샷 200 image/webp, 크리에이터가 처리 시도 → FORBIDDEN, 답변 알림 `/me/feedback`·감사 로그 3건, 보낸 사람은 답변은 보고 내부 메모는 못 봄, 11번째 → RATE_LIMITED. typecheck·lint·check:messages·check:rls·test:db·build 통과.

### 인증 배지 신청 DB 연결 (9단계, 서류 인증)

- 인증 배지 신청(05)이 실제 브랜드면 `verification_requests` 에 저장되고 브랜드가 "확인 중"(`pending`)이 됨. 사업자등록증·기타 증빙 → 관리자 검토. 지금까지는 성공으로 보이지만 저장되지 않았음. 미리보기 역할은 그대로 목업.
- 증빙 파일은 비공개 버킷 `verification`(관리자만 읽음)의 `{브랜드 id}/` 에 올림 (업로드 흐름 같음, 이미지 재인코딩·PDF 확인). 그 브랜드 멤버만 토큰을 받고 complete 도 멤버인지 확인.
- 신청할 브랜드는 화면에 적은 브랜드 이름으로 내 브랜드 중에서 찾음 (화면은 그대로). 없으면 "내가 연결된 브랜드의 이름을 적어 주세요".
- **마이그레이션 `20261209000400_submit_verification`**: 신청을 RPC `submit_verification` 으로만 받음 (직접 insert 권한·정책 제거). 멤버만, 이미 인증됨·처리 중 신청이 있으면 막음, 증빙 경로는 그 브랜드 폴더만, 사업자등록증은 파일 필요·기타 증빙은 설명이나 파일 필요. 신청 행 + 브랜드 `pending` 을 함께 씀. pgTAP `052_verification_submit` 10개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 정한 것: 도메인 이메일 인증은 인증 코드 메일(Resend, 10단계)이 있어야 해서 실제 계정에는 "메일 인증은 준비 중, 사업자등록증이나 기타 증빙으로" 안내. "인증된 브랜드의 초대"는 신청이 아니라 내 브랜드에서 초대를 받는 길이라 신청 방법에서 빠짐.
- 채팅 첨부와 인증 증빙의 파일 검증·정리를 `shared/api/uploads/document.server` 로 합침 (채팅 첨부 업로드 다시 확인함).
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 HTTP 로 호출. 다른 브랜드의 업로드 토큰·complete → 거절, 메일 인증 → 준비 중 안내, 내 브랜드가 아닌 이름 → 칸 오류, 가짜 경로 → 다시 올려 달라는 안내, 신청 → 행 저장·브랜드 pending, 다시 신청 → "이미 확인 중". 채팅 첨부(이미지·PDF·가짜 PDF) 다시 확인. typecheck·lint·check:messages·check:rls·test:db·build 통과.

### 남은 일

- 관리자 인증 승인(A2) DB 연결 (승인·반려·추가 자료 요청, 신청자 알림, 감사 로그, 배지·게시 제한 반영) — 다음 PR.

### 관리자 인증 승인(A2) DB 연결 (9단계)

- A2 인증 승인 화면이 실제 신청을 읽음 (증빙 버킷이 관리자 전용이라 관리자 확인 뒤 service role, 증빙은 5분 서명 URL). 신청자·브랜드·도메인·게시 중 공고 수·브랜드 신고 수를 붙임.
- 승인·반려·추가 자료 요청·자동 승인 사후 확인·배지 취소가 저장됨. 승인 체크리스트는 서버에서 다시 확인. 실제 신청은 화면이 넘긴 상태가 아니라 DB 상태로 검사.
- **마이그레이션 `20261209000500_review_verification`**: `review_verification` RPC (관리자만, 전이 검사, 사유 필수 검사, 브랜드 배지·상태 반영, 신청자 알림, `audit_logs`). 승인 → 브랜드 verified(미인증 게시 제한·크리에이터 찾기 제한이 풀림), 반려 → rejected(다시 신청 가능), 배지 취소 → unverified. 신청 상태에 `revoked` 를 더함. **추가 자료 요청을 받은 브랜드가 다시 제출하면 새 신청이 아니라 그 신청에 방법·증빙을 더하고 확인 중으로 돌림** (`submit_verification` 수정). pgTAP `053_verification_review` 16개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 알림 문구: 인증 반려·추가 자료 요청·배지 취소 (`verification.rejected` · `needs_info` · `revoked`).
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 신청(실제 파일 업로드) → 관리자 목록·증빙 열기 → 회사 계정의 처리 시도 FORBIDDEN → 체크리스트 없이 승인 → 칸 오류 → 추가 자료 요청(알림 `/me/verify`) → 다시 제출(같은 신청, 증빙 2개) → 승인(화면 상태가 오래돼도 DB 상태로 처리) → 브랜드 verified·브랜드 페이지 배지·알림 문구 확인. typecheck·lint·check:messages·check:rls·test:db·build 통과.

### 남은 일

- 9단계: 도메인 이메일 코드 인증(메일 발송 10단계 뒤), 관리자 MFA.

### 공고 임시저장을 한 번에 (dev-plan 1-3)

- 공고 임시저장이 공고 행 → 질문 지우고 넣기 → 웜업 단계 지우고 넣기를 앱에서 순서대로 쓰다가 중간에 실패하면 반쯤 저장된 채로 멈췄음 (5단계 TODO). RPC `save_job_draft` 하나로 바꿔 한 트랜잭션으로 씀.
- **마이그레이션 `20261209000600_save_job_draft`**: `security invoker` 라 새 권한을 주지 않고 지금의 RLS(그 브랜드 멤버만)·컬럼 권한을 그대로 씀. 게시 중인 공고는 임시저장으로 고칠 수 없음(NOT_FOUND, 지금과 같음). 빠진 칸은 기본값. pgTAP `054_save_job_draft` 8개 (잘못된 질문 하나면 공고 행도 남지 않음). **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션으로 임시저장(캔버스 자동 질문 2개 + 직접 질문 1개 + 웜업 1개) → 다시 저장(질문·웜업 통째로 바뀜) → 게시(open) → 게시된 공고를 임시저장 → NOT_FOUND. typecheck·lint·check:rls·test:db·build 통과.
- 남은 일: 크리에이터 프로필 저장도 같은 방식으로 묶기 (5단계 TODO, `creatorProfileDb`).
### 번역 보기를 MVP 이후로 (수현)

- 정한 것 (수현): 사용자 글 "번역 보기"(채팅 메시지·공고 본문·지원서 답변)는 MVP 이후로 미룸. `shared/config/features.ts` 의 `TRANSLATION_ENABLED = false` 로 세 버튼을 그리지 않게 함 (코드는 남김, 켜면 다시 보임). UI 언어(한국어·영어)는 그대로. policy/language-and-translation·결정 기록·dev-plan 6-1 에 적음.
- 확인 필요: dev-plan 6-1 에 "관심 공고 저장(버튼과 목록)은 MVP 이후" 로 적혀 있었는데, #106 에서 공고 상세의 저장 버튼을 DB 에 연결했음 (이 결정을 놓침). 저장 목록 화면은 없음. 버튼을 남길지 숨길지 정해야 함.
- 검증: typecheck·lint·build 통과. 번역 버튼은 플래그만 보고 그리지 않음 (훅 규칙 때문에 바깥 컴포넌트에서 거름).

### 크리에이터 프로필 저장을 섹션마다 한 번에 (dev-plan 1-3)

- 프로필 편집(02)의 기본 정보·SNS 계정·협업 경험·포트폴리오 저장이 앱에서 행을 하나씩 지우고·고치고·넣다가 중간에 실패하면 반쯤 저장된 채로 멈췄음 (5단계 TODO). 섹션마다 RPC 하나로 바꿔 한 트랜잭션으로 씀.
- **고친 버그**: 포트폴리오 링크 칸(`external_url`)은 고치는 권한이 없는데(컬럼 권한) 예전 코드는 저장할 때마다 이 칸까지 고쳐서, 저장된 포트폴리오가 하나라도 있으면 포트폴리오를 다시 저장할 때 "permission denied" 로 실패했음 (로컬에서 재현). 이제 제목만 바뀐 항목은 고치고, 주소가 바뀐 항목은 지우고 새로 만듦.
- **마이그레이션 `20261209000700_save_creator_profile`**: `save_creator_basic_info` · `save_social_accounts`(찾기용 플랫폼 목록도 함께) · `save_creator_experiences`(연결 계정도 함께) · `save_portfolio_items`. 모두 `security invoker` (지금의 RLS·컬럼 권한 그대로). 반환값은 { 임시 id: 새 id }. pgTAP `055_save_creator_profile` 13개 (하나라도 잘못되면 앞의 고침도 되돌림, 다른 크리에이터가 내 행을 못 건드림). **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션으로 네 섹션 저장 → DB 확인, 포트폴리오 제목만 바꾸기(예전에 실패하던 경우) → 성공, 주소 바꾸기 → 새 항목. typecheck·lint·check:rls·test:db·build 통과.
### 관심 공고 저장 버튼 숨김 (수현)

- 정한 것 (수현): 관심 공고 저장은 원래 결정(dev-plan 6-1)대로 MVP 이후. #106 에서 연결한 공고 상세의 저장 버튼을 `shared/config/features.ts` 의 `SAVED_JOBS_ENABLED = false` 로 숨기고, 저장 여부 조회도 하지 않음. 저장 액션·`saved_jobs` 는 남김 (켤 때 저장 목록 화면을 함께 만든다). 위의 "확인 필요"는 이것으로 정리됨.
- 검증: typecheck·lint·build 통과, 공고 상세에 저장 버튼이 없음.

## 2026-12-08

### 사전 신청 모드 (출시 전, `feat/pre-registration`)

- **정한 것**: 첫 배포는 랜딩 + 사전 신청 폼 두 개(`/pre-register/creator`, `/pre-register/brand`)만. 나머지 화면은 지우지 않고 `NEXT_PUBLIC_PRELAUNCH_MODE=true` 일 때 proxy 가 언어별 랜딩으로 307 리다이렉트. 헤더는 로고·언어 버튼만(로그인·메뉴·역할 미리보기 없음, 쿠키도 안 읽어 랜딩이 완전 정적), 푸터의 약관·처리방침 링크 숨김, 랜딩 CTA 는 사전 신청으로. robots.txt·sitemap.xml 은 이 모드에서만 열린 주소만 내놓고, 모드가 꺼져 있으면 지금처럼 404.
- 사전 신청은 회원 계정과 별도 테이블 `creator_pre_registrations`·`brand_pre_registrations`(마이그레이션 `20261208000100`). anon·authenticated 에 넣기(컬럼 지정)만 주고 읽기·고치기·지우기는 없음. 동의 시각·생성 시각은 트리거가 서버 시간으로 채움. 같은 이메일은 unique 위반(23505)을 "이미 신청된 이메일이에요" 안내로 바꿈.
- 봇 거르기: 함정 입력칸(채우면 성공처럼 응답) · 폼 연 뒤 3초 안 제출 거절 · IP 당 10분 5회(서버 인스턴스 메모리라 인스턴스마다 따로 셈, TODO). 엣지 레이트리밋(Vercel 방화벽)은 출시 준비 때.
- 기업 폼의 크리에이터 유형·예상 인원·캠페인 수·모집 방식은 필수로 둠("미정"·"아직 없음"·"기타" 선택지가 있어서). 동의 문구 버전 `pre-register-2026-12-08`.
- 검증: typecheck·lint·format·check:rls·check:messages, 빌드 두 번(모드 켜고·끄고) 통과. 모드 켠 서버에서 리다이렉트·robots·sitemap·폼 검증·함정 칸 응답을 확인. **마이그레이션은 어느 DB 에도 적용하지 않았고** pgTAP `070_pre_registrations` 는 돌려 보지 못함. `database.ts` 의 두 테이블 타입은 생성 형식대로 손으로 넣었으니 로컬 DB 에 적용한 뒤 `npm run db:types` 로 다시 만들 것.

### 사전 신청: 최신 dev 반영 · "표준" 빼기 (수현)

- 최신 `dev`(랜딩 탭 PR #93 머지 포함)를 합침. 랜딩 파일은 dev 버전을 기준으로 두고 사전 신청 모드 변경(CTA · 안내 문구 · 링크 숨김)만 그 위에 남김. 충돌은 `CreatorConditionsSection` import 한 줄.
- 변경: 화면 문구의 "표준 협업 조건" → "협업 조건" (ko 10곳, en 대응 문구 10곳의 "standard" 제거)과 코드 주석. "표준 양식"(조건 동의 안내) · "표준 조항 요약"(조건서 소제목)은 다른 말이라 그대로 둠. `docs/`(정책 · 약관 · ADR)의 같은 표현은 아직 그대로.

### 방문 통계: Google Tag Manager 추가 (수현)

- `NEXT_PUBLIC_GTM_ID`(운영에는 `GTM-KHDNT945`)가 있을 때만 locale 레이아웃에 GTM 을 `next/script` afterInteractive 로 넣음(새 패키지 없음, 랜딩 정적 렌더링 유지). 같은 조건에서만 CSP 에 구글 도메인을 염(SECURITY 9장).
- 사전 신청이 완료되면 dataLayer 에 `pre_register_submit`(`role` 만) 을 보냄. GTM 에서 이 이벤트를 GA4 이벤트로 연결해야 GA 에 보임.
- 논의 필요: GA 쿠키를 쓰므로 개인정보처리방침에 적어야 함. 사전 신청 동의 안내(수집 항목은 폼 입력값)와는 다른 내용이라 거기에는 넣지 않음. 쿠키 동의 배너가 필요한지(해외 방문자 · GDPR)도 출시 전에 정할 것.

### 남은 일 (사전 신청)

- 로컬 `db:reset` → `test:db` → `db:types` 로 확인한 뒤 클라우드(dev → prod)에 적용. 적용 전에는 폼을 보내면 "문제가 생겼어요"가 나옴.
- 배포 환경변수 `NEXT_PUBLIC_PRELAUNCH_MODE=true` (Vercel Production). 사전 신청 목록은 Supabase 대시보드(service role)에서 봄.
- 논의 필요: 크리에이터 히어로 제목("모집 중인 UGC 캠페인에 바로 지원하세요")이 출시 전에는 맞지 않음. 기업 폼 머리말 "BRAND" 는 요청대로 넣었지만 DESIGN 3장의 영문 대문자 라벨 금지와 부딪힘(자간·대문자 변환 없이 표시). 사전 신청 모드에서 약관·처리방침 페이지를 열지 여부.
### 랜딩: 크리에이터 / 브랜드 · 매니저 탭 (12-07 작업, 시안 https://claude.ai/artifact/6G82FMgvf73bMBK3fDxFZi)

- 랜딩을 "크리에이터예요" / "브랜드 · 매니저예요" 탭으로 나눔. 예전 공용 섹션(Hero·Flow·Conditions·Board·Trust·Cta)은 삭제.
- 크리에이터 탭: 히어로 → 가치 → "팔로워보다 중요한 건 콘텐츠예요"(이용 방법 바로 앞, 신규 크리에이터 진입장벽 해소) → 이용 방법 4단계 → 조건표 → 신뢰 → CTA.
- 정한 것 (수현): 랜딩 조건표는 보수 · 모집 인원 · 플랫폼 · 영상 길이 · 얼굴 노출 5줄만. dev 와 합칠 때 dev 쪽 조건표(마감·언어·국가·배송 추가)와 충돌해 5줄 쪽을 남김.
- 브랜드 탭: 히어로 → 가치 → 이용 방법 → 광고 표기 · 계약 안내 → 인증 배지 · 후기 → CTA(가입 / 브랜드 둘러보기 `/brands`).
- 확인 필요: 브랜드 탭의 "광고 표기와 계약이 필수예요" 문구가 같은 날 dev 의 결정(광고 표기 규칙을 화면에서 뺌, 조건 동의는 정식 계약서가 아님)과 어긋남. 문구를 바꿀지 정해야 함.
- 변경 (수현): 브랜드 탭 해당 섹션을 "표준 협업 조건 안내"로 바꿈. 광고 표기 문구는 빼고 "계약/계약서" 대신 "표준 협업 조건". 크리에이터 탭 신뢰 섹션의 협업 조건 항목도 같은 기준으로 고침.

### 7단계: 선정 → 조건 확인 DB ([ADR-0021](./adr/0021-collaboration-agreement-and-ad-disclosure.md), [policy/collaboration-agreement](./policy/collaboration-agreement.md))

- **DB 마이그레이션 2개**: `20261207000200` 은 협업 단계에 `agreement`(조건 확인)를 더함(새 enum 값은 같은 트랜잭션에서 쓸 수 없어 파일을 나눔). `20261207000300` 은 `brand_identities`(브랜드당 한 행)·`collaboration_agreements`(조건서, 변경안도 한 행씩)·`collaborations.end_reason` 과 RPC(`save_brand_identity`, `accept_agreement`/`decline_agreement`, `propose_agreement_change`/`respond_agreement_change`/`withdraw_agreement_change`).
- 선정(`change_application_status`)이 이제 신원정보가 없으면 막고(`VALIDATION_FAILED`/`identity`), 협업을 바로 시작하지 않고 `agreement` 단계로 만들며 공고 값으로 채운 조건서(브랜드 신원정보 스냅샷 포함)와 크리에이터 `agreement.requested` 알림을 만듦. 크리에이터가 동의하면 `active`(장기는 `warmup`)로 넘어감.
- 기한 지난 조건서 정리 `private.expire_agreements()` 는 만들기만 하고 pg_cron 등록은 계획대로 10단계.
- 앱: 신원정보 저장·조회를 DB 에 연결(조회는 `entities/collaboration/server` 로 나눠 클라이언트 번들에 서버 코드가 안 들어가게 함). 목업 브랜드(핏플랜)는 목업 신원정보 유지. 선정 때 서버가 신원정보 없음을 돌려주면 입력 창 안내로 바꿔 보여줌.
- 검증: 로컬 DB(`db:reset`)에 적용, pgTAP 새 파일 `035_agreements` 와 `030` 수정분 포함 9개 파일 143개 통과, `db:types` 재생성, typecheck·lint·check:rls·check:messages·build 통과. (12-07 에는 Docker 가 응답하지 않아 검증하지 못했고, 오늘 Docker 를 다시 켜서 돌림.)

### 남은 일

- **직접 필요**: 이 두 마이그레이션을 클라우드 `collapia-dev` 에 적용(`supabase db push`).
- 크리에이터 쪽 조건 확인 화면(동의·거절·변경 요청)과 브랜드 쪽 조건 변경 화면을 새 RPC 에 연결. 지금 화면은 목업 데이터.
- `expire_agreements` pg_cron 등록(10단계).

### 정한 것: 조건 동의는 정식 계약서가 아님 (수현, [policy/collaboration-agreement](./policy/collaboration-agreement.md#무엇인가))

- 표준 협업 조건 동의는 조건을 확인·기록하는 양식이고 정식 계약서를 대신하지 않음. 필요하면(금액이 크거나 권리 양도·세금계산서 발행 등) 당사자끼리 따로 계약서를 쓰라고 안내.
- 화면: 조건서(`AgreementTermsView`, 크리에이터 동의 카드·회사 협업 상세)의 당사자 고지 아래에 안내 한 줄, 공고 게시 고지(`brandTerms.notice.body`)에 한 문장. 문서: 정책·결정 기록·ADR-0021 변경 기록·약관 제15조 5항(이후 항 번호 하나씩 밀림)·명세(creator-management).
- 논의 필요: 문서·화면이 여전히 "협업 계약", "이 계약의 당사자" 라고 부름. "조건 확인"·"협업 조건"으로 용어를 바꿀지는 출시 전 변호사 검토 때 함께 정하면 좋겠음.

### 나중에 할 일 추가 (수현, [dev-plan 6-2](./dev-plan.md#6-2-나중에-할-일-2026-12-08-수현))

- 협업 조건 용어 정리("협업 계약" → "협업 조건" 등)와 `messages` 를 화면·기능 위치별 파일로 나누기.

### 7단계: 크리에이터 내 협업(16) · 협업 상세(15) 조건 확인 DB 연결

- 로그인한 크리에이터(uuid)의 협업 목록·상세를 DB 에서 읽음(`entities/collaboration/server`): 조건서(지금 조건 = 마지막으로 동의된 버전, 동의 전이면 처음 조건서, 신원정보 스냅샷), 변경안 기록, 활동 계정·웜업 단계, 활동 계정 링크, 그 브랜드와의 채팅방, 내 후기 여부. 미리보기 역할·목업 협업(`c-101` …)은 목업 그대로.
- 조건 동의·거절을 `accept_agreement`/`decline_agreement` RPC 에 연결. 활동 계정 단계 제목은 DB 에 플랫폼 값만 있어 메시지(`collabs.accountStep`)로 만듦.
- 검증: typecheck·lint·prettier·test:db(143)·build 통과, 임베드 select 를 캐스트 없이 타입으로 확인(`jobs.title` 이 null 가능이라 처리). **화면을 실제 계정으로 눌러 보지는 못함**: 로컬 Supabase 의 REST 이미지(`postgrest:v17.1`)를 받지 못해 로컬 API 가 뜨지 않음(Supabase CLI v2.120 → 업데이트 필요해 보임). 지금 로컬은 DB 만 띄워 둠.

### 남은 일

- 실제 협업에서 아직 저장되지 않는 것: 웜업·활동 계정 제출, 조건 변경 제안·응답·거두기, 후기. 다음 PR 에서 조건 변경(양쪽)부터 RPC 에 연결.
- 브랜드 쪽 14 크리에이터 관리(`listCollaborations`·`getCollaborationById`)는 아직 목업.
- 로컬 Supabase CLI 업데이트 뒤 실제 계정으로 선정 → 조건 확인 → 동의 화면 흐름 확인.

### 로컬 Supabase API 가 안 뜨던 원인

- CLI 버전 문제가 아니었음. `collapia-dev` 를 link 할 때 CLI 가 받아 둔 캐시 `supabase/.temp/rest-version`(git 무시 파일)에 `v17.1` 이 적혀 있었는데, 그 태그의 PostgREST 이미지가 없어서 로컬 API 를 띄우지 못했음. 이 파일을 `rest-version.bak` 으로 옮기니 CLI 기본 버전으로 전체 스택이 뜸. 다시 link 하면 같은 파일이 생길 수 있으니 같은 오류가 나면 이 파일부터 확인.
- 변경: PR #90 은 이걸로 실제 세션 확인을 함. 시드 회사가 creator1 을 선정 → creator1 로그인 쿠키로 `/me/collaborations` 와 상세를 열어 조건서·신원정보 스냅샷·"정식 계약서 아님" 안내·활동 계정/웜업 단계 표시를 확인 → 동의 뒤 "웜업 중" 으로 바뀜.

### 7단계: 조건 변경(제안·응답·거두기) DB 연결

- 실제 협업(uuid)의 조건 변경 액션을 `propose_agreement_change`·`respond_agreement_change`·`withdraw_agreement_change` RPC 에 연결. 권한과 어느 쪽인지(브랜드·크리에이터)는 RPC 가 판단하고, 화면이 넘긴 기록으로 하는 사전 검사(대기 중 변경안, 바꾼 것 없음, 거절된 같은 내용 7일)는 오늘 날짜로 그대로 둠. 목업 협업은 저장하지 않음.
- 기한(3일)이 지났는데 아직 정리되지 않은 변경안은 읽을 때 "만료"로 보여줌 (정리 예약 작업은 10단계).
- **고친 것**: 조건 변경 입력의 한도가 공고와 달랐음(영상 1~100개, 길이 5~600초). 공고·DB 와 같은 **영상 1~50개, 길이 1~90초**로 맞춤([policy/jobs-and-applications](./policy/jobs-and-applications.md#공고)). 이전에는 이 범위를 넘는 값이 화면 검사를 통과해도 RPC 에서 막혔을 것.
- 검증: 로컬에서 creator1 이 보수 변경을 제안 → 상세에 대기 중 변경안 표시 → 시드 회사가 동의 → 버전 1 → 2, 지금 보수 20,000 → 30,000 으로 표시. 화면 버튼은 직접 누르지 않고 같은 RPC 를 같은 인자로 불러 확인. typecheck·lint·prettier·check:messages·test:db(143)·build 통과.

### 남은 일

- 브랜드 쪽 14 크리에이터 관리가 아직 목업이라, 브랜드가 실제 협업의 변경안을 내거나 응답하는 화면 경로는 14 를 DB 에 연결한 뒤에 열림. 다음 PR.
- 실제 협업의 웜업·활동 계정 제출과 후기는 아직 저장되지 않음.

### 7단계: 14 크리에이터 관리 DB 연결 (읽기)

- 로그인한 회사·매니저(uuid)는 내가 멤버인 브랜드들의 협업을 DB 에서 읽음(`listBrandCollaborations`·`getBrandCollaboration`). 크리에이터 쪽과 같은 읽기 함수에 브랜드 필터를 더하고, 브랜드면 팀 메모(`application_notes`)도 붙임. 후기 여부는 내 쪽 방향(브랜드 → 크리에이터)으로 봄: 공개 전 후기는 쓴 사람만 읽혀서, 같은 브랜드의 다른 멤버가 쓴 건 공개 뒤에 보임.
- 이로써 브랜드도 실제 협업에서 조건 변경을 내고 응답할 수 있음 (#91 의 액션이 브랜드 경로도 이 함수로 찾음).
- **고친 것**: 조건 확인 RPC 들이 회사에게 보내는 알림 링크가 `/studio/creators/<협업 id>` 인데 그 경로가 없었음(404). `/studio/creators/[id]` 를 추가해 목록을 보여주고 그 협업의 상세 패널을 열게 함.
- 검증: 로컬 실제 세션(시드 회사)으로 `/studio/creators` 와 `/studio/creators/<id>` 를 열어 협업·팀 메모·변경 기록(버전 2)·신원정보·"정식 계약서 아님" 안내 표시, `[id]` 는 상세 패널이 열린 채로 렌더됨을 확인. typecheck·lint·prettier·check:messages·test:db·build 통과.

### 남은 일

- 14 의 처리 버튼(단계 승인·보완 요청·활동 시작·협업 종료)과 채팅 걸기, 양쪽 후기, 크리에이터의 웜업·활동 계정 제출은 아직 목업 액션. RPC(`review_warmup_step`·`activate_collaboration`·`end_collaboration`·`submit_warmup_step`·`submit_review`)는 이미 있음. 웜업 인증 사진은 업로드(`warmup-proofs`)가 필요해서 따로.
- 주의: 실제 협업에서 크리에이터의 웜업 제출은 지금 "성공"으로 보이지만 저장되지 않음(목업 액션이 협업을 찾게 됐기 때문). 다음 PR 에서 바로 연결.

### 7단계: 협업 단계 처리 DB 연결 (웜업 제출 · 승인 · 활동 시작 · 종료)

- 크리에이터의 활동 계정·웜업 제출이 실제 협업에서 `submit_warmup_step` 으로 저장됨 ("내 프로필 계정 링크에도 추가" 포함). 위의 "성공으로 보이지만 저장 안 됨" 문제 해결. 동의 여부도 화면 값 대신 DB 의 조건서 상태로 검사.
- 회사·매니저의 단계 승인·보완 요청(`review_warmup_step`), 활동 시작(`activate_collaboration`), 협업 종료(`end_collaboration`)가 실제 협업에서 저장됨. 실제 협업은 협업을 다시 읽지 않고 RPC 가 권한·단계를 DB 값으로 검사. 목업 협업은 지금처럼 화면 값으로 검사만.
- 실제 협업의 날짜(제출일·시작일·종료일·응답일)는 목업 기준일 대신 서울 오늘(`collaborationToday`).
- 정한 것: 인증 사진이 필요한 단계는 업로드가 생길 때까지 실제 협업에서 낼 수 없다고 안내("준비 중")함. 거짓 성공보다 나음.
- 검증: 사용자의 dev 서버가 3000 에 떠 있어 두 번째 dev 서버는 띄우지 않고, 시드 크리에이터·회사 세션으로 액션이 부르는 것과 같은 RPC 를 순서대로 호출: 잘못된 링크 → 칸 오류, 이른 활동 시작 → 거절, 제출 → 소셜 계정 추가, 사유 없는 보완 요청 → 거절, 보완 요청 → warmup, 다시 제출 → review, 승인 → 활동 시작 → 종료, 두 번 종료 → 거절. 알림 링크 확인. 화면 버튼을 눌러 보지는 않음. typecheck·lint·prettier·check:messages·build 통과.

### 남은 일

- 웜업 인증 사진 업로드(`warmup-proofs`, 아바타처럼 서명 URL → 검증·재인코딩) — 다음 PR.
- 후기(`submit_review`)와 선정 크리에이터 채팅 걸기는 아직 목업. 후기 기간 계산(`canWriteReview`)도 아직 목업 기준일.

### 7단계: 웜업 인증 사진 업로드

- 크리에이터가 웜업을 제출할 때 아직 안 올린 사진을 `warmup-proofs`(비공개)에 올리고 그 경로를 `submit_warmup_step` 에 넘김. 프로필 사진과 같은 흐름: `/api/uploads/sign`(kind `warmup`, 협업 id) → Storage 직접 업로드 → `/api/uploads/complete` 가 매직 바이트 확인 후 긴 변 2048px webp 로 다시 만들어(EXIF 등 메타데이터 제거) 새 경로에 저장하고 원본 삭제. 토큰은 Storage 정책상 그 협업의 크리에이터만 받음. complete 는 service role 을 쓰기 전에 로그인한 사람이 그 협업의 크리에이터인지 확인.
- 회사·매니저의 14 상세에서 인증 사진이 실제 썸네일로 보임 (읽을 때 서명 URL 10분, 누르면 새 탭). 목업은 지금처럼 자리 표시.
- 정한 것: 인증 사진 한 장 최대 5MB (버킷 설정과 같게. 화면은 10MB 로 안내하고 있었음 → 변경). 업로드·검사 코드는 `shared/api/uploads/image.*` 로 공용화하고 아바타도 같은 함수를 씀.
- 지난 PR 의 "인증 사진 단계는 준비 중" 안내는 없앰.
- 검증: 로컬 Supabase 환경으로 빌드해 `next start`(3100)를 띄우고 시드 세션으로 확인. 다른 크리에이터·회사의 업로드 토큰 요청 → 거절, 이미지 아닌 파일 → INVALID_IMAGE 로 거절·삭제, 6MB → TOO_LARGE, 실제 사진(3000×1500 jpeg + EXIF) → 2048×1024 webp·EXIF 없음, 다른 크리에이터의 complete → 거절, 그 경로로 제출 → 단계 저장·review, 회사 화면에 서명 URL 이 있고 열면 200 image/webp. 화면에서 파일을 직접 골라 보지는 않음. typecheck·lint·prettier·check:messages·build 통과.

### 남은 일

- 확인 필요: `/studio/creators/[id]` 를 처음 열 때 서버 로그에 "Date.now() while prerendering" 오류가 한 번 찍힘 (Supabase 세션 읽기 안). 화면은 정상(200)이고 이 PR 전 `dev` 에서도 똑같이 나옴. 따로 고침.
- 후기(`submit_review`)·선정 크리에이터 채팅 걸기 연결, 후기 기간 계산의 목업 기준일.
- 연결되지 않은 업로드 파일 정리(`cleanup-files`)와 종료 90일 뒤 인증 사진 삭제(`purge-warmup-photos`)는 10단계 예약 작업.

### 7단계: 후기 · 선정 크리에이터 채팅 걸기 DB 연결

- **DB (마이그레이션 `20261208000200_start_chat_with_selected`)**: ADR-0020 길 2 의 "선정한 크리에이터에게 방을 여는 함수"가 없어서 새로 만듦. `start_chat_with_selected(협업 id, 첫 메시지)`: 그 브랜드 회사·매니저만, 미인증 브랜드도, 수락 없이 `active` 방(origin `application`) + 첫 메시지 + 크리에이터 알림 `chat.started`. 이미 열린 방이면 CONFLICT, 차단된 방이면 FORBIDDEN, 대기 중인 프로필 요청 방은 그대로 연다. pgTAP `045_selected_chat` 11개. API·알림 문서에 반영. **원격 DB 적용 필요 (`supabase db push`)**.
- 14 의 "채팅" 버튼이 실제 협업에서 이 함수를 부르고, 열린 방으로 가는 링크를 받은 방 id 로 바꿈.
- 후기(`submit_review`)가 실제 협업에서 저장됨. 양쪽 다 쓰면 바로 공개, 보수 응답은 크리에이터 것만 저장. 화면의 보수 응답 `pending` 을 DB 값 `not_yet` 으로 바꿔 넘김 (값 이름이 달랐음).
- 후기 기간: 실제 협업은 읽을 때 DB 규칙(활동 중이거나 종료 후 14일 안)으로 `reviewWindowOpen` 을 정함. 목업은 지금처럼 목업 기준일로 계산.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션을 HTTP 로 직접 호출. 채팅: 빈 메시지·크리에이터·다른 브랜드 거절, 회사가 열면 방·메시지·알림 생성, 다시 열면 CONFLICT. 후기: 보수 응답 없는 크리에이터 거절, 한쪽만 쓰면 비공개(`not_yet` 저장), 양쪽 다 쓰면 공개, 종료 15일 뒤 거절. typecheck·lint·prettier·check:messages·check:rls·test:db·build 통과. 화면 버튼은 직접 누르지 않음.
- 로컬 DB 를 `db reset` 해서 지난 테스트 협업은 없어지고, 시드 지원(hana → 캔버스 공고)으로 새 협업을 만들어 씀.

### 남은 일

- 채팅 화면(11)은 아직 목업이라, 새로 열린 방이 `/messages/<id>` 에 보이지 않음. 채팅 DB 연결 때 함께.
- 기존 채팅 요청 알림 링크가 없는 경로를 가리킴: `send_chat_request` 는 `/me/messages/<id>`, `respond_to_chat_request` 는 `/studio/messages/<id>` (실제 경로는 `/messages/<id>`). 채팅 DB 연결 때 마이그레이션으로 고침.
- 7단계 협업 쪽 목업 액션은 이것으로 모두 DB 에 연결됨. 알림 화면에 `chat.started` 문구는 알림 화면 연결 때 추가.

### 7단계: 채팅(11) DB 연결

- 로그인한 실제 계정은 대화 목록·대화방을 DB(`conversations`·`messages`·`conversation_reads`)에서 읽음. 미리보기 역할은 그대로 목업. 열린 방과 대기 중인 요청만 보이고, 거절·만료된 요청은 뺌. 안 읽은 수는 내가 마지막으로 읽은 뒤 상대 쪽이 보낸 메시지. 시스템 메시지(지원·상태 변경·제안)는 지원마다 상태를 따라가서 "이전 → 다음"을 채움. 오른쪽 패널의 진행 중 공고는 그 브랜드 공고의 지원(취소·만료 제외)과 응답 전 제안.
- 액션: 메시지 보내기(`send_message`), 채팅 요청 수락·거절(`respond_to_chat_request`), 차단·해제(`block_conversation`·`unblock_conversation`), 방을 열면 읽음(`mark_conversation_read`, 새 기능 `mark-conversation-read`).
- "지금" 시각: 렌더 중에 시계를 읽지 않도록 페이지가 요청 시점에 정해 목록·요청 바에 넘김 (실제 계정은 서울 지금, 미리보기는 목업 시각).
- **마이그레이션 `20261208000300_chat_notification_links`**: 채팅 요청·수락 알림 링크가 없는 경로(`/me/messages/…`, `/studio/messages/…`)였던 것을 `/messages/…` 로 고치고, 이미 보낸 알림 링크도 바꿈. pgTAP 040 에 2개 추가. **원격 DB 적용 필요 (`supabase db push`)**.
- **고친 것 (지난 PR 에서 미뤄 둔 오류)**: DB 를 읽는 화면마다 서버 로그에 "Date.now() while prerendering" 이 찍히던 원인은 Supabase 클라이언트가 세션 만료를 확인하며 시계를 읽는 것. Next 16.3 즉시 이동 검사의 프리렌더 중에 일어남. `createSupabaseServerClient` 에서 쿠키를 읽은 뒤 `await io()` 를 불러 요청 시점에만 읽게 함 (요청·서버 액션·라우트 핸들러에서는 바로 넘어감). 채팅·내 협업·크리에이터 관리 화면에서 오류 0건 확인.
- 정한 것: 첨부 파일 보내기는 업로드(`chat-attachments`)가 생길 때까지 실제 방에서 "준비 중, 드라이브 링크로" 안내. 번역 보기는 원문 언어가 없는 DB 메시지에서는 숨김 (번역 API 연결 때).
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 시드 세션으로 화면을 열고 서버 액션을 HTTP 로 직접 호출. 목록·대화에 실제 메시지, 보내기 저장, 빈 메시지·첨부·다른 크리에이터 거절, 상대 메시지 2개 → 안 읽음 2 → 읽으면 0, 크리에이터 차단 → 회사 보내기 거절("차단된 대화") → 회사 해제 거절 → 크리에이터 해제, 인증 브랜드의 채팅 요청 → 크리에이터가 요청을 보고 수락 전 보내기 거절 → 수락하면 active·회사 알림, 알림 링크 `/messages/…`. typecheck·lint·prettier·check:messages·check:rls·test:db·build 통과. 화면 버튼은 직접 누르지 않음.

### 남은 일

- 실시간 갱신(Realtime)이 없어 상대 메시지는 새로고침해야 보임. 이전 메시지 더 보기(최근 200개까지만 읽음), 첨부 파일 업로드·보기, 번역 API, 웹 푸시는 다음.
- 목록의 진행 중 공고 수는 0 으로 보임 (방마다 따로 읽지 않음). 목록에서 세려면 한 번에 읽는 쿼리나 RPC 가 필요.
- 요청 대화의 만료일을 목록에서 보이려고 요청 방마다 상세를 한 번씩 읽음. 요청이 많아지면 목록 쿼리에 만료일을 넣는 쪽으로.

### 7단계: 채팅 실시간 갱신

- 대화방: `conversation:{id}` 채널로 그 방의 `messages` INSERT 를 구독 (API 6장). 이벤트에는 보낸 사람 이름·공고 이름이 없어서 받은 id 로 서버 액션 `getNewMessage` 가 화면용 메시지를 다시 읽어 붙임 (RLS 로 참여자만). 내가 보낸 메시지는 보내기 결과와 실시간 양쪽으로 와서 id 로 한 번만 넣음. 방이 열려 있으면 새 메시지도 바로 읽음 처리.
- 대화 목록: 내 방 어디든 새 메시지가 오면 0.5초 모아서 `router.refresh()` 로 목록(마지막 메시지·안 읽은 수·순서)을 다시 그림.
- 미리보기 역할(목업 방)은 구독하지 않음. 새 기능 `receive-messages`.
- **알게 된 것**: `realtime.setAuth()` 를 인자 없이 부르면 로그인 토큰이 안 들어가 RLS 에 막혀 이벤트가 하나도 오지 않음. 세션 토큰을 꺼내 넣는 `authorizeRealtime` 을 `shared/api/supabase/browser` 에 둠. 토큰 갱신은 supabase-js 가 Realtime 토큰도 바꿔 줌 (TOKEN_REFRESHED).
- 검증: 로컬 Realtime 에 시드 세션으로 구독해서 회사가 보낸 메시지를 그 방 크리에이터는 방 채널·목록 채널 둘 다 받고, 다른 크리에이터는 못 받음을 확인. `getNewMessage` 를 HTTP 로 불러 참여자 둘은 메시지, 다른 크리에이터는 null. 브라우저에서 두 창을 열어 보는 확인은 못 함 (자동 브라우저가 없음). typecheck·lint·prettier·build 통과.

### 남은 일

- 방 상태 변화(요청 수락·차단)는 `conversations` 가 Realtime 대상이 아니라 새로고침해야 보임. 필요하면 publication 에 추가.
- 입력 중 표시(`typing` broadcast), 알림 배지 실시간은 알림 화면 연결 때.

### 7단계: 채팅 첨부 파일

- 정한 것 (수현): 채팅 "입력 중" 표시는 나중에.
- 실제 방에서 이미지·PDF 를 보낼 수 있음. 보낼 때 아직 안 올린 파일을 `chat-attachments`(비공개)에 올리고 경로와 원래 파일 이름·형식·크기를 `send_message` 에 넘김. 업로드 흐름은 웜업 사진과 같음 (`/api/uploads/sign` kind `chat` → 직접 업로드 → `complete`). 이미지는 매직 바이트 확인 후 긴 변 2048px webp 로 다시 만들고(EXIF 제거) 원본 삭제, PDF 는 `%PDF-` 확인만 하고 그대로 둠. 토큰은 Storage 정책상 그 방 참여자만.
- **마이그레이션 `20261208000400_chat_attachment_meta`**: `send_message` 가 첨부를 `{path, name, type, size}` 객체로도 받게 함 (SECURITY 4장 "사용자가 올린 파일명은 DB 메타데이터로만"). 경로·형식·이름 200자·10MB·5개를 검사하고 필요한 키만 저장. 예전 형식(경로 문자열)도 받음. pgTAP `046_chat_attachments` 8개. **원격 DB 적용 필요 (`supabase db push`)**.
- 보기: 대화방을 읽을 때 첨부의 서명 URL(10분)을 한 번에 만듦. 이미지는 썸네일(누르면 새 탭), PDF 는 이름·크기 링크. 보낸 직후에도 서버가 저장된 메시지를 다시 읽어 URL 까지 돌려줌. 글 없이 파일만 보내면 목록에 "파일 n개".
- 지난 PR 의 "파일 보내기는 준비 중" 안내는 없앰.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 시드 세션으로 확인. 다른 크리에이터의 업로드 토큰 → 거절, 가짜 PDF → 거절·삭제, 11MB → TOO_LARGE, PNG(2500×1200, EXIF) → 2048×983 webp·EXIF 없음, 회사가 PDF 업로드 → 그대로, 두 파일을 메시지로 보내기 → DB 에 이름·형식·크기 저장, 경로 없는 첨부 → 거절, 회사 화면에 서명 URL 2개(열면 200 image/webp · application/pdf), 목록 미리보기. 화면에서 파일을 직접 골라 보지는 않음. typecheck·lint·prettier·check:messages·check:rls·test:db·build 통과.

### 남은 일

- 보내고 버려진 업로드 파일 정리(`cleanup-files`)는 10단계 예약 작업.

### 알림 DB 연결

- 헤더 종과 알림 센터(`/me/notifications`)가 로그인한 실제 계정은 `notifications` 에서 최근 50개를 읽음. 미리보기 역할은 그대로 목업.
- DB 이벤트 type 마다 문구를 붙임 (조건 확인·변경, 웜업, 활동 시작, 후기, 채팅 시작·요청·수락, 공고 마감·인원 참, 팀원 등록, 제안 거절 등 17개 추가, 모르는 type 은 "새 알림이 있어요"). 알림에는 id 만 있어서 문구에 넣을 브랜드·공고·크리에이터 이름은 payload 의 id 로 한 번에 읽음 (RLS 로 받는 사람이 볼 수 있는 것만).
- 링크 바로잡기: 링크가 없는 알림(후기 공개 → 받는 쪽 협업 화면, 제안 거절 → 내 공고, 팀원 등록 → 내 브랜드)과 없는 경로 `/me/offers`(→ `/me/applications`, 제안은 지원 현황에서 봄).
- 읽음: 하나·모두 읽음이 `read_at` 에 저장됨 (본인 행만, RLS).
- 실시간: `user:{id}` 채널로 내 `notifications` INSERT 를 구독해 종에 바로 붙임 (새 기능 `receive-notifications`, 채팅과 같은 `authorizeRealtime`).
- 문구 고침: "협업 제안을 보냈어요" 는 보낸 브랜드 이름으로 ({name} → {brand}).
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 시드 세션 3명의 알림 화면 문구·이름·링크 확인, 하나 읽음·모두 읽음 저장, 남의 알림 읽음 처리는 바뀌지 않음, 실시간은 받는 사람만 받고(필터 없는 구독도) 다른 사람은 못 받음, `getNewNotification` 은 본인만. 화면에서 종을 직접 눌러 보지는 않음. typecheck·lint·prettier·check:messages·build 통과.

### 남은 일

- 알림 설정 화면(`/me/settings/notifications`)은 아직 목업.
- 헤더가 페이지마다 알림 50개와 이름을 읽음. 느려지면 안 읽은 수만 먼저 읽고 드롭다운을 열 때 목록을 읽는 쪽으로.
- 채팅 "입력 중" 표시는 나중에 (수현).
- 변경 (수현): 헤더 종은 페이지마다 안 읽은 수만 세고(`count`, head 요청), 최근 알림 6개는 종을 열 때 서버 액션 `listRecentNotifications` 로 읽음. 새 알림이 실시간으로 오면 수를 올리고 열어 둔 목록이면 맨 위에 붙임. 확인: 회사 계정으로 공고 목록 화면을 열면 배지 "안 읽은 알림 4개"만 있고 알림 행은 HTML 에 없음, 종 액션은 최근 4개를 돌려줌. typecheck·lint·check:messages·build 통과.
- 정한 것 (수현): 알림 설정 화면 DB 연결은 후순위.

### 프로필 채팅 요청 · 제안 DB 연결

- 크리에이터 프로필의 "채팅 걸기"(`send_chat_request`)와 "공고 제안"(`send_offer`)이 실제 크리에이터에게 저장됨 (인증 브랜드만, 크리에이터 알림). 지금까지는 성공으로 보이지만 저장되지 않았음. 목업 크리에이터는 그대로.
- 프로필의 브랜드별 채팅 관계(열린 방 / 요청 대기 / 없음)를 DB `conversations` 에서 읽음. 열린 방이면 "채팅 열기"가 그 방(`/messages/<id>`)으로 감. 대기 중인 요청이 있는데 다시 보내면 요청 상태로 보여 주고, 이미 방이 있으면 그 방으로 안내.
- **마이그레이션 `20261208000500_offer_without_room`**: ADR-0020 대로 `send_offer` 가 채팅방을 열지 않게 함 (dev-plan 6단계에 적어 둔 "수정 필요"). 이미 열린 방이 있을 때만 제안 카드를 넣고, 차단된 사이면 FORBIDDEN, 받은 제안 알림 링크는 `/me/applications`(이미 보낸 `/me/offers` 링크도 고침). pgTAP `047_offers` 8개. ARCHITECTURE 8장의 방이 열리는 길 목록도 지금 규칙으로 고침. **원격 DB 적용 필요 (`supabase db push`)**.
- dev-plan 7·8단계 진행 상황을 표에 적음.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 서버 액션을 HTTP 로 호출. 미인증 브랜드 요청 → ORG_NOT_VERIFIED, 요청 → pending 방·첫 메시지(공고 이름 붙음), 다시 요청 → 요청 상태, 크리에이터 수락 뒤 프로필에 그 방 링크, 다시 요청 → 그 방 안내, 방 없는 크리에이터에게 제안 → 새 방 없음·알림 링크 `/me/applications`, 같은 공고 다시 제안·이미 지원한 공고 제안 → 안내 문구, 방 있는 크리에이터에게 제안 → 방에 제안 카드. typecheck·lint·prettier·check:messages·check:rls·test:db·build 통과. 로컬 DB 를 한 번 `db reset` 함 (시드로 돌아감).

## 2026-12-07

### 정한 것

- **사용 언어 입력 변경** (수현, [policy/accounts](./policy/accounts.md#사용-언어)): 영어·한국어는 칩, 그 밖의 언어는 후보 검색 또는 직접 입력. 최대 10개, 직접 입력 30자. 목록 언어는 코드, 직접 입력은 원문 저장.
- **변경: 광고 표기는 끌 수 없는 기본 규칙으로 두지 않고 MVP 이후 검토** (수현, [ADR-0021 변경 기록](./adr/0021-collaboration-agreement-and-ad-disclosure.md#변경-기록), [dev-plan 6-1](./dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현)). 광고 표기 관련은 전부 MVP 에서 뺌. 협업 계약(조건 확인)과 "COLLAPIA 는 당사자 아님"은 그대로.
  - 화면: 가입·공고 게시 고지와 동의 체크를 표준 협업 조건·계약 책임만으로 바꿈(`CollaborationTermsNotice`, `termsAck`), 회사용 안내 페이지 삭제, 조건서의 광고 표기 줄·조항과 크리에이터 표기 체크 삭제, 신고 사유 2개 삭제. DB 에는 광고 표기 저장·신고 사유 값이 원래 없어 마이그레이션 없음.
  - 문서: [policy/ad-disclosure](./policy/ad-disclosure.md) 는 보관용 표시, 조건서 4조·약관 제17~19조는 번호를 유지하려고 비움, 금지 행위에서 표기 항목을 빼고 번호를 당김. 출시 전 법률 검토 항목에서 광고 표기를 뺌.

### 한 일

- 공용 입력 `LanguageSelect`(칩 + 직접 입력 콤보박스 `CreatableCombobox` + 뺄 수 있는 칩 `RemovableChip`)를 만들고 온보딩·프로필 편집·공고 등록에 적용. 언어 목록·한도·검사는 `shared/config/languages.ts` 하나로 모으고, 화면·필터별로 따로 있던 언어 선택지 상수 3개를 없앰.
- 표시는 `Intl.DisplayNames` 대신 메시지(`languageNames`)로 바꿈. 직접 입력한 글자를 `Intl.DisplayNames` 에 넣으면 오류가 나기 때문. 필터 선택지는 목록 언어 17개로 통일.
- DB 변경 없음: `languages text[]` 에 개수 10 제한만 있고 값 제한이 없어 그대로 받음.

### 남은 일

- 직접 입력한 언어의 길이(30자)는 앱에서만 검사함. `profiles.languages` 는 사용자가 직접 update 할 수 있는 칼럼이라 DB check 로도 막을지 결정 필요.
- 직접 입력한 언어는 필터로 찾을 수 없음. 많이 쓰이는 값이 보이면 후보 목록에 추가.

### 7단계 시작: 지원자 관리(13) DB 연결

- 실제 공고의 지원자 보드를 DB 에서 읽음 (샘플·포트폴리오·답변·필수 조건 불일치·재지원·팀 메모·보낸 의견). 필수 조건은 공고의 언어·국가·얼굴 노출과 질문 탈락 조건을 크리에이터 프로필·답변과 비교해 화면에서 계산.
- 상태 바꾸기·불합격 사유·24시간 되돌리기는 `change_application_status` RPC, 팀 메모는 `application_notes`(RLS, 지우기는 작성자만이라 내 메모에만 지우기 버튼), 의견 보내기는 `send_application_feedback` RPC 에 연결. 불합격 되돌리기 가능 여부는 서버가 판단.
- **DB 마이그레이션 `20261207000100_application_feedback`**: 12-05 결정(브랜드 의견은 일방 전달) 대로 의견을 채팅 메시지 대신 새 테이블 `application_feedback` 에 저장. 방이 없어도 보낼 수 있고, 알림은 의견마다·메일(outbox)은 같은 지원에 하루 1통, 의견을 받은 지원은 크리에이터가 취소 불가. pgTAP 020 에 9개 추가.
- 임시 회사·크리에이터 계정으로 개발 DB 에서 확인 후 삭제: 지원 → 보드 표시 → 메모 저장 → 검토 → 불합격(사유) → 되돌리기 → 신원정보 입력 → 선정(협업 생성, 크리에이터 알림, 인원 마감 안내), 크리에이터의 내 지원 현황에 상태 반영. 의견 보내기는 마이그레이션 적용 뒤 확인.

### 남은 일 (7단계)

- **선정 → 조건 확인**(ADR-0021): 지금 선정은 협업을 바로 `active`(장기는 `warmup`)로 만들고, 브랜드 신원정보는 목업이라 저장되지 않음. 다음 PR 에서 `collaboration_agreements`·`agreement` 단계·브랜드 신원정보 테이블과 RPC.
- 그다음: 14 크리에이터 관리 · 15/16 협업·웜업 DB 연결, 후기.
- 크리에이터 쪽 받은 의견 보기·읽음 표시·새 샘플 보내기(`mark_application_feedback_read`, `add_application_sample`)는 12 에 화면이 아직 없음.
- 지원서 답변 번역은 번역 연결(MVP 이후) 전이라 실제 지원에서는 "번역할 수 없음".

---

## 2026-12-06

### 정한 것

- **광고 표기 정책** ([policy/ad-disclosure](./policy/ad-disclosure.md)): COLLAPIA 협업 게시물은 모두 광고, 게시 국가 법령과 플랫폼 규칙에 맞게 분명히 표기. 계정 소유·얼굴 노출과 상관없음. 구체적인 표기 방법(영상마다 3가지 등)과 표기 키트·자동 삽입 기능은 검토했다가 뺌.
- **회사 고지**: "한국 크리에이터와 협업하려면 광고 표기와 계약이 필수". 회사·매니저 가입 때 필수 동의, 브랜드별 첫 공고 게시 때 재확인, 공개 안내 페이지.
- **책임 구조 (viral.app 방식)**: 표기 의무는 크리에이터, 계약 내용·이행과 표기 의무 준수 책임은 브랜드 단독, COLLAPIA 는 당사자·대리인 아님. 브랜드 배상 조항과 COLLAPIA 의 게시물·공고 거절·숨김 권한을 약관 초안에 넣음. 회사 동의는 공고마다. 무료·매칭 전용이라 위험은 낮지만, 건당 수수료나 직접 게시를 시작하면 다시 검토.
- **이용약관 초안** ([legal/terms](./legal/terms.md)): UGC KOREA 약관을 참고해 31조 초안. 콘텐츠 홍보 활용은 선택 동의로, 운영자는 중개자, 광고 표기 3개 조항. 시행 전 변호사 검토·개인정보 처리방침·영어본 필요.
- **중개자 의무**: 당사자 아님 고지(가입·공고·지원·조건 동의), 선정 전 브랜드 신원정보 등록·크리에이터에게 제공, 분쟁 접수 절차(3영업일·14일 초안)를 약관·정책·화면 명세에 반영. 통신판매중개자 해당 여부는 변호사 확인.
- **변경: 계약은 MVP 에 넣음** ([policy/collaboration-agreement](./policy/collaboration-agreement.md), [ADR-0021](./adr/0021-collaboration-agreement-and-ad-disclosure.md)). 선정하면 협업이 "조건 확인"으로 시작하고, 크리에이터가 표준 조건(표기 책임 분담 포함)에 동의해야 진행. 결제·정산은 계속 제외.

### 남은 일

- 표준 조건 숫자(동의 7일, 수정 2회, 지급 14일 등) 확정, 고지·조항 변호사 검토, 캔버스에 조건 확인 화면 추가, DB(`collaboration_agreements`, 단계 값, 회사 동의 컬럼) 마이그레이션.

### 한 일

- 와이어프레임 PNG 폴더를 git 추적에서 빼고 `.gitignore` 에 추가 (로컬 전용, 목업 완료 후 삭제 예정). 이미 dev 이력에 들어간 약 15MB 는 남음.
- **17 브랜드 둘러보기 목업** (`/brands`, 누구나): 공고 · 브랜드 탭, 이름 검색, 정렬(진행 중 공고 많은 순 / 최근 공고순, 인증 브랜드 우대 없음), 업종·국가·인증된 브랜드만·진행 중 공고가 있는 브랜드만(기본 켜짐) 필터를 주소 쿼리로 들고, 한 페이지 8개. 필터가 붙은 주소와 2페이지부터는 noindex ([policy/crawling](./policy/crawling.md)). **명세를 따른 점**: PNG 의 "미인증 브랜드" 표시는 넣지 않고 인증된 브랜드에만 배지. 목업 브랜드 24개의 공고·후기 수는 실제 공고 목업과 연결돼 있지 않음 (6단계에서 집계 쿼리로 교체).
- **A1 관리자 대시보드 목업** (`/admin`, 관리자만. 다른 역할은 홈으로): 현황 카드 4개, 오늘 처리할 일(인증·자동 승인 확인·신고·숨김 요청·보수 미지급 응답·공고·회원·새 의견, 각 항목은 해당 관리자 화면으로 링크), 기간별 흐름, 최근 관리자 처리 기록. 기간(오늘·7일·30일)은 주소 쿼리. **명세·PNG 차이**: 명세의 "오늘 처리할 일"을 중심에 두고 PNG 의 그래프 자리는 그리지 않음(통계 A6 에서), 현황 카드·흐름·처리 기록은 PNG 를 따라 명세 A1 에 적음. 카드 숫자는 처리할 일 목록에서 계산해 서로 맞음. 상단 메뉴에 의견함(A7)은 아직 없음. 링크 대상(`/admin/verifications` 등)은 다음 화면들에서 만든다.
- **A2 인증 요청 목업** (`/admin/verifications`, 관리자만): 상태 탭 5개(숫자 포함, 주소 쿼리 `tab`), 신청 목록, 상세 패널(신청자 정보·자동 승인 안 된 이유·첨부 증빙 자리·체크리스트·처리 버튼). 승인(체크리스트 전부 확인 필요) · 반려 · 추가 자료 요청 · 자동 승인 건의 확인 완료 · 배지 취소를 서버 액션 목업으로 연결하고 대시보드(A1)의 인증 숫자가 이 목록에서 계산됨. **명세·PNG 차이**: PNG 의 "브랜드 초대 요청"은 브랜드가 수락하면 바로 배지가 붙는 정책이라 관리자 목록에서 뺌, PNG 의 "내부 메모"는 명세에 없어 뺌(반려 사유·요청 내용만, 신청자에게 그대로 보임). 증빙 미리보기는 4단계 업로드 연결 뒤 실제 파일로. 남은 일: `review_verification` RPC(상태 전이·알림·감사 로그).
- **A3 공고 관리 목업** (`/admin/jobs`, 관리자만): 상태 탭 5개(게시 중·임시저장·마감·숨김·검토 필요), 검색·유형·정렬, 공고 목록과 상세 패널. 처리는 문제 없음·수정 요청·숨김·숨김 해제·삭제(사유 필수, 삭제는 확인 창)를 서버 액션 목업으로 연결하고, 대시보드(A1)의 "검토 필요 공고"와 게시 중·임시저장 숫자가 이 목록에서 계산됨. 인증·공고 목록 화면이 같은 틀이라 `ButtonTabs`·`ListDetail` 공용 UI 로 뽑고 A2 도 맞춰 바꿈. **명세·PNG 차이**: 명세의 "삭제"는 PNG 에 없지만 넣음. **확인 필요**: PNG 에 임시저장 탭이 있는데 임시저장은 게시 전 비공개라 관리자가 처리하지 않고 보기만 하게 했음(열람 범위를 줄일지 결정 필요). 자동 감지 규칙은 초안이고 실제 감지·`moderate_job` RPC·알림·감사 로그는 6단계.
- **A4 회원 관리 목업** (`/admin/users`, 관리자만): 유형 탭 5개, 검색·인증 상태·가입 경로 필터, 회원 목록과 상세 패널(연락처·가입·인증·활동·처리 이력). 이메일은 가려서 내려보내고 "보기"에 사유(필수)를 남겨야 열림. 경고·이용 정지(7일·30일·기간 없음)·정지 해제·인증 취소를 서버 액션 목업으로 연결하고(사유 필수, 정지·인증 취소는 확인 창), 경고 3회 이상 회원이 대시보드(A1) 처리할 일에 오름. **명세·PNG 차이**: PNG 대시보드 예시의 "경고 2회 누적"은 정책(경고 3회면 정지 검토)에 맞춰 3회로 고침. 목업 한계: 검색은 가려진 이메일만 봄(실제는 서버 검색), 연락처 열람의 MFA·시간당 20회 제한과 감사 로그는 6단계 `reveal_user_contact` · `moderate_user` RPC.
- **A5 신고 처리 목업** (`/admin/reports`, 관리자만): 상태 탭 3개(미처리·처리 완료·기각), 신고 목록과 상세(신고자·대상·관련 공고·신고 내용·신고된 내용 해당 부분만). 처리는 기각·경고·공고 숨김·후기 숨김·이용 정지(메모 필수, 정지·숨김은 확인 창), 협업 분쟁(보수 미지급 등)도 같은 목록에서 "분쟁"으로 처리하고 14일 결과 기한을 보여줌. 신고된 지원의 **샘플 보기**는 사유(필수)를 적어야 링크가 열리고 열람 기록이 남음(팀 메모는 안 보임). 대시보드(A1)의 신고·숨김 요청·보수 미지급 항목과 숫자가 이 목록에서 계산됨. **명세·PNG 차이**: 신고 사유는 정책 8개 + PNG 의 "스팸 메시지", 분쟁 사유 3개 추가(정책 분쟁 접수 표). 목업 한계: 경고·정지·숨김이 실제 회원·공고에 반영되지는 않음(6단계 `resolve_report` RPC 로 제재 적용·알림·감사 로그). 남은 일: 신고·분쟁 접수 쪽 화면(`/report`, 협업 "문제 신고")은 아직 없음.
- **A6 통계 목업** (`/admin/stats`, 관리자만): 기간(7일·30일·90일·직접 선택, 주소 쿼리) + CSV 내보내기, 현황 카드 4개, 크리에이터 전환 흐름, 일별 가입(역할별 쌓은 막대)·인증 브랜드 추이·일별 공고/지원/선정 차트, 카테고리·플랫폼·국가 분포, 채팅·운영, 알림 동의, 공고 성과 상위. 차트는 라이브러리 없이 SVG 로 만든 공용 `TimeChart`·`BarList`(호버 툴팁, 표로 보기, 범례). 차트 색 3개(보라·주황·청록)는 색각 이상 구분 검증을 통과했고 `docs/DESIGN.md` 에 "차트 색"으로 적음. **명세·PNG 차이**: 선 그래프 3개는 척도가 달라(지원 100대, 선정 한 자리) 한 축에 그리지 않고 차트 셋으로 나눔, 인증 브랜드 수 추이(명세)를 추가. **확인 필요**: PNG 의 "조회" 열(공고 상세 조회 수)은 별도 집계 정책이 없어 목업으로만 넣음. 숫자는 날짜별로 정해진 목업이고 집계 뷰/RPC 는 6단계.
- **A7 의견함 목업** (`/admin/feedback`, 관리자만): 상태 탭 5개(새 의견·확인 중·반영 예정·반영 완료·닫음), 종류 필터, 의견 목록과 상세(내용·보낸 사람·화면 주소·브라우저·스크린샷 자리), 상태 바꾸기·답변(서비스 안 알림, 여러 번)·내부 메모 저장을 서버 액션 목업으로 연결. 상단 메뉴에 "의견함" 추가, 새 의견 수가 대시보드(A1)에 연동됨. **명세·PNG**: A7 은 PNG 가 없어 `docs/spec/admin.md` A7 만 따랐고 화면 틀은 A2·A3 와 같음. **고침**: 의견 보내기 플로팅 버튼은 명세(`spec/feedback.md`: 관리자 화면에는 보이지 않아요)대로 관리자에게는 안 뜨게 함. 남은 일: 사용자 쪽 "내가 보낸 의견" 화면과 답변 알림 표시, `feedback` 테이블·`reply_to_feedback` RPC(6단계).
- **로그인(`/login`) 목업 + 가입·온보딩 정책 반영**: 로그인은 카카오 / 이메일, 돌아갈 곳(`next`)은 같은 사이트 경로만 허용(열린 리다이렉트 방지), 실패 문구는 한 가지로 계정 존재를 알리지 않음(실제 확인·한도는 3단계). 가입 화면에 "COLLAPIA 는 중개 플랫폼이며 계약의 당사자가 아니에요" 고지를 동의 위에 추가. 회사·매니저 정보 입력(01-3) 끝에 광고 표기·계약 고지 박스와 **"광고 표기와 표준 협업 조건을 지킵니다" 필수 체크**(동의 시각·고지 버전 저장은 3단계)를 추가. 고지 박스가 연결되는 **공개 안내 페이지 `/guide/brands/ad-disclosure`**(검색엔진 노출)를 만듦. 남은 일: 비밀번호 찾기 화면.
- **신고 모달**: `/report` 로 가던 신고 버튼 6곳(채팅 방, 크리에이터 프로필, 공고 상세 미인증 안내, 브랜드 후기, 14·15 협업의 "문제 신고")을 화면 위에 열리는 공용 신고 창(`ReportButton`)으로 바꿈. 신고는 사유 8개 + 자세한 내용(기타는 필수), 협업의 문제 신고는 분쟁 접수로 사유 3개 + 기타, 내용 필수, 접수 확인 3영업일·결과 14일 기한 안내. 비로그인은 로그인 안내. 접수는 관리자 신고 처리(A5)로 이어지는 흐름이지만 목업이라 저장하지 않음(6단계 `submit_report`, 하루 10건 한도). 새 명세 `docs/spec/reports.md`. FSD 경계 때문에 채팅 방 안전 버튼과 브랜드 후기는 신고 버튼을 상위 화면이 슬롯으로 넘김.
- **조건 변경 · 재동의**: 14(회사·매니저)와 15(크리에이터)의 협업 상세에 "조건 변경" 카드를 추가. 어느 쪽이든 동의가 끝난 협업에서 변경안(보수·영상 수·길이·사용 권한·제품 배송·추가 조건, 이유 필수)을 낼 수 있고, 상대가 이전 → 변경안 비교를 보고 동의·거절, 제안한 쪽은 거둘 수 있음. 동의하면 조건서 버전이 오르고(v1 → v2) 기록은 접어서 남김. 크리에이터의 "해야 할 일"(16)에 응답할 변경안이 올라옴. 목업이라 서버가 화면이 넘긴 현재 조건·상태로 검사함(6단계 `propose/respond_to_agreement_change` RPC, 스냅샷·알림). **정한 것(초안)**: 플랫폼·통화·광고 표기는 변경 불가, 한 번에 하나의 변경안. **확인 필요**: 상대가 응답하지 않은 변경안의 응답 기한이 없음(정책 열린 결정에 올림).
- **정책 변경(#46) 반영**: 이미 명세에 적혀 있던 것을 화면에 반영. 09 공고 상세 조건표에 "광고 표기 필수" 줄과 "당사자 아님" 고지, 10 지원 제출 버튼 위 "당사자 아님" 고지, 07 공고 등록 조건 섹션에 "광고 표기 필수 · 자동 포함"(끌 수 없음)과 게시 버튼 위 고지 박스 + **공고마다 "이 공고의 협업 계약과 광고 표기 의무는 우리 브랜드가 책임집니다" 필수 체크**(임시저장은 불필요). 13 지원자 관리와 11 채팅의 상태 변경에서 **"선정" 전에 브랜드 신원정보(사업자 / 개인)가 없으면 입력 창**이 뜨고 저장하면 이어서 선정되며, 선정 안내(조건서 발송·7일 안에 동의)를 보여줌. 목업이라 선정이 14·15 의 협업 "조건 확인"을 실제로 만들지는 않고(6단계 RPC), 서버가 화면이 넘긴 신원정보 등록 여부로 검사함. 목업의 신원정보는 핏플랜만 등록돼 있음. **남은 일**: 브랜드 설정에서 신원정보를 미리 입력하는 화면, 비밀번호 찾기.
- **변경(수현): 광고 표기를 공고에 자동으로 넣지 않고 명시만 함.** 07 공고 등록의 "광고 표기 필수 · 자동 포함" 칩, 09 조건표·모바일 요약의 "광고 표기 필수" 줄을 뺌. 가입·공고 게시 고지, 공고마다 책임 체크, 협업 조건서의 광고 표기 조항, 공개 안내 페이지는 그대로(명시). 정책·명세 문구 정리. 신고 사유(광고 표기 없음·삭제 요구)와 위반 처리(24시간 수정 요청·경고)는 그대로 둠 — 이것도 뺄지 확인 필요.
- **변경(수현): 조건 변경안 응답 기한 3일 + 거절 뒤 같은 내용 7일 제한.** 변경안에 응답 기한(제안일 + 3일)을 두고, 기한이 지나면 "만료"(제안한 쪽이 다시 제안 가능, 새 변경안을 막지 않음). 거절당한 같은 내용(같은 쪽·같은 조건)은 거절한 날부터 7일 동안 다시 제안할 수 없고, 내용이 다르면 새 제안으로 바로 가능. 크리에이터의 "해야 할 일"은 만료된 변경안을 빼고 셈. 정책의 열린 결정(응답 기한)을 닫고 결정 기록에 남김. 목업은 기한을 화면 날짜(고정 "오늘")로 계산하고, 6단계에서는 서버가 pg_cron 으로 상태를 expired 로 바꿈.
- **변경(수현): 로그인 실패 문구를 구분함.** 가입되지 않은 이메일이면 이메일 칸에 "가입되지 않은 이메일이에요", 비밀번호가 틀리면 비밀번호 칸에 "비밀번호가 맞지 않아요". 이메일로 가입 여부를 알아낼 수 있게 되는 위험은 로그인 한도(분당 5회)에 기댐 — 3단계에서 실제 한도를 꼭 붙일 것. 목업은 개발용 계정 4개(`creator`·`company`·`manager`·`admin`@collapia.example / password1234)로 확인하고, 로그인하면 해당 역할의 미리보기 쿠키를 심어 그 역할로 화면을 볼 수 있음(개발 서버의 로그인 화면에만 계정 안내가 보임).
- **비밀번호 찾기·재설정 목업** (`/forgot-password`, `/reset-password`): 이메일 → 재설정 메일 안내(링크 1시간, 초안), 링크로 들어오면 새 비밀번호(10자 이상, 확인) → 로그인 화면("비밀번호를 바꿨어요"). 링크가 없거나 만료되면 다시 받도록 안내(목업: `token=expired`). 로그인 화면에 "비밀번호를 잊었어요" 링크 추가. **정한 것**: 로그인과 같이 가입되지 않은 이메일이면 알려 줌. **고침**: 지난번에 놓친 `SECURITY.md` 의 "계정 열거 방지: 하나로 통일" 문구를 수현 결정에 맞게 바꿈. 목업 계정을 `entities/viewer` 로 옮겨 로그인·찾기가 같이 쓰게 함. 남은 일: 실제 메일 발송·한도·Turnstile(3단계), 비밀번호 변경 알림 메일.
- **의견 보내기 창 + 내가 보낸 의견 목업**: 지금까지 `/me/feedback` 로 이동만 하던 플로팅 버튼을 명세대로 **그 자리에서 열리는 의견 창**(종류·내용 2,000자·스크린샷 3장·보던 화면 주소와 브라우저 자동 첨부·개인정보 안내)으로 바꾸고, `/me/feedback` 은 "내가 보낸 의견"(상태·운영팀 답변, 내부 메모는 숨김, 위쪽 의견 보내기 버튼)으로 만듦. 접수는 관리자 의견함(A7)으로 이어지는 흐름이지만 목업이라 저장·업로드·하루 10건 한도는 하지 않음(9단계 `send_feedback`, 스크린샷은 4단계 업로드). **남은 일**: 답변 오면 서비스 안 알림(알림 화면 없음), PC 플로팅 버튼이 채팅 입력창·공고 등록·지원 제출 바를 가리지 않게 올리는 처리(명세에 있으나 아직 안 함), 프로필 메뉴의 `설정`(`/me/settings/notifications`) 화면.
- **브랜드 설정 목업** (`/studio/brands/[orgId]/settings`): 브랜드 페이지의 "페이지 편집" 버튼이 가던 곳이 없었던 걸 만듦(지금까지 404). 기본 정보(이름·소개·웹사이트·업종·국가, owner·admin 만)와 신원정보(멤버 누구나, 선정 전 입력 창과 같은 폼을 재사용) 두 칸. **임시 결정(확인 필요)**: 인증된 브랜드는 이름을 바꿀 수 없게 함(이름으로 인증을 우회하지 못하게, 정책에 없음), 소개 500자(정책에 값 없음, 입력 한도 목록에 추가 필요), 목업의 업종은 자유 글이라 가장 가까운 선택지를 미리 고름. 로고·커버는 4단계 업로드 때. 남은 일: `update_organization`·`save_brand_identity` RPC(5·6단계).
- **설정 목업** (`/me/settings/notifications`, 프로필 메뉴 "설정"이 가던 곳이 없어 404 였음): 이메일 알림(필수 서비스·보안은 항상 켜짐, 받은 브랜드 의견 메일 켜기/끄기, 공고·지원 소식 이메일은 선택 동의), 마케팅 목적 개인정보 이용(선택 동의), **푸시 알림**(상태별 안내, iPhone 은 홈 화면 추가 4단계 시트), 언어. 동의 항목은 켜는 것이 동의·끄는 것이 철회로 기록된다는 안내와 바꾼 날을 보여줌. 공용 `Switch` 추가. 새 명세 `docs/spec/settings.md`. 광고·이벤트 메일 항목은 MVP 에서 보내지 않아 뺌(ADR-0012). 목업이라 저장하지 않고 푸시는 브라우저 알림 권한까지만(서비스 워커·구독은 8단계). 이로써 웹 푸시·iPhone 안내 화면 중 설정 쪽은 끝, 첫 대화 때 띄우는 안내는 8단계.
- **확정(수현): 인증된 브랜드는 이름을 바꿀 수 없음, 브랜드 소개는 1,000자.** 브랜드 설정의 임시 결정 둘을 정책으로 확정(정책 `brand-verification`·결정 기록·명세 `brands` 반영)하고 소개 한도를 500자에서 1,000자로 올림. 이름 잠금은 그대로 두었고, 소개 한도는 입력 한도 임시 값 목록에서 확정으로 옮김. 질문 답변: 로그인 실패 문구를 하나로 통일하는 쪽이 보안상 더 안전함(가입 여부를 숨김). 지금은 수현 결정대로 구분해 알려 주고 한도·Turnstile 로 막는 방식이며, 통일로 되돌리려면 로그인·비밀번호 찾기 문구와 `SECURITY.md` 한 곳씩만 바꾸면 됨.
- **변경(수현): 크리에이터 프로필 주소(handle)는 활동명과 상관없이 임의로 만들고 나중에 수정.** DB 함수 `private.generate_handle` 을 `creator_` + 임의 문자 10자로 바꾸는 마이그레이션(`20261206000100_random_creator_handle.sql`)과 pgTAP 기대값을 추가하고, 정책(accounts)·결정 기록·명세·API·온보딩 안내 문구(`displayNameHint`)를 맞춤. 프로필 편집에서 원하는 주소로 바꾸는 규칙(영문·숫자·`_`·`.` 3~30자, 30일에 1번)은 그대로. **직접 필요**: 이 마이그레이션을 클라우드 `collapia-dev` 에 적용(`supabase db push`, 로컬 Docker 로 검증하지 못했고 CI 의 pgTAP 이 확인). 브랜드 주소(slug)는 이번 결정 범위가 아니라 그대로 둠(한글 이름이면 난수).
- **3단계 시작 — Supabase 세션·로그인(1/3)**: `getViewer` 를 Supabase 세션(`getClaims`)으로 바꾸고 프로필·관리자(`admins`)·크리에이터 주소·소속 브랜드로 역할과 내 프로필 주소를 만듦. `proxy.ts` 가 next-intl 뒤에서 세션을 갱신하고, `/api/auth/callback`(메일 링크·카카오가 돌아오는 곳, `next` 는 같은 사이트 경로만)을 추가. 이메일 로그인·로그아웃·비밀번호 찾기·재설정을 실제 Supabase Auth 로 연결(재설정은 모든 기기 로그아웃). 로그인 실패 구분은 Supabase 가 이메일/비밀번호 오류를 구분해 주지 않아서 **실패했을 때만 관리자 API 의 filter 검색으로 이메일이 있는지 찾아봄**(사용자가 많아지면 DB 함수로, 10단계). **정한 것(수현 답변)**: 개발은 클라우드 `collapia-dev`(Docker 가 응답하지 않고 디스크 여유 2GB), 약관 동의는 가입 화면 유지, 목업 화면은 미리보기 역할 유지. 미리보기 역할은 이제 로그인 세션이 없을 때만 쓰고 **Vercel 운영(`VERCEL_ENV=production`, main)에서는 꺼짐**(로컬·Preview 는 켜짐). 실제로 로그인하면 아직 목업인 화면(공고·채팅 등)은 그 계정의 데이터가 없어 비어 있거나 404 가 될 수 있음. **직접 설정 필요**: Supabase Auth 의 URL Configuration(dev-plan 7-3). 검증: `collapia-dev` 에 테스트 계정 5개(`collapia-test-*@example.com`)를 만들어 로그인·실패 문구·미인증 안내·역할별 헤더·로그아웃·재설정을 확인함(테스트 계정은 작업 끝에 지움). 다음: 가입(이메일 인증·동의 기록·카카오), 온보딩 RPC 연결, 보호 경로.
- **3단계 — 가입(2/3)**: 이메일 가입을 Supabase `signUp` 으로 연결(인증 메일, 가입 화면의 동의는 계정 메타데이터에 `consents`·`consent_version` 으로 실어 두었다가 다음 단계의 `complete_onboarding` 이 `consent_records` 로 저장). 이미 가입된 이메일이면 알려 줌(로그인과 같은 결정), 가입 뒤 `/signup/verify`(다시 받기, 이메일 틀렸으면 다시 가입). 카카오 가입·로그인 버튼: 가입은 필수 약관을 확인하고 동의를 httpOnly 쿠키에 잠깐 두었다가 `/api/auth/callback` 에서 계정 메타데이터로 옮김, 카카오 provider 가 꺼져 있으면 Supabase 오류 화면(JSON)으로 보내지 않고 미리 확인해 안내(`/auth/v1/settings`, 현재 `collapia-dev` 는 꺼져 있음). **알게 된 것**: Supabase 는 `example.com` 같은 배달 불가 도메인으로 가입을 막음(`email_address_invalid`)이라 실제 가입 성공 경로는 진짜 메일 주소로 직접 확인해야 하고(메일이 실제로 나감), 이번엔 검증·이미 가입·카카오 안내·인증 안내 화면까지만 확인함. **직접 필요**: 카카오 디벨로퍼스 앱 등록과 Supabase Kakao provider 켜기(redirect: `https://<프로젝트>.supabase.co/auth/v1/callback`), **Vercel 환경변수 등록**(아래 PR #70 CI 실패 원인). 다음: 온보딩 `complete_onboarding` 연결.
- **3단계 — 온보딩(3/3)**: 역할별 정보 입력(01-2·01-3)을 `complete_onboarding` RPC 로 연결: 역할(`profiles.account_type`)·크리에이터 프로필(주소는 DB 가 활동명으로 생성)·회사 브랜드와 owner 멤버·매니저 프로필·**동의 기록(`consent_records`, 가입 화면에서 받아 계정 메타데이터에 둔 값)** 을 한 번에 저장. 회사 브랜드 이름이 인증된 브랜드와 같으면 DB 트리거가 막아 이름 칸에 안내. 온보딩 접근 규칙(비로그인 → 로그인, 마친 사람 → 홈, 로그인·가입 화면에서 온보딩 전이면 온보딩으로, 로그인 직후에도 온보딩 우선) 추가. 이로써 가입 → 로그인 → 온보딩 → 역할별 첫 화면이 실제 계정으로 이어짐. 검증: `collapia-dev` 에 만든 테스트 계정(크리에이터·회사·매니저·동의 없음)으로 각 역할을 끝까지 진행해 DB 행(프로필·브랜드·멤버·동의 6건)을 확인하고, 테스트 계정·브랜드는 모두 지움(남은 사용자 0명). **알게 된 것**: 한글 활동명은 프로필 주소가 `creator` 로, 한글 브랜드명은 주소(slug)가 `test-xxxxxx` 형태 난수가 됨(영문 변환이 없어서, 필요하면 정책으로 정할 것). **남은 일**: 카카오 provider 켜기(직접 설정), Vercel 환경변수 등록, 카카오가 이메일을 안 줄 때의 이메일 입력 단계, 가입 성공 경로를 진짜 메일로 한 번 확인, 보호 경로의 나머지(역할·소유 확인은 각 화면 단계에서).
- **알림 센터 목업** (헤더 종 + `/me/notifications`, 관리자 제외): 안 읽은 수 배지, 최근 6개 드롭다운, 전체·안 읽음 탭, 모두 읽음. 알림 12종의 문구는 ko·en 메시지로, 눌렀을 때 이동할 화면을 정함 ([spec/notifications](./spec/notifications.md)). 읽음은 목업이라 저장하지 않음(9단계에서 `notifications.read_at`). **같이 한 것**: PC "의견 보내기" 플로팅 버튼이 채팅방 입력창과 공고 등록(07)·지원(10) 하단 제출 버튼을 가리지 않게 그 화면에서는 위로 올림 ([spec/feedback](./spec/feedback.md)).
- **카카오 로그인·가입 버튼을 화면에서 뺌(수현)**: Supabase 이메일 로그인은 확인됨. 카카오 provider·Redirect URI 는 켜져 있지만 지금은 쓰지 않기로 해서 로그인·가입 화면의 "카카오로 시작하기"와 "또는 이메일로" 구분선을 숨김. 서버 액션(`startKakaoLogin`·`startKakaoSignup`)·`/api/auth/callback` 의 동의 이동·`KakaoLoginButton` 은 그대로 남겨 두어 다시 열 때는 버튼 두 곳만 되살리면 됨.
- **4단계 시작 — 내 프로필 보기·편집을 DB 에 연결**: 실제 로그인 계정은 `/me/profile` 에서 기본 정보(활동명·국가·언어는 `profiles`, 나머지는 `creator_profiles`)·SNS 계정·경험(계정 연결 포함)·포트폴리오 링크·검색 노출을 섹션마다 저장하고, `/creators/{주소}` 가 DB 에서 읽음(미리보기 역할·목업 크리에이터는 기존 목업). 새로 추가한 항목은 저장하면 실제 id 로 바뀌고, 새 SNS 계정을 경험에 연결해도 이어짐. 프로필 주소 중복·30일 제한은 오류 문구로 안내. SNS 계정 플랫폼으로 `creator_profiles.platforms` 를 같이 갱신. 한 섹션 안의 여러 쓰기는 순서대로 하고 실패하면 거기서 멈춤(5단계에서 RPC 로 묶기). **같이 고친 것**: 프로필 주소에 점(.)이 들어가면 프록시가 "파일 주소"로 보고 404 가 나던 문제(프록시 matcher 를 알려진 확장자만 제외로), DB 읽기 전용 조회는 `entities/creator/server` 로 따로 내보내 클라이언트 번들에 `next/headers` 가 끌려가지 않게 함(eslint 예외 추가). **남은 일**: 프로필 사진 업로드(업로드 파이프라인), 열람 기록·한도, 공개 프로필 ISR·색인, 지원 폼(10)의 내 프로필 요약은 아직 목업(6단계).
- **번역 보기 확대 목업**: 공고 상세의 "번역 보기"가 지원서 질문 제목까지 함께 번역하고, 지원자 상세 패널(13)의 추가 질문 답변에 "번역 보기 / 원문 보기"를 추가(자유 입력 답변이 화면 언어와 다를 때만). 번역문은 목업 데이터이고 실제 번역·한도·캐시는 7단계(`translations` 의 원본 종류에 지원서 답변 추가 필요). 지원하기 폼(10)의 질문 제목은 아직 번역 안 됨. 프로필 소개·후기는 계속 나중.
- **4단계 — 프로필 사진 업로드(업로드 파이프라인 첫 구현)**: `POST /api/uploads/sign`(서버가 `{내 id}/{uuid}.확장자` 경로를 정해 한 번 쓰는 업로드 토큰 발급, 형식·5MB 1차 확인) → 브라우저가 Storage 에 직접 업로드 → `POST /api/uploads/complete`(매직 바이트 확인, sharp 로 정사각형 512px webp 로 다시 만들어 EXIF 제거, 새 경로에 저장 후 원본 삭제, 실패하면 올린 파일 삭제) → `saveAvatar` 로 `profiles.avatar_path` 연결, 이전 사진 파일 삭제. 올리기·지우기는 바로 저장(기본 정보 저장 버튼과 따로). 헤더 프로필 메뉴·내 프로필 카드·공개 프로필에 사진 표시(`Avatar` 에 `src`). 검증·정리는 service role 로 한다(코드에 이유 적음). 이 코드는 증빙·채팅 첨부·웜업 사진에서 종류만 늘려 재사용. 미리보기 역할은 올리지 않고 화면에서만 미리 봄. **남은 일**: 24시간 넘게 연결 안 된 업로드 정리(`cleanup-files` Edge Function), 업로드 레이트리밋(10단계), 회사 로고·커버·매니저 사진(같은 파이프라인).
- **5단계 시작 — 브랜드(org) 읽기·편집을 DB 에 연결**: 실제 회사 계정의 브랜드 페이지(`/brands/{주소}`), 브랜드 설정, 공고 등록 화면의 브랜드 선택 등이 DB(`organizations`·`org_members`)에서 읽음(목업 브랜드는 그대로). 브랜드 설정의 기본 정보(이름·소개·웹사이트·업종·국가) 저장은 RLS 가 owner·admin 만 허용, 같은 이름의 인증된 브랜드는 DB 트리거가 막고 화면은 "이미 쓰는 이름" 문구. 업종은 키(`app` 등)로 저장하고 화면에는 언어에 맞게 보여줌. DB 조회는 `entities/org/server` 로 따로 내보냄. **한계(다음에)**: 비로그인에게는 담당 매니저·연결 요청 수가 안 보임(멤버 RLS, 공개 서버 함수 필요), 선정 인원·응답 시간 집계는 0·집계 전, 로고·커버 업로드 없음, 공고·후기는 아직 목업(공고 DB 연결이 다음 PR).
- **5단계 — 공고를 DB 에 연결(저장·읽기)**: 실제 회사·매니저 계정의 공고 등록(07)이 임시저장하면 `jobs` + 질문 + 웜업 단계를 저장하고(같은 폼에서 이어 저장하면 같은 공고를 고침), 게시는 `publish_job` RPC 가 필수 항목과 미인증 동시 게시 3개 제한을 DB 에서 다시 확인. 캔버스 UGC 는 자동 질문 2개(전용 계정·하루 업로드)를 `question_presets` 에서 넣고 직접 만드는 질문은 8개까지. 읽기: 공고 상세·공고 찾기(목업과 합쳐 같은 필터·정렬)·브랜드 페이지 공고·내 공고가 DB 에서 나옴(임시저장·마감 공고는 그 브랜드 멤버만, 비로그인은 404). 지원 수·선정 수는 지원서 행이 RLS 로 막혀 있어 개수만 service role 로 셈(코드에 이유, 5단계 후반에 `jobs` 집계 컬럼으로 대체). **DB 변경**: `20261206000200_jobs_select_own_drafts` — 임시저장 `insert ... returning` 이 select 정책 때문에 RLS 위반이 되던 문제를 올린 사람이 자기 임시저장을 볼 수 있게 해서 고침(pgTAP `060`). **적용 필요**: 이 마이그레이션을 개발 DB 에 `supabase db push` 해야 임시저장이 동작. **남은 일**: 첨부 파일 업로드(이름만 받던 것), 광고 표기 확인(`adAck`)을 기록할 곳(동의 기록 종류 추가), 임시저장 "이어서 작성" 화면, 공고 수정·마감, 제목·브리프 번역(번역 테이블), 관심 공고, 공고 목록 필터를 DB 쿼리로 내리기.
- **5단계 — 브랜드 둘러보기(17)를 DB 에 연결**: `/brands` 가 목업 브랜드와 DB 의 브랜드(`organizations` + 게시 중 공고 수·최근 공고일)를 합쳐 같은 검색·필터·정렬·페이지로 보여줌(익명으로 읽음, 정렬은 진행 중 공고 많은 순/최근 공고순뿐이라 인증 브랜드를 올리지 않음). 업종이 키가 아니면 "기타". **남은 일**: 후기 수·평균 별점은 아직 0·없음(후기 DB 연결 때), 필터·정렬·페이지를 DB 쿼리로 내리기(브랜드가 많아지면).
- **5단계 — 매니저 연결(05-1·05-2)을 DB 에 연결**: 매니저가 브랜드를 검색해 연결 요청을 보내고(`org_members` requested) 취소하며, 브랜드 owner·admin 이 요청을 수락(`accept_member`)·거절(요청 행 삭제)하고, 이메일로 초대(`org_invites`, 14일)·다시 보내기·취소하면, 초대받은 매니저가 수락·거절(`accept_org_invite`)하고, owner·admin 이 담당을 해제하며, 매니저가 새 브랜드를 만드는 것(`create_organization`)까지 실제 계정·실제 브랜드는 DB 에 저장(목업 계정·브랜드는 기존 목업). 수락되면 매니저가 그 브랜드 이름으로 공고를 올릴 수 있음. **한계(다음에)**: 초대는 이메일로만(COLLAPIA 아이디 검색은 없음), 초대 메일·요청/초대 알림은 아직 안 감, 거절 기록과 다시 요청 7일 대기는 저장할 곳이 없어 실제 계정에는 적용 안 됨(요청이 거절되면 행이 지워짐), 담당 해제 때 담당 공고 이관 없음.
- **5단계 — 공고 임시저장 이어서 작성 · 공고 마감**: 내 공고의 임시저장 "이어서 작성"이 `/studio/jobs/new?draft={id}` 로 그 임시저장을 07 폼에 채워 열고(직접 만든 질문·자동 질문 제외·웜업 단계·자동 불합격 조건까지 되살림, 캔버스 자동 질문은 저장할 때 다시 넣음), 이어 저장하면 같은 공고를 고침. 게시 중 공고에 "마감하기"(확인 창 → `close_job` RPC, 진행 중 지원자에게 안내)를 붙이고, 내 공고에 "마감" 탭을 추가(DB 의 `closed`·`filled` 를 마감으로 묶음). 마감한 공고는 비로그인에게 404, 브랜드 멤버는 볼 수 있음. **남은 일**: 공고 수정(게시 후), 마감한 공고 다시 열기·삭제 여부, 임시저장 삭제.
- **변경: 매니저 연결에서 지금 안 되는 것과 관심 공고는 MVP 이후로** ([dev-plan 6-1](./dev-plan.md)): 초대 메일·요청/초대 알림, 거절 기록·다시 요청 7일 대기, 담당 해제 때 공고 이관, 아이디로 초대, 관심 공고 저장.
- **6단계 — 지원(10·12)을 DB 에 연결**: 지원하기(10)는 실제 크리에이터·실제 공고면 `apply_to_job` RPC 로 지원 + 포트폴리오 첨부(스냅샷) + 샘플 링크 + 답변(질문 종류별 값으로 변환, 선택형은 선택지 id) + 상태 이력 + 공고 담당자 알림을 한 번에 저장하고, 검사에 걸린 칸(샘플·답변·포트폴리오)은 칸별 오류로 알림. 내 프로필 요약·첨부할 포트폴리오도 DB 에서 읽음. 내 지원 현황(12)은 내 지원 + 받은 제안(수락 전)을 DB 에서 읽고, 지원 취소(`withdraw_application`: 상태·이력·샘플 삭제 예정일)·제안 거절(`decline_offer`)이 저장됨. 공고 상세·지원 화면의 "이미 지원함"·불합격 재지원 막기, 취소 뒤 재지원, 공고의 지원자 수·내 공고의 지원자 수가 실제 값. **DB 변경**: `20261206000300_apply_without_room` — 지원이 채팅방을 열던 것을 [ADR-0020](./adr/0020-chat-only-when-brand-starts.md) 대로 바꿈(방이 이미 있을 때만 지원 카드 메시지). pgTAP `020` 수정. **적용 필요**: 이 마이그레이션을 개발 DB 에 `supabase db push` (적용 전에는 지원하면 방이 열림). **남은 일**: 회사 쪽 지원자 관리(13, 7단계), 제안 보내기·수락(8단계), 지원 알림 화면(9단계), 상시 모집 90일 만료(10단계 예약 작업).

## 2026-12-05

### 정한 것

- **미인증 브랜드도 자기 공고 지원자에게 채팅 요청 가능**: 지원자 관리(13)의 "채팅" 버튼은 채팅 요청(크리에이터 수락 필요)이고, 미인증 브랜드도 쓸 수 있다. 프로필(06-1)에서 먼저 거는 요청은 지금처럼 인증된 브랜드만 ([policy/chat](./policy/chat.md#채팅-요청)). 열린 결정 "회사가 지원자에게 채팅을 거는 경로" 해소. DB 의 채팅 요청 함수·RLS 는 아직 안 바뀜(6단계 전에 지원자 조건 추가 필요).
- 변경 (같은 날): 위 "13 에서 채팅 요청"은 폐기. 채팅은 크리에이터 찾기 → 프로필 요청, 또는 선정 뒤 14 에서만 (아래 "채팅 개시 경로 확정").
- **문서 구조**: 한 파일이던 MVP 명세를 화면별 [spec/](./spec/README.md) 과 규칙·숫자 중심의 [policy/](./policy/README.md) 로 나눔. 옛 명세는 [archive](./archive/mvp-spec-2026-12-05.md) 로 보관.
- **디자인**: 메인 컬러 `#3563EB`(파랑). 보라·그라데이션·글로우 금지. 다크 모드는 MVP 제외 ([DESIGN.md](./DESIGN.md)).
- **Git 흐름**: `main` 배포용 / `dev` 테스트용, 기능마다 브랜치 → `dev` 로 PR, 일반 merge(squash 금지), 리뷰 승인 필수 아님 ([CONVENTIONS 8장](./CONVENTIONS.md)).
- **브랜치 정리 규칙**: PR 이 머지되면 그 작업 브랜치를 원격·로컬 모두 바로 지운다. 머지 안 된 브랜치와 열린 PR 의 브랜치는 지우지 않는다 ([CONVENTIONS 8-5](./CONVENTIONS.md)). 이날 머지된 원격 브랜치 8개와 사업계획서 PR 3개(#15 → #18 → #22, 앞 PR 머지 뒤 `dev` 를 합쳐 차례로)를 정리·머지함.
- **제품 규칙**: 한 계정 한 역할 / 회사 인증은 선택 / 선정 뒤 계약·정산 제외 / 채팅 연락처 가리지 않음 / 채팅 요청 14일 만료 / 취소·만료는 재지원 가능·불합격은 불가 / 조회수 없음 / 크리에이터 국가는 거주 국가 하나. 전체는 [결정 기록](./policy/README.md#정한-것).
- **기술 결정 (ADR)**
  - [0009](./adr/0009-optional-company-verification.md) 회사 인증 선택 (번호 중복 정리로 0008 → 0009)
  - [0010](./adr/0010-crawling-scope.md) 검색엔진 색인 범위, AI·수집 봇 차단
  - [0011](./adr/0011-mvp-video-links.md) MVP 영상은 링크로 (직접 업로드 없음)
  - [0012](./adr/0012-mvp-notifications-minimal.md) 메일 3종만, 새 메시지는 웹 푸시. iPhone 은 홈 화면 추가 안내 필요
  - [0013](./adr/0013-multi-table-writes-via-rpc.md) 여러 테이블 쓰기는 RPC 전용
  - [0014](./adr/0014-scheduled-jobs-pg-cron.md) 예약 작업은 pg_cron
  - [0015](./adr/0015-chat-room-per-brand-creator.md) 채팅방은 브랜드 ↔ 크리에이터 단위
  - [0016](./adr/0016-ui-ko-en-locale-prefix.md) UI 한국어·영어, 영어는 `/en`
  - [0017](./adr/0017-user-content-translation.md) 채팅·공고 본문 "번역 보기"
  - [0018](./adr/0018-collaboration-warmup-stage.md) 선정 이후 협업·웜업 단계
  - [0019](./adr/0019-static-csp-without-nonce.md) nonce 없는 정적 CSP
- **운영**: 서버 위치 서울(Supabase `ap-northeast-2`, Vercel `icn1`). 관리자 계정은 환경변수 `ADMIN_EMAILS` 로 지정. 사업자 등록은 당분간 하지 않음 (알림톡·결제·애드센스는 등록 뒤).
- **환경**: `dev` = 개발(Supabase `collapia-dev`, Vercel Preview), `main` = 운영(`collapia-prod`, Vercel Production). 첫 클라우드 프로젝트가 시드니로 만들어져 서울에 다시 만듦.
- **개발 순서 변경**: 2단계 뒤에 화면 목업(가짜 데이터)을 먼저 만들고, 3단계(가입·로그인)부터 실제 DB 를 붙인다 ([dev-plan 5장](./dev-plan.md#5-개발-순서)).
- **DB 권한 방식**: 새 테이블·함수는 권한 없이 시작해 필요한 것만 grant, 바꾸면 안 되는 값·숨길 값은 컬럼 권한으로 막음, DB 함수 오류는 ErrorCode 문자열로 ([ARCHITECTURE 6장 구현 메모](./architecture/ARCHITECTURE.md#구현-메모-2026-12-05-2단계-마이그레이션)).
- **로컬 Supabase 포트**: 5532x (다른 로컬 프로젝트와 동시 실행).
- **와이어프레임 검토 뒤 변경**: 플랫폼을 TikTok·Instagram·YouTube 3개로 줄이고 공고는 기타 플랫폼 직접 입력 / 크리에이터 handle 은 활동명으로 자동 생성 / SNS 계정은 프로필 정보에서만, 설명 300자 / 프로필의 직접 업로드 영상 칸 삭제 / 인증 배지는 인증된 브랜드에만, 사람 이름 옆에는 없음 ([결정 기록](./policy/README.md#정한-것)). DB 는 새 마이그레이션으로 반영.
- **웜업 기본 항목**: 하루 이용 시간·좋아요·팔로우·리포스트 4개를 기본 템플릿에 넣고, 회사가 목표 수치를 정하고 고친다 (MVP). 계정 넘겨받기·세팅 템플릿·웜업 보수 등 그다음은 미정 ([policy/collaboration](./policy/collaboration.md#웜업-요구사항-장기-협업만)).
- **핵심 지표 측정**: 첫 게시 링크·시각과 계정 제재 기록은 MVP 이후. 베타 동안 첫 업로드 관련 2개와 90일 계정 생존율은 회사에 직접 확인하고, 게이트 통과율만 서비스 데이터로 잰다. 웜업 단계 제출 이력 표는 열린 결정으로 둠.

### 한 것

- 와이어프레임 25개 화면 기준으로 기능 명세·정책·아키텍처·API 문서 정리, 0단계(문서 정리) 완료.
- 협업 단계(웜업 → 확인 → 활동 중 → 종료), 후기·의견, 번역·언어 전환, 크리에이터 관리 화면 설계 추가.
- **1단계 프로젝트 기본 구성**: Next.js 16.5 + TypeScript strict + Prettier, FSD 레이어 lint 규칙, 한국어·영어 라우팅과 첫 화면, 정적 CSP·보안 헤더, Supabase 클라이언트·환경변수 검증, 로컬 Supabase 설정, CI(lint·typecheck·format·메시지 키·RLS·build·audit), Vercel 함수 서울 리전. Supabase 키 환경변수 이름을 publishable·secret 으로 변경.
- `CLAUDE.md` 작성 (문서 위치, 디자인·Git 작업 규칙).
- 사이드 비즈니스 메모를 [business/side-business.md](./business/side-business.md) 로 정리.
- **2단계 스키마·RLS**: 마이그레이션 11개(테이블 49개, DB 함수 24개, Storage 버킷 5개), pgTAP 권한 테스트 94개, 로컬 시드, DB 타입 생성, CI 에 DB 테스트 작업 추가. 클라우드 `collapia-dev` 에 적용하고 API 로 권한 확인.
- 화면 목업 시작: 공용 UI 컴포넌트, 역할별 헤더·푸터 (PR #14, 다른 세션).
- **08 공고 검색 목업** (`/jobs`): 가짜 데이터 24개로 키워드 검색·정렬·필터(PC 사이드바, 모바일 바텀시트+적용 칩)·페이지 번호. 필터 상태는 주소 쿼리가 원본이라 `getJobs(filters)` 만 Supabase 쿼리로 바꾸면 된다(5단계). 모바일 하단 탭(`spec/mobile.md`)과 공용 바텀시트·금액 포맷도 같이 추가.
- **랜딩 페이지 목업** (`/`, `/en`): 와이어프레임이 없어 스토리보드와 policy 문서의 사실만으로 6개 섹션을 구성 — 첫 화면(실제 공고 카드 3개) → 진행 흐름(크리에이터·브랜드) → 공고 조건표 → 지원자 보드 → 신뢰 장치(인증 선택·미인증 표시·샘플 보호·후기) → 마무리. 수치·후기·고객 사례는 쓰지 않음(DESIGN 5장).
- **09 공고 상세 목업** (`/jobs/[id]`): 조건표 9칸, 브리프(모바일은 3줄 접기), 레퍼런스 영상 타일, 지원서 질문, 미인증 브랜드 주의 안내, "번역 보기" 토글. 오른쪽 카드(PC)·하단 고정 바(모바일)의 버튼은 보는 사람과 지원 상태로 달라짐: 비로그인 / 크리에이터(지원하기·내 지원서 보기·다시 지원하기·다시 지원할 수 없어요·마감) / 회사·매니저(지원자 보기·수정·마감) / 관리자.
- **10 지원하기 목업** (`/jobs/[id]/apply`): 프로필 자동 첨부 → 포트폴리오 최대 3개 → 샘플 영상(드라이브 링크, 미리보기·보관 기간 안내) → 공고 질문(예/아니오·선택·숫자·글 종류별) → 남길 말. 모바일은 2단계(1/2). 서버 액션이 샘플 링크·필수 답변·개수를 다시 검증하고, 실패하면 입력값을 되돌려 폼이 비워지지 않게 함. 통과하면 `/me/applications` 로 이동(저장은 6단계 `apply_to_job` 에서). 비로그인은 `/login`, 회사·매니저와 불합격은 공고 상세, 진행 중 지원은 내 지원 현황으로 돌려보냄.
- 지금까지의 docs 를 [사업계획서 초안](./business/business-plan.md) 으로 정리. 시장 규모·경쟁사·수익 모델 확정안·팀·재무는 근거가 없어 `[작성 필요]` 로 남김.
- 사업계획서를 줄인 [원페이저](./business/one-pager.md) 와 투자용 슬라이드 [ir-deck.html](./business/ir-deck.html)(12장) 작성. 두 곳 모두 근거 없는 항목은 `[작성 필요]` 로 표시.
- 사업계획서 보강: 공고 플랫폼 표기를 12-05 결정(3개)에 맞춰 고치고, 시장 규모·국내 경쟁 플랫폼을 2차 출처 조사 메모로 추가(원문 미확인이라 확정 수치로 쓰지 않음). 해외 UGC 마켓플레이스 조사는 검색 도구 오류로 못 함.
- 사업계획서에 운영자가 알려 준 사실 반영: 문제(해외 기업 한국 크리에이터 수요, 연락 100 → 수락 50 → 실제 활동 약 20), 견인(회사 2곳 연결·4곳 협의, 크리에이터 200명 이상), 확장 방향(글로벌·관리 도구·단건 협찬·정책 Q&A 봇), 시장 규모 표(조사기관별, 원문 미확인). 원페이저도 같이 갱신. 투자용 슬라이드(ir-deck.html)는 아직 반영 안 함.
- 사업계획서 추가 반영: 100 → 50 → 20 은 회사 담당자에게 확인한 수치로 바꿈, 회사 인터뷰 인용(영어 원문 + 뜻), 회사 쪽 반응·Threads 반응 추가, 회사명은 비공개로 보류. **수익 모델 방향 결정**: 링크드인 구조 참고(회사 쪽 공고 슬롯·노출·크리에이터 검색, 스폰서 공고, 관리 도구 구독, 크리에이터 구독은 가장 나중) — [business-plan 6-1-1](./business/business-plan.md#6-1-1-참고-모델-링크드인). 단가·도입 순서는 미정이라 policy 결정 기록에는 아직 안 남김.
- 사업계획서·원페이저 수정 (운영자 검토 반영): 흐름을 지원 → 선정 → 채팅으로, UGC·Canvas UGC 정의와 시장 배경·근거 4가지(출처 링크) 추가, 계정 세팅·웜업 이탈 사례(2-3)와 국내 직접 섭외형 플랫폼 비교(4-3) 추가, 차별점을 "샘플로 팔로워 없는 크리에이터 찾기 + 계정 세팅·웜업 관리"로 정리. 크리에이터 매니징 트랙·매출 구조(6-3)·ADR 언급은 뺌, 수익 모델에 UGC 마케팅 컨설팅(제안) 추가, 현황은 "사이트 개발 중, 12월 둘째 주 베타 출시 예정"으로.
- 투자용 슬라이드(`business/ir-deck.html`)는 쓰지 않기로 해서 없앰 (운영자 요청). 사업계획서·원페이저의 링크도 뺌.
- 사업계획서 근거 추가: UGC 담당자가 크리에이터 이메일 수집 기능만 유료로 쓴다는 말 (2-1, 6-1-1).
- **12 내 지원 현황 목업** (`/me/applications`): 탭(전체·진행 중·선정·종료·받은 제안, 개수 표시), 지원 카드(진행 막대는 진행 중만), 선정 카드의 협업 버튼, 취소·만료·불합격 카드의 재지원 안내, 받은 제안 카드(수락하고 지원·채팅으로 문의·거절). 지원 취소·제안 거절은 확인 창 → 서버 액션 → 화면 목록·탭 개수가 바로 바뀜(목업이라 새로고침하면 처음으로). 공고 상세·지원 화면과 같은 목업 데이터를 씀.
- **03 브랜드 페이지 목업** (`/brands/[slug]`): 커버·로고·이름·인증 배지(인증된 브랜드만, 도메인 확인 표시)·업종·국가·웹사이트·소개, 요약 수치 4개, 진행 중 공고, 담당 매니저, 크리에이터 후기(평균 별점은 3개 이상일 때만). 버튼은 보는 사람에 따라 다름: 방문자는 없음 / owner·admin 은 페이지 편집·공고 등록·매니저 초대·(미인증이면) 인증 배지 신청 / 연결된 매니저는 공고 등록만.
- **04 매니저·에이전시 프로필 목업** (`/managers/[id]`): 왼쪽 요약 카드(유형·활동 국가·언어·전문 분야), 대행 중인 브랜드(연결됨·연결 요청 중, 게시 가능 여부), 내 공고(임시저장·게시 중). 본인에게는 연결 요청 중인 브랜드·"브랜드 연결"·"인증 배지 신청"·내 공고·프로필 편집이 보이고, 다른 사람에게는 연결된 브랜드만 보임. 검색엔진에 올리지 않음(ADR-0010).
- 04 에서 확인할 것: PNG 04 는 이름 옆에 "인증 배지 없음" 칩을 두는데 12-05 결정(사람 이름 옆에는 배지를 붙이지 않음)에 따라 뺌. PNG 의 "파트타임 매니저"는 DB 유형(개인/에이전시)에 없어서 "개인 매니저 (에이전시 소속)"로 표시. DB `manager_profiles` 에는 언어 칸이 없는데 04 는 "활동 국가·언어"를 보여줘서, 칸을 추가할지 정해야 함(목업은 언어를 표시). 매니저 프로필 편집·05-2(`/me/brands`) 화면은 아직 없어서 링크만 둠.
- **02 크리에이터 프로필 편집 목업** (`/me/profile`): 왼쪽 요약 카드 + 오른쪽 섹션 5개(기본 정보, SNS 계정, 경험, 포트폴리오 영상, 설정). 섹션마다 따로 저장하고 서버 액션이 칸별로 검증(프로필 주소 형식·30일 제한, SNS 주소는 고른 플랫폼 도메인, 포트폴리오는 TikTok·Instagram·YouTube·구글 드라이브 https 링크만, 경험 기간·한도 등). 새로 넣은 SNS 계정이 경험의 연결 선택지에 바로 반영됨. 저장은 5단계가 아니라 4단계에서(목업이라 새로고침하면 처음으로).
- 변경 (PNG 01~04 도착 후, 12-05): 02·03 을 새 PNG 와 비교해 보정. 02 섹션 순서를 와이어프레임대로(포트폴리오 → 경험 → 프로필 정보(기본·SNS) → 설정)로 바꾸고, 03 매니저 카드 버튼 문구를 "+ 매니저 초대 · 요청 관리"로. PNG 02 는 이후 결정(계정 링크는 프로필 정보에서만, 직접 업로드 칸 삭제, 계정 설명 300자) 이전 버전이라 그 부분은 결정대로 둠.
- **07 공고 등록 목업** (`/studio/jobs/new`): 섹션 6개(브랜드·기본 정보, 모집·보수, 크리에이터 조건, 제작·권리, 지원서 질문, 캔버스 UGC 일 때만 선정 후 활동 계정·웜업)와 오른쪽 미리보기 카드(실제 목록 카드 재사용). 임시저장은 형식만, 게시는 필수 항목과 미인증 브랜드 동시 게시 3개 한도를 서버 액션이 확인. 매니저가 올리면 "브랜드 · 담당 매니저 이름"으로 표시, 질문은 예/아니오·단답·서술·객관식·숫자·링크와 자동 불합격 조건, 템플릿 불러오기, 위로·아래로·복제·삭제.
- **채팅 개시 경로 확정 (수현, 12-05, 위의 "13 에서 채팅 요청 허용"을 대체)**: 회사→크리에이터 채팅은 두 길만. ① 크리에이터 찾기 → 프로필에서 채팅 요청(인증 브랜드, 첫 메시지 1개, 크리에이터 수락 후 이어감) ② 크리에이터가 지원 → 공고에서 선정 → 회사가 14 크리에이터 관리에서 연락(수락 불필요, 미인증 브랜드도 가능). 크리에이터가 먼저 회사에 거는 기능은 없고, 선정 전 지원자 관리(13)에는 채팅 버튼이 없음. 문서(policy·spec·ADR-0020·dev-plan)는 맞췄고 **DB 는 아직**: 선정한 크리에이터에게 방을 여는 함수가 새로 필요(`apply_to_job`·`send_offer` 의 방 생성 제거와 함께 6~8단계 전에).
- 충돌 줄이기 규칙 추가(수현, 12-05): PR 전 `dev` 합치기, worklog 줄 추가만(`.gitattributes` union), `database.ts` 재생성, 공용 변경 먼저 머지·DB PR 동시 금지는 **여러 세션이 동시에 작업할 때만** ([CONVENTIONS 8-7](./CONVENTIONS.md)). 메시지 파일 쪼개기는 지금까지 충돌이 없어서 뺌.
- 채팅 요청을 유료 기능·횟수 제한으로 할지는 검토 중(열린 결정, 사업계획서의 Talent Solutions "채팅 요청 확장"과 연결). **활동 크리에이터 전체 메시지는 MVP 에서 빼고 다음에 추가**([spec/README](./spec/README.md#활동-크리에이터에게-전체-메시지)).
- 열린 결정 1개 남음: 선정 전 지원자에게 주는 "브랜드 의견" 카드는 방이 없어서 전달 방법을 정해야 함(13 의 "의견 보내기").
- **01 가입 · 01-1 역할 선택 · 01-2/01-3 정보 입력 목업** (`/signup`, `/onboarding`, `/onboarding/info?role=`): 가입은 카카오 버튼 + 이메일(비밀번호 10자 이상·확인, 필수 동의 4개·선택 동의 2개·전체 동의). 역할 카드 3개(한 번 고르면 바꿀 수 없다는 안내) → 역할별 기본 정보. 단계 표시는 3단계, 회사만 "브랜드 인증"이 붙어 4단계. [spec/onboarding](./spec/onboarding.md) 대로 크리에이터는 활동명·거주 국가·사용 언어·카테고리(프로필 주소는 활동명으로 자동 생성), 회사는 회사명·웹사이트(https)·업종·국가 뒤에 "인증 신청하러 가기"(`/me/verify`)나 "인증은 나중에 하고 바로 시작하기"(`/studio/jobs/new`), 매니저는 이름·유형·소속 에이전시 뒤 `/me/brands`. 서버 액션이 칸별로 다시 검증하고, 회사명이 이미 인증된 브랜드와 같으면(공백·대소문자 무시) 막는다. 계정·세션 저장은 3단계.
- **브랜드 의견은 일방 전달로 결정 (수현, 12-05)**: 회사가 보내면 끝이고 크리에이터 답장·채팅은 없다. 알림은 서비스 안 알림 + **이메일 1통**이라 MVP 이메일이 3종 → 4종(`application.feedback_received`, 같은 지원에 하루 1통은 초안)이 됐다 ([ADR-0012](./adr/0012-mvp-notifications-minimal.md) 변경 메모). 카드 형식은 열린 결정으로 남김.
- **브랜드 의견 후속 결정 (수현, 12-05)**: 의견을 받은 지원은 크리에이터가 취소할 수 없고, 대신 의견 카드에서 새 샘플 링크를 보낸다(마지막 의견 뒤 1개, 링크만 → 채팅 아님). 크리에이터가 의견을 처음 연 날짜를 저장해 회사에 보여 준다. DB 변경을 최소로 하라는 요청에 따라 새 테이블은 `application_feedback` 하나(`read_at` 포함)이고, 샘플은 기존 `application_samples` 를 그대로 쓴다.
  - **DB 는 아직 안 바뀜** (6단계 전): ① `application_feedback` 테이블 + RLS ② `send_application_feedback` 를 새 테이블에 쓰도록 교체(방 없어도 가능, 지금은 방이 없으면 FORBIDDEN) ③ `withdraw_application` 에 "의견 있으면 불가" 검사 ④ 새 함수 `mark_application_feedback_read`, `add_application_sample` ⑤ enum `brand_feedback` 값은 지울 수 없어 안 쓰는 값으로 둠 + pgTAP 갱신.
- **05 인증 배지 신청 목업** (`/me/verify`, 회사·매니저만): 브랜드 이름·웹사이트·내 역할 → 인증 방법 4가지(도메인 이메일 / 사업자등록증 / 브랜드 초대 받기 / 기타 증빙, 하나 이상) → 제출. 도메인 이메일은 웹사이트와 같은 도메인·무료 메일 아님을 확인해 코드를 보내고, 코드를 확인한 뒤 제출하면 자동 승인 조건을 따진다(같은 도메인·같은 이름의 인증 브랜드가 있으면 관리자 검토로 넘어감). 제출 뒤에는 "인증 배지가 붙었어요(도메인 표시)" 또는 "검토 중이에요" 카드, 검토 중에도 공고 게시·지원자 관리·채팅은 그대로. 파일은 이름·크기·형식(10MB, PDF·이미지)만 검증하고 업로드는 4단계. 「나중에 하기」는 회사는 공고 등록, 매니저는 내 프로필로.
- **05-1 담당 매니저 관리 목업** (`/studio/brands/[orgId]/managers`, 그 브랜드 owner·admin 만): 이메일·COLLAPIA 아이디로 매니저 초대(형식·중복 검증, 14일 유효), 탭 3개(받은 요청 수락·거절 / 보낸 초대 다시 보내기·취소·만료 / 담당 매니저 담당 해제). 거절·취소·해제는 확인 창을 거치고 처리하면 목록·탭 개수가 바로 바뀐다. 03 브랜드 페이지의 "매니저 초대 · 요청 관리"가 이 화면으로 연결됨.
- **05-2 브랜드 연결 · 초대 받기 목업** (`/me/brands`, 매니저만): 받은 초대(수락하고 연결 / 거절), 브랜드 이름 검색 → 하나 고르기 → 요청 보내기(남길 말 없음)(이미 연결된 브랜드·요청 중 브랜드는 고를 수 없음, 거절된 브랜드는 7일 대기), 보낸 요청 목록(대기 중·연결됨·거절됨, 요청 취소). 처리하면 목록이 바로 바뀐다. 요청·초대 처리와 검색은 서버 액션이 권한(매니저)을 확인.
- 확인 창 버튼(요청 거절·초대 취소·담당 해제 등)은 중복을 없애려 공용 `ConfirmActionButton` 으로 합침.
- **새 브랜드 등록 목업** (`/me/brands/new`, 매니저만, 05-2 의 "+ 새 브랜드 등록"): 브랜드명·웹사이트(https)·업종·국가, 이미 인증된 브랜드와 같은 이름이면 막음. 만들면 "미인증 브랜드로 시작해요" 카드에서 공고 등록·인증 배지 신청으로 이어짐(회사 가입과 별개, 정책의 매니저가 만드는 owner 없는 브랜드). 업종 목록은 `entities/org` 로 옮겨 온보딩과 같이 씀.
- **브랜드 자료 올리기는 MVP 이후로 결정 (수현, 12-05)**: 다른 세션이 제안한 기능(브랜드 단위 정책·가이드라인·FAQ 자료, 협업 중인 크리에이터와 멤버만 열람)을 [spec/README MVP 이후](./spec/README.md#브랜드-자료-올리기)에 초안과 정할 것 4가지(종료된 협업 열람, 선정 전 지원자 공개, 알림, 개수 한도)와 함께 남김. DB 변경(표·비공개 저장소·권한)은 하지 않음.
- **05-1 담당 매니저 관리 목업** (`/studio/brands/[orgId]/managers`, 그 브랜드 owner·admin 만): 이메일·COLLAPIA 아이디로 매니저 초대(형식·중복 검증, 7일 유효), 탭 3개(받은 요청 수락·거절 / 보낸 초대 다시 보내기·취소·만료 / 담당 매니저 담당 해제). 거절·취소·해제는 확인 창을 거치고 처리하면 목록·탭 개수가 바로 바뀐다. 03 브랜드 페이지의 "매니저 초대 · 요청 관리"가 이 화면으로 연결됨.
- 사업계획서·원페이저를 dev 결정에 맞춤: 채팅 두 길, 장기만 활동 계정 등록, 브랜드 의견, 웜업 MVP/이후 구분, 현황은 "MVP 개발 진행 중". 보충: 5-1 핵심 지표(가설), 100 → 50 → 20 출처(운영자가 진행 중인 필기 앱의 한국인 UGC 담당자 인터뷰), 채팅 요청 유료화·관리 도구 다음 기능 후보, 10장 팀(개발자·영업 구인 중)·필요 자금 항목, 미인증 브랜드는 선정한 사람에게만 연락.
- 사업계획서 2-1 에 100 → 50 → 20 인터뷰 날짜(2026-12-03) 추가, 정책 결정 기록의 깨진 채팅 요청 링크 3곳 수정.
- **06 크리에이터 찾기 목업** (`/creators`, 인증된 회사·매니저만): 키워드(이름·한 줄 소개) + 필터(카테고리·플랫폼 계정·거주 국가·언어·얼굴 노출)를 주소 쿼리로 들고(PC 왼쪽 패널, 모바일은 필터 시트와 적용 칩, 시트 버튼에 결과 수), 카드는 사진·활동명·국가·언어·카테고리만, 한 페이지 20명(가짜 크리에이터 26명). 카드를 누르면 06-1 프로필(`/creators/[handle]`, 다음 작업)로 간다. 연결된 브랜드 중 하나라도 인증돼 있으면 쓸 수 있고, 아니면 "인증 후 이용할 수 있어요" 안내와 인증 신청 버튼만 보여 준다. 얼굴 노출 필터는 "가능"/"불가"이고 "상관없음"으로 등록한 크리에이터는 둘 다에 나온다.
- **06-1 크리에이터 프로필 보기 목업** (`/creators/[handle]`): 같은 페이지를 보는 사람에 따라 다르게 보여 준다. 본인·인증된 회사·매니저·관리자는 전체(소개·계정 링크·포트폴리오 영상·경험·브랜드 후기·희망 단가), 비로그인·다른 크리에이터·미인증 회사/매니저는 사진·활동명·한 줄 소개·국가·언어·카테고리만과 안내. 인증된 회사·매니저에게는 오른쪽에 "채팅 걸기"(관련 공고 선택 + 첫 메시지 1개, 이미 방이 있으면 "채팅 열기", 요청 중이면 안내)와 "공고 제안하기"(내 공고 골라 + 선택 메시지, 채팅과 별개)와 신고 링크, 본인에게는 프로필 수정, 관리자에게는 안내만. 평균 별점은 후기 3개 이상일 때만. 서버 액션이 인증된 브랜드·메시지 길이(1,000자)·공고 선택을 확인.
- 후기 이름 정리 (수현, 12-06): 06-1 의 "브랜드 후기"는 브랜드가 쓴 후기라 "브랜드가 쓴 후기"로 바꿔 헷갈림을 줄임. 크리에이터가 브랜드에게 쓴 후기는 03 브랜드 페이지에 공개(기존 그대로).
- **11 채팅 목업** (`/messages`, `/messages/[id]`, 크리에이터·회사·매니저): 방은 **브랜드 ↔ 크리에이터 단위**(와이어프레임 11 의 공고별 방이 아니라 명세 기준). PC 는 목록(전체·안 읽음·대화 요청 탭) · 대화 · 오른쪽 패널(상대 페이지 링크, 이 상대와 진행 중인 공고, 신고·차단), 모바일은 목록 → 대화 2단계에서 "진행 중 공고 n개"와 ⋮ 메뉴가 바텀시트로 열림. 메시지는 텍스트만(2,000자), 이미지·PDF 첨부(이름·크기·형식만 검증, 영상은 드라이브 링크 안내), Enter 전송, 시스템 메시지(지원·상태 변경·제안)는 공고 이름 링크, 외국어 상대 메시지에 "번역 보기"(목업 번역문), 미인증 브랜드면 상단 고정 주의 안내. 채팅 요청은 크리에이터가 수락·거절(수락 전엔 입력 잠김, 브랜드는 기다리는 중 안내, 14일 뒤 닫힘 표시), 차단은 방 단위(차단한 쪽만 해제), 회사·매니저는 지원 상태를 지원 완료 → 검토 중 → 선정/불합격으로 바꾸고(불합격 사유 선택) 바로 시스템 메시지로 반영됨. 서버 액션이 방 접근권한·차단·수락 전·글자 수·파일 형식·상태 전이를 검증.
- **13 지원자 관리 목업** (`/studio/jobs/[id]/applicants`, 그 공고 브랜드의 회사·매니저): 공고 선택 · 모집/선정 현황(선정 1/5) · 마감, 보드(4열, PC 기본)와 목록(모바일 기본) 전환, 필터(얼굴 노출·언어·샘플 제출 여부, 모바일은 시트와 상태 칩), 카드(이름·재지원·국가·언어·얼굴 노출·필수 조건 충족 여부·샘플 보기·다음 단계 버튼, 선정 전엔 채팅 버튼 없음). 선정 인원이 차면 안내가 나오고 선정 버튼이 막힘. 카드를 누르면 오른쪽 상세 패널(프로필 링크, 필수 조건, 비공개 샘플 드라이브 플레이어와 "의견 뒤에 보낸 샘플", 포트폴리오, 추가 질문 답변, 상태 바꾸기, **의견 보내기**(일방 전달, 크리에이터가 읽은 날짜 표시), **팀 메모**). 불합격은 24시간 안에 검토 중으로 되돌릴 수 있고, 상태 바꾸기는 채팅(11)과 같은 기능을 씀. 진입은 공고 페이지(09)의 "지원자 관리" 버튼(그 공고 브랜드의 회사·매니저와 관리자만, 수현 12-06)이고 상단 메뉴는 "지원자 관리" 대신 "내 공고"(공고 목록 `/studio/jobs`, 수현 12-06: 지원자 관리만 공고 페이지에서, 공고 목록은 따로)로 바꿨다. 공고 목록은 04 매니저 프로필의 "내 공고 목록(임시저장 / 게시 중)"을 따라 만들었고 와이어프레임에는 없다. **관리자는 보기 전용**(상태·의견·메모 없음, 비공개 샘플·팀 메모는 안 보임).
- **14 크리에이터 관리 목업** (`/studio/creators`, 회사·매니저, 연결된 브랜드의 협업만): 탭(전체·웜업 중·확인 대기·활동 중·종료, 개수)과 필터(브랜드·공고·형태)를 주소 쿼리로 들고, PC 는 표(크리에이터·공고·형태·단계·진행 N/M 승인·활동 계정·활동 시작·채팅/상세), 모바일은 카드. 행의 상세는 오른쪽 패널: 진행 바(장기: 웜업 → 회사 확인 → 활동 중 / 단건: 활동 중 → 종료), 체크리스트(활동 계정 등록 + 웜업 단계, 제출한 계정 링크·인증 사진·설명, 상태), 확인 대기 단계의 **승인 / 보완 요청(사유 필수)**, 모든 단계가 승인돼야 켜지는 **활동 시작**(확인 창), **협업 종료**(확인 창, 종료한 협업은 못 열음), **후기 쓰기**(별점 1~5 + 500자, 활동 중이거나 종료 후 14일 안), **채팅**(방이 있으면 열기, 없으면 첫 메시지를 적어 수락 없이 바로 열기), 팀 메모(13 과 같은 메모). 처리하면 단계·탭 개수가 바로 바뀜. 후기 쓰기는 크리에이터 쪽(보수 질문 포함)까지 한 번에 만들어 둠(15·16 에서 재사용).
- dev-plan 의 옛 색 기록(메인 #3563EB)에 "변경 (2026-12-06): 바이올렛 #6D42F5, 로고·파비콘 확정" 메모를 붙임(예전 기록은 고치지 않음). 새 색·아이콘이 지원자 관리·채팅 등 기존 화면에서 깨지지 않는지 확인함(코드에 색을 직접 쓴 곳 없음, 글자 대비 모두 4.5:1 이상).
- **15 협업 상세 · 웜업 진행 / 16 내 협업 목업** (`/me/collaborations/[id]`, `/me/collaborations`, 크리에이터 본인): 16 은 진행 중 / 종료 탭, 브랜드별로 묶은 카드(인증 표시·업종·국가, 협업별 형태·시작일·활동 계정·단계·협업 상세·채팅·후기 쓰기), 맨 위 "해야 할 일"(조건 확인·제출 전·보완 요청). 15 는 진행 바(장기: 조건 확인 → 웜업 → 회사 확인 → 활동 중 / 단건: 조건 확인 → 활동 중 → 종료)와 지금 단계 요약, 처음에는 **조건 확인**("COLLAPIA 는 당사자가 아니에요" 고지·브랜드 신원정보·조건서·표준 조항 요약·광고 표기 체크·동의 / 거절·남은 기한), 동의하면 장기는 활동 계정 등록 + 웜업 단계 제출(회사가 켠 계정 링크 / 인증 사진 3장 / 설명 500자만, "내 프로필에도 추가", 보완 요청 사유 확인 후 다시 제출), 오른쪽에 진행 안내·채팅 열기·브랜드 페이지·후기 쓰기(보수 질문 포함)·문제 신고. 거절하면 협업이 종료되고 지원은 "선정"으로 남음.
- **14 에 조건 확인 단계 반영** (정책 ADR-0021): 탭 "조건 확인 중", 단계 배지, 진행 바에 조건 확인 추가, 상세에 "협업 조건"(동의 상태·남은 기한·조건서 보기 창)과 문제 신고 링크, 동의 전에는 체크리스트·활동 시작을 숨김. 조건서 보기(`AgreementTermsView`)는 14·15 가 같이 씀.

### 논의 · 확인 필요

- 필터의 보수 범위는 `pay_usd_equiv`(달러 환산) 기준이라 화면에 "달러 환산 기준" 안내를 넣음. 와이어프레임 M2 의 플랫폼 5개·PC 의 Reels/Shorts 칩은 12-05 결정(3개)에 맞춰 TikTok·Instagram·YouTube 로 그림.
- 랜딩 문구 확인 필요: "지금은 무료"(spec/README 의 "초기에는 무료로 운영")를 첫 화면에 써도 되는지, 로고·워드마크 확정 전이라 헤더는 글자 로고 그대로. 랜딩 SEO(제목·설명·sitemap)는 10단계에서.
- 모바일 하단 탭에 "크리에이터 찾기"가 없음(`spec/mobile.md` 5탭 기준). 회사·매니저가 모바일에서 크리에이터 찾기로 가는 길을 어디에 둘지 정해야 함.
- 공고 상세 목업의 남은 것: 저장·마감 버튼은 동작 없음(5단계 `saveJob`·`closeJob`), 레퍼런스는 새 탭 링크(플레이어 임베드는 4단계 링크 파이프라인), 없는 공고 id 는 스트리밍 때문에 HTTP 200 + not-found 화면이라 5단계 ISR 에서 404 상태 코드와 JSON-LD 를 확인. 신고 링크 `/report` 는 아직 없는 화면.
- 모바일 상세는 와이어프레임 M3 의 전용 상단 바(‹ 공고 상세 · 공유) 대신 공용 헤더 + "공고 목록" 링크를 씀. 하단 고정 바가 하단 탭 위를 덮는 방식이라 탭 숨김은 별도 처리 없음.
- 10 지원하기에서 와이어프레임·명세·DB 가 어긋났던 곳은 같은 날 정리함: 영상 업로드(링크 입력으로 구현, 직접 업로드는 MVP 이후), 지원서 임시저장·"답변 미리 채워 넣기"(MVP 이후, 체크박스 삭제), "함께 보여줄 계정 링크 선택"(없앰, 회사는 지원자 상세의 프로필에서 SNS 계정을 봄). [결정 기록](./policy/README.md#정한-것). 남은 것: "회사에 남길 말" 1,000자 한도는 임의값이라 정책에 정해야 함. M4 의 "한 줄 소개"는 PC 의 "회사에 남길 말"과 같은 칸(`message`)으로 통일.
- 12 내 지원 현황 결정 (같은 날 정리): 탭 이름은 "종료"(불합격·지원 취소·만료), "내 지원서 보기"는 MVP 이후, 불합격 사유에서 "다른 지원자와 진행하기로 했어요"를 빼고 기타는 회사가 직접 입력(DB enum 에서도 `chose_other` 제거, 새 마이그레이션). 불합격 사유 문구(조건이 맞지 않았어요 등)는 임의로 쓴 것이라 확인 필요.
- **채팅 정책 변경** ([ADR-0020](./adr/0020-chat-only-when-brand-starts.md)): 채팅은 회사가 직접 걸었을 때만 열림. 지원·제안은 방을 열지 않고, 크리에이터가 먼저 거는 기능도 없음. 제안은 채팅과 별개이고 제안을 거절해도 이미 있는 방은 남음. 12 화면의 "채팅 열기"·"채팅으로 문의"는 방이 있을 때만 보이고, 제안에 붙은 회사 메시지는 카드에 보임. 문서(policy/spec/ARCHITECTURE/SECURITY/API/dev-plan)는 맞췄다.
  - **DB 는 아직 안 바뀜**: `apply_to_job`·`send_offer` 가 지금도 방을 만든다(2단계 마이그레이션). 6단계 전에 고쳐야 하고 `conversations.origin` 의 `application`·`offer` 값과 pgTAP 도 같이 정리.
  - 열린 결정 2개 ([policy/README](./policy/README.md#열린-결정)): 회사가 지원자에게 채팅을 거는 경로(지금은 인증된 회사가 프로필에서만 → 미인증 회사는 지원자와 대화할 방법이 없음), 방이 없을 때 "브랜드 의견" 카드 전달 방법.
  - 확인한 해석: 제안에 붙인 메시지(`offers.message`)는 제안 카드의 글이고 채팅이 아님. 틀리면 알려 주세요.
- 12 에서 그대로 둔 것: 선정 카드 안내는 PC 문구로 통일, "진행 중" 개수는 선정 포함, 확인 창(지원 취소·제안 거절)은 와이어프레임에 없는데 추가, M5 모바일 카드는 채팅·공고 두 버튼 + 지원 취소.
- 03 브랜드 페이지에서 확인할 것: PNG 폴더에는 01~04 화면이 없어서 `wireframe/03-brand-page.html`(초기 버전: "인증된 회사" 글자, Reels)과 최신 명세를 기준으로 만듦. 명세는 "매니저의 연결 요청 수락·거절"을 이 화면에 두는데, 05-1 과 겹쳐서 이 화면은 "연결 요청 n건 · 확인하기" 링크만 두고 05-1(`/studio/brands/[orgId]/settings`)로 보냄. 평균 응답은 일 단위, 후기 신고 링크 `/report` 와 05-1 화면은 아직 없음.
- 02 프로필 편집에서 확인할 것: PNG 폴더에 02 가 없어 `wireframe/02-creator-profile.html`(조회수 표시 등 초기 버전)과 최신 명세를 기준으로 만듦(조회수 없음, SNS 계정에 이름·설명, 경험, 프로필 주소, 검색 노출). 섹션 순서는 명세 순서(HTML 은 포트폴리오가 맨 위).
  - 소개(bio): 02 명세에 입력칸을 추가하고 한도를 300자로 정함(DB check 도 1,000자 → 300자 마이그레이션). 한 줄 소개(80자)와는 별개.
  - 거주 국가·사용 언어 선택지(국가 10개, 언어 7개)와 활동명 30자·회사명 80자·포트폴리오 제목 60자 한도는 정책에 없어 임의로 정함. 확정 필요.
  - 프로필 사진은 고른 이미지를 화면에서 미리 보기만 함(업로드는 4단계 업로드 파이프라인).
  - 경험의 "COLLAPIA 에서 선정된 공고를 경험으로 자동 추가"는 아직 없음(선정 데이터가 생기는 7단계 이후).
- 07 공고 등록에서 확인할 것:
  - 와이어프레임 07 은 플랫폼 5개(Reels·Shorts·네이버 클립·Facebook)라 12-05 결정(TikTok·Instagram·YouTube 3개 + 기타 플랫폼 직접 입력 최대 3개)에 맞춰 바꿨고, "브리프 파일·레퍼런스 영상 첨부" 업로드 칸은 레퍼런스 영상 **링크**(최대 5개)와 브리프 **파일**(PDF·이미지, 최대 5개)로 나눔. 파일은 고른 이름만 목록에 둠(업로드는 4단계 파이프라인).
  - 와이어프레임에 없는 웜업 섹션은 `spec/creator-management.md` 의 "07 에 추가" 항목대로 넣음. "브랜드 기본 템플릿"은 아직 저장된 곳이 없어서 목업 기본 3단계를 불러옴(브랜드 설정 화면은 후속).
  - 자동 불합격 조건은 예/아니오("아니오"면)와 숫자(최소값)만 둠. 객관식 보기별 조건은 명세에 없어서 뺌.
  - 국가·언어 선택지는 공고 검색 필터와 같은 3개씩(국가는 비우면 무관). 입력 한도는 DB check·API 값(제목 100자, 브리프 5,000자, 인원 1~100, 영상 1~50개·1~90초 등)을 그대로 씀.
  - 게시하면 "내 공고 보기" 링크(`/studio/jobs`)가 가는데 그 화면은 아직 없음. 실제 게시 결과(공고 id)는 5단계 `publish_job` 에서.
  - 매니저 미리보기 사용자에게 미인증 브랜드(모자이크 스튜디오, 게시 중 3/3)를 연결해 한도 안내를 확인할 수 있게 함.
- 헤더의 언어 전환 버튼(`usePathname`)이 주소가 정해지지 않은 경로(`/jobs/[id]/apply`)에서 정적 렌더링을 막아서 Suspense 로 감쌌음.
- 목업 `entities/job` 의 `index.ts` 에 클라이언트·서버 코드가 섞여 있어, 5단계에서 Supabase 서버 쿼리를 붙일 때 클라이언트 번들에 끌려오지 않게 쿼리 진입점을 나눠야 함.
- 메인 컬러 후보 비교(파랑 `#3563EB` / 보라 `#7655E8` / 주황 `#F47738` / 분홍): 보라는 AI 느낌의 대표 색이라 제외하고, 주황은 흰 배경 대비가 약 2.8:1 이라 흰 글자 버튼에 못 쓰는 점을 확인한 뒤 파랑으로 확정.
- 사업자 등록 없이 무료로 모으는 단계: 애드센스(수익), 카카오 로그인 이메일 동의항목의 비즈 앱 요건, Vercel Hobby 의 비상업 조건을 출시 전에 확인.
- 웹 푸시: iPhone 은 홈 화면 앱에서만 받음. Safari 가 아닌 브라우저와 최신 iOS 동작은 실기기로 확인 ([NOTIFICATIONS 1-2장](./architecture/NOTIFICATIONS.md)).
- 슬라이드를 claude.ai Artifact 로 올리는 것은 이 세션의 인증 방식(`ANTHROPIC_AUTH_TOKEN`) 때문에 막혀서, 저장소의 HTML 파일로 만듦.
- 테스트 형식(pgTAP · Vitest · Testing Library · Playwright) 안은 제안만 했고 문서에는 아직 없음. (같은 날 pgTAP 은 2단계에서 도입, `npm run test:db`)
- 아직 안 만든 DB 함수: 크리에이터 찾기, 인증 승인·도메인 자동 승인·연락처 열람(9단계), 예약 작업·관리자 통계(10단계), 번역(5단계).
- `collapia-dev` DB 비밀번호가 대화에 한 번 노출됨 → 대시보드에서 재설정 필요.
- 클라우드 DB 적용은 지금 수동(`supabase db push`). 운영 배포 전에 자동화 여부를 다시 정한다.
- 와이어프레임 PNG 와 명세가 다른 곳(크리에이터 사용 언어·카테고리, 회사 담당자·로고, 매니저 국가·언어·대행 브랜드)은 **명세를 따르기로 함** (수현, 12-05). PNG 에만 있던 칸은 구현하지 않음.
- **12-05 결정 반영**: 단건·리뷰 협업은 선정 뒤 계정 링크를 받지 않고, 단건의 기획→대본→영상 검토→게시 링크 흐름은 MVP 제외 (따로 기획). 선정 뒤 채팅은 수락 없이 열림 확인. "브랜드 의견"은 일방 전달과 채팅형 중 검토 중 ([열린 결정](./policy/README.md#열린-결정)).
- 온보딩 입력 한도(활동명 30자, 이름 30자, 회사명 80자 등)는 임시 값으로 두고 다음에 정하는 열린 결정으로 올림. 비밀번호 규칙의 서버 검증(10자 이상)은 3단계에서 Supabase Auth 규칙과 맞출 것. 카카오 로그인은 버튼만 있고 바로 역할 선택으로 이동.
- 05 의 목업 한계: 반려 상태(사유 표시·다시 신청)는 데이터가 없어 화면을 만들지 않았고, 이미 인증된 회사도 신청 화면을 그대로 본다(실제 인증 상태는 5단계). 인증 코드는 숫자 6자리면 통과시키는 목업이고 도메인 이메일 자동 승인의 "코드 확인"은 3단계 이후 서버가 기록으로 판단해야 함. 증빙 설명 500자·기타 증빙 파일 5개는 정책에 없어 임시로 정한 값, 무료 메일 도메인 목록(gmail·naver·daum 등)도 초안.
- 05-1·05-2 결정 (수현, 12-05): PNG 의 "맡길 권한" 칩·"권한 변경"은 MVP 이후, 초대 유효기간은 DB 기본값 14일 그대로, 연결 요청의 남길 말은 뺌(요청 메시지 칸을 DB 에 둘 필요 없음). 거절 뒤 7일 재요청 제한만 PNG 값이라 임시(열린 결정).
- 05-2 의 "+ 새 브랜드 등록"은 12-05 에 작은 폼(이름·웹사이트·업종·국가)으로 만들기로 정해 화면을 추가함. 만든 브랜드의 slug 생성·중복 검사·만든 사람 기록은 5단계.
- 05-2 의 "+ 새 브랜드 등록" 링크(`/me/brands/new`)는 와이어프레임에 화면이 없어 아직 없음(404). 정책상 매니저가 대행하는 브랜드의 페이지가 아직 없을 때 직접 만드는 길이고(회사 가입과 별개), 화면은 따로 정해야 함.
- 05-1 은 명세·DB 에 맞춰 PNG 의 "맡길 권한" 칩과 "권한 변경" 버튼을 뺌(권한 세분화는 열린 결정). 초대 유효기간 7일·거절 뒤 7일 재요청 제한은 PNG 값이라 임시로 따름(DB 기본값은 14일, 함수에서 지정). 받은 요청의 메시지는 DB 에 둘 칸이 없어 `org_members.description` 재사용 여부를 5단계에서 정해야 함.
- 웜업 기본 항목: 목표 수치를 단계 설명에 적을지 숫자 칸을 따로 둘지, 브랜드 기본 템플릿(`warmup_templates`)에 기본 4개를 처음부터 넣을지(시드·생성 시 기본값)는 화면·DB 작업 때 정한다. 마이그레이션은 아직 없음.
- 사업계획서 5-1 핵심 지표 중 "첫 업로드"·"계정 생존율"은 MVP 가 활동 시작 뒤 게시물·계정 제재를 기록하지 않아 지금은 잴 수 없다. 재는 방법을 정해야 함. 인터뷰 날짜와 필요 자금 금액도 비어 있음.
- `policy/README.md` 의 `chat.md#채팅-요청` 링크 3곳은 제목이 "채팅 요청 (길 1)" 로 바뀌어 앵커가 깨져 있음.
- 06 은 명세를 따라 PNG 에서 뺀 것: 정렬(추천순, 기준이 정해진 게 없음), 희망 단가 범위, "앱 전용 계정 운영 경험"·"COLLAPIA 선정 경험 있음" 필터, 플랫폼의 네이버 클립·Facebook(12-05 결정으로 3개), 카드의 "TikTok 2개 계정"·"업로드 영상만" 태그. 필요하면 명세에 넣을지 정해야 함. 인증 판정(연결된 브랜드 중 하나라도 인증)은 문서에 "인증된 회사·매니저"로만 있어 제가 정한 해석이고, 조회 기록·하루 열람 한도는 5단계.
- 06-1 은 명세를 따라 PNG 에서 다르게 한 것: "직접 업로드한 영상" 대신 링크로 받은 "포트폴리오 영상"(지금은 새 탭으로 열고 플레이어 재생은 링크 파이프라인 때), "최근 접속 오늘" 표시 없음(명세에 없음), 관리자의 경고·정지 버튼은 회원 관리(A) 화면이 없어 안내만, 경험의 "COLLAPIA에서 선정됨" 표시는 5단계. 신고 버튼은 `/report` 링크(화면 없음, 공고 상세와 같음). 채팅 요청·제안은 브랜드 이름으로 보냄(수현, 12-06): 매니저는 대행 브랜드 중 인증된 브랜드를 골라 보내고, 방·요청 상태도 브랜드별. "인증된 회사·매니저"는 브랜드 단위 인증이라 매니저 본인의 인증은 따로 없고, 인증된 브랜드를 대행하는 매니저를 뜻함.
- 13 은 명세를 따라 PNG 와 다르게 한 것: 선정 전 카드의 "채팅" 버튼 없음(선정하면 14 에서 채팅), 재지원은 "재지원" 표시만 두고 "이전 지원 N건" 줄은 뺌(수현, 12-06), 불합격 사유는 선택이고 상태 바꾸기 폼에서 고름. 목록의 "선정 인원이 다 찼을 때 공고 마감" 버튼은 아직 없고 안내만 있음.
- 관리자 지원자 보기(수현, 12-06)는 보기 전용이고 비공개 샘플·팀 메모를 숨김. **관리자의 샘플 열람은 추천 방식으로 결정**: 신고·분쟁 접수 건에 한해 관리자 화면 "샘플 보기"(사유 필수)로만 열고 감사 로그에 남김, 팀 메모는 관리자에게도 안 엶 ([policy](./policy/jobs-and-applications.md#샘플-영상-사용-범위)). 구현은 A 시리즈(신고 처리)와 DB 함수(`audit_logs` 기록 + 샘플 반환, 6단계 전)에서.
- 14 는 [spec/creator-management](./spec/creator-management.md)와 PNG 가 거의 같아 그대로 만들었고, 목업이라 서버가 화면에서 한 승인·단계를 기억하지 못해 활동 시작·협업 종료는 화면이 넘긴 현재 상태로 조건을 검사함(6단계에서 DB 단계로 검사). **다른 세션이 정리 중인 협업 계약·광고 표기 정책**(ADR-0021 초안: 선정 뒤 조건 확인·표기 키트 단계 추가)이 dev 에 들어오면 14·15 의 단계·체크리스트·종료 조건을 맞춰야 함. 이 브랜치는 #43(지원자 관리: 팀 메모·SidePanel) 위에 쌓여 있음.
- 15·16 은 [spec/creator-management](./spec/creator-management.md)와 PNG 를 같이 따랐고 PNG 와 다른 곳: 16 의 "채팅"은 회사가 채팅을 걸어 방이 열린 협업에만 보임(크리에이터가 먼저 걸 수 없음), 15 의 "채팅 열기"는 방이 없으면 안내 글. **아직 안 한 것**: ① 조건 변경 제안·재동의(14 "조건 변경 제안"과 15 의 변경안 동의 — 정책엔 MVP 에 있음), ② 정책 변경(#46)으로 생긴 다른 화면의 반영 — 09·07 의 "광고 표기 필수" 조건과 고지 박스·게시 체크, 10 지원의 "당사자 아님" 고지, 가입 때 회사·매니저 필수 동의, 13 에서 선정할 때 브랜드 신원정보 입력 창, 선정 시 협업이 "조건 확인"으로 만들어지는 흐름. 목업은 서버가 화면의 동의·제출 상태를 기억하지 못해 제출 액션이 화면의 동의 상태를 받아 검사함(6단계에서 DB 로).

---

## 2026-12-04

> 당시 기준 기록. 이후 바뀐 것은 괄호에 적었다.

- 로그인 방식 확정: 이메일 + 카카오 (구글은 보류).
- 영상 제한 확정: 최대 1분 30초, 200MB (→ 12-05 MVP 는 직접 업로드 없이 링크로, [ADR-0011](./adr/0011-mvp-video-links.md)).
- 알림 정책 확정: 인앱 + 이메일, 카카오 알림톡은 사업자 등록 후, 수신 동의 분리 (→ 12-05 웹 푸시를 MVP 에 넣고 메일은 3종으로 줄임, [ADR-0012](./adr/0012-mvp-notifications-minimal.md)).
- 지원 상태에서 "최종 후보" 제거, 채팅 연락처 가리지 않음, 상시모집, 플랫폼 5개(TikTok · Instagram · YouTube · Facebook · 네이버 클립) 확정.
- 회사 인증을 필수에서 선택으로 변경 ([ADR-0009](./adr/0009-optional-company-verification.md)).
- 아키텍처 문서 작성: API, NOTIFICATIONS, SECURITY, ADR 0001~0008.
- MVP 기능 명세 초안 작성.
- 와이어프레임 보완: 크리에이터 찾기, 프로필 보기 공용 페이지, 경험 항목, 관리자 화면(공고·회원·신고·대시보드·통계).

## 2026-12-03

- 서비스 이름 COLLAPIA 로 결정 (후보 Collink 제외). `.com` 도메인은 확보 전.
- 기술 스택·프론트엔드 규칙 결정: Next.js + Supabase, FSD, SSR/SSG.
- MVP 와이어프레임 13개 화면 제작.
- 사이드 비즈니스 기획안 작성, 크리에이터 5명 파일럿으로 시작하기로 결정 ([side-business](./business/side-business.md)).
- UGC 크리에이터 프로그램을 운영하는 회사 28곳 리서치.

- 11 의 목업 한계·확인 필요: 안 읽음·읽음 처리와 새 메시지 실시간 반영(TanStack Query 폴링 또는 Realtime 은 6단계에서 정함), 새 메시지 웹 푸시와 iPhone 홈 화면 추가 안내 시트(NOTIFICATIONS 1-2)는 아직 없음, "공유 파일" 모아 보기 메뉴(PNG M7)는 명세에 없어 뺌, 신고 링크 `/report` 화면 없음. 관리자는 대화방에 들어갈 수 없게 해 둠(신고된 메시지만 별도 열람, 감사 로그). 채팅 안 상태 변경에는 불합격 되돌리기(24시간)가 없고 지원자 관리(13)에서 다룸.

### 공고 찾기 검색·필터·정렬을 DB 쿼리로 (5단계 남은 일)

- 공고 찾기(08)가 게시 중 공고를 500개까지 한꺼번에 읽어 서버 코드로 거르던 것을 DB 쿼리(검색·필터·정렬·페이지·개수)로 바꿈. 익명은 RPC 를 못 쓰므로(보안 기본 규칙) PostgREST 필터로만 거르고, 마이그레이션은 없음.
- 검색어는 지금처럼 공고 제목·브랜드 이름·담당 매니저 이름에서 찾음: 브랜드·매니저 id 를 먼저 찾아(각 100개까지) or 조건에 넣음. `%` `_` `"` 같은 글자도 글자 그대로 찾음.
- 목업 공고는 같은 필터로 걸러 DB 결과와 함께 정렬함. 그래서 요청한 페이지 끝까지의 DB 공고를 읽음 (2쪽부터는 개수를 먼저 세서, 없는 페이지면 마지막 페이지). 목업 공고를 목록에서 빼면 바로 `range` 한 번으로 줄일 수 있음.
- 지원 수는 화면에 보이는 10개만 셈 (예전에는 읽은 공고 전부). 모바일 필터 시트의 "공고 n개 보기"는 개수만 셈(행을 읽지 않음).
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 검색(브랜드·매니저 이름·특수문자)·인증 브랜드만·유형·플랫폼·상시모집·최소 금액·언어·세 가지 정렬·2·3·99쪽, 개수 액션 확인. typecheck·lint·build 통과.
- 남은 일: 브랜드 둘러보기(17)도 같은 방식으로, 지원 수 집계 컬럼(`readJobs` TODO).

### 브랜드 둘러보기 검색·필터·정렬을 DB 쿼리로 (5단계 남은 일)

- 브랜드 둘러보기(17)가 브랜드 500개와 게시 중 공고 2,000개를 한꺼번에 읽어 서버 코드로 세고 거르던 것을 DB 쿼리(검색·필터·정렬·페이지·개수)로 바꿈. 공고 찾기(#116)와 같은 방식으로 목업 브랜드는 같은 필터로 걸러 함께 정렬.
- **마이그레이션 `20261209000800_org_job_stats`**: 정렬 기준(진행 중 공고 수·마지막 게시 시각)을 익명이 쿼리로 정렬할 수 있게 `organizations.open_job_count`·`latest_job_at` 컬럼을 두고, `jobs` 트리거(게시·마감·숨김·삭제·브랜드 변경)가 고침. 숨긴 공고는 세지 않음(공개 목록과 같게). 사용자는 이 컬럼을 고칠 수 없음(컬럼 권한). 집계만 바뀔 때는 브랜드 `updated_at` 을 올리지 않음. pgTAP `056_org_job_stats` 7개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검색은 공백·대소문자 없이(`name_normalized`), 업종이 목록 밖이거나 비면 "기타", 국가가 비면 KR 로 거름(카드 표시와 같게). 정렬 동점은 이름순으로 맞춤(진행 중 공고 많은 순에도). 후기 수·평균 별점은 보이는 8개만 셈.
- 검증: 로컬 Supabase 로 빌드한 `next start` 에서 검색(공백·대소문자·특수문자)·업종(기타 포함)·국가(KR·US)·인증 브랜드만·공고 없는 브랜드 포함·정렬 2가지·2·3·99쪽. typecheck·lint·check:rls·test:db·build 통과.

### 공고 지원 수·선정 수를 집계 컬럼으로 (`readJobs` TODO)

- 공고 목록·상세·내 공고의 지원 수·선정 수를 앱이 service role 로 지원서 행을 읽어 세던 것을 `jobs` 컬럼으로 바꿈. 공고 읽기에서 service role 이 빠짐.
- **마이그레이션 `20261209000900_job_application_counts`**: `jobs.applicant_count`(취소·만료 제외)·`selected_count` 를 두고 `applications` 트리거(지원·상태 변경·삭제)가 고침. 사용자는 이 컬럼을 고칠 수 없음(컬럼 권한). 숫자만 바뀔 때는 공고 `updated_at` 을 올리지 않음. 기존 지원은 마이그레이션에서 한 번 셈. pgTAP `057_job_application_counts` 7개. **원격 DB 적용 필요 (`supabase db push --remote`)**.
- 검증: typecheck·lint·check:rls·test:db 통과.

### 정한 것: 게시한 공고는 고칠 수 없음 (수현)

- 게시 중 공고 수정 기능을 넣지 않기로 함. 만들어 둔 수정 화면·`update_open_job` RPC(PR #119)는 머지하지 않고 닫음. 바꿔야 하면 마감하고 새 공고를 올림. policy/jobs-and-applications·결정 기록·dev-plan 6-1 에 반영.
- 공고 상세(09)의 회사·매니저 버튼에서 "수정"을 뺌 (지금까지 없는 화면 `/studio/jobs/[id]/edit` 로 가서 404). 게시 중이면 지원자 관리 + 마감만 보임.
- 매니저 작업 공간의 임시저장 공고 링크도 같은 404 주소였음 → "이어서 작성"(`/studio/jobs/new?draft={id}`)으로 고침.
- 검증: typecheck·lint·check:messages·build 통과.

### 정한 것 · 한 것: 후기를 MVP 이후로 (수현)

- 후기 쓰기 버튼(16 내 협업·15 협업 상세·14 크리에이터 관리), 후기 표시(브랜드 페이지·크리에이터 프로필·브랜드 둘러보기 카드), 후기 알림(협업 종료 때 DB 가 보내는 `review.requested` 등)을 숨김. `shared/config/features` 의 `REVIEWS_ENABLED = false`, 테이블·RPC·쓰기 화면은 남김. 숨긴 동안 브랜드 카드의 후기 통계는 읽지 않음.
- 협업 안내 문구에서 "종료 후 14일 안에 후기" 안내를 뺌 (ko·en). 다시 켤 때 되살릴 문구는 `features.ts` 주석에 적음.
- policy/feedback-and-reviews·결정 기록·dev-plan 6-1·10단계(브랜드 페이지 후기 로그인 경계는 다시 켤 때로)에 반영.
- 정한 것: 사전 신청 화면은 MVP 가 완성되면 닫으므로 더 고치지 않음 (12-08 "논의 필요"로 남긴 히어로 문구·BRAND 머리말·약관 페이지는 하지 않음).
- 남은 것: 랜딩의 신뢰 섹션(크리에이터·브랜드 탭)에 후기 소개 문구가 있음. 랜딩을 다시 손볼 때 함께 정리.
