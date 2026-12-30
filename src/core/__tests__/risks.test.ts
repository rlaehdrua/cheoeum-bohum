import { describe, expect, it } from 'vitest';

import { appData, applyPicks, buildDisputes, findCountry, riskCovers, riskPicks, type UserInput } from '..';

describe('여행지 위험 데이터', () => {
  it('여행지는 20곳이고 키가 겹치지 않아요', () => {
    expect(appData.countries).toHaveLength(20);
    expect(new Set(appData.countries.map((c) => c.key)).size).toBe(20);
  });
  it('모든 위험에 내용과 출처가 있고, 보장·분쟁 유형은 앱에 있는 것이에요', () => {
    for (const c of appData.countries) {
      expect(appData.regions.some((r) => r.key === c.region)).toBe(true);
      expect(c.advisory).toMatch(/^https:\/\/0404\.go\.kr\//);
      expect(c.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(c.risks.length).toBeGreaterThanOrEqual(8);
      expect(new Set(c.risks.map((r) => r.title)).size).toBe(c.risks.length);
      for (const r of c.risks) {
        expect(r.what).not.toBe('');
        expect(r.sources.length).toBeGreaterThan(0);
        for (const x of r.sources) expect(new URL(x.url).hostname).toMatch(/(go\.kr|gov\.uk|gc\.ca|cdc\.gov|who\.int)$/);
        if (r.cover) expect(appData.priorities.some((p) => p.key === r.cover)).toBe(true);
        if (r.dispute) expect(appData.disputes.some((d) => d.id === r.dispute)).toBe(true);
      }
    }
  });
});

describe('여행지 위험 로직', () => {
  const japan = findCountry('japan', appData)!;
  it('이어지는 보장을 많은 순서로 세요', () => {
    const covers = riskCovers(japan);
    expect(covers.map((c) => c.count)).toEqual([...covers.map((c) => c.count)].sort((a, b) => b - a));
    expect(covers.reduce((n, c) => n + c.count, 0)).toBe(japan.risks.filter((r) => r.cover).length);
  });
  it('위험과 이어지는 사례를 겹치지 않게 고르고 이유를 적어요', () => {
    const picks = riskPicks(japan);
    expect(new Set(picks.map((p) => p.id)).size).toBe(picks.length);
    expect(picks.find((p) => p.id === 'delay')).toMatchObject({ from: 'country', why: '일본 여행에서 조심할 위험: 태풍과 항공 결항' });
    expect(riskPicks(undefined)).toEqual([]);
  });
  it('AI가 고른 이유가 먼저이고, 상품에 없는 사례는 넣지 않아요', () => {
    const input: UserInput = { age: 22, region: 'asia', days: 7, silson: 'unknown', priorities: [] };
    const cases = buildDisputes(appData.products[0], input, appData);
    const out = applyPicks(cases, [{ id: 'preexisting', why: 'AI 이유' }, ...riskPicks(japan)]);
    expect(out).toHaveLength(cases.length);
    expect(out.find((c) => c.id === 'preexisting')).toMatchObject({ why: 'AI 이유', whyFrom: undefined });
    expect(out[0].hot).toBe(true);
  });
});
