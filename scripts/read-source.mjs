// 출처 문서(보도자료 PDF 등)를 Claude API 웹 페치로 읽어서, 실린 사례를 원문 그대로 뽑아 출력해요.
// real-cases.json 을 검수하거나 손으로 채울 때 써요.
//
//   node --env-file-if-exists=.env.local scripts/read-source.mjs <URL>
import Anthropic from '@anthropic-ai/sdk';

const url = process.argv[2];
if (!url) {
  console.error('사용법: node --env-file-if-exists=.env.local scripts/read-source.mjs <URL>');
  process.exit(1);
}
if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
  console.error('Claude API 키가 없어요. .env.local 의 ANTHROPIC_API_KEY 를 확인해 주세요.');
  process.exit(1);
}

const client = new Anthropic();
const messages = [
  {
    role: 'user',
    content:
      `이 문서를 열어 주세요: ${url}\n\n` +
      '문서 제목, 발행 기관, 담당 부서, 배포일을 적고, 문서에 실린 분쟁·민원·조정 사례를 하나도 빠짐없이 ' +
      '항목 번호와 함께 원문 문장 그대로 옮겨 주세요. 사례마다 [사실관계] [당사자 주장] [판단·결론] 과 ' +
      '바로 아래 소비자 유의사항까지 원문 그대로 적어요. 요약하거나 문서에 없는 내용을 보태지 않아요. ' +
      '문서를 열지 못했으면 못 열었다고만 말해요.',
  },
];

let text = '';
for (let i = 0; i <= 5; i++) {
  const stream = client.beta.messages.stream({
    model: 'claude-opus-5-5',
    max_tokens: 32000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: 'low' },
    tools: [{ type: 'web_fetch_20250910', name: 'web_fetch', max_uses: 3 }],
    messages,
  });
  const res = await stream.finalMessage();
  text += res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  if (res.stop_reason === 'pause_turn') {
    messages.push({ role: 'assistant', content: res.content });
    continue;
  }
  if (res.stop_reason === 'refusal') {
    console.error('모델이 요청을 거절했어요:', res.stop_details?.category ?? '분류 없음');
    process.exit(1);
  }
  break;
}
console.log(text);
