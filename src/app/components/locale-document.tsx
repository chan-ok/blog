import type { ReactNode } from 'react';

import Header from '@/app/components/header';
import Footer from '@/shared/components/layout/footer';
import { LocaleProvider } from '@/shared/locale/provider';
import type { LocaleType } from '@/shared/locale/types';

// oxlint-disable-next-line import/no-unassigned-import -- 일반 페이지와 전역 404에서 같은 스타일을 사용한다.
import '../globals.css';

export default function LocaleDocument({
  locale,
  children,
}: {
  locale: LocaleType;
  children: ReactNode;
}) {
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
