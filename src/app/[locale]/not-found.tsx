'use client';

import { useTranslation } from 'react-i18next';

import { ErrorPage } from '@/shared/components/error-page';
import { useLocale } from '@/shared/locale/provider';

export default function NotFoundPage() {
  const locale = useLocale();
  const { t } = useTranslation();
  return (
    <>
      <title>{`404 · ${t('error.notFound')} | chanho.kim`}</title>
      <ErrorPage statusCode={404} homeHref={`/${locale}`} />
    </>
  );
}
