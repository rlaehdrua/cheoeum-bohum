// ① 첫 화면: 서비스 소개. 분쟁 사례는 여기서 보여주지 않고, 상품을 고른 뒤에 상품별로 보여줘요.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTrip } from '@/state/trip';
import { T } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { color, radius, touch } from '@/ui/theme';

/** 동그란 시작 버튼의 지름 */
const START = 148;

/** 첫 화면 애니메이션 길이(ms). 앱을 열 때마다 한 번 재생하고, 화면을 누르면 건너뛰어요. */
const INTRO_MS = 1800;

/** 애니메이션 진행도(0~1)의 [from, to] 구간을 0~1로 바꿔요. */
function phase(p: number, from: number, to: number) {
  'worklet';
  return interpolate(p, [from, to], [0, 1], Extrapolation.CLAMP);
}

/**
 * "보험과 분쟁"이 떠올랐다가 "보험"은 왼쪽, "분쟁"은 오른쪽으로 갈라지며 사라져요.
 * 글자는 장식이라 화면 낭독기에서는 숨기고, 안내 문구와 버튼은 처음부터 읽혀요.
 */
/** 갈라지는 글자 하나의 움직임. dir 이 -1 이면 왼쪽, 1 이면 오른쪽으로 가요. */
function useWordStyle(p: SharedValue<number>, dir: -1 | 1, gap: number) {
  return useAnimatedStyle(() => {
    const show = phase(p.value, 0, 0.2);
    const split = phase(p.value, 0.38, 0.72);
    return {
      opacity: show * (1 - split),
      transform: [{ translateX: dir * gap * Easing.out(Easing.cubic)(split) }, { scale: 0.9 + 0.1 * show }],
    };
  });
}

function SplitTitle({ p, wide }: { p: SharedValue<number>; wide: boolean }) {
  const gap = wide ? 240 : 130;
  const left = useWordStyle(p, -1, gap);
  const right = useWordStyle(p, 1, gap);
  const middle = useAnimatedStyle(() => ({
    opacity: phase(p.value, 0, 0.2) * (1 - phase(p.value, 0.34, 0.48)),
  }));
  const size = wide ? 60 : 42;
  return (
    <View
      style={s.splitRow}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
    >
      <Animated.View style={left}>
        <T w="bold" size={size} c={color.primary}>
          보험
        </T>
      </Animated.View>
      <Animated.View style={middle}>
        <T w="bold" size={size} c={color.textMuted}>
          과
        </T>
      </Animated.View>
      <Animated.View style={right}>
        <T w="bold" size={size} c={color.warnText}>
          분쟁
        </T>
      </Animated.View>
    </View>
  );
}

