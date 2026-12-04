# COLLAPIA 알림 설계

> 작성일 2026-12-04 · 상태: 초안 (검토 후 확정)
> 함께 보는 문서: [ARCHITECTURE](./ARCHITECTURE.md) · [SECURITY](./SECURITY.md) · [API](./API.md) · [ADR-0008](../adr/0008-notification-channels.md)
>
> 변경 (2026-12-04, 수현): 웹 푸시는 MVP 에서 제외. 수신 동의를 "공고·지원 정보 수신"과 "광고성 정보 수신"으로 분리.

---

## 0. 한 줄 요약

**서비스 내 알림을 기본으로, 중요한 알림은 이메일(Resend)로 한 번 더.**
알림 발송은 "이벤트를 DB 에 적어두고(outbox) → Supabase Edge Function 이 채널별로 보내는" 구조라서, 나중에 **웹 푸시나 카카오 알림톡을 채널 하나 추가하는 것만으로** 붙일 수 있다.

---

## 1. 채널

| 채널 | 도구 | 언제 | MVP |
|---|---|---|---|
| **서비스 내 알림** | Postgres `notifications` 테이블 + Realtime + TanStack Query | 모든 알림 | ✅ 기본 |
| **이메일** | Resend (+ React Email 템플릿) | 중요한 알림, 요약 메일 | ✅ |
| 웹 푸시 | Web Push API + Service Worker | — | ❌ 보류 (2026-12-04) |
| 카카오 알림톡 | 발송대행사(예: 솔라피, NHN Cloud) API | 선정·제안 같은 핵심 알림 | ❌ 나중 (사업자 등록 후) |
| SMS | 발송대행사 | 알림톡 실패 시 대체 | ❌ 나중 |

카카오 알림톡을 지금 못 쓰는 이유
- 알림톡은 **카카오톡 비즈니스 채널(인증 채널)** 로만 보낼 수 있고, 채널 인증에 **사업자등록증**이 필요하다. 템플릿마다 카카오 사전 검수도 받아야 한다.
- 사업자 등록 후 붙일 수 있도록 채널 어댑터 자리(`alimtalk`)를 비워 둔다. 전화번호는 알림톡 도입 때 선택 수집.

이메일 주의점
- 보내는 도메인(예: `notify@collapia.com`)이 필요하다 → **도메인 구매 후** SPF·DKIM·DMARC 설정. 그 전까지는 개발용 테스트 발송만.
- 모든 메일 하단에 알림 설정 링크와 수신 거부 링크.

---

## 2. 알림 이벤트 목록

수현님이 정리한 5개(★) + 흐름상 필요한 것. "분류"는 2-1장의 수신 동의 분류.

