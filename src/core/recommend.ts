// 내 조건에 가장 잘 맞는 상품 1개를 골라요.
// 확인된 한도만 점수에 넣어요. 예시로 채운 값과 모르는 값은 0점이고, 보험료는 점수에 넣지 않아요.
// AI가 고른 답(scripts/lib/ai.mjs 의 recommend)도 여기서 근거를 확인한 뒤에만 써요.
import { coverageRows, about, levelText, type CoverageRow } from './coverage';
import { man } from './format';
import { fitIssues } from './products';
import { findCountry } from './risks';
import type { Dataset, Priority, PriorityKey, Product, ProductEntry, TermsPoint, UserInput } from './types';

export interface RecommendReason {
  key: PriorityKey;
  label: string;
  /** 이 상품의 확인된 값 */
  value: string;
  text: string;
}

export interface Recommendation {
  productId: string;
  reasons: RecommendReason[];
  /** 실제로 든 금액에 한도가 모자랄 수 있는 보장 */
  low: string[];
  /** 중요하게 봤지만 값을 확인하지 못한 보장 */
  unknown: string[];
  /** 이 상품 약관에서 알아둘 조건. 약관 전문을 읽은 상품에만 있어요. */
  terms: TermsPoint[];
  /** 견준 상품 수와 조건에 안 맞아 뺀 상품 수 */
  compared: number;
  excluded: number;
}

/** 확인된 값. 예시로 채운 값과 모르는 값은 null */
function confirmed(p: Product, pr: Priority): number | null {
  const v = p[pr.fact];
  return v === null || p.estimated?.includes(pr.fact) ? null : Number(v);
}

/** 보장마다 얼마나 중요하게 볼지. 고른 보장이 가장 크고, 여행지 위험과 이어지면 더해요. */
export function coverWeights(user: UserInput, data: Dataset): Record<PriorityKey, number> {
  const w = data.config.recommend.weights;
  const risks = findCountry(user.country, data)?.risks ?? [];
  return Object.fromEntries(
    data.priorities.map((p) => {
      const chosen = user.priorities.includes(p.key) ? w.chosen : 0;
      // 국내 의료비는 실손보험이 없을 때만 기본으로 봐요 (있으면 겹쳐요).
      if (p.key === 'domestic') return [p.key, user.silson === 'yes' ? 0 : chosen + (user.silson === 'no' ? w.base : 0)];
      return [p.key, chosen + (p.key === 'medical' ? w.medical : w.base) + (risks.some((r) => r.cover === p.key) ? w.risk : 0)];
    }),
  ) as Record<PriorityKey, number>;
}

/** 가입할 수 있는 조건인지. 나이는 상품 안내에서 확인한 것만 봐요. */
export function eligible(p: Product, user: UserInput, data: Dataset): boolean {
  return user.age >= (data.config.recommend.minAge[p.id] ?? 0) && fitIssues(p, user, data).length === 0;
}

function termsFor(id: string, user: UserInput, data: Dataset): TermsPoint[] {
  return (data.terms[id] ?? []).filter(
    (t) => (t.when !== 'long' || user.days > data.config.recommend.longDays) && (t.when !== 'silson' || user.silson !== 'no'),
  );
}

function candidates(user: UserInput, data: Dataset): Product[] {
  return data.products.filter((p) => eligible(p, user, data) && data.priorities.some((pr) => pr.key !== 'domestic' && confirmed(p, pr) !== null));
}

/** 조건에 맞고 확인된 한도가 있는 상품 가운데 1개. 없으면 null */
export function recommend(user: UserInput, data: Dataset): Recommendation | null {
  const weights = coverWeights(user, data);
  const pool = candidates(user, data);
  const best = Object.fromEntries(data.priorities.map((pr) => [pr.key, Math.max(0, ...pool.map((p) => confirmed(p, pr) ?? 0))]));
  const share = (p: Product, pr: Priority) => (best[pr.key] ? (confirmed(p, pr) ?? 0) / best[pr.key] : 0);
  const score = (p: Product) => data.priorities.reduce((sum, pr) => sum + weights[pr.key] * share(p, pr), 0);
  // 안정 정렬이라 점수가 같으면 data 순서예요.
  const top = [...pool].sort((a, b) => score(b) - score(a))[0];
  if (!top) return null;
  return { ...explain(top, pool, user, data, weights, best), compared: pool.length, excluded: data.products.filter((p) => !eligible(p, user, data)).length };
}

function explain(p: Product, pool: Product[], user: UserInput, data: Dataset, weights: Record<PriorityKey, number>, best: Record<string, number>): Omit<Recommendation, 'compared' | 'excluded'> {
  const rows = new Map(coverageRows(p, user, data).map((r) => [r.key, r]));
  const important = [...data.priorities].filter((pr) => weights[pr.key] > 0).sort((a, b) => weights[b.key] - weights[a.key]);
  const ties = (pr: Priority, v: number) => pool.filter((o) => o !== p && confirmed(o, pr) === v).length;
  const isLow = (r?: CoverageRow) => r?.level === 0;
  const reasons = important
    .flatMap((pr): (RecommendReason & { rank: number })[] => {
      const v = confirmed(p, pr);
      if (!v) return [];
      const row = rows.get(pr.key);
      const isBest = v === best[pr.key];
      const reach = row && !isLow(row) ? levelText(row) : null;
      const chosen = user.priorities.includes(pr.key);
      if (!isBest && !reach && !chosen) return [];
      const text = pr.key === 'domestic' ? '귀국 후 국내 치료도 보장해요' : [isBest && `확인된 상품 중 가장 커요${ties(pr, v) ? ` (다른 ${ties(pr, v)}곳과 같아요)` : ''}`, reach && `실제 금액으로 ${reach} 닿아요`].filter(Boolean).join(' · ');
      return [{ key: pr.key, label: pr.short, value: pr.key === 'domestic' ? '있음' : man(v), text: text || '고른 보장이 들어 있어요', rank: weights[pr.key] * (v / best[pr.key]) }];
    })
    .sort((a, b) => b.rank - a.rank)
    .slice(0, 3)
    .map(({ rank: _, ...r }) => r);
  const points = termsFor(p.id, user, data).filter((t) => t.kind !== 'plus' && t.when !== 'leisure');
  return {
    productId: p.id,
    reasons,
    low: important.filter((pr) => isLow(rows.get(pr.key))).map((pr) => pr.short),
    unknown: important.filter((pr) => confirmed(p, pr) === null).map((pr) => pr.short),
    // 중요한 보장마다 하나씩, 최대 3개. 파일 안에서 중요한 조건이 먼저예요.
    terms: important.flatMap((pr) => points.find((t) => t.cover === pr.key) ?? []).slice(0, 3),
  };
}

