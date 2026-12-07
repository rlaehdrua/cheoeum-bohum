// 웹 넓은 화면용 레이아웃 도우미예요. 네이티브와 좁은 웹 화면은 모바일 레이아웃을 그대로 써요.
import { Platform, useWindowDimensions, type PressableStateCallbackType, type ViewStyle } from 'react-native';

/** 이 너비부터 웹 레이아웃(상단 바 + 다단 구성)을 써요. */
export const WIDE_MIN = 900;

export function useWide(): boolean {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_MIN;
}

/** 웹에서만 동작하는 sticky 위치. RN 타입에는 없어서 여기서만 변환해요. */
export function sticky(top: number): ViewStyle {
  return { position: 'sticky', top } as unknown as ViewStyle;
}

/** react-native-web의 Pressable은 hovered 상태도 넘겨줘요. */
export function isHovered(state: PressableStateCallbackType): boolean {
  return !!(state as { hovered?: boolean }).hovered;
}
