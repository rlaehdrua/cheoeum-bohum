// 보험사 로고 + 이름. 로고는 회사를 구분하는 용도로만 써요 (출처는 README "보험사 로고").
import { Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

import { T } from './components';
import { color } from './theme';

/** 키는 data/real-products.json 의 보험사 id */
const LOGOS: Record<string, ImageSourcePropType | undefined> = {
  db: require('../../assets/images/insurers/db.png'),
  kb: require('../../assets/images/insurers/kb.png'),
  lina: require('../../assets/images/insurers/lina.png'),
  kakaopay: require('../../assets/images/insurers/kakaopay.png'),
  hyundai: require('../../assets/images/insurers/hyundai.png'),
};

export function CompanyName({ id, name }: { id: string; name: string }) {
  const logo = LOGOS[id];
  return (
    <View style={s.row}>
      {/* 바로 옆에 이름이 있어서 화면 낭독기는 로고를 건너뛰어요 */}
      {logo ? <Image source={logo} style={s.logo} alt="" accessible={false} /> : null}
      <T size={13} c={color.textMuted} style={{ flexShrink: 1 }}>
        {name}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  logo: { width: 28, height: 28, borderRadius: 7, borderWidth: 1, borderColor: color.border },
});
