// ① 첫 화면: 서비스 소개. 분쟁 사례는 여기서 보여주지 않고, 상품을 고른 뒤에 상품별로 보여줘요.
// 「내보험찾아줌」 안내는 여행 정보의 실손보험 질문으로 옮겼어요.
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandMark, introProgress, phase, REVEAL } from '@/ui/brand';
import { T } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { ShieldFrame } from '@/ui/shield-frame';
import { color } from '@/ui/theme';

/** 동그란 시작 버튼의 지름 */
const START = 148;

export default function Home() {
  const wide = useWide();
  const { width } = useWindowDimensions();

  // 앱을 열 때 "보험과 분쟁"이 헤더에 새겨진 뒤(@/ui/brand), 안내 문구가 떠오르고 버튼이 커지며 나타나요.
  const introStyle = useAnimatedStyle(() => {
    const v = phase(introProgress.value, REVEAL.intro[0], REVEAL.intro[1]);
    return { opacity: v, transform: [{ translateY: 18 * (1 - v) }] };
  });
  // 방패 테두리는 문구보다 조금 먼저, 살짝 커지며 나타나요.
  const shieldStyle = useAnimatedStyle(() => {
    const v = phase(introProgress.value, REVEAL.intro[0] - 0.04, REVEAL.intro[1]);
    return { opacity: v, transform: [{ scale: 0.94 + 0.06 * v }] };
  });
  const startStyle = useAnimatedStyle(() => {
    const v = phase(introProgress.value, REVEAL.start[0], REVEAL.start[1]);
    return {
      opacity: v,
      transform: [{ scale: 0.7 + 0.3 * Easing.out(Easing.back(1.6))(v) }],
    };
  });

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

  // 안내 문구와 시작 버튼을 로고와 같은 방패 모양 테두리 안에 넣어요.
  const shield = (
    <Animated.View style={shieldStyle}>
      <ShieldFrame maxWidth={wide ? 720 : Math.min(width - 32, 420)} sidePad={wide ? 40 : 18}>
        <View style={{ gap: wide ? 18 : 12 }}>
          {intro}
          {start}
        </View>
      </ShieldFrame>
    </Animated.View>
  );

  // 웹 넓은 화면: 방패를 가운데 한 단으로 보여줘요. 로고는 상단 바에 있어요.
  if (wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScrollView contentContainerStyle={s.wideContent}>{shield}</ScrollView>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 40,
          paddingBottom: 24,
          gap: 14,
        }}
      >
        <BrandMark size={15} />
        {shield}
      </ScrollView>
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
});
