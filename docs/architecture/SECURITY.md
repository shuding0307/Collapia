# COLLAPIA 보안 정책

> 작성일 2026-12-04 · 상태: 초안 (검토 후 확정)
> 함께 보는 문서: [ARCHITECTURE](./ARCHITECTURE.md) · [CONVENTIONS](../CONVENTIONS.md) · [ADR-0006 RLS](../adr/0006-authorization-with-rls.md) · [ADR-0007 보안 기본 원칙](../adr/0007-security-baseline.md)

원칙 5가지
1. **기본은 거부(deny by default)**: 테이블·버킷·라우트는 막아두고 필요한 것만 연다.
2. **권한의 최종 책임은 DB(RLS)**. 화면에서 숨기는 건 보안이 아니다.
3. **클라이언트가 보낸 값은 전부 의심**: 모든 입력은 서버에서 zod 로 다시 검증.
4. **최소 권한**: 사람·키·함수 모두 필요한 만큼만.
5. **기록과 탐지**: 중요한 행동은 감사 로그에 남기고, 이상 징후를 볼 수 있게.

---

## 1. 무엇을 지키나 (위협 모델)

| 지킬 것 | 예상 공격·사고 | 대응 (장) |
|---|---|---|
| 브랜드 전용 샘플 영상 | 다른 회사·크리에이터가 URL 추측/공유로 열람 | MVP 는 드라이브 링크라 링크를 아는 누구나 열 수 있음(ADR-0011 감수). 링크는 그 브랜드 멤버에게만 반환(RLS), 크리에이터에게 샘플 전용 파일·공유 설정 안내 |
| 크리에이터·회사 연락처 | 채팅으로 연락처 교환 후 플랫폼 밖 직거래, 스크래핑 | 프로필에 연락처 필드 없음, 대화 개설 조건, 조회 제한, 신고 (5, 7). 채팅 안 연락처는 가리지 않음 |
| 회사 인증 | 가짜 브랜드 사칭 공고로 크리에이터 사기(영상만 받고 미지급) | 인증 전 게시 불가, 증빙 검토, 신고 (7) |
| 계정 | 비밀번호 대입, 세션 탈취, 관리자 계정 탈취 | 레이트리밋, 이메일 인증, 관리자 MFA (2) |
| DB 전체 | service role 키 유출, RLS 누락 | 키 서버 전용, RLS 테스트 CI (3, 9) |
| 사업자등록증 등 증빙 | 유출 | 관리자 전용 버킷, 보관 기한 후 삭제 (4, 8) |
| 서비스 가용성 | 업로드 폭탄, 스팸 가입·지원 | 크기 제한, 레이트리밋, 봇 차단 (4, 7) |
| (나중) 결제 | 웹훅 위조, 금액 조작 | 서명 검증, 금액은 서버에서만 계산 (10) |

---

## 2. 인증 · 세션

- **로그인**: Supabase Auth. 이메일+비밀번호 / 매직링크 / 카카오 OAuth. (Google 보류)
- **카카오 계정 연결**: 같은 이메일의 기존 계정과 자동 병합하지 않는다 (이메일 인증된 경우에만 연결 확인 후 병합). 카카오 Client Secret 은 Supabase 대시보드에만 저장.
- **이메일 인증 필수**: 인증 전에는 공고 작성·지원·채팅 불가 (RLS 에서 `auth.jwt()->>'email_verified'` 확인 또는 profiles 플래그).
- **비밀번호 정책**: 최소 10자, Supabase 의 유출 비밀번호 차단(HaveIBeenPwned) 옵션 켜기 (요금제 지원 여부 확인).
- **관리자·회사 owner 는 MFA(TOTP) 필수**. 관리자 페이지는 `aal2`(MFA 완료 세션)일 때만 접근. 구현(2026-12-10): 관리자는 DB 의 `private.is_admin()` 이 aal2 를 요구해서 모든 관리자 정책·RPC 가 막히고, 화면은 `requireMfa` 가 `/login/mfa`(등록 후) 또는 `/me/security`(등록 전)로 보낸다. 회사 owner 는 브랜드 설정·담당 매니저 관리·인증 신청 화면에서만 앱이 요구한다. **회사 owner MFA 는 지금 꺼 둠** (2026-12-19, `COMPANY_MFA_ENABLED=false`, 관리자 MFA 는 그대로).
- **세션**: `@supabase/ssr` 쿠키 방식 (HttpOnly, Secure, SameSite=Lax). 액세스 토큰 짧게(기본 1시간), 리프레시 토큰 회전 + 재사용 탐지 켜기.
- 서버에서 사용자 확인은 **`supabase.auth.getUser()`** (서버가 토큰 검증) 사용. 쿠키만 읽는 `getSession()` 결과를 권한 판단에 쓰지 않는다.
- **계정 열거 (2026-12-06 수현 결정으로 변경)**: 로그인·비밀번호 찾기에서 가입되지 않은 이메일인지, 비밀번호가 틀렸는지를 따로 알려 준다. 가입 여부를 알아낼 수 있으므로 IP 한도(분당 5회), 가입·비밀번호 찾기의 Turnstile, 반복 실패 시 잠깐 잠금(검토)으로 막는다.
- **OAuth 리다이렉트 URL** 은 Supabase 대시보드에 허용 목록으로만 등록 (와일드카드 X, 프리뷰 배포는 별도 관리).
- 비밀번호·이메일 변경 시 기존 세션 전부 로그아웃 + 알림 메일.

