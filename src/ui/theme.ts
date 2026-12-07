// 프로토타입 캔버스에서 가져온 디자인 토큰이에요.
export const color = {
  bg: '#F5F6FA',
  surface: '#FFFFFF',
  text: '#15192B',
  textSub: '#3B4256',
  textMuted: '#5A6072',
  border: '#E3E6EE',
  borderStrong: '#C9CFDD',
  primary: '#2B50D6',
  primaryDeep: '#1F3FB0',
  primarySoft: '#EBF0FF',
  primaryTint: '#F3F6FF',
  primaryLine: '#C9D5FB',
  neutralSoft: '#EEF0F5',
  track: '#E6E9F1',
  warnBg: '#FFF3E6',
  warnLine: '#F5C9A0',
  warnText: '#A3420B',
  warnStrong: '#C2410C',
  clauseBg: '#FFF7CC',
  clauseLine: '#E0BE3A',
} as const;

export const font = {
  regular: 'IBMPlexSansKR_400Regular',
  medium: 'IBMPlexSansKR_500Medium',
  semibold: 'IBMPlexSansKR_600SemiBold',
  bold: 'IBMPlexSansKR_700Bold',
} as const;

export const radius = { sm: 12, md: 14, lg: 16, pill: 22 } as const;

/** 최소 터치 영역 */
export const touch = 44;
