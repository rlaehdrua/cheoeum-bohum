// 여행 정보 화면: 상황을 글로 쓰면 AI가 아래 항목을 채우고 살펴볼 분쟁 사례를 골라요 (시험판).
import { useState } from 'react';
import { View } from 'react-native';

import { findCountry, parseAnalysis, type Analysis } from '@/core';
import { AI_NOTICE, askAnalyze, errorText, MAX_TEXT, useAiReady } from '@/state/ai';
import { useTrip } from '@/state/trip';

import { Card, Disclaimer, OutlineButton, Section, T, WarnLine } from './components';
import { TextArea } from './text-area';
import { color } from './theme';

export function SituationCard() {
  const ready = useAiReady();
  const { data, update, setPicks } = useTrip();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Analysis | null>(null);
  if (!ready) return null;

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const a = parseAnalysis(await askAnalyze(text.trim()), data);
      update(a.patch);
      setPicks(a.picks);
      setResult(a);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const patch: Analysis['patch'] = result?.patch ?? {};
  const filled = [
    patch.priorities && `챙길 보장 ${patch.priorities.map((k) => data.priorities.find((p) => p.key === k)?.short).join('·')}`,
    patch.age && `나이 ${patch.age}세`,
    patch.region && `여행지 ${findCountry(patch.country, data)?.label ?? data.regions.find((r) => r.key === patch.region)?.label}`,
    patch.days && `기간 ${patch.days}일`,
    patch.silson && `실손보험 ${patch.silson === 'yes' ? '있음' : '없음'}`,
  ].filter(Boolean);

  return (
    <Card>
      <Section title="여행 상황을 글로 써도 돼요" hint="AI 시험판">
        <TextArea
          label="여행 상황"
          value={text}
          onChange={setText}
          placeholder="예: 다음 달에 친구랑 발리에 5일 가요. 스쿠버다이빙을 할 거고, 새로 산 휴대폰이 걱정돼요."
          maxLength={MAX_TEXT}
          disabled={busy}
        />
        <Disclaimer text={AI_NOTICE} />
        <OutlineButton label={busy ? '읽고 있어요…' : '글로 아래 항목 채우기'} disabled={busy || !text.trim()} onPress={run} />
        {error ? <WarnLine text={error} /> : null}
        {result ? (
          <View style={{ gap: 8 }} accessibilityLiveRegion="polite">
            <T size={14} lh={1.5}>
              {filled.length ? `채운 항목: ${filled.join(', ')}. 맞는지 아래에서 확인해 주세요.` : '글에서 채울 수 있는 항목을 찾지 못했어요. 아래에서 직접 골라 주세요.'}
            </T>
            {result.picks.length ? (
              <View style={{ gap: 6 }}>
                <T w="semibold" size={14}>
                  이 여행에서 살펴볼 분쟁
                </T>
                {result.picks.map((p) => (
                  <T key={p.id} size={14} c={color.textSub} lh={1.5}>
                    {data.disputes.find((d) => d.id === p.id)?.keyword}: {p.why}
                  </T>
                ))}
                <Disclaimer text="상품을 고르면 그 상품에 해당하는 사례를 맨 위에 표시해요." />
              </View>
            ) : null}
            {result.notices.map((n) => (
              <WarnLine key={n} text={n} />
            ))}
          </View>
        ) : null}
      </Section>
    </Card>
  );
}