---

## 3. 권한 (RLS · 역할)

- **모든 public 스키마 테이블에 RLS 켜기**. 새 테이블 마이그레이션에는 `enable row level security` 가 반드시 포함 (CI 에서 RLS 꺼진 테이블 검출 시 실패).
- 정책은 `select / insert / update / delete` 를 **각각** 작성. `for all using (true)` 금지.
- `update` 정책에는 `with check` 를 꼭 넣어 **소유자·org_id·status 같은 민감 컬럼을 바꿔치기 못 하게** 한다.
  - 예: 크리에이터는 자기 지원의 `status` 를 `withdrawn` 외로 바꿀 수 없음 → 상태 변경은 DB 함수(`change_application_status`)로만.
- 사용자가 직접 바꾸면 안 되는 컬럼(`account_type`, `status`, `verification_status`, `role`)은 컬럼 권한(`revoke update (...)`)으로 막고, 관리자 함수로만 변경.
- 여러 테이블에 걸친 쓰기(지원, 상태 변경, 제안, 채팅, 후기)는 insert/update 정책 없이 DB 함수(RPC)로만 (ADR-0013).
- `security definer` 함수는 `set search_path = ''` 지정, 함수 안에서 `auth.uid()` 로 권한 재확인, `anon` 에게 execute 권한 회수.
- **service role 키**: `src/shared/api/supabase/admin.ts` 에서만 사용, 파일 첫 줄 `import 'server-only'`. 관리자 승인·시스템 작업 외 사용 금지 (코드 리뷰 체크 항목).
- 관리자 = `admins` 테이블에 있는 계정 + MFA. 관리자 행동(승인·반려·정지·삭제)은 전부 `audit_logs` 에 기록.
- **RLS 테스트**: pgTAP 또는 통합 테스트로 "남의 샘플 영상 조회 → 0건", "미인증 회사 공고 open → 실패" 같은 시나리오를 CI 에서 실행.
- 뷰(view)는 `security_invoker = true` 로 만들어 RLS 우회 방지.

---

## 4. 파일 · 영상 업로드

MVP 는 영상을 업로드받지 않는다 (ADR-0011). 영상은 SNS·구글 드라이브 링크로 받는다.

| 버킷 | 공개 | 누가 읽나 | 누가 쓰나 |
|---|---|---|---|
| `avatars` | public | 누구나 | 본인 경로만 |
| `verification` | private | 관리자만 | 해당 org 멤버 (쓰기만, 다시 읽기 불가) |
| `chat-attachments` | private | 대화 참여자 | 대화 참여자 |
| `feedback-attachments` | private | 관리자만 | 의견 작성자 (쓰기만, 다시 읽기 불가) |
| `job-attachments` | private | 그 브랜드 멤버 + 공개된 공고를 보는 로그인한 사람 (서명 URL 10분) | 그 브랜드 멤버 (`{org_id}/` 경로만) |
| `warmup-proofs` | private | 그 크리에이터 + 그 브랜드 멤버 (서명 URL 10분) | 그 크리에이터 (본인 협업 경로만) |
| (나중) `portfolio` | private | 공개 항목은 누구나(서명 URL), 비공개는 본인 | 본인 경로만 |
| (나중) `application-samples` | private | 지원자 본인 + 해당 공고 org 멤버 | 지원자 본인 |

- **영상 링크**: 허용 도메인(SNS 3개: TikTok·Instagram·YouTube + `drive.google.com`)의 https 링크만 저장. 서버는 링크를 가져오지 않는다(SSRF 방지). 화면에서는 플랫폼 플레이어를 iframe 으로 넣으므로 CSP `frame-src` 에 youtube.com·youtube-nocookie.com·tiktok.com·instagram.com·drive.google.com 을 허용한다.

