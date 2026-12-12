import ja from './locales/ja.json';
import ko from './locales/ko.json';
import type { LocaleType, TranslationResourceFromSchema } from './types';

// 번역은 빌드 때 타입과 schema.test로 검사한다. 브라우저에서는 Zod JIT를 실행하지 않는다.
export const RESOURCES = { ko, ja } satisfies Record<LocaleType, TranslationResourceFromSchema>;
