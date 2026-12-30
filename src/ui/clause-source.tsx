import { Linking, Pressable, View } from 'react-native';

import { clauseBasis, type Clause } from '@/core';
import { useTrip } from '@/state/trip';

import { T } from './components';
import { Icon } from './icons';
import { color } from './theme';

/** 근거 조항이 어느 약관의 몇 조인지. 다른 보험사 약관이면 참고라고 적어요. */
export function ClauseSource({ clause, insurerId }: { clause: Clause; insurerId: string }) {
  const { data } = useTrip();
  const { own, sources } = clauseBasis(clause, insurerId, data);
  return (
    <View style={{ gap: 4 }}>
      <T w="semibold" size={12} c={own ? color.primaryDeep : color.textSub} lh={1.5}>
        {own ? '이 보험사 약관' : '다른 보험사 약관 참고 · 이 상품 약관과 다를 수 있어요'}
      </T>
      {sources.map((x) => (
        <Pressable
          key={x.url}
          accessibilityRole="link"
          accessibilityLabel={`${x.co} 약관 원문 열기`}
          onPress={() => Linking.openURL(x.url)}
          style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <T size={12} c={color.textMuted} lh={1.5} style={{ flex: 1 }}>
            {x.co} {x.title}({x.edition}) {x.article}, PDF {x.pages}쪽
          </T>
          <Icon name="chevronRight" size={16} color={color.textMuted} />
        </Pressable>
      ))}
    </View>
  );
}