- 경로에 소유 정보 포함: `{bucket}/{owner_or_job_id}/{uuid}.{ext}` → Storage RLS 가 경로로 권한 검사. 파일명은 **서버가 만든 UUID**, 사용자가 올린 파일명은 DB 메타데이터로만.
- **서명 URL 만료**: 증빙 5분, 채팅 첨부 10분. URL 을 DB 에 저장하지 않고 볼 때마다 발급.
- 버킷 설정으로 **허용 MIME**(이미지 `image/jpeg|png|webp`, 증빙·채팅 첨부 `application/pdf` 포함, MVP 는 영상 MIME 없음)과 **최대 크기** 제한. 클라이언트 검사는 UX 용, 버킷 설정이 최종.
- 업로드 후 서버에서 파일 시그니처(매직 바이트) 확인, 불일치 시 삭제.
- 이미지 업로드 시 **EXIF(위치 정보) 제거**.
- SVG·HTML 업로드 금지 (스크립트 실행 위험).
- 증빙 서류는 인증 승인/반려 후 **90일 뒤 자동 삭제** (pg_cron).
- 나중: 악성코드 검사(외부 서비스), 영상 워터마크(샘플 영상 유출 억제).

---

## 5. 채팅 · 연락처 보호

- 대화방은 **회사가 건 채팅 요청을 크리에이터가 수락**했을 때만 DB 함수로 생성 (직접 insert 금지, 지원·제안은 방을 열지 않음, ADR-0020). 채팅 요청은 크리에이터가 수락하기 전까지 첫 메시지 1개만 보이고, 14일 뒤 자동 만료. 브랜드당 하루 20건 제한.
- 채팅 메시지의 연락처는 **자동으로 가리지 않는다** (2026-12-04 결정). 대신 "외부 결제·외부 연락 요구" 신고 사유와 첫 채팅 시 "플랫폼 밖 거래는 보호받기 어려워요" 안내 문구로 대응. 메시지 원문은 신고 처리 시 관리자만 열람 (감사 로그).
- 메시지 본문은 **텍스트로만 렌더링** (HTML/마크다운 렌더 X), 링크 자동 변환 시 `rel="noopener noreferrer nofollow"` + 외부 링크 경고.
- Realtime 구독도 RLS 적용 → 참여자 외 수신 불가 (Realtime Authorization 설정 확인).
- 차단·신고 기능: 차단하면 해당 사용자와 새 대화·메시지 불가.

---

## 6. 입력 검증 · 웹 취약점

| 위협 | 대응 |
|---|---|
| **XSS** | React 기본 이스케이프. `dangerouslySetInnerHTML` 금지 (eslint). 공고 brief 를 서식 있게 보여야 하면 제한된 마크다운 + `sanitize`(DOMPurify/rehype-sanitize) |
| **CSRF** | Server Actions 는 POST + Origin 검사 내장. Route Handler 의 변경 요청도 Origin 확인. 쿠키 SameSite=Lax |
| **SQL Injection** | supabase-js 쿼리 빌더/RPC 파라미터만 사용. SQL 문자열 이어붙이기 금지. 검색어는 파라미터로 넘기고 `ILIKE` 패턴의 `%`·`_` 는 이스케이프 |
| **Mass assignment** | Server Action 은 zod 스키마에 정의된 필드만 DB 로 전달 (`schema.parse` 결과만 사용, `...formData` 금지) |
| **오픈 리다이렉트** | 로그인 후 `?next=` 는 내부 경로(`/` 로 시작, `//` 아님)만 허용 |
| **SSRF** | 사용자가 준 URL 을 서버가 가져오는 기능 만들지 않음 (포트폴리오 외부 링크는 링크로만 표시) |
| **IDOR** | URL 의 id 로 조회해도 RLS 가 막음 + 공개 id 는 UUID 사용 (순번 id 노출 X) |

---

## 7. 남용 · 사기 방지

- **레이트리밋** (Upstash Redis 또는 Vercel 방화벽 규칙, Supabase Auth 내장 제한 병행):
  - 로그인/가입/비밀번호 찾기: IP당 분당 5회
  - 지원: 사용자당 시간당 20건
  - 메시지: 사용자당 분당 30건
  - 업로드: 사용자당 시간당 20건
