// ① 첫 화면: 서비스 소개. 분쟁 사례는 여기서 보여주지 않고, 상품을 고른 뒤에 상품별로 보여줘요.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTrip } from '@/state/trip';
import { BrandMark, introProgress, phase, REVEAL } from '@/ui/brand';
import { T } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { color, radius, touch } from '@/ui/theme';

/** 동그란 시작 버튼의 지름 */
const START = 148;

export default function Home() {
  const { data } = useTrip();
  const [showMyIns, setShowMyIns] = useState(false);

  const wide = useWide();

  // 앱을 열 때 "보험과 분쟁"이 헤더에 새겨진 뒤(@/ui/brand), 안내 문구가 떠오르고 버튼이 커지며 나타나요.
  const introStyle = useAnimatedStyle(() => {
    const v = phase(introProgress.value, REVEAL.intro[0], REVEAL.intro[1]);
    return { opacity: v, transform: [{ translateY: 18 * (1 - v) }] };
  });
  const startStyle = useAnimatedStyle(() => {
    const v = phase(introProgress.value, REVEAL.start[0], REVEAL.start[1]);
    return {
      opacity: v,
      transform: [{ scale: 0.7 + 0.3 * Easing.out(Easing.back(1.6))(v) }],
    };
  });
  const restStyle = useAnimatedStyle(() => ({
    opacity: phase(introProgress.value, REVEAL.rest[0], REVEAL.rest[1]),
  }));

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
        <BrandMark size={15} />
        {intro}
        {start}
        {myIns}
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