| 이벤트 `type` | 분류 | 받는 사람 | 문구 (예) | 앱 | 이메일 | 알림톡(나중) |
|---|---|---|---|---|---|---|
| ★ `job.matched` | 공고·지원 정보 | 조건이 맞는 크리에이터 | 새로운 캠페인이 등록되었어요. | ✅ | 동의 시 하루 1번 요약 | — |
| ★ `application.selected` | 필수 서비스 | 크리에이터 | 지원한 캠페인에 선정되었어요. | ✅ | ✅ 즉시 | ✅ |
| ★ `offer.received` | 공고·지원 정보 | 크리에이터 | 브랜드가 협업 제안을 보냈어요. | ✅ | 동의 시 즉시 | ✅ |
| ★ `deliverable.revision_requested` | 필수 서비스 | 크리에이터 | 제출한 영상에 수정 요청이 도착했어요. | ✅ | ✅ 즉시 | ✅ |
| ★ `deliverable.approved` | 필수 서비스 | 크리에이터 | 브랜드가 콘텐츠를 승인했어요. | ✅ | ✅ 즉시 | ✅ |
| `application.received` | 공고·지원 정보 | 브랜드 멤버 | 새 지원자가 있어요. | ✅ | 동의 시 하루 1번 요약 | — |
| `application.status_changed` | 공고·지원 정보 | 크리에이터 | 지원 상태가 '검토 중'으로 바뀌었어요. | ✅ | 동의 시 | — |
| `application.rejected` | 필수 서비스 | 크리에이터 | 이번 캠페인과는 함께하지 못하게 되었어요. | ✅ | ✅ (부드러운 문구) | — |
| `offer.accepted` / `offer.declined` | 필수 서비스 | 제안한 브랜드 멤버 | 크리에이터가 제안을 수락했어요. | ✅ | ✅ | — |
| `deliverable.submitted` | 필수 서비스 | 브랜드 멤버 | 크리에이터가 영상을 제출했어요. | ✅ | ✅ | ✅ |
| `chat_request.received` | 공고·지원 정보 | 크리에이터 | ○○ 브랜드가 채팅을 요청했어요. | ✅ | 동의 시 즉시 | ✅ |
| `chat_request.accepted` | 필수 서비스 | 요청한 브랜드 멤버 | 크리에이터가 채팅을 수락했어요. | ✅ | ✅ | — |
| `chat_request.expiring` | 공고·지원 정보 | 크리에이터 | 채팅 요청이 내일 만료돼요. | ✅ | 동의 시 | — |
| `message.received` | 공고·지원 정보 | 상대방 | 새 메시지가 왔어요. | 배지만 | 동의 시, 오프라인 10분 이상일 때 1번 (대화방당 1시간에 1번) | — |
| `job.deadline_soon` | 공고·지원 정보 | 관심 저장한 크리에이터 (상시모집 제외) | 저장한 캠페인이 내일 마감돼요. | ✅ | 동의 시 | — |
| `job.headcount_filled` | 필수 서비스 | 브랜드 멤버 | 선정 인원이 다 찼어요. 공고를 마감할까요? | ✅ | — | — |
| `verification.approved` / `rejected` / `needs_info` | 필수 서비스 | 신청자 | 브랜드 인증이 승인되었어요. | ✅ | ✅ | — |
| `org.invite_received` | 필수 서비스 | 초대받은 매니저 | ○○ 브랜드가 매니저로 초대했어요. | ✅ | ✅ | — |
| `account.security` | 필수 서비스 | 본인 | 비밀번호가 변경되었어요. | — | ✅ (끌 수 없음) | — |
| `promo.*` (이벤트, 뉴스레터, UGC 팁·전자책) | 광고성 | 광고 수신 동의자 | (광고) ○○ 소식 | — | 동의 시 | — |
| `consent.changed` | 법정 통지 | 본인 | 광고성 정보 수신 동의가 처리되었어요. (2026-12-04) | ✅ | ✅ (끌 수 없음) | — |
| `consent.reconfirm` | 법정 통지 | 2년 전 광고 수신 동의자 | 광고성 정보 수신 동의 상태를 확인해 주세요. | ✅ | ✅ | — |

`deliverable.*` 는 협업 관리(영상 제출 → 수정 요청 → 승인) 기능과 함께 활성화한다. 이벤트 이름과 템플릿 자리는 지금 정해 둔다.

`job.matched` 매칭 기준: 크리에이터 프로필의 국가·언어·카테고리·얼굴 노출과 공고 조건이 맞는 경우.

---

## 2-1. 수신 동의 (정보통신망법 · 개인정보보호법 기준)

> 한국 법 기준 설계안이에요. 서비스 오픈 전에 약관·개인정보처리방침과 함께 전문가 검토를 받는 걸 권장해요.

### 알림 분류 (3가지)

| 분류 | 무엇 | 동의 | 끌 수 있나 |
|---|---|---|---|
| **필수 서비스 알림** | 사용자 거래에 꼭 필요한 안내: 선정·불합격, 영상 제출·수정 요청·승인, 제안·채팅 수락 결과, 인증 결과, 매니저 초대, 보안 | 동의 불필요 (이용약관에 고지) | 앱 알림은 항상 켜짐. 이메일은 보안·법정 통지 빼고 끌 수 있음 |
| **공고·지원 소식 수신** | 맞춤 새 공고, 관심 공고 마감 임박, 지원 상태 변경, 받은 제안·대화 요청, 새 지원자·메시지 이메일 | **선택 동의** (가입 시, 기본 해제) | 언제든 켜고 끔 |
| **광고성 정보 수신** | 홍보·마케팅: 이벤트, 프로모션, 뉴스레터, UGC 팁·전자책 안내 | **선택 동의** (가입 시, 기본 해제) + 아래 광고 규칙 | 언제든 켜고 끔 |

- "공고·지원 정보"와 "광고성 정보"는 **동의를 따로 받는다** (수현 결정). 광고성 동의를 안 해도 공고 추천은 받을 수 있다.
- 법 해석상 공고 추천도 광고성으로 볼 여지가 있으니, 오픈 전 검토에서 광고성으로 판단되면 "공고·지원 정보" 메일에도 아래 광고 규칙을 적용한다 (코드상 플래그 하나로 전환되게 설계).

### 광고성 정보 규칙

