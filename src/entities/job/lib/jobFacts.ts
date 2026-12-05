export function formatDeadlineDate(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'Asia/Seoul' }).format(
    new Date(iso),
  );
}

export function formatLanguageAndCountry(
  languages: string[],
  countries: string[],
  locale: string,
  formatBoth: (language: string, country: string) => string,
) {
  const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
  const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
  const language = languages.map((code) => languageNames.of(code) ?? code).join(', ');
  const country = countries.map((code) => regionNames.of(code) ?? code).join(', ');
  return country ? formatBoth(language, country) : language;
}
