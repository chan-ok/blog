'use client';

import { ErrorPage } from '@/shared/components/error-page';
import { useLocale } from '@/shared/locale/provider';

export default function ErrorBoundary() {
  const locale = useLocale();
  return (
    <ErrorPage
      statusCode={500}
      onRetry={() => window.location.reload()}
      onGoHome={() => window.location.assign(`/${locale}`)}
    />
  );
}