1. **사전 동의**: 가입 시 선택 항목, 기본값 해제. 동의 안 해도 가입·이용 가능.
2. **(광고) 표시**: 이메일 제목 맨 앞에 `(광고)`. 본문에 보내는 사람(서비스명·연락처)과 **무료 수신 거부 방법**.
3. **야간 발송 제한**: 오후 9시 ~ 오전 8시(KST)에는 보내지 않는다 (야간 수신 동의는 받지 않음 → 이 시간대 광고는 보내지 않는 것으로 단순화). 구현: outbox 에서 광고성이면 `next_attempt_at` 을 다음 날 08:00 이후로 미룬다.
4. **처리 결과 통지**: 동의·철회 시 그 사실(일시, 내용)을 **14일 안에** 알린다 → 즉시 서비스 내 알림 + 이메일 자동 발송.
5. **2년마다 재확인**: 동의일로부터 2년마다 확인 메일 (pg_cron, 매일 대상자 검사).
6. **수신 거부**: 메일 하단 원클릭 수신 거부 링크(`List-Unsubscribe` 헤더 포함), 설정 화면에서도 즉시 반영.

### 가입 화면 동의 항목

| 항목 | 필수/선택 | 비고 |
|---|---|---|
| 만 14세 이상입니다 | 필수 | 14세 미만은 법정대리인 동의가 필요해서 MVP 는 가입 제한 |
| 이용약관 동의 | 필수 | 필수 서비스 알림 발송 고지 포함 |
| 개인정보 수집·이용 동의 | 필수 | 수집 항목·목적·보관기간 표 |
| 개인정보 국외 이전 고지 | 필수(고지) | Supabase·Vercel·Resend 서버 위치 |
| 마케팅 목적 개인정보 이용 동의 | 선택 | 맞춤 추천·혜택 안내에 프로필 정보 활용 |
| 공고·지원 소식 이메일 수신 | 선택 | 맞춤 새 공고, 지원 상태 변경, 받은 제안·대화 요청 |
| 광고·이벤트 정보 이메일 수신 | 선택 | 이벤트·혜택·뉴스레터, (광고) 규칙 적용 |

(와이어프레임 01 가입 화면과 같은 항목. 웹 푸시·야간 광고 수신 항목은 없음)

- "전체 동의" 체크박스는 둘 수 있지만, 필수와 선택이 구분돼 보여야 하고 선택 항목을 개별로 해제할 수 있어야 한다.
- 카카오 로그인으로 가입해도 같은 동의 화면을 거친다.

### 설정 화면 (`/me/settings/notifications`)

| 그룹 | 분류 | 앱 | 이메일 |
|---|---|---|---|
| 선정·영상 진행 | 필수 서비스 | 항상 켜짐 | 켜기/끄기 |
| 계정·보안 | 필수 서비스 | 항상 켜짐 | 항상 켜짐 |
| 새 캠페인 추천·마감 임박 | 공고·지원 정보 | 켜기/끄기 | 동의해야 켜짐 |
| 지원 현황·받은 제안·대화 요청·새 지원자·메시지 | 공고·지원 정보 | 항상 켜짐 | 동의해야 켜짐 |
| 이벤트·혜택·뉴스레터 | 광고성 | — | 광고 동의해야 켜짐 |

"동의해야 켜짐" 스위치를 켜는 것 자체가 **동의 행위**로 기록된다 (consent_records).

---

## 3. 발송 흐름

```
[Server Action / DB 함수]  예: change_application_status → selected
        │  같은 트랜잭션 안에서
        ▼
 notify(type, recipient_ids[], payload)  ← Postgres 함수 1개로 통일
        │
        ├─ notifications 에 INSERT (서비스 내 알림)  ──▶ Realtime 으로 화면 배지 즉시 갱신
        │
        └─ notification_outbox 에 INSERT (이메일 발송 대기)
                 │  ① DB 웹훅으로 즉시 호출  ② pg_cron 1분마다 남은 것 재처리
                 ▼
     Supabase Edge Function  `dispatch-notifications`
        1. 분류 확인 → 수신자의 동의·설정 확인 (안 되면 skipped)
        2. 묶음 처리 규칙 적용 (요약 메일, 메시지 알림 제한, 광고 야간 제한)
        3. 채널 어댑터로 발송: email(Resend) · (나중) webpush · alimtalk · sms
        4. 결과를 notification_deliveries 에 기록, 실패하면 최대 3번 재시도 (1분 → 5분 → 30분)
```

왜 이렇게 하나
- **트랜잭션과 함께 기록**하므로 "상태는 바뀌었는데 알림이 안 감"이 생기지 않는다 (outbox 패턴).
- 메일 발송이 느리거나 실패해도 사용자의 버튼 클릭(Server Action)은 바로 끝난다 (비동기).
- 별도 큐 서버 없이 Postgres + Edge Function + pg_cron 으로 충분하다. 발송량이 커지면 Supabase Queues(pgmq)로 바꿔도 outbox 구조는 그대로다.
- 채널을 추가할 때는 어댑터 파일 하나와 설정 컬럼만 늘리면 된다.

