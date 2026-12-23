// 앱을 열 때마다 새로 반영할 상품 정보가 있는지 찾아 주는 로컬 서버예요. npm start / npm run web 이 같이 켜요.
//
// 앱이 열리면 POST /update 로 한 번 확인을 시작하고, 끝날 때까지 GET /update 로 결과를 받아요.
// 무엇을 확인하는지는 scripts/lib/products.mjs 의 updateProduct 에 있어요.
//
// API 키는 이 서버만 읽고 앱에는 결과만 보내요. 확인할 때 API 비용이 들어서 다른 웹사이트의 요청은 막고,
// 새로고침을 거듭해도 비용이 쌓이지 않게 10분 안에 다시 열면 방금 결과를 그대로 보내요.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

import { dataPath, explain, missingSetup, readPages, root, updateProduct, usage } from './lib/products.mjs';

const HOST = '127.0.0.1';
const PORT = Number(process.env.UPDATE_PORT ?? 8787);
const MIN_GAP = 10 * 60e3;
const cachePath = path.join(root, '.cache/products.json');
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const LABEL = {
  medical: '해외 의료비',
  baggage: '휴대품',
  deduct: '자기부담금',
  liability: '배상책임',
  delay: '항공 지연',
  repat: '의료 후송',
  maxDays: '최대 가입 기간',
  premium: '참고 보험료',
  domestic: '국내 의료비 보장',
};

/** 기본 값(data/)과 지난번에 찾아 둔 값(.cache/) 중 더 최근 것을 써요. */
function load() {
  const file = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let tried = {};
  try {
    const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    tried = cached.tried ?? {};
    for (const { id } of file._meta.insurers) {
      const c = cached.products[id];
      if (c && c.fetchedAt > (file.products[id]?.fetchedAt ?? '')) file.products[id] = c;
    }
    if (cached._meta.fetchedAt > (file._meta.fetchedAt ?? '')) file._meta.fetchedAt = cached._meta.fetchedAt;
  } catch {
    // 저장해 둔 게 없으면 기본 값부터 시작해요.
  }
  return { file, tried };
}

export function startUpdateServer() {
  const problem = missingSetup();
  if (problem) {
    console.log(`상품 정보 업데이트는 꺼져 있어요. ${problem}`);
    return;
  }
  const { file, tried } = load();
  let updating = false;
  let changes = [];
  let error = null;
  let lastRun = 0;

  async function update() {
    if (updating || Date.now() - lastRun < MIN_GAP) return;
    updating = true;
    changes = [];
    error = null;
    const before = { ...usage };
    // 여러 보험사가 같이 쓰는 페이지(공시 정리 글)는 한 번만 열어요.
    const opened = new Map();
    const read = async (list) => {
      const pages = [];
      for (const p of list) {
        if (!opened.has(p.url)) opened.set(p.url, readPages([p]));
        pages.push(...(await opened.get(p.url)));
      }
      return pages;
    };
    let ok = 0;
    try {
      await Promise.all(
        file._meta.insurers.map(async (ins) => {
          const old = file.products[ins.id];
          if (old?.status !== 'found') return;
          try {
            const r = await updateProduct(ins, old, { blocked: file._meta.blocked, tried, read });
            file.products[ins.id] = r.product;
            changes.push(...r.changed.map((k) => `${ins.co} ${LABEL[k]}`));
            ok++;
          } catch (e) {
            error = explain(e);
          }
        }),
      );
      if (ok) {
        file._meta.fetchedAt = new Date().toISOString();
        fs.mkdirSync(path.dirname(cachePath), { recursive: true });
        fs.writeFileSync(cachePath, JSON.stringify({ ...file, tried }, null, 2) + '\n');
      }
    } catch (e) {
      error = explain(e);
    } finally {
      updating = false;
      lastRun = Date.now();
    }
    const found = changes.length ? `새로 반영: ${changes.join(', ')}` : '새로 반영할 정보가 없어요';
    console.log(
      `상품 정보 업데이트: ${found}${error ? ` (일부 실패: ${error})` : ''}` +
        ` · 입력 ${usage.input - before.input} / 출력 ${usage.output - before.output} 토큰, 검색 ${usage.searches - before.searches}회`,
    );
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
    if (req.url !== '/update' || !['GET', 'POST'].includes(req.method ?? '')) {
      res.writeHead(404, headers).end('{}');
      return;
    }
    if (req.method === 'POST') void update();
    const { insurers, sources, fetchedAt } = file._meta;
    const body = {
      file: { _meta: { insurers: insurers.map(({ id, join }) => ({ id, join })), sources, fetchedAt }, products: file.products },
      updating,
      changes,
      error,
    };
    res.writeHead(200, headers).end(JSON.stringify(body));
  });
  server.on('error', (e) =>
    console.log(
      e.code === 'EADDRINUSE'
        ? `상품 정보 업데이트 서버가 이미 켜져 있어요 (포트 ${PORT}).`
        : `상품 정보 업데이트를 켜지 못했어요: ${e.message}`,
    ),
  );
  server.listen(PORT, HOST);
}
