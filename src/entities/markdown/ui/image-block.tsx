'use client';

import { ImageOff } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { resolveContentUrl } from '@/shared/util/content-url';

interface ImageBlockProps {
  src: string;
  alt?: string;
  baseUrl?: string;
  inline?: boolean;
}

/**
 * Markdown 콘텐츠용 이미지 블록 컴포넌트
 * - 레이지 로딩 지원
 * - 이미지 로드 실패 시 placeholder 표시
 * - alt 텍스트 제공 시 figcaption 렌더링
 * - 다크모드 및 접근성 지원
 * - 상대 경로 이미지를 baseUrl 기준으로 절대 경로로 변환
 */
export default function ImageBlock({ src, alt, baseUrl, inline = false }: ImageBlockProps) {
  const { t } = useTranslation();
  const [hasError, setHasError] = useState(false);
  const unavailable = t('markdown.imageUnavailable');

  const resolvedSrc = useMemo(() => resolveContentUrl(src, baseUrl), [src, baseUrl]);

  const handleError = () => {
    setHasError(true);
  };

  if (inline) {
    return !resolvedSrc || hasError ? (
      <span role="img" aria-label={alt || unavailable}>
        {alt || unavailable}
      </span>
    ) : (
      <img
        src={resolvedSrc}
        alt={alt || ''}
        loading="lazy"
        onError={handleError}
        className="inline max-w-full h-auto rounded-md border border-rule"
      />
    );
  }

  if (!resolvedSrc || hasError) {
    return (
      <figure
        role="img"
        aria-label={alt || unavailable}
        className="my-6 flex flex-col items-center justify-center rounded-md border border-rule bg-bg2 p-8"
      >
        <ImageOff className="h-12 w-12 text-ink3" aria-hidden="true" />
        <p className="mt-2 text-sm text-ink3">{unavailable}</p>
        {alt && <figcaption className="mt-2 text-xs text-ink3">{alt}</figcaption>}
      </figure>
    );
  }

  return (
    <figure role="img" aria-label={alt} className="my-6">
      <img
        src={resolvedSrc}
        alt={alt || ''}
        loading="lazy"
        onError={handleError}
        className="max-w-full h-auto rounded-md border border-rule"
      />
      {alt && <figcaption className="mt-2 text-center text-sm text-ink3">{alt}</figcaption>}
    </figure>
  );
}