요약 메일(digest)
- `job.matched`, `application.received` 는 즉시 보내지 않고 쌓아 두었다가 **매일 오전 9시(KST)** 한 통으로 보낸다 (pg_cron).

---

## 4. DB 테이블

**notifications** — 서비스 내 알림 (화면에 보이는 것)
`id`, `user_id`, `type`, `category` (essential | job_info | marketing | legal), `title`, `body`, `link` (예: `/me/applications/…`), `payload jsonb`, `read_at`, `created_at`
인덱스: `(user_id, read_at, created_at desc)` · 90일 지난 읽은 알림은 정리

**notification_outbox** — 이메일 등 외부 채널 발송 대기열
`id`, `notification_id`, `user_id`, `type`, `category`, `payload jsonb`, `status` (pending | processing | sent | failed | skipped), `attempts`, `next_attempt_at`, `created_at`

**notification_deliveries** — 채널별 발송 기록
`id`, `outbox_id`, `channel` (email | webpush | alimtalk | sms), `status`, `provider_message_id`, `error`, `sent_at`

**notification_preferences** — 사용자 알림 설정
`user_id`, `group` (progress | account | recommendation | activity | promotion), `in_app bool`, `email bool`, `digest bool`
기본값: 필수 그룹(progress, account) 켜짐. job_info 그룹(recommendation, activity)과 promotion 의 이메일은 **꺼짐**이고 해당 동의가 있어야만 켤 수 있음 (DB 체크). 발송 직전 Edge Function 이 설정과 동의를 **둘 다** 확인한다.

**consent_records** — 동의 이력 (지우지 않고 쌓기만 함, 법적 증빙)
`id`, `user_id`, `consent_type` (age_14 | terms | privacy | overseas_transfer | marketing_use | job_info_email | marketing_email · 나중: job_info_alimtalk | marketing_alimtalk | marketing_sms), `granted bool`, `document_version` (약관·방침 버전), `source` (signup | settings | unsubscribe_link | reconfirm), `ip`, `user_agent`, `created_at`
현재 상태는 `user_consents` 뷰(유형별 최신 1건)로 조회. 재확인 대상: `marketing_* granted` 후 2년 경과.

**legal_documents** — 약관·개인정보처리방침 버전
`id`, `kind` (terms | privacy | marketing), `version`, `content_url`, `effective_at` · 약관이 바뀌면 다음 로그인 때 재동의 화면

(보류) **push_subscriptions** — 웹 푸시를 다시 도입할 때 추가

RLS: 알림 관련 테이블 모두 **본인 것만 읽기**. 쓰기는 `notify()` 함수와 Edge Function(service role)만. 사용자는 `read_at` 과 자기 설정만 바꿀 수 있고, 동의 변경은 `updateConsent` 를 통해서만 기록된다.

---

## 5. 화면 쪽 (FSD)

| 위치 | 내용 |
|---|---|
| `entities/notification` | 타입, `NotificationItem` 표시 컴포넌트, `listNotifications.query.ts` |
| `features/mark-notification-read` | 읽음 처리 Server Action |
| `features/manage-notification-settings` | 설정 화면 폼 (동의 포함) |
| `widgets/notification-bell` | 헤더의 종 아이콘 + 안 읽은 수 + 드롭다운 |

- 목록·안 읽은 수는 **TanStack Query** 로 캐시, Realtime 으로 새 알림이 오면 `invalidateQueries` 로 갱신.
- 알림 클릭 → 읽음 처리 → `link` 로 이동.

---

## 6. 나중에 채널 붙이는 순서

웹 푸시: `push_subscriptions` 테이블 + Service Worker + `webpush` 어댑터 + 설정 화면에 푸시 열 + 푸시 수신 동의 항목 추가. (iPhone 은 홈 화면에 추가한 경우에만 수신)

카카오 알림톡:
1. 사업자 등록 → 카카오톡 채널 개설 → 비즈니스 인증
2. 발송대행사 가입, 발신 프로필 등록
3. 템플릿 작성·검수 (선정, 제안, 수정 요청, 승인, 제출)
4. 프로필에 전화번호(`phone_e164`)·수신 동의 받기
5. Edge Function 에 `alimtalk` 어댑터 추가, 실패 시 SMS 대체 발송

DB 구조와 다른 채널 코드는 바꿀 필요 없다.
