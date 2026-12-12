'use client';

import { createContext, useContext, useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';

import { createLocaleInstance } from './config';
import type { LocaleType } from './types';

const LocaleContext = createContext<LocaleType>('ko');

export function useLocale() {
  return useContext(LocaleContext);
}

export function LocaleProvider({
  locale,
  children,
}: {
  locale: LocaleType;
  children: React.ReactNode;
}) {
  const i18next = useMemo(() => createLocaleInstance(locale), [locale]);

  return (
    <LocaleContext value={locale}>
      <I18nextProvider i18n={i18next}>{children}</I18nextProvider>
    </LocaleContext>
  );
}
