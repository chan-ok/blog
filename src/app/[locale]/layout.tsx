import { connection } from 'next/server';
import type { ReactNode } from 'react';

import LocaleDocument from '../components/locale-document';
import { requireLocale, type LocalePage } from './locale';

export const metadata = { icons: { icon: '/image/git-profile.png' } };

export default async function LocaleLayout({
  children,
  params,
}: LocalePage & { children: ReactNode }) {
  // CSP nonce는 매 요청마다 새로 생성한다. HTML은 캐시하지 않는다.
  await connection();
  const locale = requireLocale((await params).locale);
  return <LocaleDocument locale={locale}>{children}</LocaleDocument>;
}
