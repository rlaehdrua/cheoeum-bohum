// ② 상품 고르기: 내 조건에 맞는 상품 1개를 먼저 추천하고, 나머지도 순위 없이 모두 보여줘요. 내 조건과 안 맞는 점을 알려줘요. 분쟁 사례는 상품을 누르면 나와요.
import { router, Stack } from 'expo-router';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { brief, coverageRows, findCountry, levelText, priceText, type ProductEntry } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, OutlineButton, Screen, T, WarnLine } from '@/ui/components';
import { CompanyName } from '@/ui/company-name';
import { CoverageCheck } from '@/ui/coverage';
import { useWide } from '@/ui/layout';
import { Recommend } from '@/ui/recommend';
import { color, radius } from '@/ui/theme';

function ProductCard({ entry, style }: { entry: ProductEntry; style?: StyleProp<ViewStyle> }) {
  const { data, input, checked } = useTrip();
  const q = entry.product;
  const tier = data.tiers.find((t) => t.key === q.tier)?.label;
  const short = brief(data, 'products', q.id);
  const point = short ? short.point : q.oneLine;
  // 실제 금액과 견줄 수 있는 보장만, 모자랄 수 있는 것부터
  const rows = coverageRows(q, input, data).filter((r) => r.level !== null);
  const low = rows.filter((r) => r.level === 0);
  const enough = rows.filter((r) => r.level !== 0);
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
      {point ? (
        <T size={13} c={color.textSub} lh={1.5}>
          {point}
        </T>
      ) : null}
      {rows.length ? (
        <View style={{ gap: 2 }}>
          {enough.length ? (
            <T size={13} c={color.primaryDeep} lh={1.5}>
              {enough.map((r) => `${r.label} ${levelText(r)}`).join(' · ')}
            </T>
          ) : null}
          {low.length ? (
            <T size={13} c={color.warnText} lh={1.5}>
              모자랄 수 있는 보장: {low.map((r) => r.label).join(', ')}
            </T>
          ) : null}
        </View>
      ) : null}

      {entry.matches.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {entry.matches.map((m) => (
            <Badge key={m.key} label={`${m.label} ${m.value}${m.estimated ? ' (예시)' : ''}`} tone={m.estimated ? 'neutral' : 'primary'} />
          ))}
        </View>
      ) : null}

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
        <OutlineButton label="살펴보기" style={{ minWidth: 110 }} onPress={() => router.push(`/product/${q.id}`)} />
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

  const chosen = data.priorities.filter((p) => input.priorities.includes(p.key));
  const country = findCountry(input.country, data);
  const summary = (
    <View style={s.summary}>
      <T w="bold" size={15} lh={1.5}>
        {[country?.label ?? label(input.region, data.regions), `${input.days}일`, `${input.age}세`, silsonText].join(' · ')}
      </T>
      <T size={13} c={color.textSub} lh={1.5}>
        챙기는 보장: {chosen.length ? chosen.map((p) => p.label).join(', ') : '고르지 않았어요'}
      </T>
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={s.change}>
        <T w="semibold" size={12} c={color.primaryDeep}>
          여행 조건 바꾸기
        </T>
      </Pressable>
      {country ? (
        <Pressable accessibilityRole="button" onPress={() => router.push(`/risks/${country.key}`)} style={s.change}>
          <T w="semibold" size={12} c={color.primaryDeep}>
            {country.label}에서 조심할 위험 보기
          </T>
        </Pressable>
      ) : null}
    </View>
  );

  const intro = (
    <View style={{ gap: 6 }}>
      <T w="bold" size={wide ? 20 : 22} accessibilityRole="header">
        내 조건으로 골라 봤어요
      </T>
      <T size={13} c={color.textSub} lh={1.5}>
        {chosen.length
          ? `${chosen.map((p) => p.short).join('·')} 보장을 가장 크게 보고 골랐어요.`
          : '챙길 보장을 고르면 더 잘 맞게 골라 드려요.'}
      </T>
    </View>
  );

  const list = entries.map((e) => (
    <ProductCard key={e.product.id} entry={e} style={wide ? s.gridItem : undefined} />
  ));

  const others = (
    <T w="bold" size={15} accessibilityRole="header">
      모든 상품{' '}
      <T size={13} c={color.textMuted}>
        {chosen.length ? '고른 보장이 큰 순서' : '순위가 아니에요'}
      </T>
    </T>
  );
  const notes = <UpdateNote />;
  const guide = (
    <View style={{ gap: 10 }}>
      <T w="bold" size={15} accessibilityRole="header">
        얼마까지 들면 좋을까요?
      </T>
      <CoverageCheck />
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <T size={13} c={color.textMuted}>2 / 4</T> }} />
      {wide ? (
        // 웹 넓은 화면: 왼쪽에 내 조건을 고정하고, 오른쪽에 상품을 2열로 보여줘요.
        <Screen maxWidth={1120}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
            <View style={{ width: 340, gap: 16 }}>
              {intro}
              {summary}
              {guide}
              {notes}
            </View>
            <View style={{ flex: 1, gap: 16 }}>
              <Recommend />
              {others}
              <View style={s.grid}>{list}</View>
            </View>
          </View>
        </Screen>
      ) : (
        <Screen>
          {intro}
          {summary}
          <Recommend />
          {guide}
          {others}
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
