# 아키텍처 가이드

이 문서는 현재 소스 트리를 기준으로 애플리케이션 구조와 콘텐츠 흐름을 설명합니다. 설치와 실행은 [development.md](./development.md), 강제할 의존성 규칙은 [architecture-rules.md](./architecture-rules.md)를 참고하세요.

## 전체 구조

```text
src/
├── app/
│   ├── [locale]/
│   │   ├── about/
│   │   └── posts/[...slug]/
│   ├── globals.css
│   └── components/
├── entities/
│   └── markdown/
├── features/
│   └── post/
└── shared/
    ├── components/
    ├── locale/
    └── util/
```

의존성은 아래 방향으로만 흐릅니다.

```text
app → features → entities → shared
```

- `app`: 앱 진입점, 파일 기반 라우트, 페이지 조합, URL을 사용하는 Header·언어 전환
- `features`: 포스트 카드, 목록, 목차, 공개성 정책 같은 사용자 기능
- `entities`: Markdown 데이터 모델, 경로·frontmatter 파싱, 렌더링
- `shared`: 제한된 원격 fetch, 범용 Footer·UI, 전달받은 로케일 제공과 유틸

모든 레이어는 필요한 하위 레이어를 건너뛰어 직접 사용할 수 있지만 상위 레이어를 import할 수 없습니다. 세부 규칙은 [architecture-rules.md](./architecture-rules.md)에 있습니다.

## 라우팅과 데이터 로딩

Next.js App Router는 `src/app/[locale]`를 공통 루트 레이아웃으로 사용합니다.

| 경로               | 역할                             |
| ------------------ | -------------------------------- |
| `/`                | `/ko`로 이동                     |
| `/[locale]`         | 공통 Header·Footer와 로케일 제공 |
| `/[locale]/`        | 소개 블록과 최근 포스트 4개      |
| `/[locale]/about`   | 외부 프로필 README 렌더링        |
| `/[locale]/posts`   | 포스트 목록                      |
| `/[locale]/posts/[...slug]` | 포스트 상세, 목차, 메타데이터    |

지원 로케일은 `ko`, `ja`입니다. URL의 로케일이 기준이며 중복 쿼리와 해시를 유지해 언어를 바꿉니다. 글 상세에서 언어를 바꾸면 대상 주소에 HEAD 요청을 보냅니다. 공개된 번역본이 없어 404가 반환되면 대상 언어의 글 목록으로 이동합니다. i18next 인스턴스를 요청 간 공유하지 않습니다. 알 수 없는 경로와 프로덕션에서 숨긴 글은 404입니다. 라우트가 없는 주소는 `global-not-found.tsx`에서 처리합니다. 프록시가 URL에서 결정한 언어를 전달하고 일반 페이지와 같은 문서 구조로 안내와 홈 링크를 서버에서 렌더링합니다.

서버 컴포넌트가 페이지와 메타데이터를 만들고, 목록은 Suspense로 제공합니다. `getPost`를 요청 범위로 메모하여 본문과 메타데이터에 같은 공개 정책을 적용합니다. 본문은 서버에서 Markdown으로 변환하고, 목차, 코드 복사, Mermaid는 클라이언트에서 처리합니다. `useLinkStatus`는 페이지 이동 시 대기 상태를 표시합니다. 요청 실패 시 재시도 버튼으로 문서를 다시 요청합니다.

## 콘텐츠 리포지터리

애플리케이션과 포스트 콘텐츠는 분리되어 있습니다.

