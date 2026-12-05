import { NextIntlClientProvider } from 'next-intl';

interface Props {
  children: React.ReactNode;
}

export function AppProviders({ children }: Props) {
  return <NextIntlClientProvider>{children}</NextIntlClientProvider>;
}
