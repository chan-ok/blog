import { notFound } from 'next/navigation';

// 알 수 없는 하위 경로도 같은 언어 레이아웃과 동적 CSP를 사용한다.
export default function MissingPage() {
  notFound();
}
