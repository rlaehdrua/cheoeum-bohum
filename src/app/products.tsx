// ② 상품 고르기: 순위 없이 모든 상품을 보여주고, 상품마다 자주 생기는 분쟁을 미리 알려줘요.
import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { won, type ProductEntry } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, CASE_NOTE, DISCLAIMER, Disclaimer, OutlineButton, Screen, T, WarnLine } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { sticky, useWide } from '@/ui/layout';
import { color, radius } from '@/ui/theme';

/** 카드에 미리 보여줄 사례 제목 수 */
const PREVIEW = 3;

function ProductCard({ entry, style }: { entry: ProductEntry; style?: StyleProp<ViewStyle> }) {
  const { data, checked } = useTrip();
  const q = entry.product;
  const tier = data.tiers.find((t) => t.key === q.tier)?.label;
  const done = checked(q.id).filter((id) => entry.cases.some((c) => c.id === id)).length;

  return (
    <Card style={style}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <T size={13} c={color.textMuted}>
          {q.co}
        </T>
        {tier ? <Badge label={tier} tone="neutral" /> : null}
      </View>
      <T w="bold" size={17}>
        {q.name}
      </T>
      <T size={13} c={color.textSub} lh={1.5}>
        {q.oneLine}
      </T>

      <View style={s.cases}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <Icon name="alert" size={16} color={color.warnStrong} />
          <T w="semibold" size={13} c={color.warnText}>
            자주 생기는 분쟁 {entry.cases.length}건
          </T>
          {entry.hotCount ? <Badge label={`내 조건에서 주의 ${entry.hotCount}건`} tone="warn" /> : null}
        </View>
        {entry.cases.slice(0, PREVIEW).map((c) => (
          <T key={c.id} size={13} c={color.textSub} lh={1.5} numberOfLines={1}>
            · {c.title}
          </T>
        ))}
        {entry.cases.length > PREVIEW ? (
          <T size={12} c={color.textMuted}>
            외 {entry.cases.length - PREVIEW}건
          </T>
        ) : null}
      </View>

      {entry.issues.length ? <WarnLine text={'내 조건과 안 맞아요: ' + entry.issues.join(' · ')} /> : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 'auto' }}>
        <View style={{ flex: 1 }}>
          <T size={12} c={color.textMuted}>
            참고 보험료 {won(q.price)}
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

export default function Products() {
  const { data, input, entries } = useTrip();
  const wide = useWide();
  const label = (k: string, list: { key: string; label: string }[]) => list.find((x) => x.key === k)?.label ?? k;
  const silsonText = { yes: '실손 있음', no: '실손 없음', unknown: '실손 모름' }[input.silson];

  const summary = (
    <View style={s.summary}>
      <T w="bold" size={15} lh={1.5}>
        {input.situation === 'exchange' ? '교환학생·어학연수' : '단기 해외여행'} ·{' '}
        {[label(input.region, data.regions), `${input.days}일`, `${input.age}세`, silsonText].join(' · ')}
      </T>
      <T size={13} c={color.textMuted}>
        {input.activities.length
          ? '레저: ' + input.activities.map((a) => label(a, data.activities)).join(', ')
          : '레저 활동 없음'}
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
      <T size={14} c={color.textMuted} lh={1.5}>
        순위는 매기지 않아요. 상품을 고르면 그 상품에서 자주 생기는 분쟁 사례를 보여드려요.
      </T>
    </View>
  );

  const list = entries.map((e) => (
    <ProductCard key={e.product.id} entry={e} style={wide ? s.gridItem : undefined} />
  ));

  const notes = <Disclaimer text={CASE_NOTE + ' ' + DISCLAIMER} />;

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
  cases: { padding: 12, borderRadius: radius.sm, backgroundColor: color.neutralSoft, gap: 4 },
});
