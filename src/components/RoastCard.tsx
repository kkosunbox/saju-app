import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, isDark } from '../theme/colors';
import { sansW } from '../theme/typography';

const RED = '#FF5A5A';

/**
 * 무료 콘텐츠의 조심할 것 칸 (일간×MBTI 세 줄 · 캐릭터 흑화하면). 유료 리포트의 쓴소리 카드
 * (premium/BitterCard)와 같은 색으로, 제목 없이 문장만 늘어놓는다. 줄이 없으면 그리지 않는다.
 */
export default function RoastCard({ tag = '주의', title, lines, style }: { tag?: string; title: string; lines: readonly string[] | undefined; style?: StyleProp<ViewStyle> }) {
  if (!lines?.length) return null;
  return (
    <View style={[s.card, style]}>
      <View style={s.head}>
        <View style={s.tag}><Text style={s.tagT}>{tag}</Text></View>
        <Text style={s.title} accessibilityRole="header">{title}</Text>
      </View>
      {lines.map((line, i) => (
        <View key={i} style={[s.row, i > 0 && s.rowLine]}>
          {lines.length > 1 ? <Text style={s.num}>{i + 1}</Text> : null}
          <Text style={s.text}>{line}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: isDark ? '#2A1E22' : colors.navy, borderRadius: 12, padding: 18 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  tag: { backgroundColor: RED, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  tagT: { ...sansW('700'), fontSize: 11, lineHeight: 15, letterSpacing: -0.3, color: '#FFFFFF' },
  title: { ...sansW('700'), fontSize: 15, lineHeight: 21, letterSpacing: -0.75, color: '#FFFFFF', flexShrink: 1 },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)', paddingTop: 12 },
  num: { ...sansW('700'), fontSize: 14, lineHeight: 21, color: RED },
  text: { ...sansW('500'), fontSize: 14, lineHeight: 21, letterSpacing: -0.7, color: 'rgba(255,255,255,0.9)', flex: 1 },
});
