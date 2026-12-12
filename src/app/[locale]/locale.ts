import { notFound } from 'next/navigation';

import { LocaleSchema } from '@/shared/locale/schema';

export type LocalePage = { params: Promise<{ locale: string }> };
export function requireLocale(input: string) {
  const result = LocaleSchema.safeParse(input);
  if (!result.success) notFound();
  return result.data;
}
