import { describe, expect, it } from 'vitest';

import { appData, applyPicks, buildDisputes, listProducts, parseAnalysis, parseSimTurn, simulationContext, type UserInput } from '..';

const input: UserInput = { age: 22, region: 'asia', days: 7, silson: 'unknown', priorities: [] };

describe('parseAnalysis', () => {
  it('아는 값만 채우고 분류표에 없는 값은 버려요', () => {
    const a = parseAnalysis(
      { age: 25, days: 10, region: 'mars', silson: 'unknown', priorities: ['phone', 'x'], cases: [{ id: 'lost', why: '이유' }, { id: 'nope', why: '이유' }, { id: 'lost', why: '또' }], notices: [] },
      appData,
    );
    expect(a.patch).toEqual({ age: 25, days: 10, priorities: ['phone'] });
    expect(a.picks).toEqual([{ id: 'lost', why: '이유' }]);
  });
  it('범위 밖 값은 바꿔 넣지 않고 알려줘요', () => {
    const a = parseAnalysis({ age: 62, days: null, cases: [], priorities: [], notices: [] }, appData);
    expect(a.patch).toEqual({});
    expect(a.notices[0]).toContain('62세');
  });
  it('나라를 알면 지역도 맞추고, 목록에 없는 나라면 전에 고른 나라를 지워요', () => {
    const base = { cases: [], priorities: [], notices: [] };
    expect(parseAnalysis({ ...base, country: 'japan', region: null }, appData).patch).toEqual({ country: 'japan', region: 'asia' });
    expect(parseAnalysis({ ...base, country: 'x', region: 'asia' }, appData).patch).toEqual({ country: null, region: 'asia' });
  });
  it('모양이 다르면 오류예요', () => expect(() => parseAnalysis('글', appData)).toThrow());
});

describe('applyPicks', () => {
  it('고른 사례를 맨 위로 올리고, 없는 사례를 새로 넣지 않아요', () => {
    const cases = buildDisputes(appData.products[0], input, appData);
    const last = cases[cases.length - 1];
    const out = applyPicks(cases, [{ id: last.id, why: '이유' }, { id: '없는 사례', why: '이유' }]);
    expect(out).toHaveLength(cases.length);
    expect(out[0]).toMatchObject({ id: last.id, hot: true, why: '이유' });
  });
});

describe('parseSimTurn', () => {
  const issue = { title: '분실', customer: 'ㄱ', insurer: 'ㄴ' };
  it('약관에 없는 인용은 지우고, 없는 조항을 댄 주장은 빼요', () => {
    const t = parseSimTurn(
      {
        kind: 'result', message: '정리', documents: ['경찰 신고서'], before: [], unsure: '',
        issues: [
          { ...issue, clauseId: 'c_baggage', quote: '잃어버려서 생긴 손해는 보상하지 않아요' },
          { ...issue, clauseId: 'c_baggage', quote: '지어낸 문장' },
          { ...issue, clauseId: 'c_none', quote: '' },
        ],
      },
      appData,
    );
    expect(t.kind === 'result' && t.issues.map((i) => !!i.quote)).toEqual([true, false]);
  });
  it('질문은 선택지를 4개까지 받아요', () =>
    expect(parseSimTurn({ kind: 'question', message: '?', choices: ['1', '2', '3', '4', '5'] }, appData)).toMatchObject({ choices: ['1', '2', '3', '4'] }));
  it('모르는 종류는 오류예요', () => expect(() => parseSimTurn({ kind: 'x', message: 'a' }, appData)).toThrow());
});

it('simulationContext 는 예시 값을 예시라고 적어요', () => {
  const e = listProducts(input, appData).find((x) => x.product.estimated?.length);
  if (e) expect(simulationContext(e, input, appData)).toContain('예시 값');
});
