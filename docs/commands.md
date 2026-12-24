# 명령어 레퍼런스

현재 개발과 검증에 사용하는 명령을 정리합니다.

## 개발과 빌드

```bash
pnpm dev          # Next 개발 서버
pnpm build        # 프로덕션 빌드
pnpm preview      # .next 프로덕션 서버 (pnpm start와 동일)
```

## 타입·린트·포맷

```bash
pnpm typecheck    # next typegen && tsc --noEmit
pnpm lint         # oxlint src tests *.config.ts *.config.mjs
pnpm lint:error   # oxlint --quiet src tests *.config.ts *.config.mjs
pnpm lint:fix     # oxlint --fix src tests *.config.ts *.config.mjs
pnpm fmt          # oxfmt src tests *.config.ts *.config.mjs
pnpm format:check # oxfmt --check src tests *.config.ts *.config.mjs
```

`fmt`와 `lint:fix`는 파일을 수정할 수 있습니다. `format:check`는 같은 범위를 읽기 전용으로 검사합니다. 타입검사는 `verbatimModuleSyntax`로 타입 전용 import를 확인하고, formatter는 builtin·external·internal·relative·style·unknown 그룹 정렬과 side-effect 순서 보존을 적용합니다.

## Vitest

```bash
pnpm test
pnpm test:once
pnpm test:once src/entities/markdown/util/get-markdown.test.ts
pnpm test:once -t "production"
```

`test`는 watch 모드, `test:once`는 1회 실행입니다. 현재 Vitest 설정는 `src` 아래의 `*.test.*`, `*.spec.*`를 Node 환경에서 찾습니다.

커버리지 provider는 현재 설치되어 있지 않습니다. 필요할 때 `@vitest/coverage-v8` 또는 `@vitest/coverage-istanbul`을 명시적으로 추가한 뒤 별도 스크립트를 구성합니다.

## Playwright

브라우저 binary가 없는 환경에서는 먼저 설치합니다.

```bash
pnpm exec playwright install chromium
```

프로젝트 내 반응형·라우트 UI·Mermaid 브라우저 테스트 실행:

```bash
pnpm build
pnpm test:browser
```

`tests/browser`의 앱 테스트에서는 빌드를 격리 복사한 뒤 임시 포트로 서버를 시작합니다. Workers용 앱 빌드와 Mermaid 브라우저 fixture 번들에는 Vite를 사용합니다.

## Cloudflare Workers

```bash
pnpm dev:vinext                              # 미리보기용 개발 서버
pnpm build:vinext                            # 미리보기 빌드
pnpm start:vinext                            # 마지막 빌드를 로컬에서 실행
WORKER_TARGET=production pnpm build:vinext   # 운영 설정으로 빌드
pnpm exec cf workers versions create --prebuilt --dry-run
node tests/workers-smoke.mjs --local          # .dev.vars의 테스트 주소를 사용해 빌드 검사
pnpm test:workers                            # 공개 미리보기 확인
WORKER_URL=https://chanho.dev pnpm test:workers
```

로컬에서 이메일 표시를 확인하려면 Git에서 제외한 `.dev.vars`에 `CONTACT_EMAIL=demo@example.org`를 설정합니다. 실환경 검증에는 Chromium과 공개 한국어 글 한 편 이상이 필요합니다. `WORKER_TAG`를 지정하면 각 페이지가 해당 버전을 반환하는지 확인하며 첫 요청부터 최대 90초 동안 이전 버전 응답을 재시도합니다.

운영 변경은 `main`의 GitHub Actions에서 배포합니다. 기본 설정의 `pnpm deploy:vinext`는 Cloudflare 로그인 후 미리보기 Worker를 수동 갱신하는 용도입니다. 운영 도메인과 복구 방법은 [운영 도메인과 롤백](../README.md#운영-도메인과-롤백)을 참고하세요.

## 설치와 감사

```bash
pnpm install
pnpm install --frozen-lockfile
pnpm audit --audit-level=low
```

## Git 훅이 실행하는 명령

- pre-commit: `pnpm exec lint-staged`, `git diff --cached --check`
- pre-push: `typecheck`, `lint:error`, `format:check`, `test:once`, 전체 의존성 low 이상 audit, `build`

설정과 사용 맥락은 [development.md](./development.md)를 참고하세요.
