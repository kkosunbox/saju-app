/**
 * MBTI × 일간 풀이 중간에 끼우는 것 중 이 화면에만 있는 것 — 여덟 글자 중 한 글자(원국표 → 상세 사주).
 * 상황별 이어 보기 · 운알이 질문 카드는 components/ContentHooks 를 쓴다. 노출·클릭은 day_stem 화면으로 남긴다.
 */
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { usePremium } from '../../context/PremiumContext';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { usePromoTrack } from '../../components/PromoSlot';
import type { Promo } from '../../services/promo/promos';
import { BRANCHES, ELEMENT_INFO, STEMS } from '../../data/sajuData';
import type { Pillar } from '../../types/content';
import { josa } from '../../services/share/shareSpecs';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW } from '../../theme/typography';

const SCREEN = 'day_stem';

const COLS = [['시주', 'hour'], ['일주', 'day'], ['월주', 'month'], ['년주', 'year']] as const;

/** 일간 풀이 바로 아래 — 원국표에서 일간 한 칸만 밝히고, 나머지 글자의 이야기는 상세 사주로 */
export function NatalTeaser({ stemName, promo, color }: { stemName: string; promo: Promo; color: string }) {
  const { user } = useApp();
  const { owned } = usePremium();
  const scope = useContentScope();
  const onPress = usePromoTrack(SCREEN, `${promo.track}:natal`, promo.go);
  const chart = user?.natal?.chart;
  if (!chart) return null;
  const have = owned(promo.item.key, scope?.profileId ?? undefined);
  // 태어난 시를 모르면 여섯 글자만 있다
  const rest = chart.hour ? '일곱' : '다섯';
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [s.card, pressed && s.pressed]}>
      <Text accessibilityRole="header" style={s.cardTitle}>{stemName} 말고도, 내 사주엔 {rest} 글자가 더 있어요</Text>
      <View style={s.pillars}>
        {COLS.map(([label, k]) => {
          const p: Pillar | null = chart[k];
          const me = k === 'day';
          return (
            <View key={k} style={[s.pillar, me && { borderColor: color, backgroundColor: color + '14' }]}>
              <Text style={[s.pLabel, me && { color }]}>{label}{me ? ' · 나' : ''}</Text>
              {p ? (
                <>
                  <Text style={[s.pHan, { color: ELEMENT_INFO[STEMS[p.stem].element].hex }, !me && s.dim]}>{STEMS[p.stem].hanja}</Text>
                  <Text style={[s.pHan, s.dim, { color: ELEMENT_INFO[BRANCHES[p.branch].element].hex }]}>{BRANCHES[p.branch].hanja}</Text>
                </>
              ) : <Text style={[s.pHan, s.dim, { color: colors.inkMute }]}>?</Text>}
            </View>
          );
        })}
      </View>
      <Text style={s.cardBody}>
        이 글자들이 {stemName}{josa(stemName, '을', '를')} 돕는지 누르는지에 따라, 같은 {stemName}{josa(stemName, '이라도', '라도')} 전혀 다른 사람이 돼요.
      </Text>
      <Text style={[s.cta, { color }]}>{have ? '상세 사주 다시보기 →' : '상세 사주 해석으로 이어 보기 →'}</Text>
    </Pressable>
  );
}

const INK = isDark ? colors.ink : '#000000';
const SUB = isDark ? colors.inkMute : '#666666';
const LINE = isDark ? colors.line : '#E8E8E8';
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const s = StyleSheet.create({
  pressed: { opacity: 0.6 },

  card: { marginTop: 12, padding: 16, borderRadius: radius.lg, borderWidth: 1, borderColor: LINE },
  cardTitle: { ...sansW('700'), fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: isDark ? colors.ink : '#222222', ...TIGHT },
  pillars: { flexDirection: 'row', gap: 8, marginTop: 12 },
  pillar: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: LINE, gap: 2 },
  pLabel: { ...sansW('600'), fontSize: 11, lineHeight: 14, color: SUB, marginBottom: 2, ...TIGHT },
  pHan: { ...sansW('700'), fontSize: 20, lineHeight: 26 },
  dim: { opacity: 0.3 },
  cardBody: { ...sansW('400'), fontSize: 13, lineHeight: 20, letterSpacing: -0.65, color: INK, marginTop: 12, ...TIGHT },
  cta: { ...sansW('700'), fontSize: 13, lineHeight: 16, letterSpacing: -0.52, marginTop: 10, ...TIGHT },

});
