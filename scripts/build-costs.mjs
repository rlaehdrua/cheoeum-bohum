// .cache/research/cost-*.json 에서 검수를 통과한 실제 금액만 골라 나라끼리 같은 기준으로 다시 나누고(Claude API) 원화로 바꿔 data/travel-costs.json 을 만들어요. 나눈 결과는 .cache 에 남아서 자료가 그대로면 비용이 들지 않아요.
//   npm run research -- --limit 5 --jobs cost:일본   →   npm run build:costs
import fs from 'node:fs';
import path from 'node:path';

import Anthropic from '@anthropic-ai/sdk';

import { metered, MODEL, run, totalSpent } from './lib/budget.mjs';
import { root } from './lib/products.mjs';

const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const { countries } = read('data/travel-risks.json');
/** 원문과 맞지만 앱에 넣지 않는 금액과 그 이유 (주제|상황) */
const DROP = read('scripts/lib/cost-drops.json');
const COMMON = { phone: '휴대품', delay: '항공지연', liability: '배상책임' };

const rateSource = 'https://open.er-api.com/v6/latest/KRW';
const live = await (await fetch(rateSource)).json();
if (live.result !== 'success') throw new Error('환율을 받지 못했어요');
const ratesAt = new Date(live.time_last_update_utc).toISOString().slice(0, 10);
const krw = (amount, currency) => {
  const r = currency === 'KRW' ? 1 : live.rates[currency];
  if (!r) throw new Error(`모르는 통화: ${currency}`);
  return amount / r;
};

run.limit = 8;
const client = new Anthropic();
const tierPath = path.join(root, '.cache/research/cost-tiers.json');
const tiers = fs.existsSync(tierPath) ? JSON.parse(fs.readFileSync(tierPath, 'utf8')) : {};
const keyOf = (topic, x) => [topic, x.cover, x.situation, x.amountMin, x.amountMax, x.url].join('|');

/** 금액마다 같은 기준으로 단계를 다시 정하고, 화면에 보일 짧은 이름과 기관 이름을 한국어로 적어요. */
async function classify(topic) {
  const f = `.cache/research/cost-${topic}.json`;
  if (!fs.existsSync(path.join(root, f))) return;
  const items = (read(f).result?.costs ?? []).filter((x) => x.usable && !tiers[keyOf(topic, x)]);
  if (!items.length) return;
  const str = { type: 'string' };
  const props = { index: { type: 'integer' }, here: { type: 'boolean' }, whole: { type: 'boolean' }, scale: { type: 'string', enum: ['common', 'serious'] }, label: str, publisher: str, reason: str };
  const res = await metered(`비용 분류 ${topic}`, 0.6, () =>
    client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 12000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'medium', format: { type: 'json_schema', schema: { type: 'object', additionalProperties: false, required: ['items'], properties: { items: { type: 'array', items: { type: 'object', additionalProperties: false, required: Object.keys(props), properties: props } } } } } },
        system: `여행 중 실제로 든 금액 목록을 나라가 달라도 같은 기준으로 나눠요. 주어진 내용만 보고 정해요.
- here: 주제가 나라 이름이면, 그 나라에서 치료받거나 그 나라에서 출발한 이송의 금액일 때만 true. 이웃 나라에서 든 돈, 여러 나라를 합친 통계, 어느 나라인지 알 수 없는 금액은 false. 주제가 나라가 아니면 true.
- whole: 그 일에 든 돈의 전부에 가까우면 true. 접수비·진찰료·검사비·하루 병실료·선납금처럼 일부만이거나, 여러 사람 합계, 미납 청구 총액처럼 견주기 어려운 금액, 보험금 중앙값·평균처럼 한 가지 일이 아닌 통계 가운데 무엇의 평균인지 모호한 것은 false.
- 현지 구조 헬기나 구급차처럼 본국 이송이 아닌 이동만의 요금은 repat 이라도 whole 을 false 로 해요.
- scale: medical 은 입원이나 수술이 없으면 common, 있으면 serious. repat 은 모두 serious. delay 는 1박 이하로 쓴 돈이면 common, 2박 이상이면 serious. phone 은 수리비면 common, 새로 사는 값이면 serious. liability 는 물건 하나나 가벼운 피해면 common, 여러 객실 침수나 사람이 크게 다쳤으면 serious.
- label: 무슨 일인지 한국어 18자 안의 명사구. 나라 이름은 빼요. 치료와 이송이 함께면 그렇게 적어요.
- publisher: 기관 이름을 한국어로. 한국어 이름이 없으면 소리대로 적어요.
- reason: here 나 whole 이 false 인 까닭만 한 문장. true 면 비워요.
- 모든 항목을 다뤄요.`,
        messages: [{ role: 'user', content: `주제: ${topic}\n${JSON.stringify(items.map(({ cover, situation, amountMin, amountMax, currency, per, kind, publisher, quote, reason }, index) => ({ index, cover, situation, amountMin, amountMax, currency, per, kind, publisher, quote, reason })), null, 1)}` }],
      })
      .finalMessage(),
  );
  if (res.stop_reason !== 'end_turn') throw new Error(`분류 ${topic}: ${res.stop_reason}`);
  for (const { index, ...t } of JSON.parse(res.content.filter((b) => b.type === 'text').map((b) => b.text).join('')).items) if (items[index]) tiers[keyOf(topic, items[index])] = t;
}
const topics = [...Object.values(COMMON), ...countries.map((c) => c.label)];
await Promise.all(Array.from({ length: 6 }, async () => { while (topics.length) await classify(topics.shift()); }));
fs.writeFileSync(tierPath, JSON.stringify(tiers, null, 1) + '\n');

