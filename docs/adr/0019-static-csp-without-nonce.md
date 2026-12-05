# ADR-0019: CSP 는 nonce 없이 정적 헤더로 (공개 페이지 캐시 유지)

- 상태: 승인 (2026-12-05, 1단계 프로젝트 구성 중 결정)
- 날짜: 2026-12-05

## 배경
SECURITY 9장은 `script-src 'self' + nonce` 를 적어 두었다. 그런데 Next.js 16.5 공식 문서(`node_modules/next/dist/docs/app/guides/content-security-policy.md`)에 따르면 nonce 를 쓰면 **모든 페이지를 요청마다 렌더링**해야 하고, 정적 생성·ISR·CDN 캐시가 꺼지며, Next 16 의 부분 사전 렌더링(PPR, `cacheComponents`)과도 함께 쓸 수 없다. 우리 렌더링 전략(ADR-0004·0010)은 공고·브랜드·크리에이터 기본 정보 페이지를 캐시해 빠르게 보여주는 것이다.

## 결정
- CSP 는 `next.config.ts` 의 `headers()` 로 **정적으로** 보낸다 (nonce 없음).
  - `script-src 'self' 'unsafe-inline'` (개발 환경만 `'unsafe-eval'`), `style-src 'self' 'unsafe-inline'`
  - `connect-src`·`img-src` 에 Supabase 주소, `frame-src` 에 영상 플레이어(YouTube·TikTok·Instagram·Google Drive, ADR-0011)
  - `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`
- 그 밖의 보안 헤더(HSTS, nosniff, Referrer-Policy, Permissions-Policy)도 같은 곳에서 보낸다.
- `'unsafe-inline'` 의 위험은 React 기본 이스케이프, `dangerouslySetInnerHTML` 금지(ESLint `react/no-danger`), 사용자 글 텍스트 렌더링(SECURITY 5·6장)으로 막는다.

## 검토한 대안
- nonce 방식: 가장 엄격하지만 모든 페이지가 요청마다 렌더링돼 캐시·속도·비용 이점이 사라진다.
- 해시 기반(SRI, `experimental.sri`): 정적 생성을 유지하면서 `'unsafe-inline'` 을 뺄 수 있지만 아직 실험 기능이다.

## 결과
- 공개 페이지 캐시와 PPR 을 그대로 쓴다.
- 다시 볼 신호: SRI 가 실험 딱지를 떼면, 또는 결제를 붙여 더 엄격한 CSP 가 필요해지면 SRI 로 `'unsafe-inline'` 을 뺀다.
