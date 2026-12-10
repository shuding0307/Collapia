import { createTranslator } from 'next-intl';

import en from '../../../../messages/en.json';
import ko from '../../../../messages/ko.json';

export type EmailLocale = 'ko' | 'en';

export type EmailKind =
  | { kind: 'chatRequest'; brand: string }
  | { kind: 'feedback'; brand: string; job: string }
  | { kind: 'passwordChanged' };

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

interface RenderInput {
  locale: EmailLocale;
  /** 사이트 주소 (끝에 / 없이) */
  origin: string;
  /** 사이트 안 경로 (언어 접두사 없이). 버튼이 가는 곳 */
  link: string;
  email: EmailKind;
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// 한국어는 접두사 없이, 영어는 /en 을 붙인다 (next-intl 라우팅과 같다)
export function localizedUrl(origin: string, locale: EmailLocale, path: string) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${origin}${locale === 'en' ? '/en' : ''}${normalized === '/' ? '' : normalized}`;
}

// 메일 한 통을 만든다: 제목 · HTML · 일반 글. 받는 사람의 언어(ko · en)로 쓰고, 하단에 알림 설정 링크를 넣는다.
// 외부 서비스·이미지 없이 인라인 스타일만 쓴다 (메일 앱 호환). 색은 DESIGN.md 의 흑백을 따른다.
export function renderEmail({ locale, origin, link, email }: RenderInput): RenderedEmail {
  const t = createTranslator({ locale, messages: locale === 'en' ? en : ko, namespace: 'email' });
  const values =
    email.kind === 'chatRequest'
      ? { brand: email.brand }
      : email.kind === 'feedback'
        ? { brand: email.brand, job: email.job }
        : {};
  const subject = t(`${email.kind}.subject` as 'chatRequest.subject', values as { brand: string });
  const title = t(`${email.kind}.title` as 'chatRequest.title');
  const body = t(`${email.kind}.body` as 'chatRequest.body', values as { brand: string });
  const button = t(`${email.kind}.button` as 'chatRequest.button');
  const url = localizedUrl(origin, locale, link);
  const settingsUrl = localizedUrl(origin, locale, '/me/settings/notifications');
  const isSecurity = email.kind === 'passwordChanged';
  const hint = isSecurity ? t('footer.ignore') : t('footer.settingsHint');

  const html = `<!doctype html>
<html lang="${locale}">
<body style="margin:0;padding:24px 12px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Malgun Gothic',Arial,sans-serif;color:#171717;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e5e5e5;border-radius:8px;">
<tr><td style="padding:28px 28px 8px;font-size:13px;font-weight:600;letter-spacing:0.02em;">COLLAPIA</td></tr>
<tr><td style="padding:8px 28px 0;font-size:20px;font-weight:600;line-height:1.4;">${escapeHtml(title)}</td></tr>
<tr><td style="padding:12px 28px 0;font-size:15px;line-height:1.7;color:#404040;">${escapeHtml(body)}</td></tr>
<tr><td style="padding:24px 28px 8px;"><a href="${escapeHtml(url)}" style="display:inline-block;background:#171717;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:12px 20px;border-radius:6px;">${escapeHtml(button)}</a></td></tr>
<tr><td style="padding:24px 28px 28px;font-size:12px;line-height:1.6;color:#737373;border-top:1px solid #e5e5e5;">
${escapeHtml(t('footer.sentBy'))}<br>${escapeHtml(hint)}${isSecurity ? '' : ` <a href="${escapeHtml(settingsUrl)}" style="color:#171717;">${escapeHtml(t('footer.settings'))}</a>`}
</td></tr>
</table>
</td></tr></table>
</body>
</html>`;

  const text = [
    title,
    '',
    body,
    '',
    `${button}: ${url}`,
    '',
    '—',
    t('footer.sentBy'),
    hint,
    ...(isSecurity ? [] : [`${t('footer.settings')}: ${settingsUrl}`]),
  ].join('\n');

  return { subject, html, text };
}
