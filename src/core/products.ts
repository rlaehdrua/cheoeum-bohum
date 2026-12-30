// 참고 보험료, 내 조건과 안 맞는 점, 상품 고르기 목록을 만들어요. 순위는 매기지 않아요. 1개 추천은 recommend.ts 가 해요.
import { buildDisputes, buildWarnings } from './disputes';
import { deductText, ESTIMATE_NOTE, man, UNKNOWN, won } from './format';
import type { Config, Dataset, PricedProduct, Priority, PriorityMatch, Product, ProductEntry, ProductFactKey, ProductsFile, RealProduct, UserInput } from './types';

/**
 * 검색으로 찾은 실제 상품을 앱 상품으로 바꿔요. 근거 문장을 확인한 값만 쓰고 나머지는 null 이에요.
 * 보험료는 공시 기준 조건(config.premium.reference)의 금액으로 보고, 여행 조건에 맞춰 다시 계산할 수 있게 base 로 바꿔요.
 * 확인한 값이 하나도 없으면 null 을 돌려줘서 목록에 넣지 않아요.
 */
export function fromRealProduct(
  id: string,
  r: RealProduct,
  sources: Record<string, string>,
  config: Config,
): Product | null {
  const f = r.facts;
  if (r.status !== 'found' || !f || !r.co || !r.name || !r.url || !Object.values(f).some(Boolean)) return null;
  const entries = Object.entries(f) as [ProductFactKey, (typeof f)[ProductFactKey]][];
  return {
    id,
    co: r.co,
    name: [r.name, r.plan].filter(Boolean).join(' · '),
    tier: null,
    base: f.premium ? f.premium.value / premiumFactor(config.premium.reference, config) : null,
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
    factSources: Object.fromEntries(entries.flatMap(([k, v]) => (v?.source ? [[k, sources[v.source] ?? v.source]] : []))),
  };
}

/** 확인한 값들의 가운데 값. 짝수 개면 낮은 쪽이라, 항상 실제로 있는 회사의 값이에요. */
function lowMedian(values: number[]): number | null {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null;
}

const FILLABLE = ['medical', 'baggage', 'deduct', 'liability', 'delay', 'repat', 'maxDays'] as const;

/**
 * 확인하지 못한 값(null)을 다른 보험사에서 확인한 값의 가운데 값으로 채우고 estimated 에 적어요.
 * 채운 값은 다른 값을 채울 때 쓰지 않아요. 참고할 회사가 하나도 없으면 null 그대로 둬요.
 */
export function fillEstimates(products: Product[]): Product[] {
  return products.map((p) => {
    const out: Product = { ...p };
    const estimated: ProductFactKey[] = [];
    for (const k of FILLABLE) {
      if (p[k] !== null) continue;
      out[k] = lowMedian(products.flatMap((o) => o[k] ?? []));
      if (out[k] !== null) estimated.push(k);
    }
    if (p.base === null) {
      out.base = lowMedian(products.flatMap((o) => o.base ?? []));
      if (out.base !== null) estimated.push('premium');
    }
    if (p.domestic === null) {
      const m = lowMedian(products.flatMap((o) => (o.domestic === null ? [] : Number(o.domestic))));
      if (m !== null) {
        out.domestic = m > 0;
        estimated.push('domestic');
      }
    }
    return { ...out, estimated };
  });
}

/** 상품 파일(기본 JSON 또는 업데이트 서버 응답)을 앱 상품 목록으로 바꿔요. 순서는 insurers 순서 그대로예요. */
export function toProducts(file: ProductsFile, config: Config): Product[] {
  return fillEstimates(
    file._meta.insurers.flatMap(({ id, join }) => {
      const r = file.products[id];
      const p = r && fromRealProduct(id, r, file._meta.sources, config);
      return p ? [{ ...p, join }] : [];
    }),
  );
}

type TripFor = Pick<UserInput, 'region' | 'days' | 'age'>;

/** 지역계수 × (0.45 + 0.55 × 일수/7) × 나이계수 */
function premiumFactor(user: TripFor, config: Config): number {
  const c = config.premium;
  const rf = c.regionFactor[user.region] ?? 1;
  const df = c.dayIntercept + (c.daySlope * user.days) / c.baseDays;
  return rf * df * (user.age >= c.ageCutoff ? c.ageFactor : 1);
}

/** 참고 보험료 = base × 여행 조건 계수, 10원 단위 반올림. base 를 모르면 null */
export function premium(p: Product, user: TripFor, config: Config): number | null {
  if (p.base === null) return null;
  const { roundTo } = config.premium;
  return Math.round((p.base * premiumFactor(user, config)) / roundTo) * roundTo;
}

