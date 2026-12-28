// 서비스 이름 "보험과 분쟁"과 앱을 열 때의 첫 화면 애니메이션.
// 큰 "보험과 분쟁"이 양옆으로 갈라지고, 그 사이에 방패가 나타나면 방패 안의 로고 자리로 모여 새겨져요.
// 그 뒤에 안내 문구와 시작 버튼이 나타나요. 화면을 누르면 건너뛰어요.
import { useEffect, useRef, useState, type ComponentRef, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  makeMutable,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { T } from './components';
import { useWide } from './layout';
import { Wordmark } from './wordmark';
import { color, touch } from './theme';

export const BRAND = '보험과 분쟁';

/** 애니메이션 길이(ms). 앱을 열 때마다 한 번 재생해요. */
const INTRO_MS = 2600;

// 첫 화면으로 앱을 열 때만 재생해요. 다른 주소로 바로 들어오면 처음부터 끝난 상태(1)예요.
// GitHub Pages 처럼 주소 앞에 저장소 이름이 붙으면(app.json 의 baseUrl), 그 부분을 떼고 비교해요.
function isHomePath(pathname: string) {
  const base = process.env.EXPO_BASE_URL ?? '';
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return path === '' || path === '/' || path === '/index.html';
}
const opensAtHome = Platform.OS !== 'web' || (typeof window !== 'undefined' && isHomePath(window.location.pathname));

/** 애니메이션 진행도(0~1). 로고, 첫 화면 방패·문구·버튼이 같은 값을 보고 움직여요. */
export const introProgress = makeMutable(opensAtHome ? 0 : 1);

/** 진행도의 [from, to] 구간을 0~1로 바꿔요. */
export function phase(p: number, from: number, to: number) {
  'worklet';
  return interpolate(p, [from, to], [0, 1], Extrapolation.CLAMP);
}

// 구간: 떠오르기 0~0.15 · 갈라지기 0.22~0.42 · 로고 자리로 날아가기 0.46~0.74 · 새겨지기 0.74~0.82
const FLY = [0.46, 0.74] as const;
const LAND = [0.74, 0.82] as const;
/** 첫 화면의 방패·안내 문구·버튼이 나타나는 구간 */
export const REVEAL = { shield: [0.42, 0.62], intro: [0.72, 0.88], start: [0.8, 1] } as const;

/** 날아갈 곳: 첫 화면 방패 안의 로고 자리 */
type Box = ComponentRef<typeof View>;
const target: { node: Box | null; size: number } = { node: null, size: 17 };

/**
 * 서비스 이름(글자 로고: '쟁'의 'ㅐ'는 번개). 첫 화면 방패 안과 상단 바에서 써요.
 * 첫 화면에서는 날아온 글자가 닿으면 도장 찍듯 새겨져요.
 */
export function BrandMark({ size = 17, boxRef }: { size?: number; boxRef?: Ref<Box> }) {
  const ref = useRef<Box>(null);
  useEffect(() => {
    const node = ref.current;
    target.node = node;
    target.size = size;
    return () => {
      if (target.node === node) target.node = null;
    };
  }, [size]);

  const text = useAnimatedStyle(() => {
    const v = phase(introProgress.value, LAND[0], LAND[1]);
    return { opacity: v, transform: [{ scale: 1.3 - 0.3 * Easing.out(Easing.back(2.2))(v) }] };
  });
  // 새겨질 때 이름 뒤로 옅은 빛이 퍼졌다가 사라져요.
  const glow = useAnimatedStyle(() => {
    const p = introProgress.value;
    return {
      opacity: phase(p, LAND[0] + 0.02, LAND[1]) * (1 - phase(p, 0.86, 0.98)),
      transform: [{ scaleX: 0.85 + 0.25 * phase(p, LAND[0], 0.98) }, { scaleY: 0.7 + 0.5 * phase(p, LAND[0], 0.98) }],
    };
  });

  return (
    <View ref={boxRef} style={s.mark}>
      <View ref={ref} collapsable={false}>
        <Animated.View style={[s.glow, glow]} pointerEvents="none" />
        <Animated.View style={text}>
          <Wordmark size={size} label={BRAND} />
        </Animated.View>
      </View>
    </View>
  );
}

type Fly = { lx: number; ly: number; rx: number; ry: number; s: number };

/** 갈라지는 글자 하나. dir 이 -1 이면 "보험"(왼쪽), 1 이면 "분쟁"(오른쪽)이에요. */
function useWordStyle(dir: -1 | 1, spread: number, fly: SharedValue<Fly>) {
  return useAnimatedStyle(() => {
    const p = introProgress.value;
    const f = fly.value;
    const split = Easing.out(Easing.cubic)(phase(p, 0.22, 0.42));
    const go = Easing.inOut(Easing.cubic)(phase(p, FLY[0], FLY[1]));
    const sx = dir * spread * split;
    const dx = dir < 0 ? f.lx : f.rx;
    const dy = dir < 0 ? f.ly : f.ry;
    return {
      opacity: phase(p, 0, 0.15) * (1 - phase(p, LAND[0], LAND[1] - 0.02)),
      transform: [{ translateX: sx + (dx - sx) * go }, { translateY: dy * go }, { scale: 1 + (f.s - 1) * go }],
    };
  });
}

/** 앱 전체를 덮는 첫 화면 애니메이션. 루트 레이아웃에 한 번 두면 돼요. */
export function BrandIntro() {
  const reduceMotion = useReducedMotion();
  const wide = useWide();
  const [playing, setPlaying] = useState(opensAtHome && !reduceMotion);
  const big = wide ? 60 : 42;
  const spread = wide ? 120 : 64;
  const left = useRef<Box>(null);
  const right = useRef<Box>(null);
  // 측정 전에는 위로 날아가며 작아지게 해 둬요.
  const fly = useSharedValue<Fly>({ lx: 0, ly: -400, rx: 0, ry: -400, s: 0.3 });

  const [startPlaying] = useState(playing);
  useEffect(() => {
    if (!startPlaying) {
      introProgress.set(1);
      return;
    }
    introProgress.set(0);
    introProgress.set(withTiming(1, { duration: INTRO_MS, easing: Easing.linear }));
    const done = setTimeout(() => setPlaying(false), INTRO_MS + 50);
    // 글자와 로고의 화면 위치를 재서, 글자가 로고의 "보험"·"분쟁" 자리에 정확히 닿게 해요.
    // 화면이 아직 자리 잡기 전일 수 있어서, 날아가기 직전까지 몇 번 다시 재요.
    const measure = () => {
      const l = left.current;
      const r = right.current;
      const t = target.node;
      if (!l || !r || !t) return;
      l.measureInWindow((lx, ly, lw, lh) =>
        r.measureInWindow((rx, ry, rw, rh) =>
          t.measureInWindow((tx, ty, tw, th) => {
            if (!tw || !lw) return;
            const sc = target.size / big;
            const cy = ty + th / 2;
            fly.set({
              lx: tx + (lw * sc) / 2 - (lx + lw / 2),
              ly: cy - (ly + lh / 2),
              rx: tx + tw - (rw * sc) / 2 - (rx + rw / 2),
              ry: cy - (ry + rh / 2),
              s: sc,
            });
          }),
        ),
      );
    };
    const timers = [60, 250, 500, 800, INTRO_MS * FLY[0] - 60].map((ms) => setTimeout(measure, ms));
    return () => {
      clearTimeout(done);
      timers.forEach(clearTimeout);
    };
  }, [startPlaying, big, fly]);

  const leftStyle = useWordStyle(-1, spread, fly);
  const rightStyle = useWordStyle(1, spread, fly);
  const middle = useAnimatedStyle(() => ({
    opacity: phase(introProgress.value, 0, 0.15) * (1 - phase(introProgress.value, 0.18, 0.3)),
  }));

  if (!playing) return null;

  const skip = () => {
    cancelAnimation(introProgress);
    introProgress.set(1);
    setPlaying(false);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="첫 화면 애니메이션 건너뛰기"
      onPress={skip}
      style={s.overlay}
    >
      {/* 글자는 장식이라 화면 낭독기에서는 숨겨요. 로고와 첫 화면 문구는 처음부터 읽혀요. */}
      <View
        style={s.row}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        <View ref={left} collapsable={false}>
          <Animated.View style={leftStyle}>
            <T w="bold" size={big} c={color.primary}>
              보험
            </T>
          </Animated.View>
        </View>
        <Animated.View style={middle}>
          <T w="bold" size={big} c={color.primary}>
            과
          </T>
        </Animated.View>
        <View ref={right} collapsable={false}>
          <Animated.View style={rightStyle}>
            <T w="bold" size={big} c={color.primary}>
              분쟁
            </T>
          </Animated.View>
        </View>
      </View>
      <View style={s.skip}>
        <T w="semibold" size={13} c={color.textMuted}>
          건너뛰기
        </T>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  mark: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  glow: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    left: -12,
    right: -12,
    borderRadius: 999,
    backgroundColor: color.primarySoft,
  },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  skip: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    minHeight: touch,
    minWidth: touch,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
});
