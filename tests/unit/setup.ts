import { vi } from 'vitest';
// 단위 테스트에는 Next 요청 캐시가 없다. 실제 캐시 동작은 프로덕션 서버에서 별도로 검증한다.
vi.mock('next/cache', () => ({ unstable_cache: (read: unknown) => read }));
