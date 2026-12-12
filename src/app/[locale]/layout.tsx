import { connection } from 'next/server';
import type { ReactNode } from 'react';

import Header from '@/app/components/header';
import Footer from '@/shared/components/layout/footer';
import { LocaleProvider } from '@/shared/locale/provider';

import { requireLocale, type LocalePage } from './locale';

// oxlint-disable-next-line import/no-unassigned-import -- Next 루트 레이아웃에서만 전역 스타일을 적용한다.
import '../globals.css';

export const metadata = { icons: { icon: '/image/git-profile.png' } };

export default async function LocaleLayout({
  children,
  params,
}: LocalePage & { children: ReactNode }) {
  // CSP nonce는 매 요청마다 새로 생성한다. HTML은 캐시하지 않는다.
  await connection();
  const locale = requireLocale((await params).locale);
  return (
    <html lang={locale} data-scroll-behavior="smooth">
      <body className="relative isolate antialiased">
        <LocaleProvider locale={locale}>
          <div className="flex flex-col min-h-screen bg-bg text-ink transition-colors duration-200">
            <a href="#content-start" className="skip-link">
              {locale === 'ko' ? '페이지 본문으로 이동' : '本文へ移動'}
            </a>
            <Header />
            <main id="content-start" className="flex-1 pt-6 md:pt-10">
              <div className="app-shell">{children}</div>
            </main>
            <Footer />
          </div>
        </LocaleProvider>
      </body>
    </html>
  );
}
