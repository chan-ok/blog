import { createInstance } from 'i18next';

import { RESOURCES } from './resources';
import type { LocaleType } from './types';

// 서버 렌더링 중 다른 요청이 같은 인스턴스의 언어를 바꾸지 않도록 격리한다.
export function createLocaleInstance(locale: LocaleType) {
  const instance = createInstance();
  void instance.init({
    resources: { [locale]: { translation: RESOURCES[locale] } },
    lng: locale,
    fallbackLng: false,
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
