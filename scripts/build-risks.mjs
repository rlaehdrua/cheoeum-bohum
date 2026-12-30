// .cache/research/ 의 나라별 위험 조사에서 검수를 통과한 항목만 골라 data/travel-risks.json 을 만들어요. API는 쓰지 않아요.
//   npm run research -- --limit 5 --jobs risk:일본   →   npm run build:risks
import fs from 'node:fs';
import path from 'node:path';

import { root } from './lib/products.mjs';

/** 앱에 넣을 여행지. 순서대로 화면에 나와요. */
const PICK = '일본 베트남 태국 필리핀 대만 홍콩 말레이시아 인도네시아 몽골 라오스 튀르키예 이탈리아 스페인 프랑스 스위스 미국 괌 캐나다 호주 뉴질랜드'.split(' ');
/** 조사 문구를 사람이 보고 다듬은 것. 원문에 있는 내용만 남겨요. */
const EDITS = {
  '온천·목욕탕에서의 급성 질환, 임신 중 입원': {
    title: '온천에서의 급성 질환과 임신 중 진료',
    what: '외교부 사고 목록에는 2026년 5월 오이타의 온천시설에서 한국인 관광객이 심근경색으로 숨진 사례가 있어요. 나이나 지병은 적혀 있지 않아요.',
  },
};

const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const places = read('scripts/lib/risk-countries.json');

function agency(name) {
  if (/질병관리청/.test(name)) return '질병관리청';
  if (/영국 보건안보청/.test(name)) return '영국 보건안보청';
  if (/영국/.test(name)) return '영국 정부';
  if (/캐나다/.test(name)) return '캐나다 정부';
  if (/CDC/.test(name)) return '미국 CDC';
  if (/WHO/.test(name)) return 'WHO';
  if (/외교부|대사관|영사/.test(name)) return '외교부';
  throw new Error(`모르는 기관: ${name}`);
}

const countries = PICK.map((label) => {
  const place = places[label];
  const file = read(`.cache/research/risk-${label}.json`);
  const key = place.pages.find((p) => p.includes('travel.gc.ca'))?.split('/').at(-1) ?? { 캐나다: 'canada' }[label];
  if (!key || !place.region) throw new Error(`키나 지역이 없어요: ${label}`);
  return {
    key,
    label,
    region: place.region,
    advisory: place.pages.find((p) => p.includes('0404.go.kr')),
    checkedAt: file.at.slice(0, 10),
    risks: file.result.risks
      .filter((r) => r.usable)
      .map((r) => ({ ...r, ...EDITS[r.title] }))
      .map(({ title, what, advice, who, cover, dispute, sources }) => ({
        title, what, advice, who,
        cover: cover === 'none' ? null : cover,
        dispute: dispute === 'none' ? null : dispute,
        sources: sources.map(({ publisher, date, url, quote }) => ({
          publisher: agency(publisher),
          date: /^\d{4}-\d{2}-\d{2}/.exec(date)?.[0] ?? '',
          url, quote,
        })),
      })),
  };
});

fs.writeFileSync(
  path.join(root, 'data/travel-risks.json'),
  JSON.stringify({
    _meta: {
      note: '공식 기관 자료에서 찾은 여행지 위험이에요. AI가 요약했고, 인용문(quote)이 원문에 있는지 프로그램으로 대조한 항목만 넣었어요. 사람 검수는 아직이에요. scripts/build-risks.mjs 가 만들어요.',
    },
    countries,
  }, null, 2) + '\n',
);
console.log(countries.map((c) => `${c.label} ${c.risks.length}`).join(', '));
