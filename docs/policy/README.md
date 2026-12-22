# COLLAPIA 정책

> 2026-12-05 에 [mvp-spec](../archive/mvp-spec-2026-12-05.md) 의 규칙과 결정 기록을 옮겨 만듦. 화면 설명은 [spec/](../spec/README.md).

## 이 폴더에 넣는 것

- 화면과 상관없이 지켜야 하는 **규칙과 숫자**: 한도, 기간, 허용 여부, 누가 무엇을 할 수 있는지.
- 규칙마다 **언제 정했는지** 날짜를 붙인다. 바꾸면 날짜를 고치고 이유를 한 줄 남긴다.
- 숫자는 여기에만 적고 명세·설계 문서는 링크한다.
- 구현 방법(테이블, RLS, 크론)은 [architecture/](../architecture/ARCHITECTURE.md) 에 둔다. 되돌리기 어려운 기술 결정은 [ADR](../adr/README.md).

## 정책 목록

| 문서 | 내용 |
|---|---|
| [accounts.md](./accounts.md) | 가입, 역할, 연락처 공개 범위, 조회수, 탈퇴 |
| [brand-verification.md](./brand-verification.md) | 브랜드 연결, 인증 배지, 도메인 자동 승인, 미인증 안전장치, 브랜드 넘겨받기 |
| [jobs-and-applications.md](./jobs-and-applications.md) | 공고 입력 규칙, 상시모집, 지원 상태, 재지원, 샘플 사용 범위 |
| [chat.md](./chat.md) | 채팅방 개설 조건, 채팅 요청, 연락처, 차단 |
| [content-and-retention.md](./content-and-retention.md) | 영상 링크 규칙, 업로드 제한, 보관 기간과 삭제 |
| [reports-and-sanctions.md](./reports-and-sanctions.md) | 신고, 경고·정지, 관리자 열람, 이용 한도 |
| [crawling.md](./crawling.md) | 검색엔진 색인 범위, AI·수집 크롤러 차단, 수집 방지 장치 |
| [feedback-and-reviews.md](./feedback-and-reviews.md) | 서비스 의견, 브랜드↔크리에이터 후기, 지원자에게 주는 브랜드 의견 |
| [language-and-translation.md](./language-and-translation.md) | UI 언어(한국어·영어), 사용자 글 번역 대상·한도·개인정보 |
| [collaboration.md](./collaboration.md) | 선정 이후 협업 단계, 웜업 요구사항·제출·확인, 활동 시작 임명 |
| [ad-disclosure.md](./ad-disclosure.md) | 광고 표기: 원칙, 책임 구조, 회사 고지, 위반 처리. **MVP 이후 검토로 보관 중** (2026-12-07) |
| [이용약관 초안](../legal/terms.md) | 가입 때 동의하는 약관 본문 (운영자 지위, 협업 계약, 게시물 권리·이용허락, 광고 표기, 검수·환불·수수료, 금지 행위, 이용 제한·이의, 책임). 정책이 바뀌면 같이 고침 |
| [개인정보 처리방침 초안](../legal/privacy.md) | 수집 항목·목적·보유 기간, 다른 회원에게 보이는 정보, 위탁·국외 이전, 쿠키, 이용자 권리 (2026-12-17) |
| [collaboration-agreement.md](./collaboration-agreement.md) | 표준 협업 조건(계약): 동의 흐름, 표기 책임·계정·권리·보수 조항 |
| [NOTIFICATIONS 1-1·2-1장](../architecture/NOTIFICATIONS.md) | MVP 발송 범위, 알림 분류, 수신 동의, 광고성 정보 규칙 (설계 문서 안에 있음) |

## 결정 기록

### 열린 결정