function load(topic, covers) {
  const f = `.cache/research/cost-${topic}.json`;
  if (!fs.existsSync(path.join(root, f))) return []; // 아직 조사하지 않은 여행지
  const file = read(f);
  return (file.result?.costs ?? [])
    .filter((x) => x.usable && covers.includes(x.cover) && !DROP[`${topic}|${x.situation}`])
    .map((x) => ({ x, t: tiers[keyOf(topic, x)] }))
    .filter(({ t }) => t?.whole && t.here)
    .map(({ x, t }) => ({
      cover: x.cover,
      scale: t.scale,
      situation: t.label,
      /** 만 원 */
      min: Math.max(1, Math.round(krw(x.amountMin, x.currency) / 10000)),
      max: Math.max(1, Math.round(krw(x.amountMax, x.currency) / 10000)),
      original: `${[...new Set([x.amountMin, x.amountMax])].map((n) => n.toLocaleString('en-US')).join('~')} ${x.currency}`,
      per: x.per,
      kind: x.kind,
      year: x.year,
      source: { publisher: t.publisher, date: x.date, url: x.url, quote: x.quote },
    }))
    .sort((a, b) => a.max - b.max);
}

const out = {
  _meta: {
    note: '실제로 든 금액이에요. AI가 찾고, 인용문이 원문에 있는지 프로그램으로 대조하고, 다른 호출에서 원문과 견준 것만 넣었어요. 사람 검수는 아직이에요. scripts/build-costs.mjs 가 만들어요. min·max 는 만 원이에요.',
    ratesAt,
    rateSource,
    checkedAt: new Date().toISOString().slice(0, 10),
  },
  common: Object.entries(COMMON).flatMap(([cover, topic]) => load(topic, [cover])),
  countries: Object.fromEntries(countries.map((c) => [c.key, load(c.label, ['medical', 'repat'])])),
};
fs.writeFileSync(path.join(root, 'data/travel-costs.json'), JSON.stringify(out, null, 2) + '\n');
for (const [k, l] of [['공통', out.common], ...Object.entries(out.countries)]) console.log(k, l.length, l.map((x) => `${x.cover[0]}${x.scale[0]}${x.per === 'day' ? '(일)' : ''} ${x.situation} ${x.max}만`).join(' / '));
console.log(`\n이번에 $${run.usd.toFixed(2)} · 누적 $${totalSpent().toFixed(2)}`);
