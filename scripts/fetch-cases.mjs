// 실제 분쟁 사례를 Claude API(웹 검색·웹 페치)로 찾아 data/real-cases.json 에 저장해요.
//
//   npm run fetch:cases                 아직 못 찾은 유형만
//   npm run fetch:cases -- --force      전부 다시
//   npm run fetch:cases -- --only lost,delay
//   npm run fetch:cases -- --verbose    조사 메모까지 출력
//
// API 키는 .env.local 의 ANTHROPIC_API_KEY 에서 읽어요 (.env.example 참고).
// 이 스크립트는 개발자 컴퓨터에서만 돌고, 앱은 결과 JSON만 읽어요. 키는 앱 번들에 들어가지 않아요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import Anthropic from '@anthropic-ai/sdk';

import { metered, MODEL } from './lib/budget.mjs';

// 안전 분류기가 요청을 거절하면 API가 대체 모델로 같은 요청을 다시 돌려요.
const BETAS = ['server-side-fallback-2026-07-01'];
const MAX_RESUMES = 6;

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rulesPath = path.join(root, 'data/rules.json');
const outPath = path.join(root, 'data/real-cases.json');

const args = process.argv.slice(2);
const force = args.includes('--force');
const verbose = args.includes('--verbose'); // 조사 메모와 확인한 URL을 그대로 출력해요
const onlyAt = args.indexOf('--only');
const only = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',').filter(Boolean) : null;

if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
  console.error(
    [
      'Claude API 키가 없어요.',
      '  1) .env.example 을 .env.local 로 복사해요:  cp .env.example .env.local',
      '  2) .env.local 의 ANTHROPIC_API_KEY= 뒤에 키를 붙여 넣어요.',
      '  3) 다시 실행해요:  npm run fetch:cases',
    ].join('\n'),
  );
  process.exit(1);
}

const client = new Anthropic();
const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
const out = JSON.parse(fs.readFileSync(outPath, 'utf8'));

const RESEARCH_SYSTEM = `당신은 한국 보험 분쟁 사례를 조사하는 리서처예요.
해외여행보험(여행자보험)에서 실제로 있었던 분쟁·민원 사례를 웹에서 찾아요.

출처 우선순위:
1. 금융감독원(fss.or.kr, fine.fss.or.kr)의 분쟁조정 결정, 분쟁조정사례, 보도자료("주요 분쟁조정사례", "유의사항")
2. 금융감독원 자료를 그대로 옮긴 정부·공공기관 페이지
3. 금융감독원 발표를 인용한 언론 보도 (어느 발표를 인용했는지 드러나야 해요)

규칙:
- 실제로 연 페이지에 적힌 내용만 써요. 기억이나 추측으로 사례, 사건번호, 날짜를 만들지 않아요.
- 블로그·보험 설계사 홍보글·커뮤니티 글은 출처로 쓰지 않아요.
- 요청한 분쟁 유형과 쟁점이 같은 사례만 골라요. 비슷한 사례가 없으면 없다고 말해요.
- 마지막에 조사 메모를 써요: 출처 제목, 발행 기관, 발행일, URL, 사건번호(있으면), 사실관계, 신청인(고객) 주장, 보험사 주장, 결론(지급·부지급·일부 지급), 페이지 원문 중 핵심 한두 문장.`;

