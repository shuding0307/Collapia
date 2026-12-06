import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import boundaries from 'eslint-plugin-boundaries';

// FSD 레이어 (docs/CONVENTIONS.md 3·4장): 위 → 아래로만 import.
// 슬라이스마다 다른 요소라 같은 레이어의 다른 슬라이스 import 는 허용 규칙이 없어 막힌다.
const fsdElements = [
  { type: 'routes', pattern: 'app', partialMatch: false },
  { type: 'app', pattern: 'src/app', partialMatch: false },
  { type: 'pages', pattern: 'src/pages/*', partialMatch: false, capture: ['slice'] },
  { type: 'widgets', pattern: 'src/widgets/*', partialMatch: false, capture: ['slice'] },
  { type: 'features', pattern: 'src/features/*', partialMatch: false, capture: ['slice'] },
  { type: 'entities', pattern: 'src/entities/*', partialMatch: false, capture: ['slice'] },
  { type: 'shared', pattern: 'src/shared', partialMatch: false },
];

const allowed = (from, to) => ({
  from: { element: { type: from } },
  allow: { to: { element: { types: to } } },
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { alwaysTryTypes: true } },
      'boundaries/elements': fsdElements,
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            allowed('routes', ['app', 'pages', 'widgets', 'features', 'entities', 'shared']),
            allowed('app', ['pages', 'widgets', 'features', 'entities', 'shared']),
            allowed('pages', ['widgets', 'features', 'entities', 'shared']),
            allowed('widgets', ['features', 'entities', 'shared']),
            allowed('features', ['entities', 'shared']),
            allowed('entities', ['shared']),
          ],
        },
      ],
      // 슬라이스 밖에서는 index.ts(Public API)로만 import
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              // 서버 전용 조회는 슬라이스의 server.ts 로 가져온다 (클라이언트용 index.ts 와 분리)
              group: [
                '@/pages/*/*',
                '@/widgets/*/*',
                '@/features/*/*',
                '@/entities/*/*',
                '!@/entities/*/server',
              ],
              message: '슬라이스는 index.ts 로만 import 하세요 (CONVENTIONS 4장).',
            },
          ],
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'react/no-danger': 'error',
    },
  },
  prettier,
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'supabase/**']),
]);
