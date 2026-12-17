import { isOtherCountry } from '@/shared/config/other-country';

// 브랜드 국가를 화면에 쓸 글자로: 직접 적은 국가(ZZ)는 적은 국가명, 아니면 화면 언어의 나라 이름.
// 직접 적은 뒤 국가명이 비어 있으면(저장이 중간에 끊긴 경우) 아무것도 보여주지 않는다.
export function orgCountryLabel(
  regionNames: Intl.DisplayNames,
  country: string,
  countryText?: string | null,
) {
  if (isOtherCountry(country)) return countryText?.trim() ?? '';
  return regionNames.of(country) ?? country;
}
