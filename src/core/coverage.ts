// 보장 금액 견주기: 실제로 든 금액(data/travel-costs.json)과 상품 한도를 나란히 놓아요.
// 상품이나 금액을 추천하지 않아요. "흔한 경우"와 "큰 경우"의 금액에 한도가 닿는지만 알려줘요.
import { findCountry } from './risks';
import type { Dataset, PriorityKey, Product, TravelCost, UserInput } from './types';

type CostCover = TravelCost['cover'];

/** 0 흔한 경우에도 모자람, 1 흔한 경우까지, 2 큰 경우까지, null 견줄 수 없음 */
export type CoverLevel = 0 | 1 | 2 | null;

export interface CoverageRow {
  key: PriorityKey;
  label: string;
  /** 두 단계의 이름 [흔한 경우, 큰 경우] */
  names: [string, string];
  /** 만 원. 견줄 실제 금액이 없으면 null */
  common: TravelCost | null;
  serious: TravelCost | null;
  /** 근거로 보여줄 금액 전부 */
  costs: TravelCost[];
  /** 이 나라의 위험 가운데 이 보장과 이어지는 수 */
  risks: number;
  /** 챙기고 싶은 보장으로 고름 */
  chosen: boolean;
  /** 이 상품의 한도, 만 원. 확인하지 못했으면 null */
  limit: number | null;
  level: CoverLevel;
  /** 꼭 알아야 할 조건 한 줄 */
  note: string | null;
}

/** 가운데 값. 짝수 개면 모자라게 보지 않도록 높은 쪽을 써요. 항상 실제로 있는 금액이에요. 하루 금액은 전체 금액과 견줄 수 없어서 빼요. */
export function middleCost(costs: TravelCost[], scale: TravelCost['scale']): TravelCost | null {
  const list = costs.filter((c) => c.scale === scale && c.per !== 'day').sort((a, b) => a.max - b.max);
  return list[Math.floor(list.length / 2)] ?? null;
}

const FACT = { phone: 'baggage', medical: 'medical', delay: 'delay', liability: 'liability', repat: 'repat' } as const;

export function costsFor(cover: CostCover, user: UserInput, data: Pick<Dataset, 'costs' | 'countries'>): TravelCost[] {
  const country = findCountry(user.country, data);
  const pool = cover === 'medical' || cover === 'repat' ? (country ? (data.costs.countries[country.key] ?? []) : []) : data.costs.common;
  return pool.filter((c) => c.cover === cover);
}

function levelOf(limit: number | null, common: TravelCost | null, serious: TravelCost | null): CoverLevel {
  if (limit === null || (!common && !serious)) return null;
  if (common && limit < common.max) return 0;
  if (serious && limit < serious.max) return common ? 1 : 0;
  // 큰 경우의 금액을 못 찾았으면 "흔한 경우까지"라고만 말해요.
  return serious ? 2 : 1;
}

/** 보장마다 실제 금액과 이 상품의 한도. product 가 없으면 금액만 보여줘요. */
export function coverageRows(product: Product | null, user: UserInput, data: Dataset): CoverageRow[] {
  const risks = findCountry(user.country, data)?.risks ?? [];
  const { itemCap } = data.config.coverage;
  const rows = data.priorities
    .filter((p) => p.key !== 'domestic')
    .map((p): CoverageRow => {
      const key = p.key as CostCover;
      const costs = costsFor(key, user, data);
      const common = middleCost(costs, 'common');
      const serious = middleCost(costs, 'serious');
      const fact = FACT[key];
      const limit = product && !product.estimated?.includes(fact) ? product[fact] : null;
      // 휴대품은 전체 한도가 커도 물건 1개당 한도까지만 받아요.
      const usable = key === 'phone' && limit !== null ? Math.min(limit, itemCap) : limit;
      return {
        key: p.key,
        label: p.short,
        names: p.costLabels ?? ['흔한 경우', '큰 경우'],
        common,
        serious,
        costs,
        risks: risks.filter((r) => r.cover === p.key).length,
        chosen: user.priorities.includes(p.key),
        limit,
        level: levelOf(usable, common, serious),
        note: key === 'phone' ? `보통 물건 1개당 ${itemCap}만 원까지예요` : null,
      };
    });
  return rows.sort((a, b) => Number(b.chosen) - Number(a.chosen) || b.risks - a.risks);
}

/** 한도가 어디까지 닿는지 한마디로 */
export function levelText(row: Pick<CoverageRow, 'level' | 'names'>): string | null {
  if (row.level === null) return null;
  return row.level === 0 ? '모자랄 수 있어요' : `${row.names[row.level - 1]}까지`;
}

/** 국내 의료비 특약: 실손보험이 있으면 겹쳐요. */
export function domesticAdvice(user: UserInput): { tone: 'skip' | 'check' | 'consider'; text: string } {
  if (user.silson === 'yes') return { tone: 'skip', text: '실손보험과 겹쳐서 나눠 보상돼요' };
  if (user.silson === 'no') return { tone: 'consider', text: '실손보험이 없으면 살펴볼 만해요' };
  return { tone: 'check', text: '실손보험이 있는지 먼저 확인해요' };
}

/** 어림한 금액. 앞 두 자리만 남겨요. 20704 → "약 2.1억 원", 5114 → "약 5,100만 원" */
export function about(n: number): string {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  const r = Math.round(n / unit) * unit;
  if (r >= 10000) return `약 ${Number((r / 10000).toFixed(1))}억 원`;
  return `약 ${String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}만 원`;
}
