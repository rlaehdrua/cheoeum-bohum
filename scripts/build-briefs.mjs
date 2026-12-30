// 긴 글을 화면에 먼저 보일 짧은 요지로 줄여 data/briefs.json 에 저장해요. 새 사실을 찾는 게 아니라 이미 있는 글만 줄여요.
//   npm run build:briefs                 바뀐 글만 (원문이 그대로면 API를 부르지 않아요)
//   npm run build:briefs -- --force      전부 다시
// 줄인 글은 다른 호출에서 원문과 뜻이 같은지 대조하고, 두 번 걸리면 넣지 않아요(화면은 원래 글을 보여줘요).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import Anthropic from '@anthropic-ai/sdk';

import { metered, MODEL, run, totalSpent } from './lib/budget.mjs';
import { root } from './lib/products.mjs';

const client = new Anthropic();
const force = process.argv.includes('--force');
run.limit = Number(process.env.BRIEF_LIMIT_USD ?? 15);
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const rules = read('data/rules.json').disputes;
const real = read('data/real-cases.json').cases;
const { clauses } = read('data/clauses.json');
const { products } = read('data/real-products.json');
const { countries } = read('data/travel-risks.json');
const out = path.join(root, 'data/briefs.json');
const old = fs.existsSync(out) ? read('data/briefs.json') : {};

const str = (description) => ({ type: 'string', description });
/** 종류마다: 줄일 원문, 만들 칸과 글자 수 한도 */
const GROUPS = {
  cases: {
    items: rules.map((r) => {
      const c = real[r.id]?.status === 'found' ? real[r.id] : null;
      return [r.id, c ? { title: c.headline, story: c.story, customer: c.customer, insurer: c.insurer } : { title: r.title, story: r.story, customer: r.customer, insurer: r.insurer.filter((p) => !p.if).map((p) => p.text).join(' ') }];
    }),
    fields: {
      happened: [30, '무슨 일이 있었는지. 예: 숙소 근처 상점에서 휴대폰을 잃어버렸어요'],
      why: [34, '보험금을 못 받거나 덜 받은(받은) 까닭. 예: 도난을 증명하지 못하면 분실로 봐요'],
    },
  },
  checks: {
    items: rules.map((r) => [r.id, { check: r.check, category: r.category }]),
    fields: { todo: [24, '가입 전에 기억할 한 가지. "~해요" 말투. 예: 도난이면 경찰 신고서를 받아요'] },
  },
  clauses: {
    items: Object.entries(clauses).map(([id, c]) => [id, { title: c.title, text: c.text }]),
    fields: {
      yes: [32, '보상하는 것. 원문에 없으면 빈 문자열'],
      no: [32, '보상하지 않는 것. 원문에 없으면 빈 문자열'],
      condition: [32, '금액 한도·시간·서류 같은 조건. 원문에 없으면 빈 문자열'],
    },
  },
  products: {
    items: Object.entries(products).filter(([, p]) => p?.oneLine).map(([id, p]) => [id, { oneLine: p.oneLine }]),
    fields: { point: [26, '이 상품에서만 눈에 띄는 점 하나. 명사로 끝내요. 예: 출국 지연 시 정액 보험금 특약. 어느 해외여행보험에나 있는 내용뿐이면 빈 문자열'] },
  },
  ...Object.fromEntries(
    countries.map((c) => [
      `risks:${c.key}`,
      {
        items: c.risks.map((r) => [r.title, { title: r.title, what: r.what, advice: r.advice }]),
        fields: { what: [36, '여행자가 알아야 할 위험의 핵심 하나. 지난 일이면 그 시기를 남겨요'], todo: [28, '준비할 것 하나'] },
      },
    ]),
  ),
};

const RULES = `한국어 "~해요" 말투로 아주 짧게 써요. 이모지, 느낌표, 따옴표 장식은 쓰지 않아요.
- 원문에 있는 내용만 써요. 뜻을 넓히거나 단정을 세게 하지 않아요. "보통", "할 수 있어요" 같은 조건은 뜻이 달라지면 남겨요.
- 보험 판단이 뒤집힐 수 있는 조건(경찰 신고, 4시간, 1개당 20만 원, 직업·동호회 활동, 특약 가입 등)은 빼지 않아요.
- 겁을 주는 말, 가입을 부추기는 말을 쓰지 않아요.`;
const object = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });

