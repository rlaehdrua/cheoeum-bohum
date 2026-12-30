// 미리 겪어보기(시험판): 사고 상황을 쓰면 AI가 보험사 심사 담당처럼 묻고, 다툼이 될 점을 정리해요.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { parseSimTurn, simulationContext, type SimTurn } from '@/core';
import { AI_NOTICE, askSimulate, errorText, MAX_TEXT, useAiReady, type Line } from '@/state/ai';
import { useTrip } from '@/state/trip';
import { CompanyName } from '@/ui/company-name';
import { Card, Chip, ChipRow, Disclaimer, OutlineButton, PrimaryButton, Screen, Section, T, WarnLine } from '@/ui/components';
import { TextArea } from '@/ui/text-area';
import { color, radius } from '@/ui/theme';

const RESULT_NOTE =
  'AI가 AXA·카카오페이 약관의 요지를 바탕으로 정리한 연습이에요. 이 상품 약관과 다를 수 있고, 보험금을 받을 수 있는지 판단한 결과가 아니에요. 정확한 내용은 보험사와 약관에서 확인해 주세요.';

const EXAMPLES = [
  '파리 지하철에서 휴대폰이 없어졌어요.',
  '비행기가 5시간 늦어져서 공항에서 밥을 사 먹었어요.',
  '여행 중 배가 아파서 응급실에 갔어요.',
];

function Bullets({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Section title={title}>
      {items.map((x) => (
        <T key={x} size={14} c={color.textSub} lh={1.6}>
          · {x}
        </T>
      ))}
    </Section>
  );
}

function Result({ turn }: { turn: Extract<SimTurn, { kind: 'result' }> }) {
  const { data } = useTrip();
  return (
    <View style={{ gap: 20 }} accessibilityLiveRegion="polite">
      <WarnLine text={RESULT_NOTE} />
      <T lh={1.6}>{turn.message}</T>
      {turn.issues.length ? (
        <Section title="다툼이 될 수 있는 점">
          {turn.issues.map((x) => (
            <Card key={x.title + x.clauseId}>
              <T w="bold" size={16} lh={1.4}>
                {x.title}
              </T>
              <T size={14} c={color.textSub} lh={1.6}>
                고객 주장: {x.customer}
              </T>
              <T size={14} c={color.textSub} lh={1.6}>
                보험사 판단: {x.insurer}
              </T>
              <View style={s.clause}>
                <T w="semibold" size={13}>
                  약관 요지 · {data.clauses[x.clauseId].title}
                </T>
                <T size={13} c={color.textSub} lh={1.6}>
                  {x.quote ?? data.clauses[x.clauseId].text}
                </T>
              </View>
            </Card>
          ))}
        </Section>
      ) : null}
      <Bullets title="현지에서 받아 둘 서류" items={turn.documents} />
      <Bullets title="여행 전에 할 일" items={turn.before} />
      {turn.unsure ? <Bullets title="이 정보만으로 알 수 없는 점" items={[turn.unsure]} /> : null}
    </View>
  );
}

export default function Simulate() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, input, entry } = useTrip();
  const ready = useAiReady();
  const [lines, setLines] = useState<Line[]>([]);
  const [turn, setTurn] = useState<SimTurn | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const e = entry(String(id));
  if (!e) {
    return (
      <Screen>
        <T>상품을 찾을 수 없어요.</T>
      </Screen>
    );
  }

  const send = async (value: string) => {
    const text = value.trim();
    if (!text || busy) return;
    const next: Line[] = [...lines, { role: 'user', text }];
    setBusy(true);
    setError(null);
    try {
      const t = parseSimTurn(await askSimulate(simulationContext(e, input, data), next), data);
      // 관계없는 글이면 대화에 남기지 않고 다시 쓰게 해요.
      if (t.kind !== 'off_topic') {
        setLines(t.kind === 'question' ? [...next, { role: 'ai', text: t.message }] : next);
        setDraft('');
      }
      setTurn(t);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setLines([]);
    setTurn(null);
    setDraft('');
    setError(null);
  };

  const done = turn?.kind === 'result';
  const choices = turn?.kind === 'question' ? turn.choices : lines.length ? [] : EXAMPLES;

  return (
    <Screen footer={done ? <PrimaryButton label="분쟁 사례로 돌아가기" onPress={() => (router.canGoBack() ? router.back() : router.replace(`/product/${e.product.id}`))} /> : undefined}>
      <Stack.Screen options={{ headerRight: () => null }} />
      <View style={{ gap: 6 }}>
        <CompanyName id={e.product.id} name={e.product.co} />
        <T w="bold" size={22} accessibilityRole="header">
          미리 겪어보기
        </T>
        <T size={14} c={color.textSub} lh={1.5}>
          여행 중에 생길 만한 일을 써 보세요. 보험사가 물어볼 만한 것을 최대 3번 묻고, 어디에서 다툼이 생길 수 있는지 정리해요.
        </T>
      </View>

      {lines.map((l, i) => (
        <View key={i} style={[s.line, l.role === 'user' ? s.mine : s.theirs]}>
          <T w="semibold" size={12} c={color.textMuted}>
            {l.role === 'user' ? '나' : '심사 담당 역할 (AI)'}
          </T>
          <T lh={1.6}>{l.text}</T>
        </View>
      ))}

      {done ? (
        <>
          <Result turn={turn} />
          <OutlineButton label="다른 상황으로 다시 하기" onPress={restart} />
        </>
      ) : ready ? (
        <View style={{ gap: 10 }}>
          {turn?.kind === 'off_topic' ? <WarnLine text={turn.message} /> : null}
          {choices.length ? (
            <ChipRow>
              {choices.map((c) => (
                <Chip key={c} label={c} selected={draft === c} onPress={() => setDraft(c)} />
              ))}
            </ChipRow>
          ) : null}
          <TextArea
            label={lines.length ? '대답' : '사고 상황'}
            value={draft}
            onChange={setDraft}
            placeholder={lines.length ? '위에서 고르거나 직접 써 주세요.' : '언제, 어디서, 무슨 일이 있었는지 써 주세요.'}
            maxLength={MAX_TEXT}
            disabled={busy}
          />
          <Disclaimer text={AI_NOTICE} />
          <PrimaryButton label={busy ? '살펴보고 있어요…' : lines.length ? '대답하기' : '시작하기'} disabled={busy || !draft.trim()} onPress={() => send(draft)} />
          {error ? <WarnLine text={error} /> : null}
        </View>
      ) : (
        <WarnLine text="AI 서버가 꺼져 있어서 지금은 쓸 수 없어요." />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  line: { padding: 14, borderRadius: radius.md, gap: 4, maxWidth: '88%' },
  mine: { alignSelf: 'flex-end', backgroundColor: color.primarySoft },
  theirs: { alignSelf: 'flex-start', backgroundColor: color.surface, borderWidth: 1, borderColor: color.border },
  clause: { padding: 12, borderRadius: radius.sm, backgroundColor: color.clauseBg, gap: 4 },
});
