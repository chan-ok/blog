'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useLocale } from '@/shared/locale/provider';

export default function AboutBlock() {
  const { t } = useTranslation();
  const locale = useLocale();
  const [isProfileImageLoading, setIsProfileImageLoading] = useState(true);

  return (
    <section className="flex items-start gap-4 pt-3 pb-11 min-[521px]:items-center min-[521px]:gap-7 min-[521px]:pb-14 md:pt-2">
      <Link
        href={`/${locale}/about`}
        prefetch={false}
        aria-label={t('nav.about')}
        className="focus-ring relative aspect-square w-[clamp(62px,19vw,88px)] shrink-0 overflow-hidden rounded-full bg-bg2 min-[521px]:w-27"
      >
        {isProfileImageLoading ? (
          <div className="absolute inset-0 bg-bg2 animate-pulse" aria-hidden="true" />
        ) : null}
        <Image
          src="/image/git-profile.png"
          alt={t('about.profileAlt')}
          width={591}
          height={591}
          className="relative h-full w-full object-cover"
          onLoad={() => setIsProfileImageLoading(false)}
          onError={() => setIsProfileImageLoading(false)}
          sizes="(max-width: 520px) 88px, 108px"
          preload
        />
      </Link>
      <div className="min-w-0 space-y-1.5 wrap-anywhere [html:lang(ko)_&]:break-keep">
        <h1 className="text-xl font-semibold leading-normal tracking-[-0.035em] text-ink whitespace-pre-line min-[521px]:text-2xl sm:whitespace-normal">
          {t('about.greeting')}
        </h1>
        <p className="max-w-[435px] text-[15px] leading-[1.75] text-ink2 whitespace-pre-line min-[521px]:text-base min-[521px]:leading-[1.85]">
          {t('about.introduction')}
        </p>
      </div>
    </section>
  );
}
