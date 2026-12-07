export type CurrencyCode = 'USD' | 'KRW' | 'EUR';

// 금액은 통화별 최소 단위 정수로 저장한다: USD·EUR = cent, KRW = 원 (dev-plan 1-6).
const MINOR_UNIT_DIGITS: Record<CurrencyCode, number> = { USD: 2, EUR: 2, KRW: 0 };

export function toMajorUnits(amount: number, currency: CurrencyCode) {
  return amount / 10 ** MINOR_UNIT_DIGITS[currency];
}

export function toMinorUnits(major: number, currency: CurrencyCode) {
  return Math.round(major * 10 ** MINOR_UNIT_DIGITS[currency]);
}

// "$20", "₩30,000" 처럼 기호만 붙여 짧게 보여준다. 소수 부분이 없으면 생략.
export function formatMoney(amount: number, currency: CurrencyCode, locale: string) {
  const major = toMajorUnits(amount, currency);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: Number.isInteger(major) ? 0 : MINOR_UNIT_DIGITS[currency],
    maximumFractionDigits: MINOR_UNIT_DIGITS[currency],
  }).format(major);
}
