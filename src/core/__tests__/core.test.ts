import { describe, expect, it } from 'vitest';
import {
  buildDisputes,
  buildWarnings,
  clauseBasis,
  decisionSummary,
  ESTIMATE_NOTE,
  evalCondition,
  fillEstimates,
  fitIssues,
  listProducts,
  man,
  premium,
  priceText,
  priorityScore,
  toProducts,
  productSummary,
  renderTemplate,
  appData,
  fromRealProduct,
  type PricedProduct,
  type Product,
  type RealCase,
  type RealProduct,
  testCondition,
  type UserInput,
  usableRealCase,
  won,
} from '..';
import fixtures from './fixtures/products.json';

// 로직은 값이 다 채워진 가상 상품으로 확인해요. 실제 상품은 다시 검색하면 값이 바뀌어서 기대값으로 쓰지 않아요.
const data = { ...appData, products: fixtures.products as Product[] };

// 샘플 조건: 유럽 7일, 22세, 실손 있음
const sample: UserInput = {
  age: 22,
  region: 'europe',
  days: 7,
  silson: 'yes',
  priorities: [],
};

const byId = (id: string) => {
  const p = data.products.find((x) => x.id === id);
  if (!p) throw new Error(id);
  return p;
};
const priced = (id: string, u: UserInput = sample): PricedProduct => ({
  ...byId(id),
  price: premium(byId(id), u, data.config),
});
const ids = (id: string, u: UserInput = sample) => buildDisputes(byId(id), u, data).map((c) => c.id);

describe('챙기고 싶은 보장', () => {
  it('안 고르면 data 순서 그대로예요', () => {
    expect(listProducts(sample, data).map((e) => e.product.id)).toEqual(data.products.map((p) => p.id));
  });
  it('휴대품을 고르면 휴대품 한도가 큰 순서이고, 카드에 값을 보여줘요', () => {
    const list = listProducts({ ...sample, priorities: ['phone'] }, data);
    const values = list.map((e) => e.product.baggage ?? -1);
    expect(values).toEqual([...values].sort((a, b) => b - a));
    expect(list[0].matches).toEqual([{ key: 'phone', label: '휴대품', value: man(values[0]), estimated: false }]);
  });
  it('예시로 채운 값은 아무리 커도 순서에 쓰지 않아요', () => {
    const big = { ...byId('A'), id: 'X', baggage: 999999, estimated: ['baggage' as const] };
    const list = listProducts({ ...sample, priorities: ['phone'] }, { ...data, products: [big, ...data.products] });
    expect(list.at(-1)!.product.id).toBe('X');
    expect(list.at(-1)!.matches[0].estimated).toBe(true);
  });
  it('여러 개를 고르면 점수를 더해요', () => {
    const products = data.products;
    const chosen = data.priorities.filter((p) => p.key === 'phone' || p.key === 'medical');
    const order = listProducts({ ...sample, priorities: ['phone', 'medical'] }, data).map((e) => e.product.id);
    const scores = order.map((id) => priorityScore(products.find((p) => p.id === id)!, products, chosen));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });
});

describe('format', () => {
  it('won은 천 단위 쉼표를 붙여요', () => {
    expect(won(12250)).toBe('12,250원');
    expect(won(0)).toBe('0원');
    expect(won(1234567)).toBe('1,234,567원');
  });
  it('man은 만 원 단위를 읽기 쉽게 바꿔요', () => {
    expect(man(0)).toBe('보장 없음');
    expect(man(50)).toBe('50만 원');
    expect(man(1500)).toBe('1,500만 원');
    expect(man(5000)).toBe('5천만 원');
    expect(man(10000)).toBe('1억 원');
  });
});

describe('premium', () => {
  it('유럽 7일 22세: base × 1.25, 10원 단위 반올림', () => {
    expect(premium(byId('A'), sample, data.config)).toBe(8630); // 8625 → 8630
    expect(premium(byId('B'), sample, data.config)).toBe(12250);
    expect(premium(byId('F'), sample, data.config)).toBe(13130); // 13125 → 13130
  });
  it('기간·나이 계수를 반영해요', () => {
    const u = { region: 'asia' as const, days: 14, age: 30 };
    // 6900 × 1 × (0.45 + 0.55×2) × 1.1 = 11764.5 → 11760
    expect(premium(byId('A'), u, data.config)).toBe(11760);
  });
});

