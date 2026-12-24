# 개발 가이드

## 준비

지원 환경은 Node.js 24 LTS와 pnpm 11.18.0입니다. `.nvmrc`, `engines`, `packageManager`가 로컬과 배포 환경의 도구 버전을 고정합니다.

```bash
git clone https://github.com/chan-ok/blog.git
cd blog
pnpm install
```

`pnpm install`은 `prepare` script를 통해 프로젝트의 Husky 훅도 설정합니다. CI에서는 lockfile 변경을 막기 위해 `pnpm install --frozen-lockfile`을 사용하세요.

## 환경 변수

콘텐츠 원본은 `src/shared/util/content-source.ts`에 고정했습니다. 별도의 환경 변수나 인증 키는 필요하지 않습니다.

## 실행

```bash
pnpm dev
```

기본 주소는 `http://localhost:3000`입니다.

```bash
pnpm build
pnpm preview
```

`preview`와 `start`는 먼저 빌드한 `.next`로 운영 서버를 실행합니다.

## 개발 흐름

1. 실제 소스와 기존 테스트를 먼저 확인합니다.
2. 동작 변경은 실패하는 Vitest 또는 Playwright 테스트로 요구사항을 고정합니다.
3. 최소 구현 후 관련 테스트를 통과시킵니다.
4. `typecheck`, `lint:error`, `format:check`, `test:once`, `build`를 실행합니다.
5. `git diff`와 문서·설정 변경을 검토합니다.

테스트 파일은 프로젝트 안에 둡니다.

- 단위·통합 테스트: 대상 소스 옆 `src/**/*.test.ts(x)`
- 브라우저 테스트: `tests/browser/**/*.test.ts`

테스트 assertion은 Vitest의 `expect`를 사용합니다. 브라우저 상호작용과 viewport 검증은 Playwright의 `test`, `expect`로 작성합니다.

## 테스트

### Vitest

```bash
pnpm test
pnpm test:once
pnpm test:once src/features/post/util/post-visibility.test.ts
pnpm test:once -t "production"
```

현재 Vitest 프로젝트는 `src/**/*.{test,spec}.*`를 Node 환경에서 실행합니다.

### Playwright

최초 실행 환경에 Chromium이 없다면 한 번 설치합니다.

```bash
pnpm exec playwright install chromium
```

```bash
pnpm build
pnpm test:browser
```

각 테스트는 독립된 `.next` 복사본과 임시 루프백 포트에서 동작합니다. 테스트용 Node 프로세스 안에서만 원본 응답을 대체하며 운영 앱에는 테스트 제어용 환경 변수나 엔드포인트가 없습니다. 실데이터는 `pnpm start`에서 별도로 확인하세요.

## 코드 품질

```bash
pnpm typecheck
pnpm lint
pnpm lint:error
pnpm lint:fix
pnpm fmt
pnpm format:check
```

- `typecheck`: `next typegen && tsc --noEmit`으로 앱·설정·테스트 타입을 함께 검사합니다.
- `lint`: `src`, `tests`, 루트 `*.config.ts`와 `*.config.mjs` 검사
- `lint:error`: error만 출력하며 pre-push에서 사용
- `lint:fix`: 가능한 lint 문제 자동 수정
- `fmt`: lint와 같은 범위를 oxfmt로 수정하며 import 그룹·경로를 정렬
- `format:check`: 같은 범위의 포맷을 읽기 전용으로 검사

명령어 전체 목록은 [commands.md](./commands.md)를 참고하세요.

## Git 훅

현재 훅은 다음 작업만 수행합니다.

### pre-commit

1. `lint-staged`: staged JS·TS 파일에 oxfmt와 oxlint fix
2. `git diff --cached --check`: 공백 오류 검사

### pre-push

1. `pnpm typecheck`
2. `pnpm lint:error`
3. `pnpm format:check`
4. `pnpm test:once`
5. `pnpm audit --audit-level=low`
6. `pnpm build`

pre-commit에는 비밀정보 스캐너가 없습니다. 커밋 전 `.env*`, 토큰, 개인 정보를 직접 확인해야 합니다.

## 배포

Netlify는 `pnpm build`와 `.next`를 사용하고, `netlify.toml`에 `@netlify/plugin-nextjs`(Next.js 어댑터)를 명시합니다. 어댑터가 서버 렌더링 함수, `src/proxy.ts`용 Edge Function, 데이터 캐시(Netlify Blobs)를 만들므로 SPA 리다이렉트나 정적 내보내기를 설정하지 마세요. 사이트 UI의 빌드 설정(Base directory, Publish directory, Runtime)이 `netlify.toml`과 충돌하지 않는지 확인하고, 배포 로그에서 `Using Next.js Runtime`과 `___netlify-server-handler` 생성을 확인하세요.

## 문제 해결

- 포스트가 비어 있으면 원격 `index.json`과 공개 정책, 최근 5분의 서버 캐시를 확인합니다.
- 목록이 오류 화면이면 `index.json`의 JSON 형식과 스키마, 각 `path`가 상세 경로 한도(로케일과 `.mdx`를 포함해 전체 512자·20단계, 세그먼트 160자, `%XX` 형태 문자열 금지)를 넘지 않는지 확인합니다. 검증에 실패한 응답은 캐시하지 않으므로 원격을 고친 뒤 다시 요청하면 됩니다.
- 브라우저 테스트가 실행되지 않으면 `pnpm exec playwright install chromium` 후 다시 시도합니다.
- 의존성 상태가 의심되면 먼저 `pnpm install --frozen-lockfile`로 lockfile과 설치 결과를 맞춥니다.
- 다른 프로세스가 개발 포트를 사용 중이면 해당 프로세스를 확인하거나 Next.js의 `--port` 옵션으로 다른 포트를 지정합니다.

## 관련 문서

- [아키텍처](./architecture.md)
- [보안](./security.md)
- [코드 스타일](./code-style.md)
- [Git 흐름](./git-flow.md)
