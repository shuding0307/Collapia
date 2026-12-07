// 마이그레이션에서 만든 public 테이블마다 RLS 를 켰는지 검사한다 (SECURITY 3장). CI 에서 실행.
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'supabase/migrations';
const files = existsSync(dir)
  ? readdirSync(dir)
      .filter((f) => f.endsWith('.sql'))
      .sort()
  : [];

const sql = files
  .map((f) => readFileSync(join(dir, f), 'utf8'))
  .join('\n')
  .toLowerCase();

const tableName = (raw: string) => raw.replace(/"/g, '').replace(/^public\./, '');

const created = new Set(
  [...sql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?([\w."]+)/g)]
    .map((m) => tableName(m[1] ?? ''))
    .filter((name) => name && !name.includes('.')),
);
const secured = new Set(
  [...sql.matchAll(/alter\s+table\s+(?:only\s+)?([\w."]+)\s+enable\s+row\s+level\s+security/g)].map(
    (m) => tableName(m[1] ?? ''),
  ),
);

const missing = [...created].filter((name) => !secured.has(name));

if (missing.length > 0) {
  console.error(`RLS 가 켜지지 않은 테이블: ${missing.join(', ')}`);
  process.exit(1);
}
console.warn(`RLS 검사 통과 (테이블 ${created.size}개, 마이그레이션 ${files.length}개)`);
