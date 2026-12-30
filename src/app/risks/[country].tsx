// 여행지 위험: 고른 나라에서 생길 수 있는 위험 → 관련 보장 → 이어지는 분쟁 사례. 미리 조사해 둔 자료라 서버가 없어도 나와요.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { findCountry, riskCovers, riskDisputes, type PriorityKey, type TravelRisk } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, Chip, ChipRow, Disclaimer, PrimaryButton, Screen, Section, T, WarnLine } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { useWide } from '@/ui/layout';
import { color, touch } from '@/ui/theme';

function RiskCard({ risk }: { risk: TravelRisk }) {
  const { data } = useTrip();
  const cover = data.priorities.find((p) => p.key === risk.cover);
  const disputes = data.disputes.filter((d) => riskDisputes(risk).includes(d.id));
  return (
    <Card>
      <Badge label={cover ? `관련 보장: ${cover.short}` : '보장과 바로 이어지지 않아요'} tone={cover ? 'primary' : 'neutral'} />
      <T w="bold" size={17} lh={1.4} accessibilityRole="header">
        {risk.title}
      </T>
      <T size={14} lh={1.6}>
        {risk.what}
      </T>
      {risk.advice ? (
        <View style={{ gap: 2 }}>
          <T w="semibold" size={13}>
            이렇게 준비해요
          </T>
          <T size={14} c={color.textSub} lh={1.6}>
            {risk.advice}
          </T>
        </View>
      ) : null}
      {risk.who ? (
        <T size={13} c={color.textSub} lh={1.5}>
          특히 조심할 때·사람: {risk.who}
        </T>
      ) : null}
      {disputes.length ? (
        <T w="medium" size={13} c={color.warnText} lh={1.5}>
          이어지는 분쟁 사례: {disputes.map((d) => d.keyword).join(', ')}
        </T>
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16 }}>
        {risk.sources.map((x) => (
          <Pressable
            key={x.url + x.quote}
            accessibilityRole="link"
            accessibilityLabel={`출처 ${x.publisher} 페이지 열기`}
            onPress={() => Linking.openURL(x.url)}
            style={s.source}
          >
            <T size={12} c={color.textMuted}>
              출처: {x.publisher}
              {x.date ? ` · ${x.date}` : ''}
            </T>
            <Icon name="chevronRight" size={14} color={color.textMuted} />
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

export default function Risks() {
  const { country: key } = useLocalSearchParams<{ country: string }>();
  const { data, input, update } = useTrip();
  const wide = useWide();
  const country = findCountry(String(key), data);
  if (!country) {
    return (
      <Screen footer={<PrimaryButton label="여행 정보로 가기" onPress={() => router.replace('/info')} />}>
        <T>이 여행지의 위험 정보는 아직 없어요.</T>
      </Screen>
    );
  }

  const toggle = (k: PriorityKey) =>
    update({ priorities: input.priorities.includes(k) ? input.priorities.filter((x) => x !== k) : [...input.priorities, k] });
  // 주소로 바로 들어와도 이 나라를 고른 것으로 이어가요.
  const next = () => {
    update({ country: country.key, region: country.region });
    router.push('/products');
  };
  const cards = country.risks.map((r) => <RiskCard key={r.title} risk={r} />);

  return (
    <Screen maxWidth={1120} footer={<PrimaryButton label="이 여행지로 상품 보기" onPress={next} />}>
      <Stack.Screen options={{ title: `${country.label} 여행 위험` }} />
      <View style={{ gap: 6 }}>
        <T w="bold" size={22} lh={1.4} accessibilityRole="header">
          {country.label}에서 조심할 위험 {country.risks.length}가지
        </T>
        <T size={14} c={color.textSub} lh={1.5}>
          외교부와 해외 정부기관 자료를 {country.checkedAt}에 확인해 AI가 요약했어요. 정확한 내용은 출처에서 확인해 주세요.
        </T>
      </View>
      <View style={{ gap: 4 }}>
        <WarnLine text="여행경보, 날씨, 유행병은 금방 바뀌어요. 출발 전에 외교부 최신 안내를 꼭 확인해 주세요." />
        <Pressable accessibilityRole="link" onPress={() => Linking.openURL(country.advisory)} style={s.source}>
          <T w="semibold" size={13} c={color.primaryDeep}>
            외교부 해외안전여행에서 최신 안내 보기
          </T>
          <Icon name="chevronRight" size={16} color={color.primaryDeep} />
        </Pressable>
      </View>
      <Section title="이 위험과 이어지는 보장">
        <ChipRow>
          {riskCovers(country).map((c) => (
            <Chip
              key={c.key}
              label={`${data.priorities.find((p) => p.key === c.key)?.short} ${c.count}가지`}
              selected={input.priorities.includes(c.key)}
              onPress={() => toggle(c.key)}
            />
          ))}
        </ChipRow>
        <Disclaimer text="누르면 챙기고 싶은 보장에 담겨요. 관련 있는 보장을 이어 둔 것이고, 실제로 보상되는지는 약관에 따라 달라요." />
      </Section>
      {wide ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>
          {[0, 1].map((col) => (
            <View key={col} style={{ flex: 1, gap: 16 }}>
              {cards.filter((_, i) => i % 2 === col)}
            </View>
          ))}
        </View>
      ) : (
        <View style={{ gap: 12 }}>{cards}</View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  source: { minHeight: touch, flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' },
});
