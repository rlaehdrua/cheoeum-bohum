// ④ 가입 결정: 사례마다 "확인했어요"를 누른 뒤에 가입 여부를 정해요.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { brief, decisionGroups, decisionSummary } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, Card, CASE_NOTE, Disclaimer, OutlineButton, PrimaryButton, Screen, T, WarnLine } from '@/ui/components';
import { CompanyName } from '@/ui/company-name';
import { Icon } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { color, radius } from '@/ui/theme';

export default function Decide() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, entry, checked, toggleCheck, checkAll } = useTrip();
  const [decided, setDecided] = useState(false);
  const wide = useWide();

  const e = entry(String(id));
  if (!e) {
    return (
      <Screen>
        <T>상품을 찾을 수 없어요.</T>
      </Screen>
    );
  }
  const q = e.product;
  const sum = decisionSummary(e.cases, checked(q.id));
  const joined = decided && sum.ready;

  // 사례를 모두 확인하고 "가입할래요"를 누른 뒤에만 보험사 가입 페이지로 보내요.
  const join = q.join;
  const goJoin = join ? (
    <View style={{ gap: 6 }}>
      <PrimaryButton
        label={join.product ? `${q.co}에서 가입하기` : `${q.co} 홈페이지로 가기`}
        onPress={() => Linking.openURL(join.url)}
      />
      <T size={12} c={color.textMuted} lh={1.5}>
        {join.product
          ? '보험사 공식 페이지가 열려요. 플랜과 금액은 다를 수 있어요.'
          : '공식 홈페이지가 열려요. 해외여행보험 메뉴에서 찾아 주세요.'}
      </T>
    </View>
  ) : null;

  const actions = (
    <View style={{ gap: 8 }}>
      {joined && goJoin ? (
        goJoin
      ) : (
        <PrimaryButton
          label={sum.ready ? '이 상품으로 가입할래요' : `확인할 사례가 ${sum.total - sum.done}건 남았어요`}
          disabled={!sum.ready}
          onPress={() => setDecided(true)}
        />
      )}
      <OutlineButton label="다른 상품 볼래요" onPress={() => router.navigate('/products')} />
    </View>
  );

  const status = (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T size={13} c={color.textSub}>
            확인한 사례
          </T>
          <T w="bold" size={13} c={color.primaryDeep}>
            {sum.total}건 중 {sum.done}건
          </T>
        </View>
        <View
          style={s.track}
          accessibilityRole="progressbar"
          accessibilityLabel="확인한 사례"
          accessibilityValue={{ min: 0, max: sum.total, now: sum.done }}
        >
          <View style={[s.bar, { width: `${sum.total ? (100 * sum.done) / sum.total : 0}%` }]} />
        </View>
      </View>

      {e.issues.length ? <WarnLine text={'내 조건과 안 맞아요: ' + e.issues.join(' · ')} /> : null}
      {e.warnings.map((w) => (
        <WarnLine key={w} text={w} />
      ))}

      {joined ? (
        <Card style={{ backgroundColor: color.primaryTint, borderColor: color.primaryLine }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="check" size={20} color={color.primaryDeep} />
            <T w="bold" c={color.primaryDeep}>
              {sum.total}건을 모두 확인했어요
            </T>
          </View>
          <T size={14} c={color.textSub} lh={1.6}>
            가입은 보험사 페이지에서 해요. 약관을 한 번 더 확인해 주세요.
          </T>
        </Card>
      ) : null}

      {actions}
    </View>
  );

  const head = (
    <View style={{ gap: 6 }}>
      <CompanyName id={q.id} name={q.co} />
      <T w="bold" size={wide ? 28 : 22} accessibilityRole="header">
        {q.name}, 가입할까요?
      </T>
      <T size={14} c={color.textMuted} lh={1.5}>
        알겠으면 눌러 주세요.
      </T>
    </View>
  );

  // 내 조건에서 주의할 사례는 하나씩, 나머지는 내용을 모두 보여주고 한 번에 확인해요.
  const groups = decisionGroups(e.cases);
  const todo = (c: (typeof e.cases)[number]) => brief(data, 'checks', c.id)?.todo ?? c.check;
  const restDone = groups.rest.every((c) => checked(q.id).includes(c.id));

  const checklist = (
    <View style={{ gap: 10 }}>
      {groups.each.map((c) => {
        const on = checked(q.id).includes(c.id);
        return (
          <Pressable
            key={c.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            onPress={() => toggleCheck(q.id, c.id)}
            style={(st) => [
              s.item,
              {
                backgroundColor: on ? color.primaryTint : color.surface,
                borderColor: on || isHovered(st) ? color.primary : c.hot ? color.warnLine : color.border,
              },
            ]}
          >
            <View
              style={[
                s.box,
                on
                  ? { backgroundColor: color.primary, borderColor: color.primary }
                  : { backgroundColor: color.surface, borderColor: color.borderStrong },
              ]}
            >
              {on ? <Icon name="check" size={18} color="#FFFFFF" /> : null}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <T w="bold" lh={1.5}>
                {todo(c)}
              </T>
              <T size={13} c={color.textMuted} lh={1.5}>
                {c.keyword}
              </T>
              <Badge label="내 조건에서 주의" tone="warn" />
            </View>
          </Pressable>
        );
      })}
      {groups.rest.length ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: restDone }}
          onPress={() => checkAll(q.id, groups.rest.map((c) => c.id), !restDone)}
          style={(st) => [
            s.item,
            { backgroundColor: restDone ? color.primaryTint : color.surface, borderColor: restDone || isHovered(st) ? color.primary : color.border },
          ]}
        >
          <View
            style={[s.box, restDone ? { backgroundColor: color.primary, borderColor: color.primary } : { backgroundColor: color.surface, borderColor: color.borderStrong }]}
          >
            {restDone ? <Icon name="check" size={18} color="#FFFFFF" /> : null}
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <T w="bold" lh={1.5}>
              {groups.each.length ? '그 밖에' : '이것만'} 기억해요
            </T>
            {groups.rest.map((c) => (
              <T key={c.id} size={14} c={color.textSub} lh={1.5}>
                · {todo(c)}
              </T>
            ))}
          </View>
        </Pressable>
      ) : null}
    </View>
  );

  const back = (
    <Pressable accessibilityRole="button" onPress={() => router.back()} style={s.link}>
      <Icon name="doc" size={16} color={color.primaryDeep} />
      <T w="semibold" size={13} c={color.primaryDeep}>
        분쟁 사례 다시 보기
      </T>
    </Pressable>
  );

  const notes = <Disclaimer text={CASE_NOTE} />;
  const stepOpt = <Stack.Screen options={{ headerRight: () => <T size={13} c={color.textMuted}>4 / 4</T> }} />;

  // 웹 넓은 화면: 왼쪽 체크리스트, 오른쪽에 진행 상황과 결정 버튼을 고정해요.
  if (wide) {
    return (
      <Screen maxWidth={1120}>
        {stepOpt}
        {head}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 28 }}>
          <View style={{ flex: 1, gap: 10 }}>
            {checklist}
            {back}
          </View>
          <View style={[{ width: 360, gap: 16 }, s.side]}>
            {status}
            {notes}
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      {stepOpt}
      {head}
      {checklist}
      {back}
      {status}
      {notes}
    </Screen>
  );
}

const s = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderRadius: radius.md,
    borderWidth: 1.5,
    minHeight: 64,
  },
  box: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { height: 8, borderRadius: 4, backgroundColor: color.track, overflow: 'hidden' },
  bar: { height: 8, borderRadius: 4, backgroundColor: color.primary },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  side: { position: 'sticky' as 'relative', top: 24 },
});
