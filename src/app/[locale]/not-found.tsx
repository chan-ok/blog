'use client';

import { ErrorPage } from '@/shared/components/error-page';
import { useLocale } from '@/shared/locale/provider';

export default function NotFoundPage() {
  const locale = useLocale();
  return <ErrorPage statusCode={404} onGoHome={() => window.location.assign(`/${locale}`)} />;
}
