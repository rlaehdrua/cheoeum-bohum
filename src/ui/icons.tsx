// 선형 SVG 아이콘 (이모지 대신). 24×24 viewBox, stroke 2.
import { Platform } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { color as palette } from './theme';

const paths = {
  back: ['M15 18l-6-6 6-6'],
  chevronRight: ['M9 18l6-6-6-6'],
  chevronDown: ['M6 9l6 6 6-6'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  plane: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4 20-7z'],
  cap: ['M22 10L12 5 2 10l10 5 10-5z', 'M6 12v5c3 2 9 2 12 0v-5'],
  search: ['M21 21l-4.3-4.3'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z'],
  check: ['M20 6L9 17l-5-5'],
  doc: ['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z', 'M14 2v6h6', 'M8 13h8', 'M8 17h5'],
  info: ['M12 16v-4', 'M12 8h.01'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
} as const;

// 아이콘은 장식이라 스크린리더에서 숨겨요. 웹은 RN 전용 속성을 모르기 때문에 aria-hidden을 써요.
const hidden =
  Platform.OS === 'web'
    ? { 'aria-hidden': true }
    : ({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const);

export type IconName = keyof typeof paths;

export function Icon({ name, size = 22, color = palette.text }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...hidden}
    >
      {name === 'search' && <Circle cx={11} cy={11} r={7} />}
      {name === 'info' && <Circle cx={12} cy={12} r={10} />}
      {paths[name].map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
