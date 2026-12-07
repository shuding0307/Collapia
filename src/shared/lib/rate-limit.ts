// 아주 단순한 고정 창(fixed window) 횟수 제한. 메모리에만 두므로 서버 인스턴스마다 따로 센다.
// TODO: 인스턴스가 여러 개면 한도가 그만큼 늘어난다. 실제 한도는 Vercel 방화벽 규칙(엣지 레이트리밋)이나
// Upstash 같은 공용 저장소로 옮긴다 (SECURITY 7장).
interface Window {
  count: number;
  resetAt: number;
}

const windows = new Map<string, Window>();
const MAX_KEYS = 10_000;

interface Options {
  limit: number;
  windowMs: number;
  now?: number;
}

/** 한도 안이면 true 를 돌려주고 한 번 센다. 한도를 넘었으면 false */
export function consumeRateLimit(key: string, { limit, windowMs, now = Date.now() }: Options) {
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    if (windows.size >= MAX_KEYS) pruneExpired(now);
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

function pruneExpired(now: number) {
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key);
  }
  // 그래도 가득 차 있으면 가장 오래된 것부터 버린다 (메모리 상한)
  for (const key of windows.keys()) {
    if (windows.size < MAX_KEYS) break;
    windows.delete(key);
  }
}
