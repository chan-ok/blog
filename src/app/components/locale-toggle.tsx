'use client';

import { useTranslation } from 'react-i18next';

import { useLocale } from '@/shared/locale/provider';

export default function LocaleToggle() {
  const { t } = useTranslation();
  const locale = useLocale();
  const target = locale === 'ko' ? 'ja' : 'ko';
  const label = target === 'ja' ? '日本語' : '한국어';

  function changeLocale() {
    // 중복 쿼리 키와 해시를 그대로 두고 언어 경로만 전환한다.
    const { pathname, search, hash } = window.location;
    const path = pathname.replace(/^\/(ko|ja)(?=\/|$)/, `/${target}`);
    window.location.assign(`${path}${search}${hash}`);
  }

  return (
    <button
      type="button"
      className="focus-ring min-h-11 min-w-11 cursor-pointer font-mono text-xs text-ink3 underline underline-offset-4 hover:text-ink"
      aria-label={`${target.toUpperCase()} · ${t('nav.changeLanguage')}: ${label}`}
      title={label}
      onClick={changeLocale}
    >
      {target.toUpperCase()}
    </button>
  );
}
