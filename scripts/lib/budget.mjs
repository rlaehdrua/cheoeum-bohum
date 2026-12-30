// API를 부를 때마다 쓴 돈을 .cache/api-usage.jsonl 에 적고, 한도를 넘기 전에 새 호출을 막아요.
// 금액은 응답의 usage 에 아래 단가를 곱한 계산값이에요. 실제 청구액은 Claude Console에서 확인해요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MODEL = 'claude-opus-5-6';
/** 기록 전체(모든 스크립트)의 누적 한도, 달러 */
export const TOTAL_LIMIT = Number(process.env.API_BUDGET_USD ?? 290);

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ledgerPath = path.join(root, '.cache/api-usage.jsonl');

// 100만 토큰당 달러 (2026-12-30, platform.claude.com/docs/en/about-claude/pricing).
const PRICE = { input: 4, write5m: 5, write1h: 8, read: 0.2, output: 20 };
// 거절된 요청을 대체 모델이 이어받았으면 어느 단가인지 몰라서, 더 비싼 Opus 단가로 넉넉하게 계산해요.
const FALLBACK_PRICE = { input: 5, write5m: 6.25, write1h: 10, read: 0.5, output: 25 };
const SEARCH = 10 / 1000;

export class BudgetError extends Error {}

export function costOf(res) {
  const u = res.usage;
  const p = res.model === MODEL ? PRICE : FALLBACK_PRICE;
  const write = u.cache_creation_input_tokens ?? 0;
  const write1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const tokens =
    u.input_tokens * p.input +
    (write - write1h) * p.write5m +
    write1h * p.write1h +
    (u.cache_read_input_tokens ?? 0) * p.read +
    u.output_tokens * p.output;
  return tokens / 1e6 + (u.server_tool_use?.web_search_requests ?? 0) * SEARCH;
}

function readTotal(group = '') {
  if (!fs.existsSync(ledgerPath)) return 0;
  return fs
    .readFileSync(ledgerPath, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .filter((e) => e.label.startsWith(group))
    .reduce((sum, e) => sum + e.usd, 0);
}

function append(entry) {
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  fs.appendFileSync(ledgerPath, JSON.stringify({ at: new Date().toISOString(), ...entry }) + '\n');
}

let held = 0; // 진행 중인 호출에 잡아 둔 금액
export const run = { usd: 0, limit: Infinity };
export const totalSpent = readTotal;

/**
 * call() 을 한도 안에서 실행하고 비용을 적어요. reserve 는 이 호출이 쓸 수 있다고 보는 넉넉한 금액이에요.
 * 응답을 못 받은 호출은 얼마가 청구됐는지 알 수 없어서 reserve 만큼 쓴 것으로 적어요(API가 요청 자체를 거절한 4xx는 0).
 * group 을 주면 이름이 그 글자로 시작하는 기록끼리 따로 누적 한도(달러)를 둬요. 껐다 켜도 이어져요.
 */
export async function metered(label, reserve, call, { group, limit } = {}) {
  const total = readTotal();
  if (total + held + reserve > TOTAL_LIMIT) throw new BudgetError(`누적 한도 $${TOTAL_LIMIT}에 가까워서 멈췄어요 (지금까지 $${total.toFixed(2)})`);
  if (run.usd + held + reserve > run.limit) throw new BudgetError(`이번 실행 한도 $${run.limit}에 가까워서 멈췄어요 (이번에 $${run.usd.toFixed(2)})`);
  if (group && readTotal(group) + held + reserve > limit) throw new BudgetError(`${group} 누적 한도 $${limit}에 가까워서 멈췄어요`);
  held += reserve;
  try {
    const res = await call();
    const usd = costOf(res);
    run.usd += usd;
    append({ label, model: res.model, usd: Number(usd.toFixed(6)), stop: res.stop_reason, usage: res.usage });
    return res;
  } catch (e) {
    const usd = e?.status >= 400 && e.status < 500 ? 0 : reserve;
    run.usd += usd;
    append({ label, model: MODEL, usd, estimated: true, error: String(e?.message ?? e).slice(0, 300) });
    throw e;
  } finally {
    held -= reserve;
  }
}
