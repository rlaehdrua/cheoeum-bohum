// 실제 해외여행보험 상품 정보를 찾아 data/real-products.json 에 저장해요. 앱에 기본으로 들어가는 값이에요.
//
//   npm run fetch:products                 아직 못 찾은 보험사만
//   npm run fetch:products -- --force      전부 다시
//   npm run fetch:products -- --only kb,db
//
// 빠진 항목은 Claude API 웹 검색으로 한 번 더 찾아요. 자세한 순서는 scripts/lib/products.mjs 에 있어요.
import fs from 'node:fs';

import { dataPath, explain, fetchProduct, FIELDS, missingSetup, MODEL, usage } from './lib/products.mjs';

const args = process.argv.slice(2);
const force = args.includes('--force');
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',').filter(Boolean) : null;

const problem = missingSetup();
if (problem) {
  console.error(problem);
  process.exit(1);
}

const out = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const targets = out._meta.insurers.filter((i) =>
  only ? only.includes(i.id) : force || out.products[i.id]?.status !== 'found',
);
if (!targets.length) {
  console.log('새로 찾을 보험사가 없어요. 전부 다시 찾으려면 --force 를 붙여 주세요.');
  process.exit(0);
}

for (const ins of targets) {
  process.stdout.write(`· ${ins.co} … `);
  try {
    const p = await fetchProduct(ins, { search: true, blocked: out._meta.blocked });
    out.products[ins.id] = p;
    out._meta.fetchedAt = p.fetchedAt;
    out._meta.model = MODEL;
    fs.writeFileSync(dataPath, JSON.stringify(out, null, 2) + '\n');
    if (p.status !== 'found') console.log(`확인한 값이 없어요. ${p.note}`);
    else {
      const ok = Object.keys(FIELDS).filter((k) => p.facts[k]);
      console.log(`${p.name} ${p.plan} · 확인 ${ok.length}/${Object.keys(FIELDS).length} (${ok.map((k) => `${k}=${p.facts[k].value}`).join(', ')})`);
    }
  } catch (e) {
    console.log(`실패: ${explain(e)}`);
  }
}
console.log(`\n사용량: 입력 ${usage.input} / 출력 ${usage.output} 토큰, 검색 ${usage.searches}회`);
console.log('앱에 넣기 전에 data/real-products.json 의 quote 와 url 을 사람이 확인해 주세요.');
