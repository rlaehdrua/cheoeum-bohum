import { describe, expect, it } from 'vitest';

import { about, appData, brief, coverageRows, decisionGroups, domesticAdvice, listProducts, middleCost, type Dataset, type Product, type TravelCost, type UserInput } from '..';
import fixtures from './fixtures/products.json';

const cost = (cover: TravelCost['cover'], scale: TravelCost['scale'], max: number, per: TravelCost['per'] = 'total'): TravelCost => ({
  cover, scale, max, min: max, per, situation: `${max}`, original: '', kind: 'actual_case', year: '', source: { publisher: '', date: '', url: 'https://example.go.kr', quote: '' },
});
const data: Dataset = {
  ...appData,
  products: fixtures.products as Product[],
  costs: {
    _meta: { ratesAt: '2026-12-30', checkedAt: '2026-12-30' },
    common: [cost('phone', 'common', 50), cost('phone', 'serious', 160)],
    countries: { japan: [cost('medical', 'common', 100), cost('medical', 'serious', 4000), cost('medical', 'serious', 9000), cost('medical', 'serious', 99, 'day')] },
  },
};
const user: UserInput = { age: 22, region: 'asia', country: 'japan', days: 5, silson: 'yes', priorities: [] };
const product = (patch: Partial<Product>): Product => ({ ...data.products[0], estimated: [], ...patch });
const row = (key: string, p: Product | null, u = user) => coverageRows(p, u, data).find((r) => r.key === key)!;

describe('보장 금액 견주기', () => {
  it('가운데 값은 실제로 있는 금액이고, 하루 금액은 빼요', () => {
    expect(middleCost(data.costs.countries.japan, 'serious')?.max).toBe(9000);
    expect(middleCost([], 'common')).toBeNull();
  });
  it('한도가 닿는 데까지만 말해요', () => {
    expect(row('medical', product({ medical: 50 })).level).toBe(0);
    expect(row('medical', product({ medical: 100 })).level).toBe(1);
    expect(row('medical', product({ medical: 9000 })).level).toBe(2);
  });
  it('예시로 채운 한도와 모르는 한도는 견주지 않아요', () => {
    expect(row('medical', product({ medical: 5000, estimated: ['medical'] }))).toMatchObject({ limit: null, level: null });
    expect(row('medical', product({ medical: null })).level).toBeNull();
  });
  it('휴대품은 전체 한도가 커도 1개당 한도로 견줘요', () => {
    expect(row('phone', product({ baggage: 200 }))).toMatchObject({ limit: 200, level: 0 });
  });
  it('나라를 안 고르면 병원비를 견주지 않아요', () => {
    expect(row('medical', product({ medical: 5000 }), { ...user, country: null })).toMatchObject({ costs: [], level: null });
  });
  it('고른 보장이 맨 위예요', () => {
    expect(coverageRows(null, { ...user, priorities: ['repat'] }, data)[0].key).toBe('repat');
  });
  it('실손보험이 있으면 국내 의료비가 겹친다고 알려요', () => expect(domesticAdvice(user).tone).toBe('skip'));
  it('어림한 금액으로 보여줘요', () => {
    expect([99, 5114, 20704, 10000].map(about)).toEqual(['약 99만 원', '약 5,100만 원', '약 2.1억 원', '약 1억 원']);
  });
});

describe('비용 자료', () => {
  const all = [...appData.costs.common, ...Object.values(appData.costs.countries).flat()];
  it('모든 금액에 출처와 원문 문장이 있어요', () => {
    expect(Object.keys(appData.costs.countries).sort()).toEqual(appData.countries.map((c) => c.key).sort());
    for (const c of all) {
      expect(c.source.url).toMatch(/^https?:\/\//);
      expect(c.source.quote).not.toBe('');
      expect(c.max).toBeGreaterThanOrEqual(c.min);
    }
  });
});

describe('짧은 요지', () => {
  it('앱에 있는 항목의 요지만 있고, 화면 한 줄을 크게 넘지 않아요', () => {
    for (const d of Object.keys(appData.briefs.cases)) expect(appData.disputes.some((x) => x.id === d)).toBe(true);
    for (const c of Object.keys(appData.briefs.clauses)) expect(appData.clauses[c]).toBeDefined();
    for (const c of appData.countries)
      for (const t of Object.keys(appData.briefs[`risks:${c.key}`] ?? {})) expect(c.risks.some((r) => r.title === t)).toBe(true);
    for (const x of Object.values(appData.briefs.cases)) expect(x.why.length).toBeLessThanOrEqual(40);
  });
  it('요지가 없으면 null 이라 원래 글을 보여줘요', () => expect(brief(appData, 'cases', '없는 것')).toBeNull());
  it('가입 결정에서 모든 사례가 둘 중 한 곳에 꼭 있어요', () => {
    for (const e of listProducts(user, appData)) {
      const g = decisionGroups(e.cases);
      expect(g.each.length + g.rest.length).toBe(e.cases.length);
      expect(g.each.every((c) => c.hot)).toBe(true);
    }
  });
});
