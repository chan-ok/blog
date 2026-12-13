# 코드 스타일

현재 자동 도구는 `src`, `tests/browser`, 루트 `*.ts` 설정 파일을 oxfmt와 oxlint로 처리합니다. Import 그룹·경로 정렬은 oxfmt로 강제하며 Tailwind class 정렬은 설정하지 않았습니다.

## TypeScript

- `strict`, `verbatimModuleSyntax` 설정을 유지합니다.
- 외부 입력은 `unknown`에서 검증해 좁힙니다.
- `any`와 광범위한 type assertion을 피합니다.
- 데이터 모양은 `interface` 또는 `type`, 런타임 경계는 Zod 스키마로 표현합니다.
- 타입으로만 쓰는 import는 `import type`으로 분리합니다. 값과 타입을 함께 가져오면 inline `type`을 사용해도 됩니다. 앱·테스트·Node 설정의 타입검사가 이 계약을 확인합니다.

```typescript
interface PostVisibilityOptions {
  isProduction: boolean;
  surface: 'list' | 'detail';
}

function parseLocale(value: unknown): Locale {
  return LocaleSchema.parse(value);
}
```

## 이름과 파일

| 대상                | 규칙             | 예시                          |
| ------------------- | ---------------- | ----------------------------- |
| React 컴포넌트·타입 | PascalCase       | `PostCard`, `ParsedMarkdown`  |
| 함수·변수           | camelCase        | `getMarkdown`, `isProduction` |
| 모듈 설정·제한값·정적 맵 | UPPER_SNAKE_CASE | `MAX_FRONTMATTER_LENGTH`, `ABOUT_IMAGE_COMPONENTS` |
| 소스 파일           | kebab-case       | `post-visibility.ts`          |
| 테스트              | `*.test.ts(x)`   | `about-block.test.tsx`        |
| 런타임 스키마       | `*.schema.ts`    | `frontmatter.schema.ts`       |
| 타입 전용 모델      | `*.types.ts`     | `post.types.ts`               |

모든 `const`를 대문자로 바꾸지는 않습니다. Zod 스키마는 `FrontmatterSchema`처럼 PascalCaseSchema, 컴포넌트·Context는 PascalCase, 함수 const와 일반 인스턴스·지역 변수는 camelCase를 사용합니다. 함수 옵션 타입은 `GetPostsOptions`, 페이지 결과는 `PaginatedPosts`처럼 책임을 드러냅니다.

Next.js의 파일명(`page.tsx`, `layout.tsx`, `[locale]`, `[...slug]`)과 생성 파일은 App Router 규칙을 따릅니다.

## React 컴포넌트

- props 타입을 컴포넌트 가까이에 둡니다.
- 파생 가능한 값은 중복 state로 저장하지 않습니다.
- effect는 외부 시스템 동기화에만 사용하고 의존성을 빠뜨리지 않습니다.
- 비동기 서버 렌더링 화면에는 loading, error, empty 상태를 고려합니다.
- semantic element와 접근 가능한 이름을 우선합니다.
- 반복 UI에는 안정적인 데이터 key를 사용합니다.

컴포넌트 내부는 대체로 훅과 state, 파생값, handler/effect, early return, JSX 순서로 읽히게 구성하되 형식적인 단계 수를 강제하지 않습니다.

## Import

1. Node builtin → 외부 패키지 → `@/` 내부 모듈 → 가까운 상대 경로 → style → 나머지 순으로 그룹을 나눕니다. React 전용 예외 그룹은 없습니다.
2. 그룹 안은 경로 기준으로 정렬하고 그룹 사이는 빈 줄 하나를 둡니다. parent·sibling·index는 한 그룹입니다.
3. 타입 전용 import는 `import type`을 사용하고 값+타입 혼합은 `import { Value, type ValueProps }`를 허용합니다.
4. CSS·초기화용 side-effect import는 실행 순서를 보존합니다. `sortSideEffects: false`를 유지하고 순서를 바꾸는 formatter pass에서는 실제 전후 import를 비교합니다. 필요한 lint 예외는 해당 선언에만 좁게 둡니다.
5. 레이어 간에는 `@/`를 사용하고 가까운 같은 slice 내부에서는 상대 경로를 허용합니다. 상위 레이어 import와 순환 의존성은 만들지 않습니다.

사용하지 않는 import와 재-export 전용 barrel의 과도한 확장을 피합니다.

## 스타일

- 기존 Tailwind token(`bg-bg`, `text-ink`, `border-rule` 등)과 반응형 breakpoint를 재사용합니다.
- 임의 색상과 중복 CSS보다 전역 token과 기존 UI 패턴을 우선합니다.
- 모바일에서 시작해 `md`, `lg` 순으로 필요한 차이만 추가합니다.
- 이미지에는 의미에 맞는 `alt`, 고유 크기 또는 레이아웃 제약, lazy loading 여부를 검토합니다.

## 테스트 스타일

- 테스트 이름은 관찰 가능한 동작을 설명합니다.
- assertion은 Vitest 또는 Playwright의 `expect`를 사용합니다.
- mock은 네트워크·라우터 같은 경계에 제한하고 핵심 정책 함수는 실제 구현을 호출합니다.
- 회귀 테스트는 실패 원인을 드러내는 최소 입력과 경계값을 포함합니다.

## 자동화

```bash
pnpm fmt
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test:once
```

`pnpm fmt`와 `pnpm lint:fix`는 파일을 수정합니다. `pnpm format:check`는 읽기 전용 검사이며 pre-push에서도 실행합니다. 실행 후 diff에서 요청 범위 밖 변경이 없는지 확인하세요.
