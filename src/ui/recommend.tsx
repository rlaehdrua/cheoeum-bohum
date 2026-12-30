// 내 조건 추천: 상품 1개와 이유, 약관에서 알아둘 점을 보여줘요. AI 서버가 켜져 있으면 AI가 약관까지 읽고 다시 골라요.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { parseRecommendation, priceText, recommend, recommendRequest, type AiRecommendation } from '@/core';
import { askRecommend, errorText, useAiReady } from '@/state/ai';
import { useTrip } from '@/state/trip';

import { CompanyName } from './company-name';
import { Badge, Card, Disclaimer, OutlineButton, PrimaryButton, T, WarnLine } from './components';
import { Icon } from './icons';
import { color, touch } from './theme';

/** 조건이 바뀌면 처음부터 다시 그려서, 예전 조건으로 받은 AI 답이 남지 않게 해요. */
export function Recommend() {
  const { input, picks } = useTrip();
  return <RecommendCard key={JSON.stringify([input, picks])} />;
}

function RecommendCard() {
  const { data, input, entries } = useTrip();
  const ready = useAiReady();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ai, setAi] = useState<AiRecommendation | null>(null);
  const [open, setOpen] = useState(false);

  const rec = recommend(input, data);
  if (!rec) {
    return (
      <Card>
        <T w="bold" size={17} accessibilityRole="header">
          맞는 상품을 찾지 못했어요
        </T>
        <T size={13} c={color.textSub} lh={1.5}>
          기간이나 나이가 조건에 맞는 상품이 없어요. 여행 조건을 바꾸거나 보험사에 직접 확인해 주세요.
        </T>
      </Card>
    );
  }

  const id = ai?.productId ?? rec.productId;
  const q = entries.find((e) => e.product.id === id)?.product;
  if (!q) return null;
  const doc = data.clauseDocs[id];
  // AI가 다른 상품을 골랐으면 계산으로 만든 이유는 맞지 않아서 쓰지 않아요.
  const base = id === rec.productId ? rec : null;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const req = recommendRequest(input, data, entries);
      setAi(parseRecommendation(await askRecommend(req.context), req));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={s.card}>
      <View style={s.wrap}>
        <Badge label="내 조건에 맞는 상품" />
        {ai ? <Badge label="AI가 골랐어요" tone="neutral" /> : null}
      </View>
      <View style={{ gap: 6 }} accessibilityLiveRegion="polite">
        <CompanyName id={q.id} name={q.co} />
        <T w="bold" size={20} accessibilityRole="header">
          {q.name}
        </T>
        {ai?.summary ? (
          <T size={14} c={color.textSub} lh={1.5}>
            {ai.summary}
          </T>
        ) : null}
        <T size={12} c={color.primary}>
          {priceText(q)}
        </T>
      </View>

      {ai ? (
        <>
          {ai.reasons.map((r) => (
            <Line key={r.text} title={r.text} text={r.evidence.text} />
          ))}
          {ai.cautions.length ? <Points title="알아둘 점" items={ai.cautions.map((c) => c.text)} /> : null}
        </>
      ) : (
        <>
          {rec.reasons.map((r) => (
            <Line key={r.key} title={`${r.label} ${r.value}`} text={r.text} />
          ))}
          {rec.terms.length ? <Points title="약관에서 알아둘 점" items={rec.terms.map((t) => t.text)} /> : null}
        </>
      )}
      {base?.low.length ? (
        <T size={13} c={color.warnText} lh={1.5}>
          실제 금액보다 모자랄 수 있어요: {base.low.join(', ')}
        </T>
      ) : null}
      {base?.unknown.length ? (
        <T size={13} c={color.warnText} lh={1.5}>
          한도를 확인하지 못했어요: {base.unknown.join(', ')}
        </T>
      ) : null}
      {data.terms[id] ? null : <WarnLine text="이 상품은 약관 전문을 아직 읽지 못해서, 확인된 한도로만 골랐어요." />}

      <PrimaryButton label="이 상품 분쟁 사례 보기" onPress={() => router.push(`/product/${q.id}`)} />
      {ready && !ai ? (
        <>
          <OutlineButton label={busy ? '약관을 읽고 있어요…' : 'AI로 약관까지 견줘 다시 고르기'} disabled={busy} onPress={run} />
          <Disclaimer text="나이·여행지·기간·실손 여부·챙길 보장이 AI(Claude)로 전송돼요." />
        </>
      ) : null}
      {error ? <WarnLine text={error} /> : null}

      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} aria-expanded={open} onPress={() => setOpen(!open)} style={s.toggle}>
        <T w="semibold" size={13} c={color.primaryDeep}>
          어떻게 골랐나요?
        </T>
        <View style={open ? { transform: [{ rotate: '180deg' }] } : undefined}>
          <Icon name="chevronDown" size={16} color={color.primaryDeep} />
        </View>
      </Pressable>
      {open ? (
        <View style={{ gap: 6 }}>
          <T size={13} c={color.textSub} lh={1.6}>
            조건에 맞고 한도를 확인한 {rec.compared}개를 견줬어요.
            {rec.excluded ? ` 나이나 기간이 안 맞는 ${rec.excluded}개는 뺐어요.` : ''}
            {ai
              ? ' AI가 내 조건, 확인된 한도, 실제로 든 금액, 약관 조건을 읽고 골랐어요. 근거를 확인한 문장만 보여줘요.'
              : ' 고른 보장을 가장 크게, 여행지 위험과 해외 의료비를 그다음으로 봤어요.'}
            {' 보험료와 ‘예시’ 값은 쓰지 않았어요. 공개된 정보가 많은 상품이 유리할 수 있어요.'}
          </T>
          {doc ? (
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(doc.url)} style={s.toggle}>
              <T size={12} c={color.textMuted} lh={1.5} style={{ flex: 1 }}>
                읽은 약관: {doc.co} {doc.title}({doc.edition})
              </T>
              <Icon name="chevronRight" size={16} color={color.textMuted} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Disclaimer text="학회 프로젝트의 참고용 추천이고, 보험사 제휴나 광고가 아니에요. 가입 전에 증권과 약관을 꼭 확인해 주세요." />
    </Card>
  );
}

function Line({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ paddingTop: 2 }}>
        <Icon name="check" size={18} color={color.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <T w="bold" size={15} lh={1.4}>
          {title}
        </T>
        <T size={13} c={color.textSub} lh={1.5}>
          {text}
        </T>
      </View>
    </View>
  );
}

function Points({ title, items }: { title: string; items: string[] }) {
  return (
    <View style={{ gap: 4 }}>
      <T w="semibold" size={13}>
        {title}
      </T>
      {items.map((x) => (
        <T key={x} size={13} c={color.textSub} lh={1.5}>
          · {x}
        </T>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderColor: color.primary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  toggle: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 4 },
});
