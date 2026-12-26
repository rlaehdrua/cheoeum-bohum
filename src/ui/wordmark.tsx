// 서비스 이름 "보험과 분쟁" 글자 로고. '험'의 ㅁ 은 방패, '쟁'의 ㅐ 는 번개 모양이에요.
// 글자와 방패는 파란색(보험), 번개만 주황색(분쟁)이에요.
// 경로는 scripts/make-wordmark.py 가 앱 글꼴에서 만들어요(src/ui/wordmark-paths.ts).
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from './theme';
import { WORDMARK } from './wordmark-paths';

/** size 는 글자 크기(px)예요. 같은 크기의 글자 한 줄과 너비·높이가 같아요. */
export function Wordmark({
  size,
  label,
  fill = color.primary,
  boltFill = color.warnStrong,
}: {
  size: number;
  label: string;
  fill?: string;
  boltFill?: string;
}) {
  const w = (size * WORDMARK.width) / 1000;
  const h = (size * WORDMARK.height) / 1000;
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={{ width: w, height: h }}>
      <Svg width={w} height={h} viewBox={`0 0 ${WORDMARK.width} ${WORDMARK.height}`} pointerEvents="none">
        {WORDMARK.glyphs.map((d, i) => (
          <Path key={i} d={d} fill={fill} />
        ))}
        <Path d={WORDMARK.shield} fill={fill} />
        <Path d={WORDMARK.bolt} fill={boltFill} />
      </Svg>
    </View>
  );
}
