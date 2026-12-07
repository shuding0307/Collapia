import type { LanguageLabel } from '@/shared/i18n';

export function formatDeadlineDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Seoul' }).format(
    new Date(iso),
  );
}

export function formatLanguageAndCountry(
  languages: string[],
  countries: string[],
  locale: string,
  languageLabel: LanguageLabel,
  formatBoth: (language: string, country: string) => string,
) {
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const language = languages.map(languageLabel).join(', ');
  const country = countries.map((code) => regionNames.of(code) ?? code).join(', ');
  return country ? formatBoth(language, country) : language;
}
