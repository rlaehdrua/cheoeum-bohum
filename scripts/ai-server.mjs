// 입력정보 분석·분쟁 시뮬레이션용 로컬 서버(시험판). npm start / npm run web 이 같이 켜요.
//   npm run ai   이 서버만 켜요. 상품 정보 업데이트 비용 없이 시험할 때 npx expo start --web 과 같이 써요.
//
// API 키는 이 서버만 읽어요. 사용자가 쓴 글은 저장하지도 출력하지도 않아요 (비용 기록에는 토큰 수만 남아요).
import http from 'node:http';

import Anthropic from '@anthropic-ai/sdk';

import { AI_LIMIT, analyze, recommend, simulate } from './lib/ai.mjs';
import { BudgetError } from './lib/budget.mjs';

const HOST = '127.0.0.1';
const PORT = Number(process.env.AI_PORT ?? 8788);
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const MAX_BODY = 60000;
const MAX_TEXT = 1000;
const MAX_TURNS = 7; // 설명 1 + 질문·대답 3번

const short = (v, max = MAX_TEXT) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const ROUTES = {
  '/ai/analyze': { run: analyze, ok: (b) => short(b.text) },
  '/ai/recommend': { run: recommend, ok: (b) => short(b.context, 15000) },
  '/ai/simulate': {
    run: simulate,
    ok: (b) =>
      short(b.context, 4000) &&
      Array.isArray(b.transcript) &&
      b.transcript.length % 2 === 1 &&
      b.transcript.length <= MAX_TURNS &&
      b.transcript.every((t, i) => t?.role === (i % 2 ? 'ai' : 'user') && short(t.text)),
  },
};

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) return null;
    chunks.push(c);
  }
  try {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return body && typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

function userMessage(e) {
  if (e instanceof BudgetError) return '시험판에 정해 둔 사용 한도를 다 써서 AI 기능을 멈췄어요.';
  if (e instanceof Anthropic.RateLimitError) return '요청이 몰렸어요. 잠시 뒤에 다시 해 주세요.';
  return 'AI 답을 받지 못했어요. 잠시 뒤에 다시 해 주세요.';
}

export function startAiServer() {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.log('AI 기능은 꺼져 있어요. .env.local 에 ANTHROPIC_API_KEY 가 없어요.');
    return;
  }
  const server = http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && !LOCAL.test(origin)) return res.writeHead(403).end();
    const headers = {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      vary: 'origin',
      ...(origin ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type' } : {}),
    };
    const send = (status, body) => res.writeHead(status, headers).end(JSON.stringify(body));
    if (req.method === 'OPTIONS') return res.writeHead(204, headers).end();
    if (req.method === 'GET' && req.url === '/ai') return send(200, { ok: true });
    const route = req.method === 'POST' ? ROUTES[req.url] : undefined;
    if (!route) return send(404, { error: '없는 주소예요' });
    try {
      const body = await readJson(req);
      if (!body || !route.ok(body)) return send(400, { error: `글은 ${MAX_TEXT}자까지 쓸 수 있어요.` });
      return send(200, await route.run(body));
    } catch (e) {
      console.log(`AI 요청 실패: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
      return send(e instanceof BudgetError ? 503 : 502, { error: userMessage(e) });
    }
  });
  server.on('error', (e) => console.log(e.code === 'EADDRINUSE' ? `AI 서버가 이미 켜져 있어요 (포트 ${PORT}).` : `AI 서버를 켜지 못했어요: ${e.message}`));
  server.listen(PORT, HOST, () => console.log(`AI 서버(시험판): http://${HOST}:${PORT} · 누적 한도 $${AI_LIMIT}`));
}

if (process.argv.includes('--run')) startAiServer();