export default function Home() {
  const { data } = useTrip();
  const [showMyIns, setShowMyIns] = useState(false);

  const wide = useWide();

  // 앱을 열 때마다 0 → 1로 재생해요. "동작 줄이기"를 켠 사람에게는 처음부터 마지막 모습을 보여줘요.
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(reduceMotion ? 1 : 0);
  const [playing, setPlaying] = useState(!reduceMotion);
  useEffect(() => {
    if (reduceMotion) return;
    p.set(withTiming(1, { duration: INTRO_MS, easing: Easing.linear }));
    const t = setTimeout(() => setPlaying(false), INTRO_MS);
    return () => clearTimeout(t);
  }, [p, reduceMotion]);
  const skip = () => {
    cancelAnimation(p);
    p.set(1);
    setPlaying(false);
  };

  // 안내 문구는 갈라진 틈에서 떠오르고, 버튼은 조금 뒤에 커지며 나타나요.
  const introStyle = useAnimatedStyle(() => {
    const v = phase(p.value, 0.55, 0.85);
    return { opacity: v, transform: [{ translateY: 18 * (1 - v) }] };
  });
  const startStyle = useAnimatedStyle(() => {
    const v = phase(p.value, 0.7, 1);
    return {
      opacity: v,
      transform: [{ scale: 0.7 + 0.3 * Easing.out(Easing.back(1.6))(v) }],
    };
  });
  const restStyle = useAnimatedStyle(() => ({
    opacity: phase(p.value, 0.85, 1),
  }));

  const overlay = playing ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="첫 화면 애니메이션 건너뛰기"
      onPress={skip}
      style={s.overlay}
    >
      <SplitTitle p={p} wide={wide} />
      <View style={s.skip}>
        <T w="semibold" size={13} c={color.textMuted}>
          건너뛰기
        </T>
      </View>
    </Pressable>
  ) : null;

  const intro = (
    <Animated.View style={[{ gap: 14 }, introStyle]}>
      <T
        w="bold"
        size={wide ? 44 : 28}
        lh={1.38}
        style={{ marginTop: 8, textAlign: 'center' }}
        accessibilityRole="header"
      >
        {wide ? '가입하기 전에,\n분쟁 사례부터 보여드릴게요' : '가입하기 전에,\n분쟁 사례부터\n보여드릴게요'}
      </T>
      <T size={wide ? 17 : 15} c={color.textMuted} lh={1.6} style={{ textAlign: 'center' }}>
        이 상품 어떤 게 문제될까?{'\n'}
        미리 알고 나서 가입 여부를 정해보세요.
      </T>
    </Animated.View>
  );

  const start = (
    <Animated.View style={startStyle}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="보험 상품 찾아보기"
        onPress={() => router.push('/info')}
        style={(st) => [
          s.start,
          (st.pressed || isHovered(st)) && {
            backgroundColor: color.primaryDeep,
          },
        ]}
      >
        <T w="bold" size={17} lh={1.4} c="#FFFFFF" style={{ textAlign: 'center' }}>
          {'보험 상품\n찾아보기'}
        </T>
        <Icon name="chevronRight" size={22} color="#FFFFFF" />
      </Pressable>
    </Animated.View>
  );

  // 실손 중복 분쟁을 막으려면 이미 든 보험부터 알아야 해서 남겨둬요.
  const myIns = (
    <Animated.View style={[{ gap: 8 }, restStyle]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showMyIns }}
        onPress={() => setShowMyIns((v) => !v)}
        style={[s.toggle, { alignSelf: 'center' }]}
      >
        <Icon name="search" size={18} color={color.primaryDeep} />
        <T w="semibold" size={14} c={color.primaryDeep}>
          이미 가입한 보험이 있는지 모르겠어요
        </T>
        <Icon name="chevronDown" size={18} color={color.primaryDeep} />
      </Pressable>
      {showMyIns ? (
        <View style={s.myIns}>
          <T size={14} c={color.textSub} lh={1.6}>
            실손보험이 있으면 국내 의료비는 두 번 받지 못해서 분쟁이 생기기도 해요. 생명·손해보험협회의
            「내보험찾아줌」에서 본인 인증으로 내 보험을 먼저 확인해보세요.
          </T>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(data.config.links.myInsurance)}
            style={s.toggle}
          >
            <T w="semibold" size={14} c={color.primaryDeep}>
              내보험찾아줌 바로 가기
            </T>
            <Icon name="chevronRight" size={18} color={color.primaryDeep} />
          </Pressable>
        </View>
      ) : null}
    </Animated.View>
  );

  // 웹 넓은 화면: 소개와 시작 버튼을 가운데 한 단으로 보여줘요. 로고는 상단 바에 있어요.
  if (wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScrollView contentContainerStyle={s.wideContent}>
          <View style={s.wideInner}>
            {intro}
            {start}
            {myIns}
          </View>
        </ScrollView>
        {overlay}
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 40,
          paddingBottom: 24,
          gap: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="shield" color={color.primary} />
          <T w="bold" c={color.primary}>
            처음보험
          </T>
        </View>
        {intro}
        {start}
        {myIns}
      </ScrollView>
      {overlay}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wideContent: {
    paddingHorizontal: 32,
    paddingTop: 72,
    paddingBottom: 64,
    alignItems: 'center',
  },
  wideInner: { width: '100%', maxWidth: 640, gap: 18 },
  start: {
    width: START,
    height: START,
    borderRadius: START / 2,
    marginVertical: 14,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: color.primary,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  skip: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    minHeight: touch,
    minWidth: touch,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: touch,
    alignSelf: 'flex-start',
  },
  myIns: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.primaryLine,
    gap: 8,
  },
});
