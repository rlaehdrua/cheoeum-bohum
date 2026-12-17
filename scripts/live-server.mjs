// 앱에 최신 상품 정보를 실시간으로 보내는 로컬 서버예요.
//
//   npm run live
//
// 앱이 열리면 GET /products 를 부르고, 마지막 확인이 LIVE_TTL_HOURS(기본 6시간)보다 오래됐으면 그때 다시 확인해요.
// 보험사 하나가 끝날 때마다 바로 반영돼서, 앱 화면이 차례로 바뀌어요. 앱의 "지금 다시 확인"은 POST /refresh 예요.
//
// API 키는 이 서버만 읽어요. 앱에는 결과만 보내서 키가 노출되지 않아요.
// 확인할 때마다 API 비용이 들어서, 다른 웹사이트가 부르지 못하게 막고 다시 확인은 10분에 한 번만 받아요.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

import { dataPath, explain, fetchProduct, missingSetup, root, usage } from './lib/products.mjs';

const PORT = Number(process.env.LIVE_PORT ?? 8787);
const HOST = process.env.LIVE_HOST ?? '127.0.0.1';
const TTL = Number(process.env.LIVE_TTL_HOURS ?? 6) * 3600e3;
const MIN_GAP = 10 * 60e3;
const cachePath = path.join(root, '.cache/live-products.json');
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

const problem = missingSetup();
if (problem) {
  console.error(problem);
  process.exit(1);
}

const bundled = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
// 보험사 목록·출처 이름은 항상 data/ 것을 쓰고, 상품 값은 더 최근에 확인한 쪽을 써요.
const file = { _meta: { ...bundled._meta }, products: { ...bundled.products } };
try {
  const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
  for (const { id } of file._meta.insurers) {
    const c = cached.products[id];
    if (c && c.fetchedAt > (file.products[id]?.fetchedAt ?? '')) file.products[id] = c;
  }
  if (cached._meta.fetchedAt > (file._meta.fetchedAt ?? '')) file._meta.fetchedAt = cached._meta.fetchedAt;
} catch {
  // 저장해 둔 게 없으면 기본 값부터 시작해요.
}

let refreshing = false;
let checking = null;
let error = null;
let lastTry = 0;

async function refresh() {
  if (refreshing || Date.now() - lastTry < MIN_GAP) return;
  refreshing = true;
  lastTry = Date.now();
  error = null;
  console.log('상품 정보를 다시 확인해요.');
  try {
    let ok = 0;
    for (const ins of file._meta.insurers) {
      checking = ins.co;
      const old = file.products[ins.id];
      try {
        const p = await fetchProduct(ins, { extra: old?.extra ?? [] });
        if (p.status !== 'found') {
          console.log(`· ${ins.co}: 못 읽어서 지난 값을 그대로 써요. ${p.note}`);
          continue;
        }
        // 이번에 못 읽은 페이지의 값은 지난번 확인 값을 유지해요. 플랜이 바뀌었으면 섞지 않아요.
        if (old?.facts && old.plan === p.plan) {
          for (const k of Object.keys(p.facts)) p.facts[k] ??= old.facts[k];
        }
        file.products[ins.id] = p;
        ok++;
        console.log(`· ${ins.co}: 확인했어요`);
      } catch (e) {
        error = explain(e);
        console.log(`· ${ins.co}: ${error}`);
      }
    }
    if (ok) {
      file._meta.fetchedAt = new Date().toISOString();
      fs.mkdirSync(path.dirname(cachePath), { recursive: true });
      fs.writeFileSync(cachePath, JSON.stringify(file, null, 2) + '\n');
    } else error ??= '페이지를 읽지 못했어요';
    console.log(`끝났어요 (서버를 켠 뒤 누적: 입력 ${usage.input} / 출력 ${usage.output} 토큰)`);
  } catch (e) {
    error = explain(e);
    console.error(error);
  } finally {
    refreshing = false;
    checking = null;
  }
}

const server = http.createServer((req, res) => {
  const origin = req.headers.origin;
  if (origin && !LOCAL.test(origin)) {
    res.writeHead(403).end();
    return;
  }
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    vary: 'origin',
    ...(origin ? { 'access-control-allow-origin': origin } : {}),
  };
  const send = (status, body) => res.writeHead(status, headers).end(JSON.stringify(body));
  const url = req.url?.split('?')[0];
  if (req.method === 'GET' && url === '/products') {
    if (Date.now() - Date.parse(file._meta.fetchedAt ?? 0) > TTL) void refresh();
  } else if (req.method === 'POST' && url === '/refresh') {
    void refresh();
  } else {
    send(404, { error: '없는 주소예요' });
    return;
  }
  const { insurers, sources, fetchedAt } = file._meta;
  send(200, {
    file: { _meta: { insurers: insurers.map(({ id }) => ({ id })), sources, fetchedAt }, products: file.products },
    refreshing,
    checking,
    error,
  });
});

server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `포트 ${PORT}를 이미 쓰고 있어요. LIVE_PORT 로 바꿀 수 있어요.` : e.message);
  process.exit(1);
});
server.listen(PORT, HOST, () => console.log(`실시간 서버: http://${HOST}:${PORT} (끄려면 Ctrl+C)`));
