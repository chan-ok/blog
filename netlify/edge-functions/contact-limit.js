// 요청 제한은 Netlify가 적용하고 본문과 상태 코드는 Next.js가 처리한다.
export default function contactLimit(_request, context) {
  return context.next();
}

export const config = {
  path: '/api/contact/email',
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
