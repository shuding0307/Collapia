import type { Metadata } from 'next';

import { ForgotPasswordPage } from '@/pages/forgot-password';

interface Props {
  params: Promise<{ locale: string }>;
}

export const metadata: Metadata = { robots: { index: false } };

export default function Page({ params }: Props) {
  return <ForgotPasswordPage params={params} />;
}