describe('fitIssues', () => {
  it('샘플 조건이면 모든 상품이 조건에 맞아요', () => {
    for (const p of data.products) expect(fitIssues(p, sample, data)).toEqual([]);
  });
  it('120일 여행: 기간·의료 후송 미달을 이유로 알려줘요', () => {
    const u: UserInput = { ...sample, days: 120 };
    expect(fitIssues(byId('A'), u, data)).toEqual([
      '최대 90일까지만 가입돼요',
      '의료 후송 보장이 부족해요 (90일 넘는 여행 예시 기준 1천만 원)',
    ]);
    expect(fitIssues(byId('F'), u, data)).toEqual([]);
    expect(fitIssues(byId('E'), u, data)).toEqual([]);
  });
});

describe('buildDisputes', () => {
  it('A: 보장이 얇은 만큼 한도·미보장 분쟁이 많고, 이 상품에만 있는 사례가 맨 위예요 (12건)', () => {
    expect(ids('A', { ...sample, silson: 'no' })).toEqual([
      'medlimit',
      'norepat',
      'nodelay',
      'leisure',
      'start',
      'lost',
      'limit',
      'preexisting',
      'claim',
      'glasses',
      'scratch',
      'borrowed',
    ]);
  });
  it('E: 세 레저를 모두 보장하고 국내 특약이 없으면 해당 사례를 안 만들어요 (9건)', () => {
    expect(ids('E', { ...sample, silson: 'no' })).toEqual([
      'nodelay',
      'start',
      'lost',
      'limit',
      'preexisting',
      'claim',
      'glasses',
      'scratch',
      'borrowed',
    ]);
  });
  it('항공 지연: 보장이 있으면 4시간 기준, 없으면 미보장 사례', () => {
    expect(ids('B')).toContain('delay');
    expect(ids('B')).not.toContain('nodelay');
    expect(ids('C')).toContain('nodelay');
    expect(ids('C')).not.toContain('delay');
  });
  it('의료 후송: 없으면 미보장, 1천만 원 미만이면 한도 초과 사례', () => {
    expect(ids('A')).toContain('norepat');
    expect(ids('C')).toContain('repatlimit');
    expect(ids('B')).not.toContain('norepat');
    expect(ids('B')).not.toContain('repatlimit');
  });
  it('내 조건에서 생기기 쉬운 사례는 주황 강조하고 맨 위로 올려요', () => {
    const cases = buildDisputes(byId('F'), sample, data);
    expect(cases.filter((c) => c.hot).map((c) => c.id)).toEqual(['duplicate']);
    // 강조 사례 다음은 일부 상품에만 있는 사례, 그다음이 모든 상품 공통 사례
    expect(cases.slice(0, 4).map((c) => c.id)).toEqual(['duplicate', 'delay', 'reroute', 'nospend']);
  });
  it('미주면 의료비 한도, 90일 넘게 머물면 의료 후송 사례가 강조돼요', () => {
    const us = buildDisputes(byId('A'), { ...sample, region: 'americas' }, data);
    expect(us.find((c) => c.id === 'medlimit')!.hot).toBe(true);
    const ex = buildDisputes(byId('C'), { ...sample, days: 120 }, data);
    expect(ex.find((c) => c.id === 'repatlimit')!.hot).toBe(true);
    // 경계값: rules.json의 90과 config.longStay.overDays가 같아야 해요
    const edge = data.config.longStay.overDays;
    const hotAt = (id: string, days: number) =>
      buildDisputes(byId(id), { ...sample, days }, data).find((c) => c.category === '의료 후송')!.hot;
    for (const id of ['A', 'C']) {
      expect(hotAt(id, edge)).toBe(false);
      expect(hotAt(id, edge + 1)).toBe(true);
    }
  });
  it('문장에 이 상품의 한도·자기부담금을 채워요', () => {
    // 샘플 문장을 확인하는 테스트라서, 실제 사례가 문장을 덮어쓰지 않게 비워요.
    const samplesOnly = { ...data, realCases: {} };
    const limit = (id: string) => buildDisputes(byId(id), sample, samplesOnly).find((c) => c.id === 'limit')!;
    expect(limit('B').insurer).toBe('물건 1개당 한도가 20만 원이라 그만큼만 인정했어요. 여기서 자기부담금 10,000원도 뺐어요.');
    expect(limit('B').here).toContain('모두 합쳐 50만 원');
    expect(limit('F').insurer).toBe('물건 1개당 한도가 20만 원이라 그만큼만 인정했어요.');
    expect(limit('F').here).toContain('이 상품은 자기부담금이 없어요.');
    const leisure = buildDisputes(byId('A'), sample, data).find((c) => c.id === 'leisure')!;
    expect(leisure.here).toBe(
      '이 상품은 스키·스노보드 중 다친 경우를 보장해요. 스쿠버다이빙, 스카이다이빙·패러글라이딩은(는) 보장하지 않아요. 약관은 보통 직업·직무·동호회 활동으로 한 위험한 레저를 빼요. 한 번 해 보는 체험도 보장되는지 가입 전에 확인해 주세요.',
    );
  });
  it('모든 사례에 근거 조항과 결과 라벨이 연결돼 있어요', () => {
    for (const p of data.products) {
      for (const c of buildDisputes(p, sample, data)) {
        expect(data.clauses[c.clauseId]).toBeDefined();
        expect(c.outcomeLabel).not.toBe('');
        expect(c.check).not.toBe('');
      }
    }
  });
});

