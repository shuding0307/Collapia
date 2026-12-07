const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 실제 로그인 계정의 id 는 uuid, 미리보기 역할의 가짜 id(c-1 등)는 아니다. 목업과 실데이터를 가르는 데 쓴다.
export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}
