# Chanho's Dev Blog

[![Netlify Status](https://api.netlify.com/api/v1/badges/d52613d2-028c-4166-bd14-b7784176e05e/deploy-status)](https://app.netlify.com/projects/chanho-dev-blog/deploys)

Next.js 16 App Router와 React 19로 만든 한국어·일본어 개인 블로그입니다. 애플리케이션 코드는 이 리포지터리에서, 포스트는 별도 [`blog-content`](https://github.com/chan-ok/blog-content) 리포지터리에서 관리합니다.

## 주요 기능

- `/ko`, `/ja` 로케일 라우팅과 언어 전환
- 소개와 최근 포스트를 함께 보여 주는 홈
- 원격 Markdown 포스트 목록·상세 페이지
- GFM, 코드 하이라이팅, Mermaid, Obsidian 이미지, 목차 렌더링
- 프로덕션 포스트 공개 정책과 상세 URL 차단
- 반응형 레이아웃과 시스템 다크 모드

## 기술 스택

| 영역        | 기술                                     |
| ----------- | ---------------------------------------- |
| UI·라우팅   | Next.js App Router, React 19                |
| 빌드·타입   | Turbopack, TypeScript       |
| 스타일      | Tailwind CSS 4                           |
| 콘텐츠      | react-markdown, remark/rehype, YAML, Zod |
| 데이터·상태 | Fetch API, React Context, i18next        |
| 테스트      | Vitest, Playwright                       |
| 품질        | oxlint, oxfmt, Husky, lint-staged        |
| 배포        | Netlify                                  |

## 빠른 시작

지원 개발 환경은 Node.js 24 LTS와 pnpm 11.18.0입니다. `.nvmrc`, `engines`, `packageManager`가 로컬과 배포 환경의 도구 버전을 고정합니다.

```bash
git clone https://github.com/chan-ok/blog.git
cd blog
pnpm install
```

콘텐츠 경로는 `src/shared/util/content-source.ts`에 고정되어 있습니다. 공개 GitHub 저장소를 읽으므로 `.env.local`이나 별도 인증 정보가 필요하지 않습니다.

```bash
pnpm dev
```

기본 개발 주소는 `http://localhost:3000`입니다. 자세한 절차는 [개발 가이드](./docs/development.md)를 참고하세요.

### 하단 이메일 연락처

로컬에서는 `.env.local`에 `CONTACT_EMAIL=hello@example.org`처럼 수신 주소를 설정하고 서버를 재시작합니다. Netlify에서는 운영 배포의 Functions에서 읽을 수 있도록 설정하고 다시 배포합니다. `NEXT_PUBLIC_` 접두사는 사용하지 않습니다. 주소가 없거나 유효하지 않으면 버튼을 숨깁니다.

## 명령어

```bash
pnpm dev          # 개발 서버
pnpm build        # 프로덕션 빌드
pnpm start        # 프로덕션 서버 (pnpm preview도 동일)
pnpm typecheck    # 타입 검사
pnpm lint         # 린트
pnpm fmt          # src·테스트·루트 설정 포맷팅
pnpm format:check # 같은 범위의 읽기 전용 포맷 검사
pnpm test         # Vitest watch
pnpm test:once    # Vitest 1회 실행
```

브라우저 테스트는 빌드 후 `pnpm test:browser`로 실행합니다. 최초 한 번 `pnpm exec playwright install chromium`이 필요할 수 있습니다. 전체 명령은 [명령어 레퍼런스](./docs/commands.md)를 참고하세요.

## 구조

```text
src/
├── app/                 # 진입점, 전역 스타일, 라우트, URL 기반 Header·언어 전환
├── entities/            # Markdown 모델·파서·렌더러
├── features/            # 포스트 목록·상세 기능
└── shared/              # 범용 Footer·UI, 로케일 제공, 공통 유틸
tests/
└── browser/             # Playwright 브라우저 테스트
docs/                    # 현재 가이드와 과거 설계 기록
```

레이어 의존성은 `app → features → entities → shared` 방향을 따릅니다. 자세한 내용은 [아키텍처 가이드](./docs/architecture.md)와 [아키텍처 규칙](./docs/architecture-rules.md)을 참고하세요.

## 콘텐츠 흐름

1. 홈과 목록은 서버에서 `blog-content/main/<locale>/index.json`을 읽습니다. About은 `chan-ok/main/README.<locale>.md`를 읽습니다.
2. 상세 페이지는 정규화한 경로의 `.mdx`를 요청하고 필요하면 `.md`로 다시 시도합니다.
3. YAML frontmatter를 파싱·검증하고 본문은 실행하지 않는 Markdown으로 렌더링합니다.
4. 프로덕션에서는 `published: true`이며 `test`, `draft` 태그가 없는 포스트만 노출합니다.

HTML은 요청마다 렌더링합니다. 원문은 300초 후 첫 요청부터 백그라운드에서 재검증하므로 그 요청에는 이전 내용이 보일 수 있습니다. GitHub의 자체 캐시 시간도 별도입니다.

콘텐츠를 추가하거나 수정하려면 [`blog-content`](https://github.com/chan-ok/blog-content)에서 작업하세요.

## 문서

| 문서                                                          | 설명                                 |
| ------------------------------------------------------------- | ------------------------------------ |
| [architecture.md](./docs/architecture.md)                     | 현재 구조와 콘텐츠 흐름              |
| [development.md](./docs/development.md)                       | 설치, 개발, 테스트, Git 훅           |
| [commands.md](./docs/commands.md)                             | 실제 package script와 직접 실행 명령 |
| [security.md](./docs/security.md)                             | 환경 변수와 원격 Markdown 보안 경계  |
| [agents.md](./docs/agents.md)                                 | AI 에이전트 작업 기준                |
| [architecture-rules.md](./docs/architecture-rules.md)         | 레이어 의존성 규칙                   |
| [code-style.md](./docs/code-style.md)                         | TypeScript·React 코드 스타일         |
| [anti-patterns.md](./docs/anti-patterns.md)                   | 피해야 할 구현 방식                  |
| [git-flow.md](./docs/git-flow.md)                             | Git 작업 방식                        |
| [language-rules.md](./docs/language-rules.md)                 | 문서·코드·커밋 언어 규칙             |
| [retrospective/overview.md](./docs/retrospective/overview.md) | 과거 의사결정과 회고                 |

## 참고 자료

- [React](https://react.dev/)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Netlify Next.js 어댑터](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [react-markdown](https://github.com/remarkjs/react-markdown)
- [Vitest](https://vitest.dev/)
- [Playwright](https://playwright.dev/)

## Cloudflare Workers 미리보기

[Workers 미리보기](https://chanho-blog-preview.kiss-yagni-dry.workers.dev/ko)는 같은 App Router 코드를 vinext와 Vite로 빌드합니다. 운영 도메인과 canonical URL은 `chanho.dev`를 유지합니다. 미리보기 응답은 `X-Robots-Tag: noindex`를 사용합니다.

- `pnpm dev:vinext`로 개발 서버를 시작합니다. 로컬에서 이메일 표시까지 확인하려면 Git에서 제외한 `.dev.vars`에 `CONTACT_EMAIL=demo@example.org`를 설정합니다.
- `pnpm build:vinext` 후 `pnpm start:vinext`로 Workers 런타임에서 빌드 결과를 확인합니다.
- `pnpm exec cf auth login`으로 로그인한 뒤 `pnpm deploy:vinext`로 기존 `chanho-blog-preview`를 갱신합니다. 새 Worker에 처음 배포할 때는 `pnpm build:vinext` 후 `pnpm exec cf deploy --prebuilt --secrets-file .dev.vars`를 실행합니다. 이때 파일에는 배포할 `CONTACT_EMAIL` 하나만 넣습니다.
- `pnpm exec playwright install chromium` 후 `pnpm test:workers`를 실행하면 공개 미리보기에서 한·일 페이지, 글 상세와 언어 전환, 404, CSP, 이메일 표시를 검사합니다. 공개 한국어 글이 한 편 이상 필요합니다.

Worker는 원격 콘텐츠 캐시에 KV를 사용합니다. 이메일 조회는 IP별 60초당 5회로 제한합니다. 이 제한은 자동 수집을 완전히 차단하지 않습니다. 운영 Netlify 빌드와 메일 수신 설정은 별도로 유지합니다.

### GitHub Actions 자동 배포

[Workers 워크플로](./.github/workflows/cloudflare-workers.yml)는 `main`, `develop`, `feature/cloudflare-workers` 대상 PR에서 린트, 포맷, 타입 검사, 단위 테스트, 의존성 보안 감사, Next.js 빌드와 브라우저 테스트, Workers 빌드와 배포 사전 검사를 실행합니다. PR에서는 배포하지 않습니다.

`chan-ok/blog`의 `feature/cloudflare-workers`에 푸시하면 같은 검사를 통과한 빌드 결과를 `chanho-blog-preview`에 배포합니다. 배포 직전에 브랜치의 최신 커밋과 대상 Worker를 확인합니다. 배포 후 `pnpm test:workers`가 각 페이지의 `X-Worker-Tag`를 확인합니다. 이전 버전이 응답하면 검사를 시작한 시점부터 최대 90초 동안 재시도합니다.

GitHub의 `cloudflare-preview` 환경에는 배포 브랜치로 `feature/cloudflare-workers`만 허용합니다. 환경 비밀값 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`은 배포 명령에만 전달합니다. 토큰을 교체할 때는 `chanho-blog-preview`에만 Workers Editor 권한을 부여합니다. 기존 `CONTACT_EMAIL`은 Cloudflare에 보관합니다.

[Actions 실행 기록](https://github.com/chan-ok/blog/actions/workflows/cloudflare-workers.yml)에서 실패한 단계를 확인할 수 있습니다. 배포 후 검사 실패 시 자동 롤백은 수행하지 않습니다. 수정 후 전용 브랜치에 푸시하거나 최신 커밋의 전체 작업을 다시 실행하세요.
