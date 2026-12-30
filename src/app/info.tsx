// ② 기본 정보
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { findCountry, type PriorityKey, type Silson } from '@/core';
import { useTrip } from '@/state/trip';
import { Card, Chip, ChipRow, OutlineButton, PrimaryButton, Screen, Section, Stepper, T, WarnLine } from '@/ui/components';
import { useWide } from '@/ui/layout';
import { MyInsuranceLink } from '@/ui/my-insurance-link';
import { SituationCard } from '@/ui/situation-card';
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
  const toggle = (k: PriorityKey) =>
    update({
      priorities: input.priorities.includes(k) ? input.priorities.filter((x) => x !== k) : [...input.priorities, k],
    });
  const country = findCountry(input.country, data);
  const notes = data.priorities.filter((p) => p.note && input.priorities.includes(p.key));

  const priorities = (
    <Section title="가장 챙기고 싶은 보장은 뭐예요?">
      <ChipRow>
        {data.priorities.map((p) => (
          <Chip key={p.key} label={p.label} selected={input.priorities.includes(p.key)} onPress={() => toggle(p.key)} />
        ))}
      </ChipRow>
      {notes.map((p) => (
        <WarnLine key={p.key} text={p.note!} />
      ))}
    </Section>
  );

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
            <Chip
              key={r.key}
              label={r.label}
              selected={input.region === r.key}
              onPress={() => update({ region: r.key })}
            />
          ))}
        </ChipRow>
        <T size={13} c={color.textSub} lh={1.5}>
          나라를 고르면 그곳에서 조심할 위험을 알려드려요. 목록에 없으면 고르지 않아도 돼요.
        </T>
        <ChipRow>
          {data.countries
            .filter((c) => c.region === input.region)
            .map((c) => (
              <Chip
                key={c.key}
                label={c.label}
                selected={input.country === c.key}
                onPress={() => update({ country: input.country === c.key ? null : c.key })}
              />
            ))}
        </ChipRow>
        {country ? (
          <OutlineButton
            label={`${country.label}에서 조심할 위험 ${country.risks.length}가지 보기`}
            onPress={() => router.push(`/risks/${country.key}`)}
          />
        ) : null}
      </Section>
    </>
  );

  const extras = (
    <>
      <Section title="여행 기간">
        <Stepper
          label="기간"
          value={days}
          unit="일"
          onDec={() => update({ days: Math.max(1, days - (days > 30 ? 10 : 1)) })}
          onInc={() => update({ days: Math.min(365, days + (days >= 30 ? 10 : 1)) })}
        />
      </Section>

      <Section title="국내 실손보험이 있나요?">
        <ChipRow>
          {silsons.map((o) => (
            <Chip
              key={o.key}
              label={o.label}
              selected={input.silson === o.key}
              onPress={() => update({ silson: o.key })}
            />
          ))}
        </ChipRow>
        {/* 이미 든 보험을 모르면 실손 중복 분쟁이 생기기 쉬워서, 여기서 바로 확인하게 해요. */}
        <View style={{ gap: 2, paddingTop: 4 }}>
          <T size={13} c={color.textSub} lh={1.5}>
            있는지 모르겠다면 생명·손해보험협회의 「내보험찾아줌」에서 {'\n'}본인 인증으로 가입한 보험을 확인할 수 있어요.
          </T>
          {/* "몰라요"를 고르면 내 보험을 확인해 보도록 링크가 반짝여요. */}
          <MyInsuranceLink url={data.config.links.myInsurance} glow={input.silson === 'unknown'} />
        </View>
      </Section>
    </>
  );

  return (
    <Screen maxWidth={960} footer={<PrimaryButton label="다음" onPress={() => router.push('/products')} />}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <T size={13} c={color.textMuted}>
              1 / 4
            </T>
          ),
        }}
      />
      <T size={14} c={color.textSub} lh={1.5}>
        알려주신 내용으로 챙기고 싶은 보장이 큰 상품부터 보여드리고, 내 여행에서 특히 조심할 분쟁 사례를 표시해요.
      </T>
      {/* AI 서버가 켜져 있을 때만 나와요. */}
      <SituationCard />
      {wide ? (
        <>
          <Card style={{ padding: 24, gap: 24 }}>{priorities}</Card>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}>
            <Card style={{ flex: 1, padding: 24, gap: 24 }}>{basics}</Card>
            <Card style={{ flex: 1, padding: 24, gap: 24 }}>{extras}</Card>
          </View>
        </>
      ) : (
        <>
          {priorities}
          {basics}
          {extras}
        </>
      )}
    </Screen>
  );
}
