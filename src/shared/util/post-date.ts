const dateFormat = new Intl.DateTimeFormat('ja-JP', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// 서버가 UTC여도 일본 날짜 기준으로 목록과 본문의 발행일을 일치시킨다.
export function postDate(date: Date, precision: 'day' | 'month') {
  const formatted = dateFormat.format(date).replaceAll('/', '.');
  return precision === 'month' ? formatted.slice(0, 7) : formatted;
}
