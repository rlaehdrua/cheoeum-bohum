// ② 상품 고르기: 순위 없이 모든 상품을 보여주고, 내 조건과 안 맞는 점을 알려줘요. 분쟁 사례는 상품을 누르면 나와요.
import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { priceText, type ProductEntry } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, Disclaimer, OutlineButton, PRODUCT_NOTE, Screen, T, WarnLine } from '@/ui/components';
import { CompanyName } from '@/ui/company-name';
import { sticky, useWide } from '@/ui/layout';
import { color, radius } from '@/ui/theme';

function ProductCard({ entry, style }: { entry: ProductEntry; style?: StyleProp<ViewStyle> }) {
  const { data, checked } = useTrip();
  const q = entry.product;
  const tier = data.tiers.find((t) => t.key === q.tier)?.label;
  const done = checked(q.id).filter((id) => entry.cases.some((c) => c.id === id)).length;

  return (
    <Card style={style}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <CompanyName id={q.id} name={q.co} />
        {tier ? <Badge label={tier} tone="neutral" /> : null}
        {q.estimated?.length ? <Badge label="예시 포함" tone="neutral" /> : null}
      </View>
      <T w="bold" size={17}>
        {q.name}
      </T>
      <T size={13} c={color.textSub} lh={1.5}>
        {q.oneLine}
      </T>

      {entry.issues.length ? <WarnLine text={'내 조건과 안 맞아요: ' + entry.issues.join(' · ')} /> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
        <View style={{ flex: 1 }}>
          <T size={12} c={color.primary}>
            {priceText(q)}
          </T>
          {done ? (
            <T size={12} c={color.primaryDeep}>
              {entry.cases.length}건 중 {done}건 확인했어요
            </T>
          ) : null}
        </View>
        <OutlineButton label="분쟁 사례 보기" style={{ minWidth: 140 }} onPress={() => router.push(`/product/${q.id}`)} />
      </View>
    </Card>
  );
}

/** 앱을 열 때 검색한 결과: 새로 반영한 정보가 있는지 알려줘요. */
function UpdateNote() {
  const { productUpdate: u } = useTrip();
  const at = u.checkedAt ? new Date(u.checkedAt) : null;
  const when = at ? `${at.getMonth() + 1}월 ${at.getDate()}일에 확인한 정보예요` : '';
  const text = u.updating
    ? '새로운 정보가 있는지 검색하고 있어요'
    : u.changes.length
      ? `새로 반영했어요: ${u.changes.join(', ')}`
      : u.done
        ? `${when}. 새로 반영할 내용은 없었어요`
        : when;
  return (
    <View accessibilityLiveRegion="polite">
      <T w="semibold" size={13} c={color.textSub} lh={1.5}>
        {text}
      </T>
      {u.error && !u.updating ? (
        <T size={12} c={color.warnText} lh={1.5}>
          일부는 확인하지 못했어요: {u.error}
        </T>
      ) : null}
    </View>
  );
}

export default function Products() {
  const { data, input, entries } = useTrip();
  const wide = useWide();
  const label = (k: string, list: { key: string; label: string }[]) => list.find((x) => x.key === k)?.label ?? k;
  const silsonText = { yes: '실손 있음', no: '실손 없음', unknown: '실손 모름' }[input.silson];

  const summary = (
    <View style={s.summary}>
      <T w="bold" size={15} lh={1.5}>
        {[label(input.region, data.regions), `${input.days}일`, `${input.age}세`, silsonText].join(' · ')}
      </T>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={s.change}>
        <T w="semibold" size={12} c={color.primaryDeep}>
          여행 조건 바꾸기
        </T>
      </Pressable>
    </View>
  );

  const intro = (
    <View style={{ gap: 6 }}>
      <T w="bold" size={wide ? 20 : 22} accessibilityRole="header">
        어떤 상품이 궁금해요?
      </T>
    </View>
  );

  const list = entries.map((e) => (
    <ProductCard key={e.product.id} entry={e} style={wide ? s.gridItem : undefined} />
  ));

  const guessed = entries.some((e) => e.product.estimated?.length);
  const notes = (
    <View style={{ gap: 10 }}>
      <UpdateNote />
      <Disclaimer text={PRODUCT_NOTE + (guessed ? ' 카드에 ‘예시 포함’이라고 적힌 상품은 일부 값을 다른 보험사 값으로 채웠어요.' : '')} />
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <T size={13} c={color.textMuted}>2 / 4</T> }} />
      {wide ? (
        // 웹 넓은 화면: 왼쪽에 내 조건을 고정하고, 오른쪽에 상품을 2열로 보여줘요.
        <Screen maxWidth={1120}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
            <View style={[{ width: 320, gap: 16 }, sticky(24)]}>
              {intro}
              {summary}
              {notes}
            </View>
            <View style={[{ flex: 1 }, s.grid]}>{list}</View>
          </View>
        </Screen>
      ) : (
        <Screen>
          {intro}
          {summary}
          <View style={{ gap: 10 }}>{list}</View>
          {notes}
        </Screen>
      )}
    </>
  );
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 },
  gridItem: { width: '49%' },
  summary: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.border,
    gap: 4,
  },
  change: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
