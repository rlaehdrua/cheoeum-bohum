import type { CasePick } from './ai';
import type { Country, Dataset, PriorityKey, TravelRisk } from './types';

/** 한쪽 보장이 있고 없음에 따라 갈리는 사례는 함께 봐요. 상품에 해당하는 쪽만 보여요. */
const PAIRS: string[][] = [
  ['nodelay', 'delay'],
  ['norepat', 'repatlimit'],
];

/** 이 위험과 이어지는 분쟁 유형 id */
export function riskDisputes(risk: TravelRisk): string[] {
  if (!risk.dispute) return [];
  return PAIRS.find((p) => p.includes(risk.dispute!)) ?? [risk.dispute];
}

export function findCountry(key: string | null | undefined, data: Pick<Dataset, 'countries'>): Country | undefined {
  return data.countries.find((c) => c.key === key);
}

/** 이 나라의 위험과 이어지는 보장. 위험이 많은 순서예요. */
export function riskCovers(country: Country): { key: PriorityKey; count: number }[] {
  const counts = new Map<PriorityKey, number>();
  for (const { cover } of country.risks) if (cover) counts.set(cover, (counts.get(cover) ?? 0) + 1);
  return [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count);
}

/** 이 나라의 위험과 이어지는 분쟁 사례. 상품 화면에서 맨 위로 올려요. */
export function riskPicks(country: Country | undefined): CasePick[] {
  const picks: CasePick[] = [];
  for (const risk of country?.risks ?? [])
    for (const id of riskDisputes(risk))
      if (!picks.some((p) => p.id === id)) picks.push({ id, why: `${country!.label} 여행에서 조심할 위험: ${risk.title}`, from: 'country' });
  return picks;
}