const EXTRACT_SYSTEM = `조사 메모를 앱에 넣을 JSON으로 정리해요.

규칙:
- 조사 메모에 있는 사실만 써요. 메모에 없는 금액, 날짜, 사건번호를 채워 넣지 않아요. 모르면 빈 문자열로 둬요.
- url 은 "실제로 열어 본 URL" 목록에 있는 것만 써요. 목록에 맞는 게 없으면 found 를 false 로 해요.
- 메모가 "찾지 못했다"고 하거나 쟁점이 다르면 found 를 false 로 해요.
- headline, story, customer, insurer 는 한국어 "~해요" 말투로, 원문을 베끼지 말고 쉬운 말로 다시 써요. 각각 한두 문장.
- headline 은 고객 입장에서 본 한 줄 제목이에요 (예: "잃어버린 휴대폰은 보상이 안 됐어요").
- outcome: 보험금을 못 받았으면 denied, 일부만 받았으면 partial, 받았으면 paid.
- confidence: 금융감독원 원자료에서 직접 확인했으면 high, 금융감독원 발표를 인용한 보도면 medium, 그 밖이면 low.
- 쟁점이 같은지는 분쟁 유형과 약관 취지로 판단해요. 금액·물건·시간 같은 세부 사실이 요청 문구와 달라도 같은 쟁점이면 confidence를 낮추지 않아요.
- 여행자보험(해외여행보험) 사례가 아니면 confidence는 low예요.`;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'found', 'headline', 'story', 'customer', 'insurer', 'outcome',
    'publisher', 'sourceTitle', 'caseNo', 'date', 'url', 'confidence', 'note',
  ],
  properties: {
    found: { type: 'boolean' },
    headline: { type: 'string' },
    story: { type: 'string', description: '무슨 일이 있었는지' },
    customer: { type: 'string', description: '고객(신청인) 주장' },
    insurer: { type: 'string', description: '보험사 판단 또는 분쟁조정 결론' },
    outcome: { type: 'string', enum: ['denied', 'partial', 'paid'] },
    publisher: { type: 'string', description: '출처 발행 기관 (예: 금융감독원)' },
    sourceTitle: { type: 'string', description: '출처 문서 제목' },
    caseNo: { type: 'string', description: '사건번호·결정번호. 없으면 빈 문자열' },
    date: { type: 'string', description: '발행일 또는 결정일 YYYY-MM-DD 또는 YYYY-MM. 모르면 빈 문자열' },
    url: { type: 'string' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    note: { type: 'string', description: '검수자가 알아야 할 점 (쟁점 차이, 불확실한 부분). 없으면 빈 문자열' },
  },
};

/** 응답에 실제로 들어 있는 검색·페치 결과의 URL을 모아요. 모델이 지어낸 URL을 거르는 데 써요. */
function collectUrls(content, seen) {
  for (const block of content) {
    if (block.type === 'web_search_tool_result' && Array.isArray(block.content)) {
      for (const r of block.content) if (r.url) seen.add(r.url);
    }
    if (block.type === 'web_fetch_tool_result' && block.content?.type === 'web_fetch_result' && block.content.url) {
      seen.add(block.content.url);
    }
  }
}

function textOf(content) {
  return content
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
}

function checkStop(res, step) {
  if (res.stop_reason === 'refusal') {
    throw new Error(`${step}: 모델이 요청을 거절했어요 (${res.stop_details?.category ?? '분류 없음'})`);
  }
  if (res.stop_reason === 'schema_enforcement_failed') throw new Error(`${step}: 답이 정해 둔 형식과 달라요. 다시 실행해 주세요`);
  if (res.stop_reason === 'max_tokens') throw new Error(`${step}: max_tokens 에서 잘렸어요`);
}

async function research(rule) {
  const messages = [
    {
      role: 'user',
      content:
        `분쟁 유형: ${rule.category}\n` +
        `쟁점: ${rule.title}\n` +
        `근거가 되는 약관 취지: ${rule.check}\n` +
        `검색 힌트: ${rule.search}\n\n` +
        '이 쟁점과 같은 실제 해외여행보험 분쟁 사례를 하나 찾아서 조사 메모를 써 주세요.',
    },
  ];
  const seen = new Set();
  let notes = '';
  let container;
  for (let i = 0; i <= MAX_RESUMES; i++) {
    const res = await metered(`사례 조사 ${rule.id}`, 6, () => client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: BETAS,
      fallbacks: 'default',
      thinking: { type: 'adaptive' },
      output_config: { effort: 'medium' },
      system: RESEARCH_SYSTEM,
      tools: [
        // 기본형 웹 도구를 써요. 최신형(_20260318)은 결과를 코드 실행으로 걸러 읽는데,
        // 그 코드가 실패하면 검색 횟수만 쓰고 아무것도 못 읽는 일이 있었어요.
        { type: 'web_search_20250305', name: 'web_search', max_uses: 8 },
        { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 5 },
      ],
      messages,
      ...(container ? { container } : {}),
    }).finalMessage());
    collectUrls(res.content, seen);
    notes += textOf(res.content);
    if (res.container?.id) container = res.container.id;
    if (res.stop_reason === 'pause_turn') {
      // 서버 도구 루프가 잠시 멈춘 거예요. 응답을 그대로 붙여 다시 보내면 이어서 해요.
      messages.push({ role: 'assistant', content: res.content });
      continue;
    }
    checkStop(res, '조사');
    return { notes, seen };
  }
  throw new Error(`조사: ${MAX_RESUMES}번 이어 붙여도 끝나지 않았어요`);
}

