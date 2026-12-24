'use client';

import { useTranslation } from 'react-i18next';

import { switchLocalePath } from '@/shared/locale/locale-path';
import { useLocale } from '@/shared/locale/provider';

export default function LocaleToggle() {
  const { t } = useTranslation();
  const locale = useLocale();
  const target = locale === 'ko' ? 'ja' : 'ko';
  const label = target === 'ja' ? '日本語' : '한국어';

  async function changeLocale() {
    // 중복 쿼리 키와 해시를 그대로 두고 언어 세그먼트만 전환한다.
    const destination = switchLocalePath(window.location, locale, target);
    if (destination.startsWith(`/${target}/posts/`)) {
      // 실제 상세 라우트가 공개 여부를 판단한다. 일시적인 오류를 번역 누락으로 간주하지 않는다.
      const response = await fetch(destination, { method: 'HEAD' }).catch(() => null);
      if (response?.status === 404) {
        window.location.assign(`/${target}/posts`);
        return;
      }
    }
    window.location.assign(destination);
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
