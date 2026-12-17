// 국가를 목록에서 못 고를 때 직접 적는 값 (2026-12-17). 국가 코드는 ZZ(ISO 의 알 수 없는 지역)로 저장하고,
// 적은 국가명은 따로 둔다 (organizations.country_text). 화면은 ZZ 이면 적은 국가명을 그대로 보여준다.
export const OTHER_COUNTRY = 'ZZ';
export const COUNTRY_TEXT_MAX = 60;

export function isOtherCountry(country: string | null | undefined) {
  return country === OTHER_COUNTRY;
}
