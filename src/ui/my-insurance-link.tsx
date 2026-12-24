// 「내보험찾아줌 바로 가기」 링크. glow 가 켜지면 몇 번 반짝인 뒤 옅게 강조된 채로 남아요.
import { useEffect, useRef } from 'react';
import { Linking, Pressable, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { T } from './components';
import { Icon } from './icons';
import { isHovered } from './layout';
import { color, radius, touch } from './theme';

/** 반짝이는 횟수와 한 번의 길이(ms) */
const BLINKS = 3;
const BLINK_MS = 420;

export function MyInsuranceLink({ url, glow }: { url: string; glow: boolean }) {
  const reduceMotion = useReducedMotion();
  // on: 강조 배경(0~1), pulse: 반짝임(0~1)
  const on = useSharedValue(0);
  const pulse = useSharedValue(0);
  // 화면을 처음 열 때는 반짝이지 않고, 사용자가 고른 순간에만 반짝여요("몰라요"가 처음 값이라서요).
  const first = useRef(true);

  useEffect(() => {
    on.set(withTiming(glow ? 1 : 0, { duration: 200 }));
    const opening = first.current;
    first.current = false;
    if (!glow || reduceMotion || opening) {
      pulse.set(withTiming(0, { duration: 150 }));
      return;
    }
    const ease = Easing.inOut(Easing.quad);
    pulse.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: BLINK_MS / 2, easing: ease }),
          withTiming(0, { duration: BLINK_MS / 2, easing: ease }),
        ),
        BLINKS,
      ),
    );
  }, [glow, reduceMotion, on, pulse]);

  const bg = useAnimatedStyle(() => ({
    opacity: on.value * (0.55 + 0.45 * pulse.value),
    transform: [{ scaleX: 1 + 0.04 * pulse.value }, { scaleY: 1 + 0.12 * pulse.value }],
  }));
  const content = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.04 * pulse.value }] }));

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint={glow ? '가입한 실손보험이 있는지 내보험찾아줌에서 확인할 수 있어요' : undefined}
      onPress={() => Linking.openURL(url)}
      style={(st) => [s.link, { opacity: isHovered(st) || st.pressed ? 0.7 : 1 }]}
    >
      <Animated.View style={[s.bg, bg]} pointerEvents="none" />
      <Animated.View style={[s.row, content]}>
        <Icon name="search" size={18} color={color.primaryDeep} />
        <T w="semibold" size={14} c={color.primaryDeep}>
          내보험찾아줌 바로 가기
        </T>
        <Icon name="chevronRight" size={18} color={color.primaryDeep} />
      </Animated.View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  link: { minHeight: touch, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 10, marginLeft: -10 },
  bg: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.lg,
    backgroundColor: color.primarySoft,
    borderWidth: 1.5,
    borderColor: color.primaryLine,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
