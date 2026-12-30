// 웹 넓은 화면용 상단 바: 로고 + 단계 표시. 네이티브 스택 헤더를 대신해요. 첫 화면에는 없어요(로고가 방패 안에 있어요).
import { router, usePathname } from 'expo-router';
import { useLayoutEffect, useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BRAND, BrandMark } from './brand';
import { T } from './components';
import { Icon } from './icons';
import { color } from './theme';
import { flyLogo, rememberLogo } from './transition';

const steps = [
  { path: '/info', label: '여행 정보' },
  { path: '/products', label: '상품 고르기' },
  { path: '/product', label: '분쟁 사례' },
  { path: '/decide', label: '가입 결정' },
];

export function TopBar() {
  const pathname = usePathname();
  const logo = useRef<ComponentRef<typeof View>>(null);
  // 첫 화면에서 넘어오면 방패 안의 로고가 여기로 날아와요. 돌아갈 때를 위해 이 자리도 기억해요.
  useLayoutEffect(() => {
    rememberLogo('bar', logo.current);
    return flyLogo('home', logo.current);
  }, []);
  // '/product/A' → '/product', '/decide/A' → '/decide'
  // 여행지 위험은 여행 정보 단계에서 열어 보는 화면이에요.
  const current = pathname.startsWith('/risks') ? '/info' : '/' + (pathname.split('/')[1] ?? '');
  const idx = steps.findIndex((x) => x.path === current);

  return (
    <View style={s.bar} role="banner">
      <View style={s.inner}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={`${BRAND} 홈`}
          onPress={() => router.navigate('/')}
          style={s.logo}
        >
          <BrandMark size={17} boxRef={logo} />
        </Pressable>

        {idx >= 0 ? (
          <View style={s.steps} role="navigation" accessibilityLabel="진행 단계">
            {steps.map((st, i) => {
              const on = i === idx;
              const done = i < idx;
              return (
                <View key={st.path} style={s.step}>
                  {i > 0 ? <Icon name="chevronRight" size={16} color={color.borderStrong} /> : null}
                  <View
                    style={[
                      s.num,
                      on || done
                        ? {
                            backgroundColor: on ? color.primary : color.primarySoft,
                            borderColor: on ? color.primary : color.primaryLine,
                          }
                        : { backgroundColor: color.surface, borderColor: color.borderStrong },
                    ]}
                  >
                    <T w="bold" size={12} c={on ? '#FFFFFF' : done ? color.primaryDeep : color.textMuted}>
                      {i + 1}
                    </T>
                  </View>
                  <T w={on ? 'bold' : 'medium'} size={14} c={on ? color.text : color.textMuted}>
                    {st.label}
                  </T>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    // 날아오는 로고가 본문 위로 보이게 해요.
    zIndex: 1,
    backgroundColor: color.surface,
    borderBottomWidth: 1,
    borderBottomColor: color.border,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 1120,
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  steps: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  num: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
