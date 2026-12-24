// Next 16.5는 같은 요청에서도 경계마다 slug를 다른 형태로 넘긴다.
// - 페이지 컴포넌트: 라우터가 디코딩한 값을 encodeURIComponent로 다시 인코딩한 값
// - generateMetadata: 라우터가 디코딩한 값 그대로
// `part%201`은 `part 1`의 인코딩일 수도, 리터럴 파일 이름일 수도 있어 문자열만으로는 구분할 수 없다.
// 그래서 메타데이터 값을 페이지와 같은 인코딩 형태로 맞춘 뒤, 두 경계 모두 정확히 한 번만 디코딩한다.

/** generateMetadata가 받은 디코딩된 세그먼트를 페이지가 받는 인코딩 형태로 맞춘다. */
export function encodeSlugSegments(segments: readonly string[]): string[] | null {
  try {
    return segments.map((segment) => encodeURIComponent(segment));
  } catch {
    // 짝이 없는 서로게이트처럼 URL로 표현할 수 없는 값
    return null;
  }
}

/** 페이지가 받은 인코딩된 세그먼트를 한 번만 디코딩한다. 잘못된 인코딩이나 경로 조작은 null이다. */
export function decodePostSlug(encodedSegments: readonly string[]): string[] | null {
  let slug: string[];
  try {
    slug = encodedSegments.map((segment) => decodeURIComponent(segment));
  } catch {
    return null;
  }
  if (
    slug.length === 0 ||
    slug.some((segment) => !segment || segment === '.' || segment === '..' || segment.includes('/'))
  )
    return null;
  return slug;
}