/** 내 조건과 안 맞는 점. 비어 있으면 조건에 맞는 상품이에요. */
export function fitIssues(p: Product, user: UserInput, data: Pick<Dataset, 'config'>): string[] {
  const issues: string[] = [];
  const guess = (k: ProductFactKey) => (p.estimated?.includes(k) ? ' (예시 값 기준)' : '');
  if (p.maxDays !== null && user.days > p.maxDays) issues.push(`최대 ${p.maxDays}일까지만 가입돼요${guess('maxDays')}`);
  const { overDays, minRepat } = data.config.longStay;
  if (user.days > overDays && p.repat !== null && p.repat < minRepat) {
    issues.push(`의료 후송 보장이 부족해요 (${overDays}일 넘는 여행 예시 기준 ${man(minRepat)})${guess('repat')}`);
  }
  return issues;
}

/** 비교에 쓸 숫자. 확인하지 못해 예시로 채운 값이나 모르는 값은 null 이에요. */
function confirmedValue(p: Product, pr: Priority): number | null {
  if (p.estimated?.includes(pr.fact)) return null;
  const v = p[pr.fact];
  return v === null ? null : Number(v);
}

function matchText(p: Product, pr: Priority): PriorityMatch {
  const v = p[pr.fact];
  const value = v === null ? UNKNOWN : typeof v === 'boolean' ? (v ? '있음' : '없음') : man(v);
  return { key: pr.key, label: pr.short, value, estimated: Boolean(p.estimated?.includes(pr.fact)) };
}

/**
 * 고른 보장이 큰 순서로 정렬할 점수. 보장마다 "이 상품보다 확인된 값이 작은 상품 비율"(0~1)을 더해요.
 * 예시 값과 모르는 값은 0점이라 확인된 상품보다 앞서지 않아요. 보험료는 점수에 넣지 않아요.
 */
export function priorityScore(p: Product, products: Product[], chosen: Priority[]): number {
  return chosen.reduce((sum, pr) => {
    const mine = confirmedValue(p, pr);
    if (mine === null) return sum;
    const others = products.filter((o) => o !== p);
    if (!others.length) return sum;
    const below = others.filter((o) => {
      const v = confirmedValue(o, pr);
      return v === null || v < mine;
    }).length;
    return sum + below / others.length;
  }, 0);
}

/**
 * 모든 상품을 돌려줘요. 조건에 안 맞아도 빼지 않고 이유를 함께 보여줘요.
 * 챙기고 싶은 보장을 고르면 그 보장이 큰 순서로, 안 고르면 data 순서 그대로예요 (점수가 같아도 data 순서).
 */
export function listProducts(user: UserInput, data: Dataset): ProductEntry[] {
  const chosen = data.priorities.filter((pr) => user.priorities.includes(pr.key));
  const entries = data.products.map((p) => ({
    entry: {
      product: { ...p, price: premium(p, user, data.config) },
      cases: buildDisputes(p, user, data),
      issues: fitIssues(p, user, data),
      warnings: buildWarnings(p, user, data),
      matches: chosen.map((pr) => matchText(p, pr)),
    },
    score: chosen.length ? priorityScore(p, data.products, chosen) : 0,
  }));
  return entries.sort((a, b) => b.score - a.score).map((x) => x.entry);
}

/** 카드·상세에 보이는 보험료 한 줄. 공시 값을 여행 조건에 맞춰 계산한 것이라 "약"을 붙여요. */
export function priceText(q: PricedProduct): string {
  if (q.price === null) return '보험료는 보험사에서 확인해 주세요';
  return `참고 보험료 약 ${won(q.price)}${q.estimated?.includes('premium') ? ' (예시)' : ''}`;
}

export interface SummaryItem {
  label: string;
  value: string;
  /** 값을 확인한 곳, 또는 다른 보험사를 참고한 예시라는 표시 */
  note?: string;
  estimated?: boolean;
}

/** 상품 상세 "한눈에 보기" 항목 */
export function productSummary(q: PricedProduct, data: Pick<Dataset, 'activities'>): SummaryItem[] {
  const act = (k: string) => data.activities.find((a) => a.key === k)?.label ?? k;
  const show = <V,>(v: V | null, fmt: (v: V) => string) => (v === null ? UNKNOWN : fmt(v));
  const row = (label: string, value: string, key?: ProductFactKey): SummaryItem => {
    const estimated = key !== undefined && Boolean(q.estimated?.includes(key));
    return { label, value, estimated, note: estimated ? ESTIMATE_NOTE : key && q.factSources?.[key] };
  };
  return [
    row('참고 보험료', show(q.price, won), 'premium'),
    row('해외 의료비', show(q.medical, man), 'medical'),
    row('휴대품', show(q.baggage, man), 'baggage'),
    row('자기부담금', show(q.deduct, deductText), 'deduct'),
    row('배상책임', show(q.liability, man), 'liability'),
    row('항공 지연', show(q.delay, man), 'delay'),
    row('의료 후송', show(q.repat, man), 'repat'),
    row('최대 가입 기간', show(q.maxDays, (d) => `${d}일`), 'maxDays'),
    row('레저 보장', show(q.covers, (c) => c.map(act).join(', '))),
    row('국내 의료비 보장', show(q.domestic, (d) => (d ? '있음' : '없음')), 'domestic'),
  ];
}