- [`blog`](https://github.com/chan-ok/blog): UI, 라우팅, 렌더링, 공개성 정책
- [`blog-content`](https://github.com/chan-ok/blog-content): 로케일별 포스트와 `index.json`

`src/shared/util/content-source.ts`가 `blog-content/main`의 목록과 글, `chan-ok/main`의 `README.ko.md`와 `README.ja.md`를 읽습니다. `fetch` 자체는 `no-store`로 스트림을 제한하고, `unstable_cache`에는 URL별로 검증을 통과한 200 응답(목록 JSON·스키마, Markdown frontmatter)과 404만 300초 보관합니다. 검증에 실패한 200 응답은 캐시하지 않으므로 원격을 고치면 다음 요청에 바로 반영됩니다. 만료 후 첫 방문은 이전 내용을 받을 수 있습니다. 요청별 CSP nonce 때문에 전체 HTML은 캐시하지 않습니다.

## Markdown 파이프라인

상세 콘텐츠의 처리 순서는 다음과 같습니다.

```text
라우트 경로
  → 경로 정규화·검증
  → HTTPS Raw URL 생성
  → .mdx 요청, 404일 때만 .md 재시도
  → YAML frontmatter 파싱
  → Zod 부분 스키마 검증
  → react-markdown 렌더링
```

경로 파서는 절대 경로, `.`·`..`, 제어 문자, 잘못된 인코딩, 과도한 길이를 거부합니다. 기준 URL도 자격 증명·query·fragment가 없는 HTTPS URL만 허용합니다.

상세 라우트는 URL의 slug 세그먼트를 정확히 한 번만 디코딩합니다. Next.js는 페이지에는 인코딩된 세그먼트를, `generateMetadata`에는 디코딩된 세그먼트를 넘기므로 메타데이터 쪽을 페이지 형태로 다시 인코딩해 두 경로가 같은 글을 읽게 합니다. 목록 `index.json`의 `path`도 두 로케일의 상세 경로(`{locale}/{path}.mdx`)로 만들 수 있어야 통과하므로, 목록에 보이는 글은 상세에서도 열립니다.

frontmatter는 YAML mapping만 허용하며 본문과 frontmatter에 크기 제한을 둡니다. `react-markdown`은 원격 MDX를 JavaScript로 평가하지 않고 raw HTML도 건너뜁니다. 현재 렌더러가 지원하는 확장은 다음과 같습니다.

- GFM 표·목록·링크
- heading slug와 자동 앵커
- highlight.js 코드 하이라이팅
- Obsidian 이미지 문법과 상대 이미지 경로
- INFO·WARNING·DANGER·SUCCESS callout
- Mermaid 다이어그램

Mermaid는 필요할 때 동적으로 불러오며 `securityLevel: 'strict'`, `htmlLabels: false`를 콘텐츠가 바꾸지 못하도록 고정해 렌더링합니다. 생성된 SVG는 DOMPurify와 외부 CSS·URL 제거를 거친 뒤 삽입합니다.

## 포스트 공개성

`src/features/post/util/post-visibility.ts`가 목록과 상세의 정책을 한 곳에서 판정합니다.

| 환경     | 목록                                        | 상세                                   |
| -------- | ------------------------------------------- | -------------------------------------- |
| 프로덕션 | `published: true`, `test`·`draft` 태그 없음 | 목록과 동일, 아니면 404                |
| 개발     | `published: true`                           | 미발행·초안도 직접 URL로 미리보기 가능 |

이 정책은 콘텐츠 노출 규칙이지 인증·인가 수단이 아닙니다. 원본 콘텐츠가 공개 리포지터리에 있다면 숨긴 포스트도 원본 URL에서는 접근될 수 있습니다.

## 빌드와 배포

Netlify는 `pnpm build`와 `.next`를 사용하고, `netlify.toml`에 `@netlify/plugin-nextjs`(Next.js 어댑터)를 명시합니다. 어댑터가 서버 렌더링 함수, `src/proxy.ts`용 Edge Function, 데이터 캐시(Netlify Blobs)를 만들므로 SPA 리다이렉트나 정적 내보내기를 설정하지 마세요. 사이트 UI의 빌드 설정(Base directory, Publish directory, Runtime)이 `netlify.toml`과 충돌하지 않는지 확인하고, 배포 로그에서 `Using Next.js Runtime`과 `___netlify-server-handler` 생성을 확인하세요.

## 관련 문서

- [개발 가이드](./development.md)
- [보안 가이드](./security.md)
- [코드 스타일](./code-style.md)
- [안티패턴](./anti-patterns.md)
