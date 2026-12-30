// 보장 금액 견주기: 실제로 든 금액(흔한 경우·큰 경우)에 상품 한도가 닿는지 막대로 보여줘요.
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { about, coverageRows, domesticAdvice, findCountry, levelText, man, type CoverageRow, type CoverLevel, type Product } from '@/core';
import { useTrip } from '@/state/trip';

import { Badge, Disclaimer, T } from './components';
import { Icon } from './icons';
import { color, radius, touch } from './theme';

const TONE = { 0: 'warn', 1: 'neutral', 2: 'primary' } as const;

/** 두 칸 막대: 왼쪽은 흔한 경우, 오른쪽은 큰 경우 (이름은 보장마다 달라요) */
function Steps({ level }: { level: CoverLevel }) {
  const on = (n: number) => level !== null && level >= n;
  const fill = level === 2 ? color.primary : color.primaryLine;
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[1, 2].map((n) => (
        <View key={n} style={[s.step, { backgroundColor: on(n) ? fill : level === 0 ? color.warnLine : color.track }]} />
      ))}
    </View>
  );
}

function Row({ row, withProduct }: { row: CoverageRow; withProduct: boolean }) {
  const [open, setOpen] = useState(false);
  const { common, serious, costs } = row;
  const has = costs.length > 0;
  const status = levelText(row);
  const amounts = [common && `${row.names[0]} ${about(common.max)}`, serious && `${row.names[1]} ${about(serious.max)}`].filter(Boolean).join(' · ');
  return (
    <View style={s.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        disabled={!has}
        onPress={() => setOpen(!open)}
        style={{ gap: 8, minHeight: touch, justifyContent: 'center' }}
      >
        <View style={s.line}>
          <T w="bold" size={15} style={{ flex: 1 }}>
            {row.label}
            {row.risks ? <T size={12} c={color.textMuted}>{`  위험 ${row.risks}가지`}</T> : null}
          </T>
          {withProduct ? (
            <T w="bold" size={15} c={row.limit === null ? color.textMuted : color.text}>
              {row.limit === null ? '한도 확인 필요' : man(row.limit)}
            </T>
          ) : null}
          {has ? (
            <View style={open ? { transform: [{ rotate: '180deg' }] } : undefined}>
              <Icon name="chevronDown" size={18} color={color.textMuted} />
            </View>
          ) : null}
        </View>
        {withProduct && has ? <Steps level={row.level} /> : null}
        {common || serious ? (
          <View style={s.line}>
            <T size={13} c={color.textSub} lh={1.5} style={{ flex: 1 }}>
              {amounts}
            </T>
            {withProduct && status && row.level !== null ? <Badge label={status} tone={TONE[row.level]} /> : null}
          </View>
        ) : null}
        {row.note ? (
          <T size={12} c={color.warnText} lh={1.5}>
            {row.note}
          </T>
        ) : null}
      </Pressable>
      {open
        ? costs.map((c) => (
            <Pressable
              key={c.source.url + c.situation}
              accessibilityRole="link"
              accessibilityLabel={`${c.situation} 출처 열기`}
              onPress={() => Linking.openURL(c.source.url)}
              style={s.cost}
            >
              <View style={{ flex: 1 }}>
                <T size={13} lh={1.5}>
                  {c.situation}
                </T>
                <T size={12} c={color.textMuted} lh={1.5}>
                  {[c.original, c.year && `${c.year}년`, c.source.publisher].filter(Boolean).join(' · ')}
                </T>
              </View>
              <T w="semibold" size={13}>
                {about(c.max)}
                {c.per === 'day' ? ' / 1일' : ''}
              </T>
              <Icon name="chevronRight" size={14} color={color.textMuted} />
            </Pressable>
          ))
        : null}
    </View>
  );
}

/** product 를 안 넘기면 실제 금액만 보여줘요. */
export function CoverageCheck({ product }: { product?: Product }) {
  const { data, input } = useTrip();
  const rows = coverageRows(product ?? null, input, data).filter((r) => product || r.costs.length);
  const country = findCountry(input.country, data);
  const domestic = domesticAdvice(input);
  const hint = !country
    ? '나라를 고르면 병원비와 이송비도 견줘 드려요. '
    : rows.some((r) => r.key === 'medical' && r.costs.length)
      ? ''
      : `${country.label}의 실제 병원비는 찾지 못했어요. `;
  return (
    <View style={{ gap: 10 }}>
      <View style={s.card}>
        {rows.map((r) => (
          <Row key={r.key} row={r} withProduct={!!product} />
        ))}
        <View style={[s.row, s.line, { minHeight: touch }]}>
          <T w="bold" size={15}>
            국내 의료비
          </T>
          <T size={13} c={domestic.tone === 'consider' ? color.textSub : color.warnText} lh={1.5} style={{ flex: 1, textAlign: 'right' }}>
            {domestic.text}
          </T>
        </View>
      </View>
      <Disclaimer
        text={`${hint}공개된 실제 금액의 가운데 값이고 권장 금액은 아니에요. AI가 찾았고, ${data.costs._meta.ratesAt} 환율이에요.`}
      />
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: color.surface, borderRadius: radius.lg, borderWidth: 1.5, borderColor: color.border, paddingHorizontal: 16 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.border },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { flex: 1, height: 8, borderRadius: 4 },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 52, paddingTop: 8 },
});
