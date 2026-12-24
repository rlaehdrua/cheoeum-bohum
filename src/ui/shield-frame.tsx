// 헤더 로고(방패, icons.tsx 의 shield)와 같은 모양의 큰 테두리. 안에 넣은 내용 크기에 맞춰 늘어나요.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from './theme';

/** 내용이 들어가는 세로 구간. 위는 방패 어깨 아래, 아래는 버튼이 들어갈 만큼 넓은 곳까지예요. */
const TOP = 0.17;
const BOTTOM = 0.83;
const STROKE = 2.5;

/**
 * 로고 경로 "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"(x 4~20, y 2~22)를
 * 너비 w, 높이 h 에 맞춰 다시 그려요.
 */
export function shieldPath(w: number, h: number, inset = 0) {
  const x = (u: number) => inset + u * (w - inset * 2);
  const y = (v: number) => inset + v * (h - inset * 2);
  return [
    `M${x(0.5)} ${y(1)}`,
    `C${x(0.5)} ${y(1)} ${x(1)} ${y(0.8)} ${x(1)} ${y(0.5)}`,
    `L${x(1)} ${y(0.15)}`,
    `L${x(0.5)} ${y(0)}`,
    `L${x(0)} ${y(0.15)}`,
    `L${x(0)} ${y(0.5)}`,
    `C${x(0)} ${y(0.8)} ${x(0.5)} ${y(1)} ${x(0.5)} ${y(1)}`,
    'Z',
  ].join(' ');
}

/**
 * 방패 테두리 안에 내용을 넣어요. 내용을 먼저 재고, 그 크기에 맞춰 방패 높이·너비를 정해요.
 * maxWidth 보다 넓어지지 않고, 로고 비율(가로 0.8 : 세로 1)보다 홀쭉해질 수는 있어요.
 */
export function ShieldFrame({
  children,
  maxWidth,
  sidePad = 32,
  style,
}: {
  children: ReactNode;
  maxWidth: number;
  sidePad?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  const H = box.h ? box.h / (BOTTOM - TOP) : 0;
  const W = Math.min(maxWidth, Math.max(box.w + sidePad * 2, H * 0.8));

  return (
    <View style={[{ alignSelf: 'center', alignItems: 'center', width: W || undefined, height: H || undefined }, style]}>
      {H ? (
        <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Path
            d={shieldPath(W, H, STROKE / 2)}
            fill={color.surface}
            stroke={color.primary}
            strokeWidth={STROKE}
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
      <View
        style={{ marginTop: H * TOP, maxWidth: maxWidth - sidePad * 2, opacity: H ? 1 : 0 }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          if (Math.abs(width - box.w) > 0.5 || Math.abs(height - box.h) > 0.5) setBox({ w: width, h: height });
        }}
      >
        {children}
      </View>
    </View>
  );
}
