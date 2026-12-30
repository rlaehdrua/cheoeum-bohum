// AI 추천 시험: 조건 몇 가지로 실제 답을 받아 기본 추천과 견주고, 버려진 문장을 보여줘요. 실행할 때마다 API 비용이 들어요.
//   npm run ai:eval:recommend
import { runnerImport } from 'vite';

import { recommend as byAi } from './lib/ai.mjs';
import { run } from './lib/budget.mjs';

const { module: core } = await runnerImport('./src/core/index.ts');
const { appData, listProducts, parseRecommendation, recommend: byRule, recommendRequest } = core;

const base = { age: 25, region: 'asia', country: 'japan', days: 5, silson: 'yes', priorities: [] };
const CASES = [
  {},
  { priorities: ['phone'] },
  { priorities: ['liability'] },
  { country: 'united-states', region: 'americas', days: 30, priorities: ['medical', 'repat'] },
  { country: 'switzerland', region: 'europe', days: 10, silson: 'no', priorities: ['repat'] },
  { country: 'thailand', days: 7, silson: 'no', priorities: ['medical', 'delay'] },
];
const out = await Promise.all(
  CASES.map(async (c) => {
    const user = { ...base, ...c };
    const req = recommendRequest(user, appData, listProducts(user, appData));
    const at = Date.now();
    const raw = await byAi({ context: req.context });
    const sec = ((Date.now() - at) / 1000).toFixed(0);
    const head = `${JSON.stringify(c)} 기본 ${byRule(user, appData)?.productId} · AI ${raw.productId} (${sec}초)`;
    try {
      const a = parseRecommendation(raw, req);
      const kept = [...a.reasons, ...a.cautions].map((x) => x.text);
      const lost = [...raw.reasons, ...raw.cautions].map((x) => x.text).filter((t) => !kept.includes(t));
      return [head, `  ${a.summary || `(요약 버림) ${raw.summary}`}`, ...a.reasons.map((x) => `  + ${x.text}  <${x.evidence.text}>`), ...a.cautions.map((x) => `  - ${x.text}  <${x.evidence.text}>`), ...lost.map((t) => `  버림: ${t}`)].join('\n');
    } catch (e) {
      return `${head}\n  실패: ${e.message} ${JSON.stringify(raw)}`;
    }
  }),
);
console.log(out.join('\n\n'));
console.log(`\n이번에 $${run.usd.toFixed(2)}`);
