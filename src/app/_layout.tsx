import {
  IBMPlexSansKR_400Regular,
  IBMPlexSansKR_500Medium,
  IBMPlexSansKR_600SemiBold,
  IBMPlexSansKR_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-kr';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';

import { TripProvider } from '@/state/trip';
import { BrandIntro } from '@/ui/brand';
import { useWide } from '@/ui/layout';
import { color, font } from '@/ui/theme';
import { TopBar } from '@/ui/top-bar';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    IBMPlexSansKR_400Regular,
    IBMPlexSansKR_500Medium,
    IBMPlexSansKR_600SemiBold,
    IBMPlexSansKR_700Bold,
  });
  // 웹 넓은 화면에서는 스택 헤더 대신 상단 바를 써요.
  const wide = useWide();
  // 첫 화면은 로고가 방패 안에 있어서 상단 바를 두지 않아요.
  const home = usePathname() === '/';

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <TripProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: color.bg }}>
        {wide && !home ? <TopBar /> : null}
        <Stack
          screenOptions={{
            // 화면 전환: 네이티브는 여기서, 웹은 src/ui/transition.tsx 에서 넣어요.
            // Android 도 iOS 처럼 옆으로 넘어가요. (iOS 는 기본값이 옆으로 넘기기예요)
            animation: Platform.OS === 'android' ? 'slide_from_right' : 'default',
            headerShown: !wide,
            headerTintColor: color.text,
            headerTitleStyle: { fontFamily: font.bold, fontSize: 17 },
            headerStyle: { backgroundColor: color.surface },
            headerShadowVisible: true,
            headerBackButtonDisplayMode: 'minimal',
            contentStyle: { backgroundColor: color.bg },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: '보험과 분쟁' }} />
          <Stack.Screen name="info" options={{ title: '여행 정보' }} />
          <Stack.Screen name="risks/[country]" options={{ title: '여행지 위험' }} />
          <Stack.Screen name="products" options={{ title: '상품 고르기' }} />
          <Stack.Screen name="product/[id]" options={{ title: '분쟁 사례' }} />
          <Stack.Screen name="simulate/[id]" options={{ title: '미리 겪어보기' }} />
          <Stack.Screen name="decide/[id]" options={{ title: '가입 결정' }} />
        </Stack>
        {/* 앱을 열 때마다 한 번: "보험과 분쟁"이 갈라졌다가 방패 안에 새겨져요. 누르면 건너뛰어요. */}
        <BrandIntro />
      </View>
    </TripProvider>
  );
}
