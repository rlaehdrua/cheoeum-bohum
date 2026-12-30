// AI 서버(scripts/ai-server.mjs)의 답을 앱에서 쓰기 전에 거르는 순수 함수예요.
// 모델 말을 그대로 믿지 않아요: 분류표에 없는 값은 버리고, 조항 인용은 약관 글에 정말 있을 때만 남겨요.
import type { Dataset, DisputeCase, PriorityKey, ProductEntry, RegionKey, Silson, UserInput } from './types';
import { productSummary } from './products';

/** 여행 정보 화면에서 고를 수 있는 범위 */
export const AGE_RANGE = [18, 39] as const;
export const DAYS_RANGE = [1, 365] as const;

/** 내 상황에서 특히 살펴볼 사례와 그 이유 */
export interface CasePick {
  id: string;
  why: string;
  /** 고른 나라의 위험에서 온 이유면 'country', AI가 고른 이유면 없어요. */
  from?: 'country';
}

export interface Analysis {
  /** 글에서 알아낸 여행 정보. 글에 없던 항목은 들어 있지 않아요. */
  patch: Partial<UserInput>;
  picks: CasePick[];
  /** 앱에서 다루지 못하는 내용 등 사용자에게 알릴 말 */
  notices: string[];
}

export interface SimIssue {
  title: string;
  customer: string;
  insurer: string;
  clauseId: string;
  /** 약관에서 그대로 옮긴 문장. 약관에서 못 찾으면 null */
  quote: string | null;
}

export type SimTurn =
  | { kind: 'question'; message: string; choices: string[] }
  | { kind: 'result'; message: string; issues: SimIssue[]; documents: string[]; before: string[]; unsure: string }
  | { kind: 'off_topic'; message: string };

type Raw = Record<string, unknown>;
const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const texts = (v: unknown, max: number) => (Array.isArray(v) ? v.map(text).filter(Boolean).slice(0, max) : []);
const objects = (v: unknown) => (Array.isArray(v) ? v.filter(isObject) : []);
const squash = (s: string) => s.replace(/\s+/g, '');

export function parseAnalysis(raw: unknown, data: Pick<Dataset, 'regions' | 'countries' | 'priorities' | 'disputes'>): Analysis {
  if (!isObject(raw)) throw new Error('AI 답을 읽지 못했어요');
  const patch: Partial<UserInput> = {};
  const notices = texts(raw.notices, 3);

  const number = (v: unknown, [min, max]: readonly [number, number], label: string, unit: string) => {
    if (typeof v !== 'number' || !Number.isInteger(v)) return undefined;
    if (v >= min && v <= max) return v;
    // 범위 밖 값을 가까운 값으로 바꾸면 틀린 정보가 되니, 채우지 않고 알려줘요.
    notices.push(`${label}는 ${min}~${max}${unit}만 고를 수 있어서 ${v}${unit}은 채우지 않았어요.`);
    return undefined;
  };
  const age = number(raw.age, AGE_RANGE, '나이', '세');
  const days = number(raw.days, DAYS_RANGE, '여행 기간', '일');
  if (age !== undefined) patch.age = age;
  if (days !== undefined) patch.days = days;
  if (data.regions.some((r) => r.key === raw.region)) Object.assign(patch, { region: raw.region as RegionKey, country: null });
  // 나라를 알면 지역은 그 나라의 지역으로 맞춰요.
  const country = data.countries.find((c) => c.key === raw.country);
  if (country) Object.assign(patch, { country: country.key, region: country.region });
  if (raw.silson === 'yes' || raw.silson === 'no') patch.silson = raw.silson as Silson;
  const priorities = data.priorities
    .map((p) => p.key)
    .filter((k) => Array.isArray(raw.priorities) && raw.priorities.includes(k)) as PriorityKey[];
  if (priorities.length) patch.priorities = priorities;

  const picks: CasePick[] = [];
  for (const x of objects(raw.cases)) {
    const id = text(x.id);
    const why = text(x.why);
    if (why && data.disputes.some((d) => d.id === id) && !picks.some((p) => p.id === id)) picks.push({ id, why });
  }
  return { patch, picks, notices };
}

/** AI가 고르거나 여행지 위험과 이어지는 사례를 주황색으로 강조하고 맨 위로 올려요. 이 상품에 해당하지 않는 사례를 새로 넣지는 않아요. */
export function applyPicks(cases: DisputeCase[], picks: readonly CasePick[]): DisputeCase[] {
  if (!picks.length) return cases;
  return cases
    .map((c) => {
      const pick = picks.find((p) => p.id === c.id);
      return pick ? { ...c, hot: true, why: pick.why, whyFrom: pick.from } : c;
    })
    .sort((a, b) => Number(!!b.why) - Number(!!a.why) || Number(b.hot) - Number(a.hot));
}

export function parseSimTurn(raw: unknown, data: Pick<Dataset, 'clauses'>): SimTurn {
  if (!isObject(raw)) throw new Error('AI 답을 읽지 못했어요');
  const message = text(raw.message);
  if (raw.kind === 'off_topic' && message) return { kind: 'off_topic', message };
  if (raw.kind === 'question' && message) return { kind: 'question', message, choices: texts(raw.choices, 4) };
  if (raw.kind !== 'result') throw new Error('AI 답을 읽지 못했어요');
  const issues = objects(raw.issues).flatMap((x): SimIssue[] => {
    const clause = data.clauses[text(x.clauseId)];
    const title = text(x.title);
    if (!clause || !title) return []; // 근거 조항이 없는 주장은 보여주지 않아요.
    const quote = text(x.quote);
    return [
      {
        title,
        customer: text(x.customer),
        insurer: text(x.insurer),
        clauseId: text(x.clauseId),
        quote: quote && squash(clause.text).includes(squash(quote)) ? quote : null,
      },
    ];
  });
  return { kind: 'result', message, issues, documents: texts(raw.documents, 8), before: texts(raw.before, 6), unsure: text(raw.unsure) };
}

/** AI 서버에 보내는 상품 정보. 예시로 채운 값은 예시라고 적어서, 확인된 값처럼 말하지 않게 해요. */
export function simulationContext(e: ProductEntry, input: UserInput, data: Dataset): string {
  const p = e.product;
  return [
    `상품: ${p.co} ${p.name}`,
    `여행: ${data.regions.find((r) => r.key === input.region)?.label}, ${input.days}일, ${input.age}세, 실손보험 ${{ yes: '있음', no: '없음', unknown: '모름' }[input.silson]}`,
    '상품 값:',
    ...productSummary(p, data).map((s) => `- ${s.label}: ${s.value}${s.estimated ? ' (예시 값, 이 상품에서 확인 못 함)' : ''}`),
  ].join('\n');
}