- **봇 차단**: 가입·비밀번호 찾기에 Cloudflare Turnstile (Supabase Auth CAPTCHA 연동). 구현(2026-12-10): 가입·로그인·비밀번호 찾기·인증 메일 다시 보내기에 위젯을 넣고 토큰을 `captchaToken` 으로 Supabase 에 넘긴다. Supabase CAPTCHA 는 로그인도 함께 막아서 로그인에도 위젯이 있다. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` 가 있을 때만 켜지고 CSP 에 Cloudflare 가 열린다.
- **회사 인증**: 인증은 선택(ADR-0009). 미인증도 게시할 수 있지만 동시 게시 수 제한·"미인증 브랜드" 표시 ([policy/brand-verification](../policy/brand-verification.md)). 무료 메일 도메인(gmail 등)은 도메인 인증 불가. 사업자등록증은 국세청 사업자 상태 조회로 휴·폐업 확인.
- **사칭 방지**: 유명 브랜드명 사용 org 는 수동 검토 우선, 인증 배지 없는 공고에 안내 문구.
- **크리에이터 보호**: "외부 결제·외부 연락 요구"를 신고 사유로 제공, 공고에 보수 금액 필수.
- **스크래핑 방지**: 크리에이터 목록은 로그인 + 페이지당 개수 제한, 연락처는 어디에도 공개 노출 X. 검색엔진 색인은 공고·브랜드·크리에이터 기본 정보만(검증된 검색엔진 봇만 통과), 매니저 프로필은 `noindex`, 크리에이터 프로필 전체는 본인·인증된 회사·관리자만 + 열람 한도, AI·수집 크롤러는 `robots.txt` + Vercel Bot Protection·AI Bots 규칙, 로그인 후 화면은 BotID, 공개 페이지 IP 레이트리밋 ([policy/crawling](../policy/crawling.md), ADR-0010).
- **크리에이터 찾기**: 인증된 회사·매니저만, 검색 결과·프로필 조회는 감사 로그에 남기고 계정당 하루 조회 상한 (예: 300건). 크리에이터는 `is_public` 을 꺼서 검색에서 빠질 수 있다.
- **포트폴리오 링크**: 허용 도메인(tiktok, instagram, youtube, 구글 드라이브)의 https 링크만 저장, `rel="noopener noreferrer nofollow"` 로 표시, 서버가 링크를 가져오지 않음 (SSRF 방지).
- **신고 → 관리자 검토 → 경고/정지**, 정지 계정은 RLS 에서 `profiles.status='suspended'` 로 쓰기 차단.

---

## 8. 개인정보

- 적용 법: 한국 **개인정보보호법(PIPA)**, 해외 사용자 대상이면 **GDPR** 도 고려.
- **최소 수집**: 가입 시 이메일·이름·국가만. 생년월일·주민번호·주소 수집 X (상품 배송 주소는 선정 후 해당 공고에만, 배송 완료 후 삭제).
- 개인정보처리방침·이용약관 페이지, 가입 시 필수/선택 동의 분리, 마케팅·광고성 수신 동의는 채널별 선택 동의 + 이력 보관 + 2년 재확인 ([NOTIFICATIONS.md](./NOTIFICATIONS.md) 2-1장).
- **회원 탈퇴**: 계정·프로필·영상 삭제, 법적 보관이 필요한 기록(나중 결제)만 분리 보관.
- **보관 기한**: 증빙 90일, 공고 전용 샘플은 지원 단위 (불합격·취소·만료 30일, 공고 종료 시 미선정 30일·선정 90일, API 5장. MVP 는 드라이브 링크 기록을 지우고 크리에이터에게 알림), 탈퇴 회원 데이터 즉시(백업은 롤링 삭제), 감사 로그 1년.
- 로그에 비밀번호·토큰·연락처 원문을 남기지 않는다.
- 국외 이전 고지: Supabase·Vercel 리전(서버 위치)을 처리방침에 명시. 서버 위치는 **서울**: Supabase `ap-northeast-2`, Vercel 함수 `icn1` (2026-12-05 확정, 글로벌 확장 때 다시 검토). 번역 보기를 누르면 채팅·공고 텍스트가 Microsoft(Azure Translator)로 전송되므로 함께 고지 (ADR-0017). PC Chrome·Edge 의 내장 번역은 기기 안에서 처리돼 전송 없음.
- **방문 통계 (2026-12-08)**: Google Tag Manager + GA4 로 방문 · 사전 신청 수를 센다 (운영 배포에만, `NEXT_PUBLIC_GTM_ID`). GA 쿠키를 쓰므로 처리방침에 Google 애널리틱스 이용과 거부 방법을 적는다 (출시 전 확인). dataLayer 이벤트에는 개인정보를 넣지 않는다. 지금 보내는 이벤트: `pre_register_submit` (`role`: `creator` · `brand`, 사전 신청 완료 때 한 번).

---

## 9. 비밀값 · 인프라 · 운영

- `.env*` 는 git 제외, 값은 Vercel 환경변수로. `NEXT_PUBLIC_` 접두사는 공개돼도 되는 값(anon key, URL)에만.
- `SUPABASE_SECRET_KEY`, DB 비밀번호, 웹훅 시크릿은 **production / staging 분리**, 유출 의심 시 즉시 교체.
- Git 저장소에 시크릿 스캔(GitHub secret scanning / gitleaks) 켜기.
- **보안 헤더** (`next.config` headers):
  - `Content-Security-Policy`: nonce 없이 `next.config.ts` 에서 정적으로 (`script-src 'self' 'unsafe-inline'`, 영상 플레이어 `frame-src`, Supabase `connect-src`). nonce 는 모든 페이지를 요청마다 렌더링하게 만들어 공개 페이지 캐시와 맞지 않음 ([ADR-0019](../adr/0019-static-csp-without-nonce.md)). 애드센스 도입 시 해당 도메인 추가
  - Google Tag Manager · GA4 (2026-12-08): `NEXT_PUBLIC_GTM_ID` 가 있을 때만 `script-src` 에 `www.googletagmanager.com`, `connect-src` 에 `www.googletagmanager.com` · `*.google-analytics.com` · `*.analytics.google.com`, `img-src` 에 `www.googletagmanager.com` · `*.google-analytics.com` 을 연다. GTM 에서 다른 태그(광고 픽셀 등)를 더하면 그 도메인도 여기에 추가해야 동작한다
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `frame-ancestors 'none'` (클릭재킹 방지)
- **의존성**: Dependabot/Renovate 로 업데이트, CI 에서 `npm audit --omit=dev` high 이상 실패.
- **Supabase 설정**: 대시보드 Security Advisor 경고 0 유지, DB 직접 접속 비밀번호 강하게, 네트워크 제한 가능하면 사용, Point-in-time 백업(유료 플랜) 검토.
- **팀 계정**: Supabase·Vercel·GitHub·도메인 등록 계정 모두 2단계 인증.
- **관리자 연락처 열람**: 연락처는 `profile_contacts` 에 따로 두고 관리자도 "보기"를 눌러 사유를 입력해야만 조회. 열람마다 `contact_reveal_logs` 에 기록 (MFA 세션 필수, 시간당 20회 제한). 회사·매니저에게는 연락처를 보여주지 않는다.
- **감사 로그** `audit_logs`: actor, action, target, ip, created_at. 관리자 행동, 인증 승인, 상태 변경, 권한 변경, 탈퇴 기록.
- **모니터링**: Sentry(에러, 개인정보 마스킹 설정), 로그인 실패 급증·업로드 급증 알림.

---

## 10. 나중 (결제 · 계약)

- 카드 정보는 **직접 저장하지 않고** PG/Stripe 결제창 사용 (PCI 범위 밖 유지).
- 결제 웹훅은 **서명 검증 + 멱등 처리**(같은 이벤트 두 번 와도 한 번만 반영).
- 금액·수수료(영상당 $20 → 크리에이터 12 / 플랫폼 8)는 **서버에서만 계산**, 클라이언트 값 무시.
- 정산 계좌 정보는 PG 쪽에 맡기고 우리 DB 에는 토큰만.

---

## 11. 사고 대응

1. 탐지 → 2. 차단(키 교체, 계정 정지, 기능 끄기) → 3. 영향 범위 확인(감사 로그) → 4. 사용자·당국 통지 (PIPA: 유출 인지 후 72시간 이내 신고·통지 대상 확인) → 5. 재발 방지 + ADR/사후 기록.

---

## 12. 개발 체크리스트 (PR 마다)

- [ ] 새 테이블/버킷에 RLS 와 정책(select/insert/update/delete) 있음
- [ ] Server Action 첫 줄에 zod 검증 + `getUser()` 확인
- [ ] service role 사용 시 이유가 PR 에 적혀 있음
- [ ] 사용자 입력을 HTML 로 렌더링하지 않음
- [ ] 새 업로드 경로에 MIME·크기 제한
- [ ] 로그에 개인정보·토큰 없음
- [ ] 권한 관련 변경이면 RLS 테스트 추가
