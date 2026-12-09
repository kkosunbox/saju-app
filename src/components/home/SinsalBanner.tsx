import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { SINSAL_TITLE } from '../../content/sinsal';
import { radius } from '../../theme/typography';
import { BIG_CARD_TEXT, BigCardCta } from '../BigCard';
import PressableScale from '../PressableScale';
import SinsalSky, { SINSAL_MASCOT, SINSAL_SKY_BASE } from '../SinsalSky';

export default function SinsalBanner({ onPress }: { onPress(): void }) {
  return (
    <PressableScale onPress={onPress} style={s.banner} scaleTo={0.98} accessibilityLabel={`${SINSAL_TITLE}, 바로 확인하기`}>
      <SinsalSky />
      <View style={s.copy}>
        <Text style={BIG_CARD_TEXT.title} numberOfLines={1}>{SINSAL_TITLE}</Text>
        <Text style={BIG_CARD_TEXT.desc} numberOfLines={1}>도화살, 역마살이 내 사주에도?</Text>
        <BigCardCta>바로 확인하기 →</BigCardCta>
      </View>
      <Image source={SINSAL_MASCOT} style={s.art} contentFit="contain" accessible={false} />
    </PressableScale>
  );
}

const s = StyleSheet.create({
  banner: {
    marginTop: 16, minHeight: 128, paddingVertical: 16, paddingLeft: 16, paddingRight: 8,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: radius.lg, backgroundColor: SINSAL_SKY_BASE, overflow: 'hidden',
  },
  copy: { flex: 1 },
  art: { width: 128, maxWidth: '42%', height: 94 },
});
