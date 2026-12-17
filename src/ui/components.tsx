import { router } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from './icons';
import { isHovered, useWide } from './layout';
import { color, font, radius, touch } from './theme';

type Weight = keyof typeof font;

export function T({
  w = 'regular',
  size = 15,
  c = color.text,
  lh,
  style,
  ...rest
}: TextProps & { w?: Weight; size?: number; c?: string; lh?: number; style?: StyleProp<TextStyle> }) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: font[w], fontSize: size, color: c, lineHeight: lh ? size * lh : undefined }, style]}
    />
  );
}

/**
 * 스크롤 본문 + 하단 고정 영역.
 * 웹 넓은 화면에서는 본문을 가운데 정렬하고(maxWidth), footer를 본문 끝 오른쪽에 둬요.
 */
export function Screen({
  children,
  footer,
  maxWidth = 720,
}: {
  children: ReactNode;
  footer?: ReactNode;
  maxWidth?: number;
}) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  if (wide) {
    return (
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        <ScrollView contentContainerStyle={s.wideContent}>
          <View style={{ width: '100%', maxWidth, gap: 24 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              style={s.back}
            >
              <Icon name="back" size={18} color={color.textSub} />
              <T w="medium" size={14} c={color.textSub}>
                이전
              </T>
            </Pressable>
            {children}
            {footer ? <View style={{ alignSelf: 'flex-end', minWidth: 280 }}>{footer}</View> : null}
          </View>
        </ScrollView>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 28, gap: 24 }}>{children}</ScrollView>
      {footer ? (
        <View style={[s.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</View>
      ) : null}
    </View>
  );
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <T w="bold">
        {title}
        {hint ? <T size={13} c={color.textMuted}>{'  ' + hint}</T> : null}
      </T>
      {children}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={(st) => [
        s.chip,
        selected
          ? { backgroundColor: color.primarySoft, borderColor: color.primary }
          : { backgroundColor: color.surface, borderColor: isHovered(st) ? color.primary : color.border },
      ]}
    >
      <T w="medium" size={14} c={selected ? color.primaryDeep : color.text}>
        {label}
      </T>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

export function Stepper({
  value,
  unit,
  onDec,
  onInc,
  label,
}: {
  value: number;
  unit: string;
  onDec: () => void;
  onInc: () => void;
  label: string;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} 줄이기`} onPress={onDec} style={s.stepBtn}>
        <T size={22}>−</T>
      </Pressable>
      <T w="bold" size={20} style={{ minWidth: 80, textAlign: 'center' }} accessibilityLiveRegion="polite">
        {value}
        {unit}
      </T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} 늘리기`} onPress={onInc} style={s.stepBtn}>
        <T size={22}>+</T>
      </Pressable>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(st) => [
        s.primary,
        { backgroundColor: disabled ? color.borderStrong : isHovered(st) ? color.primaryDeep : color.primary },
      ]}
    >
      <T w="bold" size={16} c={disabled ? color.textSub : '#FFFFFF'}>
        {label}
      </T>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  selected,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={(st) => [
        s.outline,
        selected
          ? { backgroundColor: color.primary, borderColor: color.primary }
          : { backgroundColor: color.surface, borderColor: isHovered(st) && !disabled ? color.primary : color.borderStrong },
        style,
      ]}
    >
      <T w="semibold" size={14} c={selected ? '#FFFFFF' : disabled ? color.textMuted : color.text}>
        {label}
      </T>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'neutral' | 'warn' }) {
  const t = {
    primary: { bg: color.primarySoft, fg: color.primaryDeep },
    neutral: { bg: color.neutralSoft, fg: color.textSub },
    warn: { bg: color.warnBg, fg: color.warnText },
  }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 10, borderRadius: radius.md, backgroundColor: t.bg }}>
      <T w="semibold" size={12} c={t.fg}>
        {label}
      </T>
    </View>
  );
}

export function WarnLine({ text }: { text: string }) {
  return (
    <View style={s.warn}>
      <T w="medium" size={13} c={color.warnText} lh={1.5} style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

export function Disclaimer({ text }: { text: string }) {
  return (
    <T size={12} c={color.textMuted} lh={1.5}>
      {text}
    </T>
  );
}

/** 분쟁 사례가 나오는 화면마다 붙여요. */
export const CASE_NOTE =
  '사례는 해외여행보험 전반에서 모은 것으로, 이 보험사에서 생긴 분쟁이라는 뜻이 아니에요. ‘샘플 사례’는 자주 생기는 분쟁 유형을 바탕으로 만든 것이고, ‘실제 분쟁 사례’는 출처의 내용을 AI가 요약한 거예요. 정확한 내용은 원문을 확인해 주세요.';

/** 상품 정보·약관이 나오는 화면마다 붙여요. */
export const PRODUCT_NOTE =
  '상품 정보는 보험사·제휴사 페이지, 언론 보도, 비교 글에서 AI로 찾아 정리한 거예요. 찾지 못한 값은 다른 보험사를 참고한 ‘예시’예요. 참고 보험료는 보험다모아 공시(만 30세 남성, 표준보장)를 여행 조건에 맞춰 어림한 금액이고, 위 플랜의 실제 보험료가 아니에요. 약관 문구는 샘플이에요. 가입 권유가 아니니, 가입 전에 보험사에서 꼭 확인해 주세요.';

const s = StyleSheet.create({
  wideContent: { paddingHorizontal: 32, paddingTop: 24, paddingBottom: 64, alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: touch, alignSelf: 'flex-start', paddingRight: 8 },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: color.surface,
    borderTopWidth: 1,
    borderTopColor: color.border,
  },
  chip: {
    minHeight: touch,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    justifyContent: 'center',
  },
  stepBtn: {
    width: touch,
    height: touch,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: color.border,
    backgroundColor: color.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    minHeight: 52,
    paddingHorizontal: 24,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    minHeight: touch,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: color.surface,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: color.border,
    padding: 16,
    gap: 10,
  },
  warn: {
    flexDirection: 'row',
    gap: 8,
    padding: 10,
    borderRadius: radius.sm,
    backgroundColor: color.warnBg,
    borderWidth: 1,
    borderColor: color.warnLine,
  },
});
