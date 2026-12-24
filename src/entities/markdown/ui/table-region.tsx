'use client';

import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

// 서버에서 렌더링한 표를 현재 언어의 접근성 레이블이 붙은 스크롤 영역으로 감싼다.
export default function TableRegion({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div
      role="region"
      aria-label={t('markdown.tableRegion')}
      tabIndex={0}
      className="my-6 overflow-x-auto rounded-md border border-rule bg-bg"
    >
      {children}
    </div>
  );
}
