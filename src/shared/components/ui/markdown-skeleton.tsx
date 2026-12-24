'use client';

import { useLinkStatus } from 'next/link';
import { useTranslation } from 'react-i18next';

export default function MarkdownSkeleton({ kind = 'post' }: { kind?: 'post' | 'about' }) {
  const { t } = useTranslation();
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <span
      role="status"
      aria-label={t(kind === 'about' ? 'about.loading' : 'post.loading')}
      className="fixed top-3 right-3 z-50 text-ink3"
    >
      <span
        className="block h-5 w-5 animate-spin rounded-full border-2 border-rule border-t-accent"
        aria-hidden="true"
      />
    </span>
  );
}