async function ask(label, system, content, schema, effort) {
  const res = await metered(label, 0.6, () =>
    client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 20000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort, format: { type: 'json_schema', schema } },
        system,
        messages: [{ role: 'user', content }],
      })
      .finalMessage(),
  );
  if (res.stop_reason !== 'end_turn') throw new Error(`${label}: ${res.stop_reason}`);
  return JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join('')).items;
}

async function build(name, { items, fields }) {
  const hash = (src) => crypto.createHash('sha256').update(JSON.stringify([src, fields])).digest('hex').slice(0, 12);
  const kept = {};
  let todo = [];
  for (const [id, src] of items) {
    const prev = old[name]?.[id];
    if (!force && prev?.hash === hash(src)) kept[id] = prev;
    else todo.push({ id, src });
  }
  const shape = object({ items: { type: 'array', items: object({ id: str('원문 항목의 id 그대로'), ...Object.fromEntries(Object.entries(fields).map(([k, [n, d]]) => [k, str(`${d}. 띄어쓰기 포함 ${n}자 안`)])) }) } });
  const checkShape = object({ items: { type: 'array', items: object({ id: str('id'), ok: { type: 'boolean' }, reason: str('한 문장') }) } });
  for (let round = 1; todo.length && round <= 3; round++) {
    const drafts = await ask(`요지 ${name} ${round}`, `보험 앱에 있는 글을 고객이 3초 안에 이해할 한 줄로 줄여요.\n${RULES}`, JSON.stringify(todo, null, 1), shape, 'medium');
    const pairs = todo.map((t) => ({ ...t, brief: drafts.find((d) => d.id === t.id) })).filter((t) => t.brief);
    const verdicts = await ask(
      `요지 ${name} 대조${round}`,
      `앱의 긴 글(src)과 줄인 글(brief)을 견줘요. 줄인 글만 읽은 고객이 원문과 다르게 이해할 수 있으면 ok 가 아니에요.\n- 원문에 없는 내용, 더 세진 단정, 보험 판단을 바꾸는 조건이 빠진 것을 잡아요.\n- 덜 중요한 세부가 빠진 것은 괜찮아요. 빈 칸은 원문에 정말 그 내용이 없을 때만 괜찮아요.\n- 뜻이 안 통하는 어색한 한국어도 ok 가 아니에요.`,
      JSON.stringify(pairs, null, 1), checkShape, 'medium',
    );
    const next = [];
    for (const t of todo) {
      const brief = pairs.find((p) => p.id === t.id)?.brief;
      const v = verdicts.find((x) => x.id === t.id);
      const long = brief && Object.entries(fields).filter(([k, [n]]) => brief[k].length > n + 4).map(([k, [n]]) => `${k}: ${n}자를 넘었어요`);
      if (brief && v?.ok && !long.length) {
        const { id, ...text } = brief;
        kept[id] = { ...text, hash: hash(t.src) };
      } else next.push({ id: t.id, src: t.src, before: brief, problem: [v?.ok === false && v.reason, ...(long ?? [])].filter(Boolean).join(' / ') });
    }
    todo = next;
  }
  console.log(`· ${name}: ${Object.keys(kept).length}/${items.length}${todo.length ? ` · 뺀 것: ${todo.map((t) => `${t.id}(${t.problem})`).join(', ')}` : ''}`);
  // 원문 순서대로 저장해요.
  return Object.fromEntries(items.flatMap(([id]) => (kept[id] ? [[id, kept[id]]] : [])));
}

const names = Object.keys(GROUPS);
const result = {};
const queue = [...names];
const failed = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const name = queue.shift();
      try {
        result[name] = await build(name, GROUPS[name]);
      } catch (e) {
        failed.push(name);
        if (old[name]) result[name] = old[name];
        console.log(`· ${name}: 실패 - ${e.message}`);
      }
    }
  }),
);
fs.writeFileSync(
  out,
  JSON.stringify(
    { _meta: { note: '화면에 먼저 보이는 짧은 요지예요. AI가 원래 글을 줄였고, 다른 호출에서 원문과 대조한 것만 넣었어요. 사람 검수는 아직이에요. scripts/build-briefs.mjs 가 만들어요.', model: MODEL }, ...Object.fromEntries(names.filter((n) => result[n]).map((n) => [n, result[n]])) },
    null, 2,
  ) + '\n',
);
console.log(`\n이번에 $${run.usd.toFixed(2)} · 누적 $${totalSpent().toFixed(2)}`);
if (failed.length) process.exitCode = 1;
