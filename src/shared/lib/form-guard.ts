// 봇 제출을 거르는 가벼운 장치 (사람에게는 보이지 않는다).

/** 화면에 보이지 않는 함정 입력칸 이름. 사람은 비워 두고, 칸을 모두 채우는 봇만 값을 넣는다 */
export const HONEYPOT_FIELD = 'company_url_confirm';

/** 폼을 연 뒤 이보다 빨리 제출하면 사람이 아니라고 본다 */
export const MIN_FORM_FILL_MS = 3000;

/** 폼을 연 시각(ms)을 받아 너무 빨리 냈는지 본다. 값이 없거나 이상하면 너무 빠른 것으로 본다 */
export function isSubmittedTooFast(startedAt: unknown, now = Date.now()) {
  if (typeof startedAt !== 'number' || !Number.isFinite(startedAt)) return true;
  const elapsed = now - startedAt;
  return elapsed < MIN_FORM_FILL_MS;
}
