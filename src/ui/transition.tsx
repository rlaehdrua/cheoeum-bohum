// 화면 전환 애니메이션(웹). 단계가 이어지는 흐름이라 가로 방향으로 이어지는 전환(Material 의 shared axis)을 써요.
// 다음 단계로 가면 오른쪽에서, 이전 단계로 가면 왼쪽에서 살짝 밀려오며 나타나요.
// 웹의 Stack 은 전환 효과가 없어서 여기서 직접 넣고, 네이티브는 Stack 의 기본 전환을 써요(_layout.tsx).
import { useIsFocused, useNavigation } from 'expo-router';
import { useLayoutEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Platform, View } from 'react-native';

const SLIDE_MS = 300;
const LOGO_MS = 460;
const SHIFT = 48;
// 빠르게 출발해서 부드럽게 멈춰요.
const EASE = 'cubic-bezier(0.2, 0, 0, 1)';

type Box = ComponentRef<typeof View>;
type Rect = { x: number; y: number; w: number; h: number };

/** 웹에서 View 의 ref 는 DOM 요소예요. 네이티브이거나 "동작 줄이기"를 켰으면 null 이라 움직이지 않아요. */
function animatable(node: Box | null): HTMLElement | null {
  if (Platform.OS !== 'web' || !node) return null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  return node as unknown as HTMLElement;
}

/** 마지막으로 본 화면의 순서 */
let lastIndex: number | null = null;

/**
 * 새 화면이 더 뒤면 1(다음), 더 앞이면 -1(이전), 처음이거나 같은 화면이면 0이에요.
 * 컴포넌트 안에 쓰면 React Compiler 를 거치며 읽기와 쓰기 순서가 바뀌어서 밖에 둬요.
 */
function moveTo(index: number): -1 | 0 | 1 {
  const from = lastIndex;
  lastIndex = index;
  if (from === null || from === index) return 0;
  return from < index ? 1 : -1;
}

/**
 * 화면 내용을 감싸요(Screen, 첫 화면). 웹은 화면 코드를 나눠 받아서, 바깥 Stack 이 아니라
 * 내용에 넣어야 내용이 준비된 순간에 움직여요.
 */
export function ScreenTransition({ children }: { children: ReactNode }) {
  const ref = useRef<Box>(null);
  const focused = useIsFocused();
  const navigation = useNavigation();

  useLayoutEffect(() => {
    if (!focused) return;
    // 지금 보이는 화면이 스택에서 몇 번째인지예요.
    const index = navigation.getState()?.index ?? 0;
    const dir = moveTo(index);
    // 앱을 처음 열 때는 첫 화면 애니메이션이 있어서 넣지 않아요.
    if (dir === 0) return;
    const el = animatable(ref.current);
    if (!el) return;
    // 첫 화면은 로고가 날아가서 이어지니까, 옆으로 밀지 않고 나타나기만 해요.
    const x = index === 0 ? 0 : dir * SHIFT;
    const anim = el.animate(
      [
        { opacity: 0, transform: `translateX(${x}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: SLIDE_MS, easing: EASE },
    );
    return () => anim.cancel();
  }, [focused, navigation]);

  return (
    <View ref={ref} style={{ flex: 1 }}>
      {children}
    </View>
  );
}

/** 로고가 마지막으로 있던 자리: 첫 화면의 방패 안, 상단 바 */
export type LogoPlace = 'home' | 'bar';
const logoRects: Record<LogoPlace, Rect | null> = { home: null, bar: null };

function rectOf(el: HTMLElement): Rect | null {
  const r = el.getBoundingClientRect();
  return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
}

/** 로고 자리를 기억해요. 화면을 떠나기 직전에 불러요. */
export function rememberLogo(place: LogoPlace, node: Box | null) {
  const el = animatable(node);
  if (el) logoRects[place] = rectOf(el) ?? logoRects[place];
}

/** 로고가 다른 자리(from)에서 지금 자리로 날아오게 해요. 기억한 자리가 없으면 그대로 둬요. */
export function flyLogo(from: LogoPlace, node: Box | null) {
  const el = animatable(node);
  const a = logoRects[from];
  const b = el && rectOf(el);
  if (!el || !a || !b) return;
  const dx = a.x + a.w / 2 - (b.x + b.w / 2);
  const dy = a.y + a.h / 2 - (b.y + b.h / 2);
  const anim = el.animate(
    [{ transform: `translate(${dx}px, ${dy}px) scale(${a.w / b.w})` }, { transform: 'none' }],
    { duration: LOGO_MS, easing: EASE },
  );
  return () => anim.cancel();
}
