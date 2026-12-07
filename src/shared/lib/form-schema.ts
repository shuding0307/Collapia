import { z } from 'zod';

// 폼 검증에 같이 쓰는 zod 조각. 오류 message 에는 문구 대신 코드('required' …)를 넣고, 화면에서 메시지 파일로 바꾼다.

/** 이메일: 앞뒤 공백을 지우고 소문자로 맞춘 뒤 형식을 본다 */
export const normalizedEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'required')
  .pipe(z.email('invalidEmail').max(254, 'tooLong'));

/** 웹사이트 주소: 비어 있으면 null, https:// 가 없으면 붙인다. 점이 있는 도메인만 받는다 */
export function websiteUrlSchema(maxLength: number) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (!value) return null;
      const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
      if (withScheme.length > maxLength) {
        ctx.addIssue({ code: 'custom', message: 'tooLong' });
        return z.NEVER;
      }
      if (!URL.canParse(withScheme) || !new URL(withScheme).hostname.includes('.')) {
        ctx.addIssue({ code: 'custom', message: 'invalidUrl' });
        return z.NEVER;
      }
      return withScheme;
    });
}

/** 스키마 오류 message 로 쓰는 코드. 이 밖의 message 는 'invalid' 로 본다 */
export const FORM_ISSUE_CODES = [
  'required',
  'invalid',
  'invalidEmail',
  'invalidUrl',
  'tooLong',
  'consentRequired',
] as const;
export type FormIssueCode = (typeof FORM_ISSUE_CODES)[number];

function isFormIssueCode(value: string): value is FormIssueCode {
  return (FORM_ISSUE_CODES as readonly string[]).includes(value);
}

/** 검증 실패를 { 필드: 오류 코드 } 로 바꾼다. 필드마다 첫 오류만 */
export function toIssueCodes(error: z.ZodError): Record<string, FormIssueCode> {
  const codes: Record<string, FormIssueCode> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form');
    codes[field] ??= isFormIssueCode(issue.message) ? issue.message : 'invalid';
  }
  return codes;
}
