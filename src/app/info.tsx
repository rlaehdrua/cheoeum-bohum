// ② 기본 정보
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import type { Silson } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, Chip, ChipRow, PrimaryButton, Screen, Section, Stepper, T } from '@/ui/components';
import { useWide } from '@/ui/layout';
import { color } from '@/ui/theme';

const silsons: { key: Silson; label: string }[] = [
  { key: 'yes', label: '있어요' },
  { key: 'no', label: '없어요' },
  { key: 'unknown', label: '몰라요' },
];

export default function Info() {
  const { data, input, update } = useTrip();
  const { age, days } = input;
  const wide = useWide();

  const basics = (
    <>
      <Section title="나이">
        <Stepper
          label="나이"
          value={age}
          unit="세"
          onDec={() => update({ age: Math.max(18, age - 1) })}
          onInc={() => update({ age: Math.min(39, age + 1) })}
        />
      </Section>

      <Section title="여행지">
        <ChipRow>
          {data.regions.map((r) => (
            <Chip key={r.key} label={r.label} selected={input.region === r.key} onPress={() => update({ region: r.key })} />
          ))}
        </ChipRow>
      </Section>

      <Section title="여행 기간">
        <Stepper
          label="기간"
          value={days}
          unit="일"
          onDec={() => update({ days: Math.max(1, days - (days > 30 ? 10 : 1)) })}
          onInc={() => update({ days: Math.min(365, days + (days >= 30 ? 10 : 1)) })}
        />
        <T size={13} c={color.textMuted} lh={1.5}>
          {input.situation === 'exchange'
            ? '교환학생은 출국부터 귀국까지 체류 기간 전체를 보장받아야 해요.'
            : '출국일부터 귀국일까지의 날짜 수예요.'}
        </T>
      </Section>
    </>
  );

  const extras = (
    <>
      <Section title="계획한 레저 활동" hint="여러 개 선택">
        <ChipRow>
          {data.activities.map((a) => {
            const on = input.activities.includes(a.key);
            return (
              <Chip
                key={a.key}
                label={a.label}
                selected={on}
                onPress={() =>
                  update({
                    activities: on ? input.activities.filter((x) => x !== a.key) : [...input.activities, a.key],
                  })
                }
              />
            );
          })}
        </ChipRow>
        <T size={13} c={color.textMuted} lh={1.5}>
          해당 없으면 비워두세요. 레저 사고는 분쟁이 잦고, 상품마다 보장 여부가 달라요.
        </T>
      </Section>

      <Section title="국내 실손보험이 있나요?">
        <ChipRow>
          {silsons.map((o) => (
            <Chip key={o.key} label={o.label} selected={input.silson === o.key} onPress={() => update({ silson: o.key })} />
          ))}
        </ChipRow>
        <T size={13} c={color.textMuted} lh={1.5}>
          실손이 있으면 여행자보험의 국내 의료비 특약이 중복될 수 있어서 물어봐요.
        </T>
      </Section>
    </>
  );

  return (
    <Screen maxWidth={960} footer={<PrimaryButton label="다음" onPress={() => router.push('/products')} />}>
      <Stack.Screen options={{ headerRight: () => <T size={13} c={color.textMuted}>1 / 4</T> }} />
      <Badge label={input.situation === 'exchange' ? '교환학생·어학연수' : '단기 해외여행'} />
      {wide ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}>
          <Card style={{ flex: 1, padding: 24, gap: 24 }}>{basics}</Card>
          <Card style={{ flex: 1, padding: 24, gap: 24 }}>{extras}</Card>
        </View>
      ) : (
        <>
          {basics}
          {extras}
        </>
      )}
    </Screen>
  );
}