// ── AI 추천 ───────────────────────────────────────────────

export interface Evidence {
  id: string;
  productId: string;
  text: string;
}

export interface RecommendRequest {
  context: string;
  evidence: Evidence[];
}

/** AI에 보낼 내 조건과 후보 상품. 근거마다 번호를 붙여서, 답이 어느 근거를 썼는지 확인할 수 있게 해요. */
export function recommendRequest(user: UserInput, data: Dataset, entries: ProductEntry[]): RecommendRequest {
  const evidence: Evidence[] = [];
  const add = (productId: string, text: string) => {
    const id = `E${evidence.length + 1}`;
    evidence.push({ id, productId, text });
    return `[${id}] ${text}`;
  };
  const country = findCountry(user.country, data);
  const why = [...new Set(entries.flatMap((e) => e.cases.filter((c) => c.why).map((c) => `${c.keyword}: ${c.why}`)))].slice(0, 6);
  const costs = coverageRows(null, user, data).filter((r) => r.common || r.serious);
  const lines = [
    '# 고객 조건',
    `여행지 ${country?.label ?? data.regions.find((r) => r.key === user.region)?.label}, ${user.days}일, ${user.age}세, 실손보험 ${{ yes: '있음', no: '없음', unknown: '모름' }[user.silson]}`,
    `챙기고 싶은 보장: ${data.priorities.filter((p) => user.priorities.includes(p.key)).map((p) => p.short).join(', ') || '고르지 않음'}`,
    ...why.map((w) => `- 살펴볼 점: ${w}`),
    '# 실제로 든 금액 (가운데 값)',
    ...costs.map((r) => `- ${r.label}: ${[r.common && `${r.names[0]} ${about(r.common.max)}`, r.serious && `${r.names[1]} ${about(r.serious.max)}`].filter(Boolean).join(', ')}`),
    '# 후보 상품',
  ];
  for (const p of candidates(user, data)) {
    lines.push(`## ${p.id}: ${p.co} ${p.name}`);
    const missing: string[] = [];
    for (const pr of data.priorities) {
      const v = confirmed(p, pr);
      if (v === null) missing.push(pr.short);
      else lines.push(add(p.id, `${pr.short} ${pr.key === 'domestic' ? (v ? '보장 있음' : '보장 없음') : `한도 ${man(v)}`}`));
    }
    if (missing.length) lines.push(`확인하지 못한 값: ${missing.join(', ')}`);
    const points = termsFor(p.id, user, data);
    if (!points.length) lines.push('약관 전문은 아직 읽지 못했음');
    const covers = new Map(data.priorities.map((pr) => [pr.key, pr.short]));
    for (const t of points) lines.push(add(p.id, `약관(${covers.get(t.cover)}): ${t.text}`));
  }
  return { context: lines.join('\n'), evidence };
}

export interface AiRecommendation {
  productId: string;
  summary: string;
  reasons: { text: string; evidence: Evidence }[];
  cautions: { text: string; evidence: Evidence }[];
}

/** 숫자와 단위를 붙여서 뽑아요. "7일"이 있다고 "7억 원"이 맞는 말이 되지는 않아요. */
const numbers = (s: string) => s.replace(/[,\s]/g, '').match(/\d+(\.\d+)?(천만|백만|[가-힣%])?/g) ?? [];

/** AI 답에서 근거가 확인된 문장만 남겨요. 후보에 없는 상품이거나 확인된 이유가 하나도 없으면 오류로 봐요. */
export function parseRecommendation(raw: unknown, req: RecommendRequest): AiRecommendation {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const productId = String(r.productId ?? '');
  const known = new Set(numbers(req.context));
  // 받은 자료에 없는 숫자를 말하면 버려요.
  const grounded = (s: string) => numbers(s).every((n) => known.has(n));
  const pick = (list: unknown, max: number) =>
    (Array.isArray(list) ? list : [])
      .flatMap((x: { text?: unknown; evidence?: unknown } | null) => {
        const text = typeof x?.text === 'string' ? x.text.trim() : '';
        const evidence = req.evidence.find((e) => e.id === x?.evidence && e.productId === productId);
        return text && evidence && grounded(text) ? [{ text, evidence }] : [];
      })
      .slice(0, max);
  const reasons = pick(r.reasons, 3);
  if (!reasons.length) throw new Error('AI가 고른 이유의 근거를 확인하지 못했어요. 위 추천을 봐 주세요.');
  const summary = typeof r.summary === 'string' && grounded(r.summary) ? r.summary.trim() : '';
  return { productId, summary, reasons, cautions: pick(r.cautions, 3) };
}
