// ① 상황 선택 (분쟁 사례집 소개)
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTrip } from '@/state/trip';
import { Disclaimer, T } from '@/ui/components';
import { Icon, type IconName } from '@/ui/icons';
import { isHovered, useWide } from '@/ui/layout';
import { color, radius } from '@/ui/theme';

function Option({
  icon,
  title,
  desc,
  onPress,
  trailing = 'chevronRight',
  neutral,
  expanded,
}: {
  icon: IconName;
  title: string;
  desc: string;
  onPress: () => void;
  trailing?: IconName;
  neutral?: boolean;
  expanded?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      style={(st) => [s.option, (st.pressed || isHovered(st)) && { borderColor: color.primary }]}
    >
      <View style={[s.optIcon, { backgroundColor: neutral ? color.neutralSoft : color.primarySoft }]}>
        <Icon name={icon} color={neutral ? color.textSub : color.primary} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <T w="bold" size={16}>
          {title}
        </T>
        <T size={13} c={color.textMuted} lh={1.5}>
          {desc}
        </T>
      </View>
      <Icon name={trailing} size={20} color={color.textMuted} />
    </Pressable>
  );
}

export default function Home() {
  const { update } = useTrip();
  const [showMyIns, setShowMyIns] = useState(false);

  const wide = useWide();

  const intro = (
    <>
      <T w="bold" size={wide ? 44 : 28} lh={1.38} style={{ marginTop: 8 }} accessibilityRole="header">
        {'가입하기 전에,\n분쟁 사례부터\n보여드릴게요'}
      </T>
      <T size={wide ? 17 : 15} c={color.textMuted} lh={1.6}>
        해외여행자보험 상품을 고르면 그 상품에서 자주 생기는 분쟁 사례를 쉬운 말로 풀어드려요. 미리 알고 나서 가입
        여부를 정해보세요.
      </T>
    </>
  );

  const options = (
    <>
      <T w="bold" size={wide ? 17 : 15} style={{ marginTop: wide ? 0 : 18 }}>
        어떤 상황이에요?
      </T>

      <Option
        icon="plane"
        title="단기 해외여행"
        desc="방학·졸업 여행처럼 며칠에서 몇 주 다녀올 때"
        onPress={() => {
          update({ situation: 'trip', days: 7 });
          router.push('/info');
        }}
      />
      <Option
        icon="cap"
        title="교환학생·어학연수"
        desc="한 학기 이상 머물러서 학교 보험 기준도 챙겨야 할 때"
        onPress={() => {
          update({ situation: 'exchange', days: 120 });
          router.push('/info');
        }}
      />
      <Option
        icon="search"
        title="내 보험 먼저 확인하기"
        desc="부모님이 들어둔 보험이 있는지 궁금할 때"
        trailing="chevronDown"
        neutral
        expanded={showMyIns}
        onPress={() => setShowMyIns((v) => !v)}
      />
      {showMyIns ? (
        <View style={s.myIns}>
          <T w="bold">부모님이 들어둔 보험이 있을 수 있어요</T>
          <T size={14} c={color.textSub} lh={1.6}>
            어릴 때 가입한 실손·어린이보험이 아직 유지되는 경우가 많아요. 생명·손해보험협회의 「내보험찾아줌」에서
            본인 인증으로 조회할 수 있어요.
          </T>
          <T w="medium" size={13} c={color.primaryDeep} lh={1.5}>
            앱 안에서 바로 조회하는 기능은 다음 버전에 들어가요.
          </T>
        </View>
      ) : null}
    </>
  );

  const disclaimer = (
    <Disclaimer text="샘플 데이터로 만든 프로토타입이에요. 실제 보험료·약관과 다르며, 가입 권유가 아닌 정보 제공 목적이에요." />
  );

  // 웹 넓은 화면: 왼쪽 소개 + 오른쪽 선택지 2단. 로고는 상단 바에 있어요.
  if (wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScrollView contentContainerStyle={s.wideContent}>
          <View style={s.wideInner}>
            <View style={s.hero}>
              <View style={{ flex: 1, gap: 18, paddingTop: 8 }}>{intro}</View>
              <View style={{ flex: 1, maxWidth: 500, gap: 14 }}>{options}</View>
            </View>
            {disclaimer}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 40, paddingBottom: 24, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="shield" color={color.primary} />
          <T w="bold" c={color.primary}>
            처음보험
          </T>
        </View>
        {intro}
        {options}
        <View style={{ marginTop: 12 }}>{disclaimer}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wideContent: { paddingHorizontal: 32, paddingTop: 72, paddingBottom: 64, alignItems: 'center' },
  wideInner: { width: '100%', maxWidth: 1120, gap: 56 },
  hero: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 64 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.border,
    backgroundColor: color.surface,
  },
  optIcon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  myIns: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.primaryLine,
    gap: 8,
  },
});
