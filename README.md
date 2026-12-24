# Chanho's Dev Blog

[![Cloudflare Workers](https://github.com/chan-ok/blog/actions/workflows/cloudflare-workers.yml/badge.svg?branch=main)](https://github.com/chan-ok/blog/actions/workflows/cloudflare-workers.yml)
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
| 배포        | Cloudflare Workers · Netlify(복구용)      |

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

로컬에서는 `.env.local`에 `CONTACT_EMAIL=hello@example.org`처럼 수신 주소를 설정하고 서버를 재시작합니다. 운영·미리보기 Worker에는 각각 Secret으로 등록하고, 복구용 Netlify의 Functions에도 같은 값을 설정합니다. `NEXT_PUBLIC_` 접두사는 사용하지 않습니다. 주소가 없거나 유효하지 않으면 버튼을 숨깁니다.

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

## Cloudflare Workers 배포

같은 App Router 코드를 vinext와 Vite로 빌드합니다. [GitHub Actions](./.github/workflows/cloudflare-workers.yml)는 `main`, `develop`, `feature/cloudflare-workers` 대상 PR에서 린트, 포맷, 타입 검사, 단위 테스트, 보안 감사, Next.js 빌드와 브라우저 테스트, Workers 빌드와 업로드 사전 검사를 실행합니다. PR은 배포하지 않습니다.

| 푸시 브랜치 | GitHub 환경 | Worker | 검증 주소 |
| --- | --- | --- | --- |
| `main` | `cloudflare-production` | `chanho-blog-production` | [운영](https://chanho.dev/ko) |
| `feature/cloudflare-workers` | `cloudflare-preview` | `chanho-blog-preview` | [미리보기](https://chanho-blog-preview.kiss-yagni-dry.workers.dev/ko) |

각 환경은 표에 지정된 브랜치만 허용합니다. 환경별 `CLOUDFLARE_ACCOUNT_ID`와 해당 Worker 하나에만 Workers Editor 권한이 있는 `CLOUDFLARE_API_TOKEN`을 배포 단계에 전달합니다. 콘텐츠용 KV와 이메일 조회 제한도 환경별로 분리합니다.

배포 직전에 브랜치의 최신 커밋과 빌드 대상 이름을 확인합니다. 로컬 Workers 런타임에서 Chromium 검사를 통과한 빌드만 업로드합니다. 태그와 커밋이 일치하는 버전을 활성화하고 Cloudflare API에서 배포 ID와 트래픽 100% 할당을 확인합니다. 도메인과 라우트는 배포 과정에서 수정하지 않습니다. 배포 후 `pnpm test:workers`가 응답의 `X-Worker-Tag`와 한·일 페이지, 번역 전환, 404, CSP, 이메일 표시를 확인합니다. 미리보기는 `noindex`를 적용하고 운영에서는 정상 페이지의 색인 허용과 `www` 리디렉션도 검사합니다.

운영 브라우저가 Cloudflare 보안 확인 응답(403, `cf-mitigated: challenge`)을 받으면 [실행 기록](https://github.com/chan-ok/blog/actions/workflows/cloudflare-workers.yml)에 미완료 경고와 재검사 명령을 남깁니다. 그 밖의 응답 오류, 버전 불일치, 빌드 검사 실패는 배포 작업의 실패로 처리합니다. 배포 후 검사 실패 시 자동 롤백은 수행하지 않습니다. [빌드와 검증 명령](./docs/commands.md#cloudflare-workers) 및 아래 복구 절차를 참고하세요.

### Netlify로 복구하기

1. [Netlify 원본](https://chanho-dev-blog.netlify.app/ko)과 일본어 페이지가 정상적으로 열리는지 확인합니다. 필요한 경우 Netlify에서 직전 정상 배포를 다시 게시합니다.
2. Cloudflare의 `chanho.dev` 영역에서 `chanho-blog-production`에 연결된 `www.chanho.dev/*`, `chanho.dev/*` 두 Worker 경로만 제거합니다. 프록시된 A·AAAA 레코드와 Amazon SES의 MX 레코드는 그대로 둡니다.
3. `https://chanho.dev/ko`와 `/ja`에서 Netlify 응답과 `www`의 301 이동을 확인합니다. 이 상태에서는 Workers 배포 후 운영 검증이 실패합니다.
4. 복구한 Worker 버전을 확인한 다음 위 두 경로를 다시 연결하고 `WORKER_URL=https://chanho.dev pnpm test:workers`를 실행합니다.
