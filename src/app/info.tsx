// ② 기본 정보
import { router, Stack } from 'expo-router';
import { Linking, Pressable, View } from 'react-native';

import type { PriorityKey, Silson } from '@/core';
import { useTrip } from '@/state/trip';
import { Card, Chip, ChipRow, PrimaryButton, Screen, Section, Stepper, T, WarnLine } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { color, touch } from '@/ui/theme';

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
  const notes = data.priorities.filter((p) => p.note && input.priorities.includes(p.key));

  const priorities = (
    <Section title="가장 챙기고 싶은 보장은 뭐예요?">
      <ChipRow>
        {data.priorities.map((p) => (
          <Chip key={p.key} label={p.label} selected={input.priorities.includes(p.key)} onPress={() => toggle(p.key)} />
        ))}
      </ChipRow>
      <T size={13} c={color.textMuted} lh={1.5}>
        여러 개 골라도 돼요. 고른 보장이 큰 상품부터 보여드려요.
      </T>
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
        <T size={13} c={color.textMuted} lh={1.5}>
          출국일부터 귀국일까지의 날짜 수예요. 기간이 길면 가입 기간과 의료 후송 보장도 함께 확인해드려요.
        </T>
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
        <T size={13} c={color.textMuted} lh={1.5}>
          실손이 있으면 여행자보험의 국내 의료비 특약이 중복될 수 있어서 물어봐요.
        </T>
        {/* 이미 든 보험을 모르면 실손 중복 분쟁이 생기기 쉬워서, 여기서 바로 확인하게 해요. */}
        <View style={{ gap: 2, paddingTop: 4 }}>
          <T size={13} c={color.textSub} lh={1.5}>
            있는지 모르겠다면 생명·손해보험협회의 「내보험찾아줌」에서 본인 인증으로 가입한 보험을 확인할 수 있어요.
          </T>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(data.config.links.myInsurance)}
            style={(st) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              minHeight: touch,
              alignSelf: 'flex-start',
              opacity: isHovered(st) || st.pressed ? 0.7 : 1,
            })}
          >
            <Icon name="search" size={18} color={color.primaryDeep} />
            <T w="semibold" size={14} c={color.primaryDeep}>
              내보험찾아줌 바로 가기
            </T>
            <Icon name="chevronRight" size={18} color={color.primaryDeep} />
          </Pressable>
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