- [ ] **채팅 요청 유료화·횟수 제한 (검토 중, 2026-12-05)**: 지금은 브랜드당 하루 20건 한도만 있다 ([reports-and-sanctions](./reports-and-sanctions.md#이용-한도)). 유료로 바꾼다면 어떤 채팅부터인지(프로필에서 거는 요청만 / 지원자·선정 크리에이터 채팅 포함), 횟수와 요금, 미인증 브랜드 취급을 정해야 한다 ([chat.md](./chat.md#채팅-요청-길-1))
- [ ] **가입·온보딩 입력 한도 (임시 값, 2026-12-05)**: 목업에서 활동명 30자, 담당자·매니저 이름 30자, 회사·브랜드명 80자, 에이전시명 80자로 임시 적용했다. 정책으로 확정하고 DB check 와 맞춘다 ([spec/onboarding](../spec/onboarding.md))
- [ ] **인증 신청 입력 숫자·목록 (임시, 2026-12-05)**: 목업에서 기타 증빙 설명 500자, 증빙 파일 5개(파일당 10MB), 무료 메일 도메인 목록(gmail·naver·daum·hanmail·kakao·nate·outlook·hotmail·yahoo·icloud)으로 임시 적용했다 ([brand-verification](./brand-verification.md#도메인-이메일-자동-승인))
- [ ] **연결 요청이 거절된 뒤 재요청 대기 (와이어프레임 값, 임시, 2026-12-05)**: 같은 브랜드에는 7일 뒤 다시 요청할 수 있게 목업에 넣었다. 정책으로 확정할지 정해야 한다 ([spec/brands](../spec/brands.md#05-1-매니저-초대--연결-요청-관리-회사용-brandinvite))
- [ ] **단건 UGC·리뷰 협업 흐름 (MVP 이후 기획)**: 회사가 기획 방향을 알려 주고 → 크리에이터가 대본을 주고 → 영상을 올려 검토받고 → 피드백 → 수정 → 업로드 완료 후 게시 링크를 남기는 흐름으로 가려 한다. 단계 이름·화면·알림·종료 조건은 따로 기획한다. MVP 에서는 선정되면 바로 활동 중, 회사가 종료 ([collaboration](./collaboration.md#단건-협업))
- [ ] **채팅 연락처를 가릴지**: MVP 는 가리지 않음. 수수료를 받기 시작하면 플랫폼 밖 직거래를 막을 방법(연락처 가림, 선정 후 공개 등)을 다시 정한다 ([chat.md](./chat.md#연락처)). 2026-12-13 수현이 "추후 결정"으로 둠. 후보: ① 채팅 메시지의 전화번호·이메일·메신저 아이디를 자동으로 가리고 협업이 시작(활동 확정)되면 풂 ② 선정 전 채팅에서만 가리고 선정 뒤·협업 중에는 풂 (정규식 감지라 돌려 쓰면 우회됨). 지금은 채팅 밖 화면에서만 연락처가 안 보이고, 선정하면 회사 신원정보(상호·대표자·주소·전화번호·사업자등록번호)가 크리에이터에게 간다.
- [ ] **크리에이터 열람 한도 숫자**: 초안 프로필 전체 열람 하루 100명, 검색 결과 하루 50페이지, 1분 20명 초과 시 확인. 출시 전 확정 ([crawling.md](./crawling.md#크리에이터-열람-한도))
- [ ] **공개 페이지 IP 한도 숫자**: 초안 IP 당 1분 60페이지, 넘으면 확인 화면. 처음 몇 주는 기록만 하고 조정 ([crawling.md](./crawling.md#공개-페이지-ip-한도))
- [ ] **웜업 숫자**: 초안 공고당 웜업 단계 최대 10개, 인증 사진 단계당 3장, 설명 500자, 인증 사진은 협업 종료 후 90일 삭제 ([collaboration.md](./collaboration.md))
- [ ] **웜업 단계 제출 이력 (2026-12-05)**: 지금은 단계의 제출·확인 시각이 마지막 값만 남는다. 처음 제출한 시각과 보완 요청 횟수를 남기는 이력 표를 둘지 ([collaboration.md](./collaboration.md#제출과-확인))
- [ ] **후기 숫자** (후기를 MVP 이후로 미뤄 다시 켤 때 정함, 2026-12-09): 초안 협업 종료 후 14일까지 작성·그때 공개, 평균 별점은 후기 3개 이상부터 ([feedback-and-reviews.md](./feedback-and-reviews.md#후기))
- [ ] **서비스 의견 보관 기간**: 초안 처리 후 1년 ([feedback-and-reviews.md](./feedback-and-reviews.md#서비스-의견))
- [ ] **번역 사용자당 하루 한도**: 초안 100회 ([language-and-translation.md](./language-and-translation.md#번역-보기))
- [ ] **표준 협업 조건 숫자 (초안, 2026-12-06)**: 크리에이터 동의 기한 7일, 수정 요청 영상당 2회, 보수 지급 기한 승인 뒤 14일, 크리에이터 쪽 종료 예고 14일, 협업 종료 뒤 계정의 브랜드 표시 정리 30일, 회사 추가 조건 2,000자 ([collaboration-agreement](./collaboration-agreement.md))
- [ ] **통신판매중개자 해당 여부 (2026-12-06)**: B2B 중심·결제 없음이라 전자상거래법 적용이 불확실. 변호사에게 해당 여부와 통신판매업 신고 필요성 확인
- [ ] **이용약관·개인정보 처리방침 시행 준비 (2026-12-17 개정 초안)**: 변호사 검토, 처리방침 `[확인 필요]` 값 채우기, 운영정책 공개 페이지, 영어 번역본, 사업자 등록 뒤 운영자 정보, 약관 v0.2 에 맞춰 조건서 이용허락 칸·표준 협업 조건·제재 절차 고치기 ([legal/terms](../legal/terms.md#시행-전-할-일), [legal/privacy](../legal/privacy.md#시행-전-할-일))
- [ ] **협업 계약 고지·조항 법률 검토 (출시 전)**: 회사 고지 문구, 이용약관의 협업 계약 조항, 표준 협업 조건을 변호사에게 검토받는다 ([collaboration-agreement](./collaboration-agreement.md)). 광고 표기 조항은 MVP 이후 검토라 이번 검토에서 빠짐 (2026-12-07)
- [ ] **.com 도메인 확보** (서비스명은 COLLAPIA 로 확정)

### 정한 것

| 날짜 | 결정 | 문서 |
|---|---|---|
| 2026-12-04 | 회사 인증은 필수가 아니라 선택 (인증 배지) | [brand-verification](./brand-verification.md), [ADR-0009](../adr/0009-optional-company-verification.md) |
| 2026-12-04 | "최종 후보" 단계 없음 | [jobs-and-applications](./jobs-and-applications.md#지원-상태) |
| 2026-12-05 | 한 계정 한 역할 (여러 역할은 MVP 이후) | [accounts](./accounts.md#역할) |
| 2026-12-05 | 도메인 이메일 인증은 자동 승인 + 관리자 사후 확인 | [brand-verification](./brand-verification.md#도메인-이메일-자동-승인) |
| 2026-12-05 | 미인증 브랜드 동시 게시 3개 | [brand-verification](./brand-verification.md#미인증-브랜드-안전장치) |
| 2026-12-05 | 검색 기본 정렬에서 인증 브랜드를 위로 올리지 않음 | [brand-verification](./brand-verification.md#미인증-브랜드-안전장치) |
| 2026-12-05 | 매니저가 만든 브랜드를 실제 회사가 넘겨받는 기능은 MVP 이후 | [brand-verification](./brand-verification.md#브랜드-넘겨받기) |
| 2026-12-05 | 선정 뒤 계약·정산은 MVP 제외 (→ 2026-12-06 계약은 MVP 에 넣음, 정산만 제외) | [jobs-and-applications](./jobs-and-applications.md#계약정산) |
| 2026-12-05 | 채팅 연락처는 MVP 에서 가리지 않음 | [chat](./chat.md#연락처) |
| 2026-12-05 | 채팅 요청 자동 만료 14일 | [chat](./chat.md#채팅-요청-길-1) |
| 2026-12-05 | 취소·만료는 재지원 가능, 불합격은 불가 | [jobs-and-applications](./jobs-and-applications.md#재지원) |
| 2026-12-05 | 샘플 영상은 지원 단위로 삭제 | [content-and-retention](./content-and-retention.md#샘플-영상) |
| 2026-12-05 | 조회수는 입력·표시하지 않음 | [accounts](./accounts.md#조회수) |
| 2026-12-05 | 영상 최대 길이는 초 단위 직접 입력 | [jobs-and-applications](./jobs-and-applications.md#공고) |
| 2026-12-05 | 프로필 채팅 요청은 크리에이터가 수락해야 열림, 14일 무응답이면 만료 (만료 후 다시 요청 가능) | [chat](./chat.md#채팅-요청-길-1) |
| 2026-12-05 | 일반인이 올리는 것은 공고가 아니라 게시물 (MVP 이후) | [spec/README](../spec/README.md#일반인-게시물) |
| 2026-12-05 | 지원서 임시저장·"답변 미리 채워 넣기"는 MVP 이후 (지원서는 한 번에 써서 제출) | [spec/README](../spec/README.md#지원서-임시저장과-답변-미리-채우기) |
| 2026-12-05 | 영상 직접 업로드와 진행률·이어올리기는 MVP 이후 (지금은 링크만, ADR-0011 재확인) | [content-and-retention](./content-and-retention.md#영상은-링크로-받아요-mvp) |
| 2026-12-05 | 지원할 때 계정 링크를 따로 골라 붙이지 않음. 회사는 지원자 상세의 프로필에서 SNS 계정 링크를 봄 | [spec/applications](../spec/applications.md#10-지원--샘플-제출-apply) |
| 2026-12-05 | 회사→크리에이터 채팅은 두 길만: ① 크리에이터 찾기 → 프로필에서 채팅 요청(인증 브랜드, 크리에이터 수락 필요) ② 공고에서 선정된 뒤 회사가 연락(14 크리에이터 관리, 수락 불필요, 미인증 브랜드도 가능). 선정 전 지원자 관리(13)에서는 채팅하지 않음 (같은 날 앞선 "13 에서 채팅 요청 허용" 결정을 대체) | [chat](./chat.md#채팅방이-열리는-경우) |
| 2026-12-05 | 활동 중인 크리에이터에게 전체 메시지 보내기는 MVP 에서 빼고 다음에 추가할 기능으로 | [spec/README](../spec/README.md#활동-크리에이터에게-전체-메시지) |
| 2026-12-05 | 채팅은 회사가 직접 걸었을 때만 가능. 지원·제안은 채팅방을 열지 않고, 크리에이터가 먼저 거는 기능도 없음. 제안은 채팅과 별개이고 제안을 거절해도 이미 있는 방은 남음 | [ADR-0020](../adr/0020-chat-only-when-brand-starts.md), [chat](./chat.md#채팅방이-열리는-경우) |
| 2026-12-05 | 내 지원 현황의 탭은 전체·진행 중·선정·종료·받은 제안 (종료 = 불합격·지원 취소·만료) | [spec/applications](../spec/applications.md#12-내-지원-현황-크리에이터용-myapplications) |
| 2026-12-05 | "내 지원서 보기" 화면은 MVP 이후 | [spec/README](../spec/README.md#내-지원서-보기) |
| 2026-12-05 | 불합격 사유에서 "다른 지원자와 진행하기로 했어요" 삭제. 기타는 회사가 직접 입력 | [spec/feedback](../spec/feedback.md#3-1-불합격-사유) |
| 2026-12-05 | 검색엔진 색인은 공고·브랜드·크리에이터 기본 정보만 (크리에이터는 검색 노출 끄기 가능), 매니저 프로필 제외, AI·수집 크롤러 차단 | [crawling](./crawling.md), [ADR-0010](../adr/0010-crawling-scope.md) |
| 2026-12-05 | 크리에이터 프로필 전체는 본인·인증된 회사·매니저·관리자만 (로그인만으로는 기본 정보) | [crawling](./crawling.md#크리에이터-정보를-누가-보나) |
| 2026-12-05 | MVP 영상은 링크로: 포트폴리오는 SNS·구글 드라이브, 샘플은 구글 드라이브, 직접 업로드 없음 | [content-and-retention](./content-and-retention.md#영상은-링크로-받아요-mvp), [ADR-0011](../adr/0011-mvp-video-links.md) |
| 2026-12-05 | MVP 메일은 가입 인증·비밀번호·받은 채팅 요청만, 새 메시지는 웹 푸시, 광고 메일 없음 | [NOTIFICATIONS 1-1장](../architecture/NOTIFICATIONS.md), [ADR-0012](../adr/0012-mvp-notifications-minimal.md) |
| 2026-12-05 | iPhone 은 홈 화면에 추가해야 푸시를 받으므로, 안내와 추가 방법 화면을 MVP 에 넣음 | [NOTIFICATIONS 1-2장](../architecture/NOTIFICATIONS.md#1-2-iphone-홈-화면-추가-안내-2026-12-05-mvp-필수), [모바일](../spec/mobile.md#iphone-푸시-알림-안내) |
| 2026-12-05 | 파일 저장소는 Supabase, 코드는 R2·AWS S3 로 바꿀 수 있게 한 곳에 모음 | [ADR-0011](../adr/0011-mvp-video-links.md) |
| 2026-12-05 | 피드백 3종(서비스 의견, 선정 협업 후기, 지원자에게 주는 브랜드 의견) 모두 MVP. 후기는 서로 모르게 쓰고 동시 공개 | [feedback-and-reviews](./feedback-and-reviews.md) |
| 2026-12-05 | 채팅방은 공고 단위가 아니라 브랜드 ↔ 크리에이터 단위로 하나. 브랜드 멤버 전원이 같은 방, 차단도 방 단위 | [chat](./chat.md#채팅방-단위), [ADR-0015](../adr/0015-chat-room-per-brand-creator.md) |
| 2026-12-05 | 크리에이터 국가는 거주 국가 하나(필수). 활동 국가(여러 개)는 MVP 이후, 국적은 받지 않음 | [accounts](./accounts.md#국가) |
| 2026-12-05 | UI 는 한국어·영어 두 언어, 영어는 `/en` 주소 | [language-and-translation](./language-and-translation.md), [ADR-0016](../adr/0016-ui-ko-en-locale-prefix.md) |
| 2026-12-05 | 채팅·공고 본문만 "번역 보기" (Chrome 내장 번역 + Azure 무료 구간, 월 한도 90% 에서 서버 번역 중단) | [language-and-translation](./language-and-translation.md#번역-보기), [ADR-0017](../adr/0017-user-content-translation.md) |
| 2026-12-05 | 선정 이후 협업 단계(웜업 → 회사 확인 → 활동 중 → 종료). 웜업 요구사항은 브랜드 기본 템플릿 + 공고별 수정, 활동 시작은 회사가 임명. 회사용 크리에이터 관리 화면 | [collaboration](./collaboration.md), [ADR-0018](../adr/0018-collaboration-warmup-stage.md) |
| 2026-12-05 | 협업 형태는 공고 유형으로: 캔버스 UGC = 장기(활동 계정 등록 필수 + 웜업 선택 + 활동 시작 임명), 단건 UGC·리뷰 = 선정 즉시 활동 중 | [collaboration](./collaboration.md#협업-형태) |
| 2026-12-05 | 후기는 협업이 활동 중이면 언제든, 종료 후 14일까지 (서로 모르게 쓰고 동시 공개 유지) | [feedback-and-reviews](./feedback-and-reviews.md#후기를-쓰는-때) |
| 2026-12-05 | 크리에이터용 "내 협업" 목록과 브랜드 둘러보기 화면 추가 | [collaboration](./collaboration.md#크리에이터가-보는-회사-목록) |
| 2026-12-05 | 서버 위치는 서울 (Supabase `ap-northeast-2`, Vercel `icn1`). 글로벌 확장 때 다시 검토 | [ARCHITECTURE 12장](../architecture/ARCHITECTURE.md) |
| 2026-12-05 | 관리자 계정 지정 (이메일은 저장소에 적지 않고 환경변수 `ADMIN_EMAILS`) | [accounts](./accounts.md#역할) |
| 2026-12-05 | 다크 모드는 MVP 제외 | [DESIGN.md 7장](../DESIGN.md) |
| 2026-12-05 | 플랫폼은 TikTok · Instagram · YouTube 3개 (Facebook · 네이버 클립 제외). 공고는 그 밖의 플랫폼을 "기타 플랫폼"으로 직접 입력 (최대 3개) | [jobs-and-applications](./jobs-and-applications.md#공고), [content-and-retention](./content-and-retention.md#영상은-링크로-받아요-mvp) |
| 2026-12-05 | 크리에이터 프로필 주소(handle)는 온보딩 때 활동명으로 자동으로 만들고, 프로필에서 바꿀 수 있음 (30일에 1번) | [accounts](./accounts.md#프로필-주소) |
| 2026-12-06 | **번역 보기 대상에 지원서 자유 입력 답변과 공고의 지원서 질문 제목 추가** (수현). 프로필 소개·후기는 계속 나중 | [language-and-translation](./language-and-translation.md#번역-보기) |
| 2026-12-06 | **변경: 크리에이터 프로필 주소(handle)는 활동명과 상관없이 임의로 만듦** (`creator_` + 임의 문자 10자, 수현). 프로필 편집에서 원하는 주소로 바꿀 수 있음(30일에 1번). 활동명이 한글이면 주소가 `creator` 뿐이던 문제도 없어짐 | [accounts](./accounts.md#프로필-주소) |
| 2026-12-05 | SNS 계정은 프로필 정보에서만 입력, 계정 설명은 최대 300자 | [accounts](./accounts.md#sns-계정) |
| 2026-12-05 | 인증 배지는 인증된 브랜드에만 붙이고, 사람(매니저·담당자) 이름 옆에는 붙이지 않음. 브랜드 목록에서 미인증 브랜드는 아무 표시 없음 | [brand-verification](./brand-verification.md#인증-배지-선택) |
| 2026-12-05 | **지원자·샘플에 주는 "브랜드 의견"은 일방 전달**: 회사가 보내면 끝이고 크리에이터가 답하는 기능·채팅은 열리지 않는다 (이어서 이야기하려면 선정 뒤 채팅). 크리에이터에게는 12 내 지원 현황 카드 + 서비스 안 알림 + **이메일 1통** (MVP 이메일 3종 → 4종) | [feedback-and-reviews](./feedback-and-reviews.md#지원자에게-주는-브랜드-의견), [ADR-0012](../adr/0012-mvp-notifications-minimal.md) |
| 2026-12-05 | **브랜드 의견을 받은 지원은 취소할 수 없다.** 대신 의견 카드에서 새 샘플 링크를 보낼 수 있다 (마지막 의견 뒤 1개, 링크만). 크리에이터가 의견을 처음 연 날짜를 저장하고 회사에 보여 준다. 카드 구성은 [spec/feedback 3-2](../spec/feedback.md). **DB 변경은 최소로**: 새 테이블 1개(`application_feedback`)와 함수 몇 개만, 샘플은 기존 `application_samples` 재사용 | [feedback-and-reviews](./feedback-and-reviews.md#지원자에게-주는-브랜드-의견), [jobs-and-applications](./jobs-and-applications.md#지원-상태) |
| 2026-12-05 | 매니저 초대 유효기간은 14일 (DB 기본값 그대로). 매니저 연결 요청에는 남길 말이 없다. 매니저에게 맡길 권한을 나누는 기능(공고 등록·수정 / 지원자 관리·채팅 / 먼저 제안)과 "권한 변경"은 MVP 이후 | [spec/brands](../spec/brands.md#05-1-매니저-초대--연결-요청-관리-회사용-brandinvite) |
| 2026-12-05 | 브랜드 자료(정책·가이드라인·FAQ) 올리기는 MVP 이후 | [spec/README](../spec/README.md#브랜드-자료-올리기) |
| 2026-12-06 | **관리자의 지원 샘플 열람**: 평소에는 못 보고, 신고·분쟁이 접수된 지원에 한해 "샘플 보기"(사유 필수)로만 열며 감사 로그에 남긴다. 팀 메모는 관리자에게도 열지 않는다. DB 는 지원 데이터 읽기 권한을 넓히지 않고 사유를 받아 `audit_logs` 에 기록한 뒤 샘플만 돌려주는 함수 하나로 처리 | [jobs-and-applications](./jobs-and-applications.md#샘플-영상-사용-범위), [spec/admin A5](../spec/admin.md) |
| 2026-12-05 | 단건 UGC·리뷰 협업은 선정 뒤 활동 계정 링크를 받지 않는다 (계정 링크는 캔버스 UGC 장기만). 단건의 기획→대본→영상 검토→게시 링크 흐름은 MVP 제외, 따로 기획 | [collaboration](./collaboration.md#단건-협업) |
| 2026-12-05 | 선정 뒤 채팅은 크리에이터의 수락 없이 회사가 첫 메시지를 보내면 열린다 (확인) | [chat](./chat.md#선정-뒤-채팅-길-2) |
| 2026-12-05 | 가입 정보 입력은 PNG 가 아니라 [spec/onboarding](../spec/onboarding.md) 을 따른다 (크리에이터: 활동명·국가·언어·카테고리 / 회사: 회사명·웹사이트·업종·국가 / 매니저: 이름·소속·유형) | [spec/onboarding](../spec/onboarding.md) |
| 2026-12-05 | 웜업 기본 항목은 하루 이용 시간·좋아요·팔로우·리포스트 4개, 회사가 목표 수치를 정하고 고침. 계정 넘겨받기·세팅 템플릿·웜업 보수 등 그다음 단계는 미정 | [collaboration](./collaboration.md#웜업-요구사항-장기-협업만) |
| 2026-12-05 | 첫 게시 링크·시각과 활동 계정 제재 기록은 MVP 이후. 베타 동안 첫 업로드 전 이탈률·첫 업로드까지 걸린 시간·90일 계정 생존율은 회사에 직접 확인, 게이트 통과율은 활동 시작 비율로 잼 | [사업계획서 5-1](../business/business-plan.md#5-1-핵심-지표-가설) |
| 2026-12-06 | **광고 표기는 끌 수 없는 기본 규칙.** COLLAPIA 협업 게시물은 모두 광고이고, 게시 국가 법령과 플랫폼 규칙에 맞게 분명히 표기. 계정 소유·얼굴 노출과 상관없음. 회사는 표기 삭제를 요구할 수 없음 | [ad-disclosure](./ad-disclosure.md), [ADR-0021](../adr/0021-collaboration-agreement-and-ad-disclosure.md) |
| 2026-12-06 | 회사에 분명히 고지: "한국 크리에이터와 협업하려면 광고 표기와 계약이 필수". 회사·매니저 가입 때 동의(필수), 브랜드별 첫 공고 게시 때 다시 확인, 공개 안내 페이지 | [ad-disclosure](./ad-disclosure.md#회사에-알리기) |
| 2026-12-06 | **변경: 계약은 MVP 에 넣음.** 선정하면 협업이 "조건 확인" 단계로 시작하고, 표준 협업 조건에 크리에이터가 동의해야 진행. 결제·정산은 계속 MVP 제외 | [collaboration-agreement](./collaboration-agreement.md), [ADR-0021](../adr/0021-collaboration-agreement-and-ad-disclosure.md) |
| 2026-12-06 | **책임 구조 (viral.app 방식)**: 표기 의무는 크리에이터(이용약관), 협업 계약의 내용·체결·이행과 표기 의무 준수 책임은 브랜드 단독, COLLAPIA 는 당사자·대리인 아님. 브랜드 지시로 표기가 빠져 생긴 COLLAPIA 손해는 브랜드 배상, COLLAPIA 는 기준 위반 공고·게시물 거절·숨김 가능. 회사 동의는 공고마다 받고 기록 | [ad-disclosure](./ad-disclosure.md#누가-무엇을-책임지나), [collaboration-agreement](./collaboration-agreement.md#1-당사자와-collapia) |
| 2026-12-06 | 이용약관 초안 작성 (UGC KOREA 약관 참고). 회원 콘텐츠를 서비스 홍보에 쓰는 것은 필수 약관이 아니라 **별도 선택 동의**, 운영자는 협업 계약 당사자·대리인 아님, 광고 표기 조항(크리에이터 의무·브랜드 책임·배상·운영자 조치권), 고의·과실 책임은 면제하지 않음, 이의 신청 14일 | [legal/terms](../legal/terms.md) |
| 2026-12-06 | **변경: 구체적인 표기 방법은 정하지 않음.** 영상마다 3가지(플랫폼 설정·캡션 맨 앞·첫 화면 자막), 플랫폼별 설정 안내, 계정 소개글 요건, 표기 키트·자동 삽입·게시 링크 자동 확인 기능을 모두 뺌. 신고 사유만 남김 (공고에 "광고 표기 필수"를 자동으로 넣는 것도 뺌, 아래 같은 날 변경) | [ad-disclosure](./ad-disclosure.md#collapia-가-하는-것) |
| 2026-12-06 | **변경: 공고에 "광고 표기 필수"를 자동으로 넣지 않음** (수현). 광고 표기는 가입·공고 게시·협업 조건서의 고지로 명시만 하고, COLLAPIA 는 공고나 게시물에 표기를 넣거나 고치지 않음. 신고 사유(광고 표기 없음·삭제 요구)와 위반 처리는 그대로 | [ad-disclosure](./ad-disclosure.md#collapia-가-하는-것) |
| 2026-12-06 | 조건 변경·재동의 세부: 크리에이터와 회사 어느 쪽이든 변경안을 낼 수 있고(한 번에 하나), 보수·영상 수·길이·사용 권한·제품 배송·추가 조건만 바꿀 수 있고(플랫폼·통화·광고 표기는 불가), 이유는 필수, 상대가 동의·거절하고 제안한 쪽은 거둘 수 있음. 동의하면 조건서 버전이 오르고 이전 버전은 남김. |
| 2026-12-06 | **조건 변경안 응답 기한 3일**: 기한 안에 응답이 없으면 만료되고 제안한 쪽이 다시 제안할 수 있음. 거절당한 같은 내용은 7일 동안 다시 제안할 수 없고 새 제안(내용이 다름)은 가능 (수현). | [collaboration-agreement](./collaboration-agreement.md#흐름) |
| 2026-12-06 | **로그인 실패 문구**: 가입되지 않은 이메일인지, 비밀번호가 틀렸는지를 따로 알려 줌 (수현). 이메일로 가입 여부를 알아낼 수 있게 되는 대신 로그인 한도(IP 당 분당 5회)로 막음. | [spec/onboarding](../spec/onboarding.md) |
| 2026-12-06 | **인증된 브랜드는 이름을 바꿀 수 없음** (수현 확정, 이름 변경으로 인증을 피하지 못하게). 브랜드 소개는 **1,000자**까지. | [brand-verification](./brand-verification.md#인증-배지-선택) |
| 2026-12-06 | 중개자 의무 반영: "당사자가 아니다" 고지를 가입·공고 상세·지원·조건 동의 화면에 표시, 브랜드 신원정보(사업자: 상호·대표자·주소·전화·사업자번호 / 개인: 이름·연락처)를 선정 전에 등록하고 크리에이터가 동의 전에 봄, 분쟁 접수 절차(접수 확인 3영업일·결과 14일, 초안). 표준 조건은 양식이고 가격·조건은 당사자가 정함 | [legal/terms 제14~15조의2](../legal/terms.md), [reports-and-sanctions](./reports-and-sanctions.md#분쟁-접수) |
| 2026-12-08 | **조건 동의는 정식 계약서가 아님** (수현). 표준 협업 조건 동의는 조건을 확인·기록하는 양식이고 정식 계약서를 대신하지 않음. 필요하면 당사자끼리 따로 계약서를 쓰라고 조건서 화면과 공고 게시 고지에 안내 | [collaboration-agreement](./collaboration-agreement.md#무엇인가), [legal/terms 제15조](../legal/terms.md) |
| 2026-12-07 | **변경: 광고 표기를 끌 수 없는 기본 규칙으로 두지 않음 → MVP 이후 검토** (수현). 2026-12-06 의 광고 표기 결정(기본 규칙, 회사 고지, 책임 구조의 표기 부분, 신고 사유 2개, 위반 처리, 약관 제17~19조)을 MVP 에 적용하지 않음. 가입·공고 게시 동의는 표준 협업 조건·계약 책임만, 조건서에서 4조(광고 표기)와 크리에이터 표기 체크를 뺌, 회사용 안내 페이지 삭제. 협업 계약(조건 확인)과 "COLLAPIA 는 당사자 아님"은 그대로 | [ad-disclosure](./ad-disclosure.md) (보관), [ADR-0021](../adr/0021-collaboration-agreement-and-ad-disclosure.md#변경-기록), [dev-plan 6-1](../dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현) |
| 2026-12-07 | **사용 언어 입력 변경** (수현): 영어·한국어 칩 + 다른 언어는 후보 검색 또는 직접 입력. 최대 10개, 직접 입력은 30자. 목록 언어는 코드, 직접 입력은 원문으로 저장 | [accounts](./accounts.md#사용-언어) |
| 2026-12-09 | 브랜드 페이지의 크리에이터 → 브랜드 후기는 **로그인한 사람에게만** 보여요 (공고·브랜드 정보는 그대로 누구나). 지원은 지금처럼 로그인해야 해요. 적용은 10단계 (수현) | [feedback-and-reviews](./feedback-and-reviews.md#누가-보나), [dev-plan 10단계](../dev-plan.md#5-개발-순서) |
| 2026-12-09 | 웜업 목표 수치는 단계 설명 글에 적음 (숫자 칸 없음). 기본 템플릿 저장은 owner · admin 만 | [collaboration](./collaboration.md#웜업-요구사항-장기-협업만) |
| 2026-12-09 | **후기는 MVP 이후로 미룸** (수현). 출시 때 후기 쓰기·표시·후기 알림을 숨김 (테이블·RPC 는 남김). 같은 날 정한 "브랜드 페이지 후기는 로그인한 사람에게만"은 다시 켤 때 적용 | [feedback-and-reviews](./feedback-and-reviews.md#후기), [dev-plan 6-1](../dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현) |
| 2026-12-09 | **사용자 글 "번역 보기"는 MVP 이후로 미룸** (수현). 출시 때 버튼을 숨기고 코드는 남김. UI 언어(한국어·영어)는 그대로 | [language-and-translation](./language-and-translation.md#번역-보기), [dev-plan 6-1](../dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현) |
| 2026-12-09 | **게시한 공고는 고칠 수 없음** (수현). 공고 상세의 "수정" 버튼을 뺌. 바꿔야 하면 마감하고 새 공고를 올림. 임시저장은 그대로 이어서 작성 | [jobs-and-applications](./jobs-and-applications.md#공고), [dev-plan 6-1](../dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현) |
| 2026-12-09 | 신고 처리 메모는 신고자에게만 보이고 대상에게는 경고·정지 사실만 알림. 브랜드 쪽 대상의 경고·정지는 그 일을 한 계정(공고 게시자 등)이 받음. 기간 정지는 예약 작업이 풂 | [reports-and-sanctions](./reports-and-sanctions.md#처리와-제재) |
| 2026-12-10 | **공고 상세 조회는 기록만 하고 화면에 보여주지 않음** (수현). 로그인한 사람 · 하루 한 번 · 그 브랜드 멤버 제외. 나중에 회사(그 브랜드 멤버)만 볼 수 있게 엶. 크리에이터·영상 조회수는 계속 안 받음 | [accounts](./accounts.md#조회수) |
| 2026-12-15 | **사전 신청 모드에서 회사 가입만 먼저 엶** (수현). `NEXT_PUBLIC_COMPANY_SIGNUP_OPEN=true` 이면 회사의 가입 · 로그인 · 온보딩 · 스튜디오 · 메시지 · 알림 · 관리자 · 브랜드 · 공고 상세가 열리고, 크리에이터 · 매니저 가입과 공고 목록 · 크리에이터 · 매니저 화면은 계속 사전 신청으로 닫음. 역할 선택은 서버 액션에서도 막음 | [accounts](./accounts.md) |
| 2026-12-15 | **공고 제목 · 브리프는 영어 · 한국어 중 하나 이상** (수현, MVP). 회사는 작성 화면의 English · 한국어 탭에 쓰고, 한 언어만 있으면 관리자가 A3 에서 빈 언어로 번역을 올림. 화면 언어의 버전, 없으면 다른 언어 버전을 보여줌. 자동 번역 없음 | [language-and-translation](./language-and-translation.md#공고-언어-버전) |
| 2026-12-17 | **회사 가입의 국가는 직접 입력도 가능** (수현). 목록 맨 아래 "직접 입력"을 고르면 국가 이름을 적음(60자). 국가 코드는 `ZZ`, 적은 이름은 `country_text` 에 저장하고 화면은 적은 이름을 그대로 보여줌. 브랜드 설정에서도 같음 | [accounts](./accounts.md) |
| 2026-12-17 | **이용약관 v0.2 개정 + 개인정보 처리방침 분리** (수현 요청). 약관규제법 기준으로 책임 조항 정리(면책마다 고의·과실 예외, 개인정보 유출은 과실 추정, 운영자 자신의 중개 의무 위반은 배상), 운영자 이용허락은 목적·매체·기간 한정·양도/재허락 금지, 브랜드 이용허락은 매체·기간·지역·2차적저작물·초상·제3자 항목별, 광고 표기 조항(제17~19조) 복원(구체적 방법은 여전히 안 적음), 검수 7일·수정 2회·지급 14일·납품 후 반환 사유·수수료/에스크로(도입 시), 제재 사유 열거·7일 전 통지·이의 7영업일 재검토, 분쟁 조정안, 직거래 자유(수수료 도입 뒤 6개월·그 협업만 제한). 모두 초안, 변호사 검토 전 | [legal/terms](../legal/terms.md#v02-개정-메모), [legal/privacy](../legal/privacy.md) |
| 2026-12-17 | **회사 가입 때 "이 회사를 대표해 브랜드 페이지를 만들고 관리할 권한이 있다"에 동의** (수현, 필수). 링크드인 회사 페이지처럼 회사와 관련된 사람이면 누구나 만들 수 있고 만든 사람이 owner. 사칭 책임의 근거로 동의 시각(`authority_ack_at`)을 남기며 앱만 씀 | [accounts](./accounts.md) |
| 2026-12-17 | **회사 가입은 "새 브랜드 만들기"와 "기존 브랜드에 합류"로 나눔** (수현). 새로 만들면 지금처럼 owner 가 되고 대표 권한 동의 · 2단계 인증이 필수. 합류는 브랜드를 검색해 요청을 보내고 그 브랜드의 owner · admin 이 수락하면 사원(권한 manager, 직함 employee)으로 들어감 — 대표 권한 동의 없음. 수락 전에는 브랜드 권한이 없고 승인 대기 안내만 보임. 가입 때 직책을 따로 고르지 않음 | [accounts](./accounts.md#회사-가입), [spec/onboarding](../spec/onboarding.md) |
| 2026-12-18 | **회사 · 매니저 상단 메뉴에 "공고 찾기"(`/jobs`) 추가** (수현). 사전 신청 모드에서 회사 가입을 연 동안에도 공고 목록 `/jobs` 를 엶 (이전에는 목록만 닫고 상세만 열었음). 크리에이터 · 매니저 가입은 계속 닫음 | [accounts](./accounts.md) |
| 2026-12-18 | **브랜드 신원정보는 입력도 표시도 하지 않음** (수현). 선정할 때 입력 창이 뜨지 않고 신원정보 없이 선정 가능, 조건서에는 브랜드 이름만. 2026-12-06 의 "선정 전 신원정보 필수"를 없앰 | [collaboration-agreement](./collaboration-agreement.md#흐름) |
| 2026-12-18 | **공고·카드의 "미인증 브랜드" 표기 제거.** 인증된 브랜드에만 인증 마크, 미인증은 표시 없음. 게시 한도·주의 안내는 그대로 | [brand-verification](./brand-verification.md#미인증-브랜드-안전장치) |
| 2026-12-18 | **공고 삭제는 임시저장만 가능**, 게시한 공고는 마감만. 임시저장은 내 공고 맨 위에 정렬 | [jobs-and-applications](./jobs-and-applications.md) |
| 2026-12-18 | **MVP 에서 화면에서 숨김**: 협업 조건 변경, 브랜드 둘러보기 · 크리에이터 찾기 필터 (MVP 이후 다시 연다). 활동 계정 열은 플랫폼별 아이콘 여러 개. 사용 권한 "직접 입력"은 유지 | [dev-plan](../dev-plan.md) |
| 2026-12-18 | **웜업 "기본 템플릿 불러오기" 개선은 MVP 이후** (수현). 불러오면 기존 단계 뒤에 붙는 동작을 "바꿔 넣기"로 고치는 일을 미룸. 지금은 그대로 둠 | [collaboration](./collaboration.md#웜업-요구사항-장기-협업만) |
| 2026-12-18 | **owner 가 없는 브랜드는 만든 사람(매니저)이 브랜드 설정을 고칠 수 있음** (수현). DB 는 이미 허용(`is_org_admin`)했고 화면만 읽기 전용이던 것을 맞춤. owner 가 생기면 그때부터는 owner · admin 만 | [brand-verification](./brand-verification.md#브랜드-넘겨받기) |
| 2026-12-18 | **공고 사용 권한에 광고 사용 180일 · 365일 추가**, 얼굴 노출 선택지 글자를 "필수 / 불필요 / 무관"으로 (수현). 사용 권한 "직접 입력"은 그대로 | [jobs-and-applications](./jobs-and-applications.md) |
| 2026-12-18 | **변경: 회사 · 매니저 상단 메뉴의 "공고 찾기" 추가를 취소** (수현, hotfix #167). 헤더에서 빼고 사전 신청 중 `/jobs` 목록도 다시 닫음 (공고 상세 `/jobs/…` 는 열림). 위 같은 날 "공고 찾기(`/jobs`) 추가" 행을 대체 | [accounts](./accounts.md) |
| 2026-12-18 | **활동 계정 등록은 공고 플랫폼별 칸을 한 카드에 모아 한 번에 제출**하고, 협업 목록의 "활동 계정"은 플랫폼 아이콘 여러 개 + 계정 이름 (수현). 칸은 모두 필수 | [collaboration](./collaboration.md#협업-형태) |
| 2026-12-18 | **초대할 때 역할 선택 · 회사 이메일 확인** (수현). 외부 담당 매니저 / 사원 중 고름. 인증 도메인이 있으면 사원은 그 도메인 이메일만, 없으면 사원 합류 요청은 owner 만 수락. 합류 요청이 오면 owner · admin 알림 | [accounts](./accounts.md#회사-가입) |
| 2026-12-19 | **로그인 전에는 랜딩과 공고 목록만 공개** (수현). 공고 상세 · 브랜드 · 크리에이터 · 매니저 화면은 로그인 필요, 링크를 누르면 로그인 안내 창. 로그인 전 헤더의 "공고 찾기"도 뺌. 검색엔진 색인도 랜딩 · 공고 목록만 남고, 크리에이터의 "검색엔진에 내 프로필 노출" 설정은 화면에서 숨김 ([ADR-0010](../adr/0010-crawling-scope.md) 의 색인 범위를 대체) | [accounts](./accounts.md#로그인-전에-볼-수-있는-화면), [crawling](./crawling.md#페이지별-범위) |
| 2026-12-19 | **변경: 게시한 공고는 지원자가 생기기 전까지 고칠 수 있음** (수현. 2026-12-09 "고칠 수 없음"을 바꿈). 지원이 한 건이라도 생기면 잠김. 게시한 공고 삭제는 그대로 불가 (2026-12-18). 공고 상세에 "공고 수정" · "이 내용으로 새 공고 쓰기" 추가 | [jobs-and-applications](./jobs-and-applications.md#공고), [spec/jobs](../spec/jobs.md) |
| 2026-12-22 | **운영팀이 번역해 올린 공고 글에는 작은 "원문 보기" 버튼을 둠** (수현). 공고 상세의 제목 · 브리프가 운영팀 번역이면 기본은 번역을 보이고, 버튼을 누르면 회사가 쓴 원문으로 바뀐다 | [language-and-translation](./language-and-translation.md) |
| 2026-12-22 | **지원서에서 포트폴리오 영상 고르기를 뺌** (수현). 회사가 지원자의 프로필을 열면 포트폴리오를 볼 수 있어서 따로 첨부하지 않는다. 지원서 샘플 구역은 2번이 된다. 옛 지원서에 붙은 영상은 지원자 상세에 그대로 보인다 | [jobs-and-applications](./jobs-and-applications.md), [spec/applications](../spec/applications.md) |
| 2026-12-22 | **공고에 보이는 사진은 올린 사람의 프로필 사진** (수현). 매니저가 올린 공고는 매니저 사진, 회사가 올린 공고는 회사(브랜드) 프로필 사진. 없으면 브랜드 로고 → 이름 첫 글자 (2026-12-19 "공고에는 브랜드 로고"를 바꿈) | [jobs-and-applications](./jobs-and-applications.md#공고) |
| 2026-12-22 | **회사 · 매니저 상단 메뉴와 모바일 서랍에 "공고 찾기"(`/jobs`)를 다시 넣음** (수현). 2026-12-18 hotfix #167 의 취소를 되돌림. 사전 신청 모드가 켜져 있으면 `/jobs` 가 닫혀 있어 랜딩으로 가므로, 모든 가입을 여는 출시(사전 신청 모드 끔)와 함께 쓴다 | [accounts](./accounts.md) |
| 2026-12-22 | **공고 작성의 지원서 질문 "템플릿 불러오기"를 화면에서 뺌** (수현). 기본 질문 만들기 코드는 남기고 `JOB_QUESTION_PRESET_ENABLED` 스위치로 숨김. 웜업의 "브랜드 기본 템플릿 불러오기"는 그대로 둔다 | [jobs-and-applications](./jobs-and-applications.md#공고) |
| 2026-12-22 | **마감된 공고에서는 지원자를 선정할 수 없음** (수현). 화면과 DB(`change_application_status`)가 함께 막는다. 검토 중 · 불합격 처리는 그대로 가능 | [jobs-and-applications](./jobs-and-applications.md#공고) |
| 2026-12-22 | **화면용 목업 데이터와 "미리보기 역할"을 전부 지움** (수현). 목업 공고 · 브랜드 · 크리에이터 · 매니저 · 채팅 · 협업 · 지원 · 지원자 · 관리자 · 알림 설정 · 의견함 데이터와 미리보기 역할(쿠키 · 전환 버튼 · 가짜 로그인)을 코드에서 지우고, 켜고 끄는 스위치도 두지 않는다. 모든 화면은 DB 만 읽는다. 랜딩의 "예시" 공고 카드만 고정 문구로 남긴다 | [accounts](./accounts.md) |
| 2026-12-22 | **사전 신청 모드를 없애고 모든 가입(크리에이터 · 회사 · 매니저)을 엶** (수현). `NEXT_PUBLIC_PRELAUNCH_MODE` · `NEXT_PUBLIC_COMPANY_SIGNUP_OPEN` 스위치와 모드별 분기(프록시 리다이렉트, 헤더 · 푸터 · 랜딩 버튼, 역할 선택 제한, 사전 신청용 robots · sitemap)를 코드에서 지움. 크리에이터 사전 신청 폼(`/pre-register/creator`)도 지움 (DB `pre_registrations` 테이블과 받은 신청은 그대로 둠). 위 2026-12-15 · 12-18 의 사전 신청 모드 관련 행을 대체 | [accounts](./accounts.md), [crawling](./crawling.md) |
| 2026-12-22 | **공고 첨부 파일(PDF · 이미지)을 실제로 올리고 저장해 공고 상세에 보여줌** (수현). 이전에는 고른 파일 이름만 목록에 두고 올리지도 저장하지도 않았다. 최대 5개 · 10MB, 로그인한 사람만 열람 | [jobs-and-applications](./jobs-and-applications.md#공고), [spec/jobs](../spec/jobs.md) |
| 2026-12-21 | **공고 상세 옛 색인을 지우려고 robots 의 `/jobs/` 막기를 잠시 뺌** (수현). 막아 두면 구글이 다시 읽지 못해 옛 색인이 남아서, 다시 읽고 로그인 리다이렉트를 보게 한다. 색인에서 빠진 걸 확인하면 다시 막는다 | [crawling](./crawling.md#페이지별-범위) |
| 2026-12-19 | **기업(브랜드) 사전 신청 폼을 없앰** (수현). 사전 신청은 크리에이터만 받고, 기업은 회사 가입을 여는 쪽으로 간다. 화면·서버 액션·메시지를 지움 (DB `brand_pre_registrations` 테이블은 이미 받은 신청 때문에 남김) | [accounts](./accounts.md) |
