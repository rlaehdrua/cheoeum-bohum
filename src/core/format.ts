// 금액 표시. Intl에 의존하지 않아서 Hermes·Node·Python 어디서나 같은 결과가 나와요.

function comma(n: number): string {
  const s = String(Math.round(Math.abs(n)));
  const out = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return n < 0 ? '-' + out : out;
}

/** 원 단위 금액. 12340 → "12,340원" */
export function won(n: number): string {
  return comma(n) + '원';
}

/** 만 원 단위 한도. 0 → "보장 없음", 5000 → "5천만 원", 10000 → "1억 원", 50 → "50만 원" */
export function man(n: number): string {
  if (!n) return '보장 없음';
  if (n >= 10000) return n / 10000 + '억 원';
  if (n >= 1000 && n % 1000 === 0) return n / 1000 + '천만 원';
  return comma(n) + '만 원';
}

/** 확인하지 못한 값(null) */
export const UNKNOWN = '확인 필요';

/** 다른 보험사 값을 참고해 채운 값에 붙여요 */
export const ESTIMATE_NOTE = '예시 · 다른 보험사 참고';

/** 자기부담금: 0이면 "없음" */
export function deductText(n: number): string {
  return n ? won(n) : '없음';
}
