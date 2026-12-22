const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 주소로 들어온 id 가 uuid 모양인지 확인한다 (아니면 DB 를 읽지 않고 없는 것으로 본다).
export function isUuid(value: string) {
  return UUID_PATTERN.test(value);
}