async function extract(rule, notes, seen) {
  const res = await metered(`사례 정리 ${rule.id}`, 0.4, () => client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: BETAS,
    fallbacks: 'default',
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    system: EXTRACT_SYSTEM,
    messages: [
      {
        role: 'user',
        content:
          `분쟁 유형: ${rule.category} / 쟁점: ${rule.title}\n\n` +
          `실제로 열어 본 URL:\n${[...seen].map((u) => '- ' + u).join('\n') || '(없음)'}\n\n` +
          `조사 메모:\n${notes}`,
      },
    ],
  }));
  checkStop(res, '정리');
  return JSON.parse(textOf(res.content));
}

/** 출처 URL이 진짜 있는지: 검색·페치 결과에 나온 URL이거나, 직접 열었을 때 열리면 통과예요. */
async function verifyUrl(url, seen) {
  if (!/^https?:\/\//.test(url)) return { verified: false, how: 'URL 형식이 아니에요' };
  if (seen.has(url)) return { verified: true, how: '검색·페치 결과에 있던 URL' };
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000) });
    return r.ok
      ? { verified: true, how: '직접 열어서 확인 (HTTP ' + r.status + ')' }
      : { verified: false, how: 'HTTP ' + r.status };
  } catch (e) {
    return { verified: false, how: '열 수 없어요: ' + (e instanceof Error ? e.message : String(e)) };
  }
}

function save() {
  out._meta.fetchedAt = new Date().toISOString();
  out._meta.model = MODEL;
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
}

const targets = rules.disputes.filter((r) => {
  if (only) return only.includes(r.id);
  return force || out.cases[r.id]?.status !== 'found';
});
if (!targets.length) {
  console.log('새로 찾을 유형이 없어요. 전부 다시 찾으려면 --force 를 붙여 주세요.');
  process.exit(0);
}

console.log(`${targets.length}개 유형을 찾아요: ${targets.map((r) => r.id).join(', ')}\n`);
let failed = 0;
for (const rule of targets) {
  process.stdout.write(`· ${rule.id} (${rule.category}) … `);
  try {
    const { notes, seen } = await research(rule);
    if (verbose) console.log(`\n--- 조사 메모 ---\n${notes}\n--- 확인한 URL ${seen.size}개 ---\n${[...seen].join('\n')}\n`);
    const c = await extract(rule, notes, seen);
    if (!c.found) {
      out.cases[rule.id] = { status: 'not_found', note: c.note, fetchedAt: new Date().toISOString() };
      console.log('맞는 사례를 못 찾았어요 (샘플 유지)');
    } else {
      const v = await verifyUrl(c.url, seen);
      out.cases[rule.id] = {
        status: 'found',
        verified: v.verified,
        verifiedHow: v.how,
        confidence: c.confidence,
        headline: c.headline,
        story: c.story,
        customer: c.customer,
        insurer: c.insurer,
        outcome: c.outcome,
        source: { publisher: c.publisher, title: c.sourceTitle, caseNo: c.caseNo, date: c.date, url: c.url },
        note: c.note,
        fetchedAt: new Date().toISOString(),
      };
      const shown = v.verified && c.confidence !== 'low';
      console.log(`${shown ? '앱에 반영' : '보류'} · ${c.confidence} · ${c.publisher} · ${c.url}`);
    }
  } catch (e) {
    failed++;
    if (e instanceof Anthropic.AuthenticationError) {
      console.log('\nAPI 키가 올바르지 않아요. .env.local 의 ANTHROPIC_API_KEY 를 확인해 주세요.');
      process.exit(1);
    } else if (e instanceof Anthropic.RateLimitError) {
      console.log('요청 한도에 걸렸어요. 잠시 뒤에 다시 실행하면 남은 유형만 이어서 찾아요.');
    } else if (e instanceof Anthropic.APIError) {
      console.log(`API 오류 ${e.status}: ${e.message}`);
    } else {
      console.log(`실패: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  save(); // 유형 하나 끝날 때마다 저장해서, 중간에 멈춰도 이어서 할 수 있어요.
}

const all = Object.values(out.cases);
const shown = all.filter((c) => c.status === 'found' && c.verified && c.confidence !== 'low').length;
console.log(
  `\n끝났어요. 앱에 실제 사례로 나오는 유형 ${shown}/${rules.disputes.length}개` +
    (failed ? `, 실패 ${failed}개 (다시 실행하면 이어서 해요)` : '') +
    `\n결과: data/real-cases.json — 앱에 넣기 전에 출처 링크를 열어 내용을 확인해 주세요.`,
);