describe('실제 분쟁 사례', () => {
  const real: RealCase = {
    status: 'found',
    verified: true,
    confidence: 'high',
    headline: '테스트용 실제 사례 제목이에요',
    story: '테스트용 경위예요.',
    customer: '테스트용 고객 주장이에요.',
    insurer: '테스트용 보험사 판단이에요.',
    outcome: 'partial',
    source: { publisher: '테스트 기관', title: '테스트 문서', caseNo: '', date: '2026-07', url: 'https://example.com/case' },
  };
  const lost = (c: RealCase) =>
    buildDisputes(byId('B'), sample, { ...data, realCases: { lost: c } }).find((x) => x.id === 'lost')!;

  it('검증된 실제 사례는 샘플 문구를 대신하고 출처가 붙어요', () => {
    const c = lost(real);
    expect(c.title).toBe('테스트용 실제 사례 제목이에요');
    expect(c.story).toBe('테스트용 경위예요.');
    expect(c.insurer).toBe('테스트용 보험사 판단이에요.');
    expect(c.outcome).toBe('partial');
    expect(c.outcomeLabel).toBe('일부만 받았어요');
    expect(c.source?.url).toBe('https://example.com/case');
    // "이 상품이라면"과 근거 조항은 그대로
    expect(c.here).toBe('해외여행보험의 휴대품 보장은 보통 도난·파손만 해당하고 분실은 빠져요.');
    expect(c.clauseId).toBe('c_baggage');
  });
  it('검증 안 됨·신뢰도 낮음·못 찾음·내용 빠짐이면 샘플을 그대로 써요', () => {
    for (const bad of [
      { ...real, verified: false },
      { ...real, confidence: 'low' as const },
      { status: 'not_found' as const },
      { ...real, story: '' },
      { ...real, source: { ...real.source!, url: '' } },
    ]) {
      expect(usableRealCase(bad)).toBeNull();
      const c = lost(bad);
      expect(c.title).toBe('잃어버린 휴대폰은 보상이 안 됐어요');
      expect(c.source).toBeUndefined();
    }
  });
  it('data/real-cases.json 에 들어 있는 사례는 유형 id가 맞고 출처 URL이 http(s)예요', () => {
    const ruleIds = new Set(data.disputes.map((d) => d.id));
    for (const [id, c] of Object.entries(data.realCases)) {
      expect(ruleIds.has(id)).toBe(true);
      if (usableRealCase(c)) expect(c.source!.url).toMatch(/^https?:\/\//);
    }
  });
});

describe('buildWarnings', () => {
  it('국내 특약 + 실손 있음 → 중복 경고', () => {
    expect(buildWarnings(byId('B'), sample, data)).toEqual(['국내 의료비 보장이 내 실손보험과 겹쳐요']);
  });
  it('실손 모름 → 확인 안내, 미주 + 의료비 낮음 → 한도 경고', () => {
    expect(buildWarnings(byId('B'), { ...sample, silson: 'unknown' }, data)).toEqual([
      '국내 의료비 보장이 있어요. 실손 가입 여부부터 확인해보세요',
    ]);
    expect(buildWarnings(byId('A'), { ...sample, region: 'americas' }, data)).toEqual([
      '미주는 병원비가 비싸요. 의료비 한도가 낮은 편이에요',
    ]);
  });
});

describe('listProducts', () => {
  it('순위를 매기지 않고 data 순서 그대로, 조건에 안 맞아도 빼지 않아요', () => {
    const u: UserInput = { ...sample, days: 120 };
    const list = listProducts(u, data);
    expect(list.map((e) => e.product.id)).toEqual(data.products.map((p) => p.id));
    expect(list.find((e) => e.product.id === 'A')!.issues).toHaveLength(2);
  });
  it('상품마다 참고 보험료·분쟁 사례·경고를 함께 돌려줘요', () => {
    const f = listProducts(sample, data).find((e) => e.product.id === 'F')!;
    expect(f.product.price).toBe(13130);
    expect(f.cases).toHaveLength(13);
    expect(f.warnings).toEqual(['국내 의료비 보장이 내 실손보험과 겹쳐요']);
  });
});

describe('clauseBasis', () => {
  it('그 보험사 약관이 있으면 그것만, 없으면 참고 약관을 모두 보여줘요', () => {
    const c = appData.clauses.c_delay;
    expect(clauseBasis(c, 'axa', appData)).toMatchObject({ own: true, sources: [{ co: 'AXA손해보험' }] });
    const other = clauseBasis(c, 'db', appData);
    expect(other.own).toBe(false);
    expect(other.sources).toHaveLength(2);
  });
  it('모든 조항에 출처와 쪽수가 있어요', () => {
    for (const c of Object.values(appData.clauses)) {
      const { sources } = clauseBasis(c, '', appData);
      expect(sources.length).toBeGreaterThan(0);
      for (const s of sources) expect(s.pages).not.toBe('');
    }
  });
});

describe('decisionSummary', () => {
  const cases = buildDisputes(byId('E'), sample, data);
  it('모든 사례를 확인해야 결정할 수 있어요', () => {
    const none = decisionSummary(cases, []);
    expect(none).toMatchObject({ total: 9, done: 0, ready: false });
    const some = decisionSummary(cases, ['start', 'lost']);
    expect(some.done).toBe(2);
    expect(some.pending.map((c) => c.id)).toEqual(['nodelay', 'limit', 'preexisting', 'claim', 'glasses', 'scratch', 'borrowed']);
    expect(decisionSummary(cases, cases.map((c) => c.id)).ready).toBe(true);
  });
  it('이 상품에 없는 사례 id는 세지 않아요', () => {
    expect(decisionSummary(cases, ['duplicate']).done).toBe(0);
  });
});

describe('productSummary', () => {
  it('한눈에 보기 10개 항목', () => {
    const s = productSummary(priced('F'), data);
    expect(s).toHaveLength(10);
    expect(s[0]).toMatchObject({ label: '참고 보험료', value: '13,130원' });
    expect(s.find((x) => x.label === '자기부담금')!.value).toBe('없음');
  });
});

describe('rules 엔진', () => {
  const ctx = { baggage: 50, covers: ['ski'], notCovers: [] as string[] };
  it('조건 연산자', () => {
    expect(evalCondition({ product: 'baggage', op: 'gt', value: 0 }, ctx, sample)).toBe(true);
    expect(evalCondition({ product: 'notCovers', op: 'empty' }, ctx, sample)).toBe(true);
    expect(
      evalCondition(
        { all: [{ user: 'silson', op: 'eq', value: 'yes' }, { user: 'region', op: 'ne', value: 'europe' }] },
        ctx,
        sample,
      ),
    ).toBe(false);
    expect(() => evalCondition({ product: 'x', op: 'bogus' as never }, ctx, sample)).toThrow();
  });
  it('템플릿: 없는 필드나 포맷이면 에러', () => {
    expect(renderTemplate('{baggage|man}', ctx, data)).toBe('50만 원');
    expect(() => renderTemplate('{nope}', ctx, data)).toThrow();
    expect(() => renderTemplate('{baggage|bad}', ctx, data)).toThrow();
  });
});

describe('데이터 무결성', () => {
  it('상품 tier·레저 키가 분류표에 있어요', () => {
    const tiers = new Set(data.tiers.map((t) => t.key));
    const acts = new Set(data.activities.map((a) => a.key));
    for (const p of data.products) {
      expect(p.tier && tiers.has(p.tier)).toBe(true);
      for (const c of p.covers ?? []) expect(acts.has(c)).toBe(true);
    }
  });
  it('상품 id가 겹치지 않아요', () => {
    const ids = data.products.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('분쟁 사례 데이터', () => {
  it('사례 id가 겹치지 않고, 근거 조항·결과가 분류표에 있어요', () => {
    const seen = new Set<string>();
    const outcomes = new Set(data.outcomes.map((o) => o.key));
    for (const d of data.disputes) {
      expect(seen.has(d.id)).toBe(false);
      seen.add(d.id);
      expect(data.clauses[d.clause]).toBeDefined();
      expect(outcomes.has(d.outcome)).toBe(true);
    }
  });
  it('키워드가 비어 있지 않고 서로 겹치지 않아요', () => {
    const keywords = data.disputes.map((d) => d.keyword);
    expect(keywords.every(Boolean)).toBe(true);
    expect(new Set(keywords).size).toBe(keywords.length);
  });
  it('모든 상품에 사례가 5건 이상 있어요', () => {
    for (const p of data.products) expect(buildDisputes(p, sample, data).length).toBeGreaterThanOrEqual(5);
  });
});

describe('실제 상품', () => {
  const none = { medical: null, baggage: null, deduct: null, liability: null, delay: null, repat: null, maxDays: null, premium: null, domestic: null };
  const fact = (value: number) => ({ value, quote: '근거', url: 'https://example.com' });
  const real = (facts: Partial<RealProduct['facts']>): RealProduct => ({
    status: 'found', co: '테스트보험', name: '해외여행보험', plan: '표준형', oneLine: '', source: 'official',
    url: 'https://example.com', fetchedAt: '2026-12-17T00:00:00Z', facts: { ...none, ...facts },
  });
  const make = (facts: Partial<RealProduct['facts']>) => fromRealProduct('t', real(facts), { official: '보험사 공식 페이지' }, data.config)!;
  const cases = (p: Product, u: UserInput = sample) => buildDisputes(p, u, { ...data, products: [p] });

  it('채우기 전: 확인한 값만 쓰고, 나머지와 보험료는 0이 아니라 "확인 필요"예요', () => {
    const p = make({ deduct: fact(10000) });
    expect(p).toMatchObject({ name: '해외여행보험 · 표준형', deduct: 10000, medical: null, base: null });
    expect(p.source).toEqual({ label: '보험사 공식 페이지', url: 'https://example.com', checkedAt: '2026-12-17' });
    const rows = Object.fromEntries(productSummary({ ...p, price: premium(p, sample, data.config) }, data).map((r) => [r.label, r.value]));
    expect(rows['자기부담금']).toBe('10,000원');
    expect(rows['참고 보험료']).toBe('확인 필요');
    expect(rows['해외 의료비']).toBe('확인 필요');
  });
  it('못 찾았거나 확인한 값이 없으면 목록에 넣지 않아요', () => {
    expect(fromRealProduct('t', { status: 'not_found' }, {}, data.config)).toBeNull();
    expect(fromRealProduct('t', real({}), {}, data.config)).toBeNull();
  });
  it('모르는 값으로는 안 맞는 점·경고를 만들지 않고, "보장 없음" 사례도 안 보여줘요', () => {
    const p = make({ deduct: fact(10000) });
    const u: UserInput = { ...sample, days: 120, region: 'americas' };
    expect(fitIssues(p, u, data)).toEqual([]);
    expect(buildWarnings(p, u, data)).toEqual([]);
    const got = cases(p, u);
    expect(got.map((c) => c.id)).not.toContain('nodelay');
    expect(got.map((c) => c.id)).not.toContain('norepat');
    expect(got.find((c) => c.id === 'medlimit')!.here).toContain('아직 확인하지 못했어요');
    expect(got.find((c) => c.id === 'limit')!.here).toContain('10,000원');
  });
  it('공시 보험료는 기준 조건(30세·7일)에서 그대로 나오고, 여행 조건에 따라 달라져요', () => {
    const p = make({ premium: fact(4000) });
    const ref = data.config.premium.reference;
    expect(premium(p, ref, data.config)).toBe(4000);
    expect(premium(p, { ...ref, region: 'europe' }, data.config)).toBe(5000); // 4000 × 1.25
    expect(priceText({ ...p, price: 3300 })).toBe('참고 보험료 약 3,300원');
  });
  it('가입 페이지 주소는 보험사 목록(insurers)에서 붙여요', () => {
    const file = {
      _meta: { insurers: [{ id: 'x', join: { url: 'https://example.com/travel', product: true } }], sources: {} },
      products: { x: real({ medical: fact(3000) }) },
    };
    expect(toProducts(file, data.config)[0].join).toEqual({ url: 'https://example.com/travel', product: true });
  });
  it('못 찾은 값은 다른 회사의 확인된 값 중 가운데 값으로 채우고 예시로 표시해요', () => {
    const mk = (id: string, facts: Partial<RealProduct['facts']>) => ({ ...make(facts), id });
    const [a, b] = fillEstimates([
      mk('a', { deduct: fact(0) }),
      mk('b', { repat: fact(500), deduct: fact(10000) }),
      mk('c', { repat: fact(3000) }),
    ]);
    expect(a.repat).toBe(500); // 두 개면 낮은 쪽
    expect(a.deduct).toBe(0); // 0은 확인한 값이라 덮어쓰지 않아요
    expect(a.estimated).toEqual(['repat']);
    expect(b.estimated).toEqual([]);
    expect(a.medical).toBeNull(); // 참고할 회사가 없으면 비워 둬요
    const rows = productSummary({ ...a, price: null }, data);
    expect(rows.find((x) => x.label === '의료 후송')).toMatchObject({ value: '500만 원', estimated: true, note: ESTIMATE_NOTE });
    const u: UserInput = { ...sample, days: 120 };
    expect(cases(a, u).find((c) => c.id === 'repatlimit')!.here).toContain('다른 보험사를 참고한 예시');
    expect(cases(b, u).find((c) => c.id === 'repatlimit')!.here).not.toContain('예시');
    expect(fitIssues(a, u, data)[0]).toContain('(예시 값 기준)');
  });
  it('조건: 모르는 값은 모름이지만, 다른 조건이 거짓이면 거짓이에요', () => {
    const unknown = { product: 'delay', op: 'gt' as const, value: 0 };
    expect(testCondition(unknown, { delay: null }, sample)).toBeNull();
    expect(testCondition({ all: [unknown, { user: 'region', op: 'eq', value: 'asia' }] }, { delay: null }, sample)).toBe(false);
  });
  it('data/real-products.json: 앱에 나오는 상품은 출처가 있고, 문장에 빈 값이 없어요', () => {
    expect(appData.products.length).toBeGreaterThan(0);
    for (const e of listProducts({ ...sample, days: 120 }, appData)) {
      expect(e.product.source!.url).toMatch(/^https:\/\//);
      expect(e.product.source!.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const c of e.cases) expect(c.here).not.toMatch(/^$|null|undefined/);
    }
  });
});
