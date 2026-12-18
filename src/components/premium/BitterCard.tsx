import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, isDark } from '../../theme/colors';
import { sansW } from '../../theme/typography';
import { Bitter } from '../../types/reading';

const RED = '#FF5A5A';

/**
 * 쓴소리 전용 칸 (server: reading-bitter.ts). 상세 사주·테마·궁합·속마음·신년·월별이 같은 모양으로 쓴다:
 * 한 방 한 줄 + 직언 셋. 직언마다 놓치는 것(next)을 본문에 이어 붙인다. 예전에 쓴 풀이에는 없으니 없으면 그리지 않는다.
 */
export default function BitterCard({ bitter, label, style }: { bitter: Bitter | undefined; label: string; style?: StyleProp<ViewStyle> }) {
  if (!bitter?.items?.length) return null;
  return (
    <View style={[s.card, style]}>
      <View style={s.head}>
        <View style={s.tag}><Text style={s.tagT}>직언</Text></View>
        <Text style={s.label}>{label}</Text>
      </View>
      <Text style={s.headline}>{bitter.headline}</Text>
      {bitter.items.map((item, i) => (
        <View key={i} style={[s.item, i > 0 && s.itemLine]}>
          <Text style={s.num}>{String(i + 1).padStart(2, '0')}</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{item.title}</Text>
            <Text style={s.text}>{item.next ? `${item.text} ${item.next}` : item.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: isDark ? '#2A1E22' : colors.navy, borderRadius: 12, padding: 18 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tag: { backgroundColor: RED, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  tagT: { ...sansW('700'), fontSize: 11, lineHeight: 15, letterSpacing: -0.3, color: '#FFFFFF' },
  label: { ...sansW('600'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: 'rgba(255,255,255,0.7)', flexShrink: 1 },
  headline: { ...sansW('800'), fontSize: 20, lineHeight: 28, letterSpacing: -1, color: '#FFFFFF', marginTop: 12 },
  item: { flexDirection: 'row', gap: 12, marginTop: 16 },
  itemLine: { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.12)', paddingTop: 16 },
  num: { ...sansW('700'), fontSize: 14, lineHeight: 20, color: RED },
  title: { ...sansW('700'), fontSize: 15, lineHeight: 21, letterSpacing: -0.75, color: '#FFFFFF' },
  text: { ...sansW('400'), fontSize: 13, lineHeight: 19, letterSpacing: -0.65, color: 'rgba(255,255,255,0.82)', marginTop: 4 },
});
