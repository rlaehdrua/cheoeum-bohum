// 참고 보험료, 내 조건과 안 맞는 점, 상품 고르기 목록을 만들어요. 순위는 매기지 않아요.
import { buildDisputes, buildWarnings } from './disputes';
import { deductText, man, won } from './format';
import type { Config, Dataset, PricedProduct, Product, ProductEntry, UserInput } from './types';

/** 참고 보험료 = base × 지역계수 × (0.45 + 0.55 × 일수/7) × 나이계수, 10원 단위 반올림 */
export function premium(p: Product, user: Pick<UserInput, 'region' | 'days' | 'age'>, config: Config): number {
  const c = config.premium;
  const rf = c.regionFactor[user.region] ?? 1;
  const df = c.dayIntercept + (c.daySlope * user.days) / c.baseDays;
  const af = user.age >= c.ageCutoff ? c.ageFactor : 1;
  return Math.round((p.base * rf * df * af) / c.roundTo) * c.roundTo;
}

/** 내 조건과 안 맞는 점. 비어 있으면 조건에 맞는 상품이에요. */
export function fitIssues(p: Product, user: UserInput, data: Pick<Dataset, 'activities' | 'config'>): string[] {
  const actLabel = (k: string) => data.activities.find((a) => a.key === k)?.label ?? k;
  const issues: string[] = [];
  if (user.days > p.maxDays) issues.push(`최대 ${p.maxDays}일까지만 가입돼요`);
  const { overDays, minRepat } = data.config.longStay;
  if (user.days > overDays && p.repat < minRepat) {
    issues.push(`의료 후송 보장이 부족해요 (${overDays}일 넘는 여행 예시 기준 ${man(minRepat)})`);
  }
  for (const a of user.activities) {
    if (!p.covers.includes(a)) issues.push(`${actLabel(a)} 사고는 보장 안 돼요`);
  }
  return issues;
}

/** 모든 상품을 data 순서 그대로 돌려줘요. 조건에 안 맞아도 빼지 않고 이유를 함께 보여줘요. */
export function listProducts(user: UserInput, data: Dataset): ProductEntry[] {
  return data.products.map((p) => {
    const cases = buildDisputes(p, user, data);
    return {
      product: { ...p, price: premium(p, user, data.config) },
      cases,
      hotCount: cases.filter((c) => c.hot).length,
      issues: fitIssues(p, user, data),
      warnings: buildWarnings(p, user, data),
    };
  });
}

export interface SummaryItem {
  label: string;
  value: string;
}

/** 상품 상세 "한눈에 보기" 항목 */
export function productSummary(q: PricedProduct, data: Pick<Dataset, 'activities'>): SummaryItem[] {
  const act = (k: string) => data.activities.find((a) => a.key === k)?.label ?? k;
  return [
    { label: '참고 보험료', value: won(q.price) },
    { label: '해외 의료비', value: man(q.medical) },
    { label: '휴대품', value: man(q.baggage) },
    { label: '자기부담금', value: deductText(q.deduct) },
    { label: '배상책임', value: man(q.liability) },
    { label: '항공 지연', value: man(q.delay) },
    { label: '의료 후송', value: man(q.repat) },
    { label: '최대 가입 기간', value: `${q.maxDays}일` },
    { label: '레저 보장', value: q.covers.map(act).join(', ') },
    { label: '국내 의료비 특약', value: q.domestic ? '포함' : '없음' },
  ];
}
