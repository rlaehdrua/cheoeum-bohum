// ① 첫 화면: 분쟁 사례집 소개 + 자주 생기는 분쟁 미리보기
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { previewDisputes, type DisputePreview } from '@/core';
import { useTrip } from '@/state/trip';
import { Badge, CASE_NOTE, DISCLAIMER, Disclaimer, PrimaryButton, T } from '@/ui/components';
import { Icon } from '@/ui/icons';
import { useWide } from '@/ui/layout';
import { color, radius, touch } from '@/ui/theme';

/** 첫 화면에 미리 보여줄 사례 수 */
const PREVIEW = 4;

function PreviewCase({ c }: { c: DisputePreview }) {
  return (
    <View style={s.case}>
      <View style={s.badges}>
        <Badge label={c.source ? '실제 분쟁 사례' : '샘플 사례'} tone={c.source ? 'primary' : 'neutral'} />
        <Badge label={c.category} tone="neutral" />
        <Badge label={c.outcomeLabel} tone={c.outcome === 'paid' ? 'primary' : 'warn'} />
      </View>
      <T w="bold" size={16} lh={1.45}>
        {c.title}
      </T>
      {c.source ? (
        <T size={12} c={color.textMuted} lh={1.5}>
          출처: {[c.source.publisher, c.source.date].filter(Boolean).join(' · ')}
        </T>
      ) : null}
    </View>
  );
}

export default function Home() {
  const { data } = useTrip();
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

  const start = <PrimaryButton label="상품별 분쟁 사례 보러 가기" onPress={() => router.push('/info')} />;

  const preview = (
    <>
      <T w="bold" size={wide ? 17 : 15} style={{ marginTop: wide ? 0 : 18 }} accessibilityRole="header">
        이런 분쟁이 자주 생겨요
      </T>
      {previewDisputes(data, PREVIEW).map((c) => (
        <PreviewCase key={c.id} c={c} />
      ))}
    </>
  );

  // 실손 중복 분쟁을 막으려면 이미 든 보험부터 알아야 해서 남겨둬요.
  const myIns = (
    <View style={{ gap: 8 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showMyIns }}
        onPress={() => setShowMyIns((v) => !v)}
        style={s.toggle}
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
        </View>
      ) : null}
    </View>
  );

  const disclaimer = <Disclaimer text={CASE_NOTE + ' ' + DISCLAIMER} />;

  // 웹 넓은 화면: 왼쪽 소개·시작 버튼 + 오른쪽 사례 미리보기 2단. 로고는 상단 바에 있어요.
  if (wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScrollView contentContainerStyle={s.wideContent}>
          <View style={s.wideInner}>
            <View style={s.hero}>
              <View style={{ flex: 1, gap: 18, paddingTop: 8 }}>
                {intro}
                {start}
                {myIns}
              </View>
              <View style={{ flex: 1, maxWidth: 500, gap: 14 }}>{preview}</View>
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
        {start}
        {preview}
        {myIns}
        <View style={{ marginTop: 12 }}>{disclaimer}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wideContent: { paddingHorizontal: 32, paddingTop: 72, paddingBottom: 64, alignItems: 'center' },
  wideInner: { width: '100%', maxWidth: 1120, gap: 56 },
  hero: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 64 },
  case: {
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.border,
    backgroundColor: color.surface,
    gap: 10,
  },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: touch, alignSelf: 'flex-start' },
  myIns: {
    padding: 16,
    borderRadius: radius.lg,
    backgroundColor: color.surface,
    borderWidth: 1.5,
    borderColor: color.primaryLine,
    gap: 8,
  },
});
