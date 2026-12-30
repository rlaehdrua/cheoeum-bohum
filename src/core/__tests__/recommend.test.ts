import { describe, expect, it } from 'vitest';

import { appData, coverWeights, listProducts, parseRecommendation, recommend, recommendRequest, type Dataset, type Product, type UserInput } from '..';
import fixtures from './fixtures/products.json';

const base = fixtures.products[0] as Product;
const make = (id: string, patch: Partial<Product>): Product => ({
  ...base, id, medical: 3000, baggage: 100, liability: 2000, delay: 20, repat: 3000, maxDays: 90, domestic: true, estimated: [], ...patch,
});
const user: UserInput = { age: 25, region: 'asia', country: null, days: 5, silson: 'yes', priorities: [] };
const withProducts = (...products: Product[]): Dataset => ({
  ...appData,
  products,
  terms: { b: [{ cover: 'phone', kind: 'limit', when: 'all', text: '1개당 20만원까지만 보상해요', article: '제3조', page: 1 }] },
});
const pick = (d: Dataset, u: Partial<UserInput> = {}) => recommend({ ...user, ...u }, d);

describe('상품 1개 추천', () => {
  const data = withProducts(make('a', { liability: 5000 }), make('b', { medical: 5000, delay: 50 }));

  it('고른 보장이 큰 상품을 골라요', () => {
    expect(pick(data)?.productId).toBe('b');
    expect(pick(data, { priorities: ['liability'] })?.productId).toBe('a');
  });
  it('고른 보장은 나머지를 모두 합친 것보다 크게 보거나 같아요', () => {
    const w = coverWeights({ ...user, country: 'japan', priorities: ['delay'] }, appData);
    const others = Object.entries(w).filter(([k]) => k !== 'delay').reduce((n, [, v]) => n + v, 0);
    expect(w.delay).toBeGreaterThanOrEqual(others - 1);
  });
  it('예시로 채운 큰 한도로는 추천되지 않아요', () => {
    const d = withProducts(make('a', { medical: 90000, estimated: ['medical'] }), make('b', { medical: 3000 }));
    const r = pick(d, { priorities: ['medical'] });
    expect(r?.productId).toBe('b');
    expect(r?.reasons[0].value).toBe('3천만 원');
  });
  it('보험료가 달라도 결과가 같아요', () => {
    const swap = withProducts(...data.products.map((p) => ({ ...p, base: p.id === 'b' ? 999999 : 1 })));
    expect(pick(swap)?.productId).toBe('b');
  });
  it('기간이나 나이가 안 맞는 상품은 빼고, 모두 안 맞으면 추천하지 않아요', () => {
    const d = withProducts(make('a', {}), make('b', { medical: 5000, maxDays: 30 }));
    expect(pick(d, { days: 60 })).toMatchObject({ productId: 'a', excluded: 1 });
    expect(pick(d, { days: 200 })).toBeNull();
    expect(pick(withProducts(make('axa', {})), { age: 18 })).toBeNull();
  });
  it('실손보험이 있으면 국내 의료비는 보지 않아요', () => {
    expect(coverWeights({ ...user, priorities: ['domestic'] }, appData).domestic).toBe(0);
    expect(coverWeights({ ...user, silson: 'no' }, appData).domestic).toBeGreaterThan(0);
  });
  it('약관을 읽은 상품에만 약관 조건을 붙여요', () => {
    expect(pick(data)?.terms).toHaveLength(1);
    expect(pick(data, { priorities: ['liability'] })?.terms).toEqual([]);
  });
});

describe('AI 추천 답 확인', () => {
  const data = withProducts(make('a', { liability: 5000 }), make('b', { medical: 5000, delay: null }));
  const req = recommendRequest(user, data, listProducts(user, data));
  const ev = (id: string, has: string) => req.evidence.find((e) => e.productId === id && e.text.includes(has))!.id;
  const ok = { text: '배상책임 한도가 5천만 원이에요', evidence: ev('a', '배상책임') };

  it('근거가 있는 문장만 남겨요', () => {
    const r = parseRecommendation(
      {
        productId: 'a',
        summary: '배상 걱정이 큰 여행에 맞아요',
        reasons: [ok, { text: '다른 상품의 근거예요', evidence: ev('b', '해외 의료비') }, { text: '한도가 7억 원이에요', evidence: ok.evidence }, { text: '없는 근거', evidence: 'E999' }, null],
        cautions: 'x',
      },
      req,
    );
    expect(r.reasons.map((x) => x.text)).toEqual([ok.text]);
    expect(r.cautions).toEqual([]);
  });
  it('후보에 없는 상품이나 근거 없는 답은 쓰지 않아요', () => {
    expect(() => parseRecommendation({ productId: 'zzz', reasons: [ok] }, req)).toThrow();
    expect(() => parseRecommendation(null, req)).toThrow();
  });
  it('확인하지 못한 값은 값 없이 보내고 예시라고 채우지 않아요', () => {
    expect(req.context).toContain('확인하지 못한 값: 항공 지연');
    const est = withProducts(make('a', { medical: 77770000, estimated: ['medical'] }));
    expect(recommendRequest(user, est, listProducts(user, est)).context).not.toContain('7777');
  });
});

describe('약관 조건 자료', () => {
  it('문서 정보와 쪽수가 있고, 분류가 맞아요', () => {
    for (const [id, points] of Object.entries(appData.terms)) {
      expect(appData.clauseDocs[id]).toBeDefined();
      for (const t of points!) {
        expect(appData.priorities.some((p) => p.key === t.cover)).toBe(true);
        expect(t.page).toBeGreaterThan(0);
        expect(t.text).not.toBe('');
      }
    }
  });
});
