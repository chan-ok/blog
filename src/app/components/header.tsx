'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import MarkdownSkeleton from '@/shared/components/ui/markdown-skeleton';
import { useLocale } from '@/shared/locale/provider';

import LocaleToggle from './locale-toggle';

const NAV_ITEMS = [{ key: 'posts' }, { key: 'about' }] as const;

export default function Header() {
  const { t } = useTranslation();
  const locale = useLocale();
  const segment = usePathname().split('/')[2];

  return (
    <header className="sticky top-0 z-50 bg-bg">
      <nav
        className="app-shell flex flex-wrap items-center justify-between gap-1 border-b border-rule pt-3.5 pb-2.5 min-[521px]:pt-7 min-[521px]:pb-4.5"
        aria-label={t('nav.primaryLabel')}
      >
        <Link
          href={`/${locale}`}
          prefetch={false}
          aria-current={segment ? undefined : 'page'}
          className="focus-ring inline-flex min-h-11 items-center text-lg font-semibold tracking-[-0.035em] text-ink min-[521px]:text-[21px]"
          aria-label={`chanho.kim - ${t('nav.home')}`}
        >
          chanho.kim
        </Link>
        <div className="flex items-center gap-1 text-[13px] text-ink2 min-[521px]:gap-5 min-[521px]:text-sm">
          {NAV_ITEMS.map(({ key }) => (
            <Link
              key={key}
              href={`/${locale}/${key}`}
              prefetch={false}
              className="focus-ring inline-flex min-h-11 min-w-11 items-center justify-center underline-offset-4 hover:underline aria-[current=page]:text-ink aria-[current=page]:underline"
              aria-current={key === segment ? 'page' : undefined}
            >
              {t(`nav.${key}`)}
              {key === 'about' && <MarkdownSkeleton kind="about" />}
            </Link>
          ))}
          <LocaleToggle />
        </div>
      </nav>
    </header>
  );
}
