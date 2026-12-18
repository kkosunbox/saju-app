import React from 'react';
import { StyleSheet, Text, StyleProp, ViewStyle, View } from 'react-native';
import PressableScale from './PressableScale';
import Seal from './Seal';
import { colors } from '../theme/colors';
import { radius } from '../theme/typography';
import { profileLine, profileType } from '../theme/profileDesign';

interface Props { label: string; sub?: string; selected: boolean; onPress(): void; style?: StyleProp<ViewStyle>; compact?: boolean; variant?: 'default' | 'profile' }

export default function OptionChip({ label, sub, selected, onPress, style, compact, variant = 'default' }: Props) {
  const m = label.match(/^([\u4E00-\u9FFF])\s(.+)$/);
  // 고른 칩은 하늘색 테두리 + 옅은 바탕 — 진한 채움은 화면의 주 버튼(저장 · 궁합 보기)에만 남긴다
  const textStyle = [s.label, compact && { fontSize: 14 }, variant === 'profile' && profileType(13, '600', 16, -0.26), selected && s.labelOn];
  return (
    <PressableScale
      onPress={onPress}
      haptic
      scaleTo={0.95}
      accessibilityState={{ selected }}
      style={[s.base, compact && s.compact, variant === 'profile' && s.profile, style, selected && s.sel]}
    >
      {m ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Seal ch={m[1]} color={selected ? colors.ink : colors.inkSub} />
          <Text style={textStyle}>{m[2]}</Text>
        </View>
      ) : <Text style={textStyle}>{label}</Text>}
      {sub ? <Text style={[s.sub, selected && { color: colors.inkSub }]}>{sub}</Text> : null}
    </PressableScale>
  );
}

const s = StyleSheet.create({
  profile: { minHeight: 40, height: 40, paddingVertical: 0, borderRadius: 5, borderColor: profileLine, backgroundColor: colors.cream },
  base: { minHeight: 52, paddingHorizontal: 6, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  compact: { minHeight: 44 },
  sel: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 1.5 },
  labelOn: { color: colors.ink, fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '600', color: colors.ink, letterSpacing: -0.2 },
  sub: { fontSize: 12, fontWeight: '500', color: colors.inkMute, marginTop: 1 },
});
