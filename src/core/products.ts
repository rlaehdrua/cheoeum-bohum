// 참고 보험료, 내 조건과 안 맞는 점, 상품 고르기 목록을 만들어요. 순위는 매기지 않아요.
import { buildDisputes, buildWarnings } from './disputes';
import { deductText, man, UNKNOWN, won } from './format';
import type { Config, Dataset, PricedProduct, Product, ProductEntry, RealProduct, UserInput } from './types';

/**
 * 검색으로 찾은 실제 상품을 앱 상품으로 바꿔요. 근거 문장을 확인한 값만 쓰고 나머지는 null(확인 필요)이에요.
 * 확인한 값이 하나도 없으면 null 을 돌려줘서 목록에 넣지 않아요.
 */
export function fromRealProduct(id: string, r: RealProduct, sources: Record<string, string>): Product | null {
  const f = r.facts;
  if (r.status !== 'found' || !f || !r.co || !r.name || !r.url || !Object.values(f).some(Boolean)) return null;
  return {
    id,
    co: r.co,
    name: [r.name, r.plan].filter(Boolean).join(' · '),
    tier: null,
    base: null,
    medical: f.medical?.value ?? null,
    baggage: f.baggage?.value ?? null,
    deduct: f.deduct?.value ?? null,
    liability: f.liability?.value ?? null,
    delay: f.delay?.value ?? null,
    repat: f.repat?.value ?? null,
    maxDays: f.maxDays?.value ?? null,
    domestic: f.domestic ? f.domestic.value > 0 : null,
    covers: null,
    oneLine: r.oneLine ?? '',
    source: {
      label: sources[r.source ?? ''] ?? '출처 페이지',
      url: r.url,
      checkedAt: (r.fetchedAt ?? '').slice(0, 10),
    },
  };
}

/** 참고 보험료 = base × 지역계수 × (0.45 + 0.55 × 일수/7) × 나이계수, 10원 단위 반올림. base 를 모르면 null */
export function premium(
  p: Product,
  user: Pick<UserInput, 'region' | 'days' | 'age'>,
  config: Config,
): number | null {
  if (p.base === null) return null;
  const c = config.premium;
  const rf = c.regionFactor[user.region] ?? 1;
  const df = c.dayIntercept + (c.daySlope * user.days) / c.baseDays;
  const af = user.age >= c.ageCutoff ? c.ageFactor : 1;
  return Math.round((p.base * rf * df * af) / c.roundTo) * c.roundTo;
}

/** 내 조건과 안 맞는 점. 비어 있으면 조건에 맞는 상품이에요. */
export function fitIssues(p: Product, user: UserInput, data: Pick<Dataset, 'config'>): string[] {
  const issues: string[] = [];
  if (p.maxDays !== null && user.days > p.maxDays) issues.push(`최대 ${p.maxDays}일까지만 가입돼요`);
  const { overDays, minRepat } = data.config.longStay;
  if (user.days > overDays && p.repat !== null && p.repat < minRepat) {
    issues.push(`의료 후송 보장이 부족해요 (${overDays}일 넘는 여행 예시 기준 ${man(minRepat)})`);
  }
  return issues;
}

/** 모든 상품을 data 순서 그대로 돌려줘요. 조건에 안 맞아도 빼지 않고 이유를 함께 보여줘요. */
export function listProducts(user: UserInput, data: Dataset): ProductEntry[] {
  return data.products.map((p) => {
    return {
      product: { ...p, price: premium(p, user, data.config) },
      cases: buildDisputes(p, user, data),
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
  const show = <V,>(v: V | null, fmt: (v: V) => string) => (v === null ? UNKNOWN : fmt(v));
  return [
    { label: '참고 보험료', value: show(q.price, won) },
    { label: '해외 의료비', value: show(q.medical, man) },
    { label: '휴대품', value: show(q.baggage, man) },
    { label: '자기부담금', value: show(q.deduct, deductText) },
    { label: '배상책임', value: show(q.liability, man) },
    { label: '항공 지연', value: show(q.delay, man) },
    { label: '의료 후송', value: show(q.repat, man) },
    { label: '최대 가입 기간', value: show(q.maxDays, (d) => `${d}일`) },
    { label: '레저 보장', value: show(q.covers, (c) => c.map(act).join(', ')) },
    { label: '국내 의료비 보장', value: show(q.domestic, (d) => (d ? '있음' : '없음')) },
  ];
}
