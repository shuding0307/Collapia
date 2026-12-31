# 광고 표기

> **MVP 이후 검토 (2026-12-07, 수현).** 광고 표기를 끌 수 없는 기본 규칙으로 두는 것을 하지 않기로 했어요. 아래 내용은 MVP 에 적용하지 않고, 나중에 다시 검토할 때의 출발점으로 보관해요. 결정 기록: [README](./README.md#결정-기록), [ADR-0021 변경 기록](../adr/0021-collaboration-agreement-and-ad-disclosure.md#변경-기록), 목록: [dev-plan 6-1](../dev-plan.md#6-1-mvp-이후로-넘긴-것-2026-12-06-수현).
> 2026-12-29 수현: 영상 관리·정산 화면에서는 **회사 담당자에게 안내만** 하고, 약관 제5장(제17~19조)은 그대로 둔다 ([settlement](./settlement.md#광고-표기-안내-회사-쪽)). 시스템 검사·제재는 계속 MVP 이후.

> 2026-12-06 수현 결정. 구체적인 표기 방법(플랫폼 설정·캡션·자막)은 정하지 않음 (같은 날 변경). 계약 조항은 [collaboration-agreement](./collaboration-agreement.md) · 화면: [spec/jobs 07·09](../spec/jobs.md), [spec/creator-management 14·15](../spec/creator-management.md) · 결정: [ADR-0021](../adr/0021-collaboration-agreement-and-ad-disclosure.md)

## 원칙

- COLLAPIA 협업으로 올리는 게시물은 **모두 광고**예요. 돈을 받았든, 제품만 받았든 같아요.
- **계정이 누구 것이든, 얼굴이 나오든 안 나오든 똑같이 표기해요.** 캔버스 UGC 처럼 브랜드 전용으로 만든 계정도, 겉보기가 개인 계정 같으면 더더욱 표기해야 해요. 표기 의무는 상업적 관계로 정해져요.
- **게시물마다** 표기해요.
- **구체적인 표기 방법은 COLLAPIA 가 정하지 않아요** (2026-12-06). 크리에이터가 게시하는 국가의 법령과 각 플랫폼의 규칙에 맞게 표기하고, 그 준수 책임은 브랜드에 있어요.
- COLLAPIA 는 **표기 없는 광고를 돕지 않아요.** 회사가 표기를 빼 달라고 할 수 없고, 이 규칙은 회사에 먼저 분명히 알려요 ([회사에 알리기](#회사에-알리기)).

## 누가 무엇을 책임지나

2026-12-06 결정: **표기 의무는 크리에이터에게, 계약과 표기 의무 준수의 책임은 브랜드에게, COLLAPIA 는 당사자가 아니에요** (viral.app 방식).

| 누구 | 책임 |
|---|---|
| 크리에이터 | **의무**: 게시물마다 법령·플랫폼 규칙에 맞게 광고임을 분명히 표기, 게시 뒤 지우거나 가리지 않기. 실제 경험에 근거한 솔직한 내용만 말하기. 크리에이터 이용약관에 넣어요 |
| 회사(브랜드·매니저) | **책임**: 크리에이터와 맺는 협업 계약의 내용·체결·이행 전부(보수, 콘텐츠 권리, 광고 표기 의무 포함)를 브랜드가 **단독으로** 책임져요. 표기를 빼거나 숨기라고 요구하지 않고, 표기 없는 게시물은 승인하지 않아요. 이 때문에 COLLAPIA 가 입은 손해는 브랜드가 배상해요. 회사 이용약관과 공고마다 받는 동의에 넣어요 |
| COLLAPIA | 협업 계약의 **당사자나 대리인이 아니에요.** 크리에이터의 이행이나 브랜드의 보수 지급을 책임지지 않아요. 하는 일은 고지, 동의 기록, 신고 처리, 표기 기준에 맞지 않는 공고·게시물의 거절·숨김이에요 |

- 크리에이터와 브랜드 사이에서 누가 얼마나 책임지는지는 두 사람의 협업 계약(조건서)을 따라요. 기본 문구는 [표준 협업 조건 4조](./collaboration-agreement.md#4-광고-표기).
- 참고: 한국 표시광고법은 광고주(브랜드)를 기본 제재 대상으로 보고, 표기를 빼라고 지시한 대행사나 일부러 뺀 인플루언서도 책임질 수 있어요. 약관 문구만으로 규제 책임이 넘어가지는 않으므로, 고지와 동의 기록을 남기고 신고된 위반을 처리한 기록이 COLLAPIA 의 방어 근거가 돼요.

### 약관에 넣을 조항 (초안)

> 이용약관 본문에는 제17~19조로 들어가 있어요 ([legal/terms](../legal/terms.md#제5장-광고-표기)).

**크리에이터 이용약관**

> 크리에이터는 COLLAPIA 를 통해 맺은 협업으로 올리는 모든 게시물에, 게시하는 국가의 법령과 각 플랫폼의 규칙에 맞게 광고임을 분명히 표시해야 합니다 (예: 한국어 게시물은 "광고", 영어 게시물은 "Ad" 또는 "#ad"). 크리에이터는 실제 사용 경험에 근거한 솔직한 내용만 게시해야 합니다.

**회사 이용약관**

> 협업 계약은 회사(브랜드)와 크리에이터 사이에서만 체결됩니다. COLLAPIA 는 계약의 당사자나 대리인이 아니며, 크리에이터의 이행이나 회사의 보수 지급을 보증하지 않습니다. 보수, 콘텐츠 권리, 광고 표기 의무를 포함한 협업 계약의 내용·체결·이행에 대한 책임은 회사에 있습니다.
>
> 회사는 모든 게시물이 각 국가의 광고 표기 기준을 지키도록 해야 하며, 크리에이터에게 표기를 빼거나 숨기도록 요구할 수 없습니다. 회사의 지시·요청으로 표기가 빠지거나 부족하여 COLLAPIA 가 제재, 소송, 손해를 입으면 회사가 그 손해와 비용(합리적인 변호사 비용 포함)을 배상합니다. COLLAPIA 는 표기 기준에 맞지 않는 공고나 게시물을 거절, 숨김, 중단할 수 있습니다.

## 회사에 알리기

회사가 "몰랐다"고 할 수 없게 세 군데서 분명히 알려요 (2026-12-06).

1. **회사·매니저 가입 정보 입력 끝** (01-3): 아래 고지와 회사 이용약관의 표기·책임 조항을 보여 주고 **"광고 표기와 표준 협업 조건을 지킵니다"** 동의 체크 (필수). 동의 시각과 고지 버전을 남겨요.
2. **공고 등록(07) 게시 버튼 위**: 같은 고지를 짧게 다시 보여 주고, **공고를 게시할 때마다** "이 공고의 협업 계약과 광고 표기 의무는 우리 브랜드가 책임집니다" 체크 (필수, 2026-12-06 변경: 브랜드별 첫 게시만 → 공고마다). 공고마다 동의 시각·계정·고지 버전을 남겨요.
3. **회사용 안내 페이지** `/guide/brands/ad-disclosure` (공개, 검색엔진 노출): 이 문서의 회사용 요약. 영업·소개 자료에서도 이 링크를 써요.

고지 문구 (초안):

> **COLLAPIA 에서 크리에이터와 협업하려면 광고 표기와 계약이 필수예요.**
> COLLAPIA 를 통한 모든 게시물은 게시 국가의 법령과 플랫폼 규칙에 맞게 광고로 표기돼야 해요. 회사는 표기를 빼거나 숨기라고 요구할 수 없고, 선정한 크리에이터와는 COLLAPIA 표준 협업 조건에 동의해야 협업을 시작할 수 있어요. 협업 계약은 회사와 크리에이터 사이의 계약이고 COLLAPIA 는 당사자가 아니에요. 계약 내용·이행과 광고 표기 의무 준수는 회사가 책임져요. 이를 어기면 공고가 숨겨지거나 이용이 정지될 수 있어요. 한국 표시광고법에서 광고 표기 위반의 책임은 광고주에게 있어요.

> **To work with Korean creators on COLLAPIA, ad disclosure and a written agreement are required.**
> Every post made through COLLAPIA must be clearly disclosed as an ad, following the laws of the country where it is posted and each platform's rules. Brands may not ask creators to remove or hide disclosures, and every collaboration starts with both sides accepting COLLAPIA's standard collaboration terms. The agreement is between the brand and the creator only; COLLAPIA is not a party or agent, and the brand is solely responsible for its terms, performance and disclosure compliance. Violations can lead to hidden job posts or account suspension. Under Korean advertising law, the advertiser is liable for undisclosed ads.

## COLLAPIA 가 하는 것

| 기능 | 시기 | 내용 |
|---|---|---|
| 신고 사유 추가 | **MVP** | "광고 표기 없음", "광고 표기 삭제 요구" ([reports-and-sanctions](./reports-and-sanctions.md#신고)) |

- 영상마다 어떻게 표기할지(플랫폼 설정, 캡션, 자막 등)를 정하거나, 표기를 대신 넣어 주는 기능은 두지 않아요 (2026-12-06).
- **공고 조건에 "광고 표기 필수"를 자동으로 넣지도 않아요** (2026-12-06 변경). 광고 표기는 고지(가입·공고 게시·조건서)로 **명시만 하고**, COLLAPIA 가 공고나 게시물에 표기를 넣거나 고치지 않아요.

## 위반하면

| 상황 | 처리 |
|---|---|
| 크리에이터가 표기를 빠뜨림 (처음, 신고로 확인) | 수정 요청 → **24시간 안에** 고치거나 게시물 내리기 |
| 크리에이터 반복 (같은 협업 2번째부터) | 경고. 경고 3회면 정지 검토 |
| 회사가 표기를 빼거나 숨기라고 요구 | 확인되면 경고, 반복하거나 심하면 공고 숨김·정지 |

- 제재 단계는 [reports-and-sanctions](./reports-and-sanctions.md#처리와-제재) 를 따라요.

## 출시 전 확인할 것

- [ ] 고지 문구, 약관 조항, 표준 협업 조건을 변호사(광고·플랫폼 전문)에게 검토받기

## 근거

- 공정거래위원회 「추천·보증 등에 관한 표시·광고 심사지침」 요약: [찾기쉬운 생활법령정보](https://www.easylaw.go.kr/CSA/template/hwp/csm/1575/2-3-1-5/parsed/content.view.html)
- 미국 BBB National Programs 의 캔버스 UGC 지적: [industryselfregulation.org](https://industryselfregulation.org/media-resource/media/blog/canvas-ugc)
- 참고한 크리에이터 계약 사례: [Canvas UGC Marketplace Creator Agreement](https://canvasugcmp.com/legal/creator-agreement), [viral.app Creator Terms](https://viral.app/legal/creator-terms) (책임 구조는 viral.app 방식을 따름)
