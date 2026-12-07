// messages/ko.json 과 en.json 의 키가 같은지 검사한다 (ADR-0016). CI 에서 실행.
import { readFileSync } from 'node:fs';

type Tree = { [key: string]: string | Tree };

const keys = (tree: Tree, prefix = ''): string[] =>
  Object.entries(tree).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keys(value, `${prefix}${key}.`),
  );

const load = (locale: string) =>
  new Set(keys(JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8')) as Tree));

const ko = load('ko');
const en = load('en');
const onlyKo = [...ko].filter((k) => !en.has(k));
const onlyEn = [...en].filter((k) => !ko.has(k));

if (onlyKo.length > 0 || onlyEn.length > 0) {
  if (onlyKo.length > 0) console.error(`en.json 에 없는 키: ${onlyKo.join(', ')}`);
  if (onlyEn.length > 0) console.error(`ko.json 에 없는 키: ${onlyEn.join(', ')}`);
  process.exit(1);
}
console.warn(`메시지 키 검사 통과 (${ko.size}개)`);
