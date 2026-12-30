// 상품별 분쟁 사례와 "내 조건과 맞춰보면" 경고, 가입 결정 체크리스트를 만들어요.
import { evalCondition, productContext, renderParts, testCondition, type ProductContext } from './rules';
import type { DecisionSummary, Dataset, DisputeCase, DisputeRule, Outcome, Product, ProductFactKey, RealCase, UserInput } from './types';

type DisputeData = Pick<Dataset, 'disputes' | 'activities' | 'clauses' | 'outcomes' | 'products'> &
  Partial<Pick<Dataset, 'realCases'>>;

type UsableRealCase = Required<Pick<RealCase, 'headline' | 'story' | 'customer' | 'insurer' | 'outcome' | 'source'>>;

/**
 * 앱에 실제 사례로 보여줄 수 있는지: 찾았고, 출처 URL이 확인됐고, 신뢰도가 low가 아니고, 내용이 다 있어야 해요.
 * 하나라도 빠지면 샘플 문구를 그대로 써요.
 */
export function usableRealCase(c: RealCase | undefined): UsableRealCase | null {
  if (!c || c.status !== 'found' || !c.verified || c.confidence === 'low') return null;
  if (!c.headline || !c.story || !c.customer || !c.insurer || !c.outcome || !c.source?.url) return null;
  return c as UsableRealCase;
}

const FACT_LABEL: Partial<Record<ProductFactKey, string>> = {
  medical: '해외 의료비 한도',
  baggage: '휴대품 한도',
  deduct: '자기부담금',
  liability: '배상책임 한도',
  delay: '항공 지연 한도',
  repat: '의료 후송 한도',
  domestic: '국내 의료비 보장',
};

/** "이 상품이라면" 문장. 예시로 채운 값이 쓰였으면 문장 끝에 꼭 알려줘요. */
function hereText(r: DisputeRule, p: Product, ctx: ProductContext, user: UserInput, data: DisputeData): string {
  const parts = testCondition(r.showIf, ctx, user) === null ? (r.unknown ?? []) : r.here;
  const text = renderParts(parts, ctx, user, data);
  // 문장에 들어간 값과, 이 사례를 보여줄지 정한 값을 모두 살펴봐요.
  const used = JSON.stringify([r.showIf, parts]);
  const guessed = (p.estimated ?? []).filter((k) => FACT_LABEL[k] && new RegExp(`"product":"${k}"|\\{${k}[|}]`).test(used));
  if (!guessed.length) return text;
  return `${text} (${guessed.map((k) => FACT_LABEL[k]).join(', ')}: 이 상품에서 확인하지 못해 다른 보험사를 참고한 예시예요.)`;
}

/**
 * 이 상품에서 생길 수 있는 분쟁 사례. 순서는
 * 1) 내 조건에서 특히 생기기 쉬운 사례(hot)
 * 2) 이 상품에 더 특징적인 사례 (같은 사례가 해당되는 상품 수가 적을수록 앞)
 * 3) data/rules.json 에 적힌 순서
 * 상품 값을 확인하지 못해 해당되는지 모르면, 모른다고 적은 문장(unknown)이 있는 사례만 보여줘요.
 */
export function buildDisputes(p: Product, user: UserInput, data: DisputeData): DisputeCase[] {
  const ctx = productContext(p, data);
  const contexts = data.products.map((o) => productContext(o, data));
  const shared = new Map<string, number>();
  const applies = (r: DisputeRule, c: ProductContext) => testCondition(r.showIf, c, user) ?? Boolean(r.unknown);
  const cases = data.disputes
    .filter((r) => applies(r, ctx))
    .map((r): DisputeCase => {
      shared.set(r.id, contexts.filter((o) => applies(r, o)).length);
      if (!data.clauses[r.clause]) throw new Error(`분쟁 사례 ${r.id}의 근거 조항 ${r.clause}이 없어요`);
      // 실제 사례가 있으면 사례 내용(제목·경위·주장·판단·결과)을 바꾸고, "이 상품이라면"과 근거 조항은 그대로 둬요.
      const real = usableRealCase(data.realCases?.[r.id]);
      const outcomeKey: Outcome = real?.outcome ?? r.outcome;
      const outcome = data.outcomes.find((o) => o.key === outcomeKey);
      if (!outcome) throw new Error(`분쟁 사례 ${r.id}의 결과 ${outcomeKey}이 분류표에 없어요`);
      return {
        id: r.id,
        category: r.category,
        keyword: r.keyword,
        title: real?.headline ?? r.title,
        outcome: outcomeKey,
        outcomeLabel: outcome.label,
        story: real?.story ?? r.story,
        customer: real?.customer ?? r.customer,
        insurer: real?.insurer ?? renderParts(r.insurer, ctx, user, data),
        source: real?.source,
        here: hereText(r, p, ctx, user, data),
        check: r.check,
        clauseId: r.clause,
        hot: r.hotIf ? evalCondition(r.hotIf, ctx, user) : false,
      };
    });
  // Array.prototype.sort 는 안정 정렬이라 같은 순위면 rules.json 순서가 유지돼요.
  return cases.sort(
    (a, b) => Number(b.hot) - Number(a.hot) || (shared.get(a.id) ?? 0) - (shared.get(b.id) ?? 0),
  );
}

export function buildWarnings(
  p: Product,
  user: UserInput,
  data: Pick<Dataset, 'warnings' | 'activities'>,
): string[] {
  const ctx = productContext(p, data);
  return data.warnings
    .filter((w) => evalCondition(w.if, ctx, user))
    .map((w) => {
      const guessed = p.estimated?.some((k) => JSON.stringify(w.if ?? null).includes(`"product":"${k}"`));
      return guessed ? `${w.text} (예시 값 기준)` : w.text;
    });
}

/** 사례별 "확인했어요" 체크 상태로 가입 결정 준비가 됐는지 알려줘요. */
export function decisionSummary(cases: DisputeCase[], checkedIds: readonly string[]): DecisionSummary {
  const pending = cases.filter((c) => !checkedIds.includes(c.id));
  return { total: cases.length, done: cases.length - pending.length, pending, ready: pending.length === 0 };
}
