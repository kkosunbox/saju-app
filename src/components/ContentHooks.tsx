/**
 * 무료 콘텐츠 풀이 중간에 끼우는 다음 이야기 — 광고 칸이 아니라 읽던 문단을 이어 가는 모양으로.
 * HookLink: 내 결과 한 조각과 물음 하나로 유료 콘텐츠에 잇는 작은 카드
 * AskUnalCard: 운알이가 건네는 질문 몇 개 — 누르면 그 질문으로 운알톡을 바로 연다
 * 노출·클릭은 화면 이름(screen)으로 promo 기록에 남는다.
 */
import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import SolidIcon from './SolidIcon';
import { usePromoTrack } from './PromoSlot';
import { usePremium } from '../context/PremiumContext';
import { useContentScope } from '../context/ContentScopeContext';
import { usePremiumPreview, type PremiumRef } from '../services/server/premiumApi';
import { trackPromo } from '../services/promo/track';
import type { Promo } from '../services/promo/promos';
import type { ChatSource } from '../services/server/consultApi';
import { useAskConsult } from '../screens/consult/useAskConsult';
import { useChatCostConfirm } from '../screens/consult/ChatCostSheet';
import { colors, isDark } from '../theme/colors';
import { radius, sansW } from '../theme/typography';

const UNAL = require('../../assets/figma/consult/counselor-mascot.webp');
/** 운알톡 하늘색 (AskUnalPopup 테두리 · 탭 바 동그라미와 같은 계열) */
const SKY = '#1BADFE';

/** 이어 보기 카드의 문구 — 내 결과 한 조각(em)을 걸고, 열어 보고 싶게 하는 물음(sub)으로 닫는다 */
export interface Hook { em?: string; title: string; sub: string }

export function HookLink({ screen, promo, track, previewRef, hook, color, kicker, style }: {
  /** 기록용 화면 이름 (day_stem, sinsal …) */
  screen: string;
  promo: Promo;
  /** 기록 항목 — 없으면 promo.track */
  track?: string;
  /** 내 결과 한 조각을 받아 올 미리보기 (없으면 promo.ref) */
  previewRef?: PremiumRef;
  /** 미리보기가 오기 전·없을 때는 data 없이 부른다 */
  hook(data?: unknown): Hook;
  color: string;
  /** 제목 위 작은 한 줄 */
  kicker?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { owned } = usePremium();
  const scope = useContentScope();
  const have = owned(promo.item.key, scope?.profileId ?? undefined);
  const ref = previewRef ?? promo.ref;
  const preview = usePremiumPreview<unknown>(ref ?? { kind: 'saju' }, !!ref);
  const onPress = usePromoTrack(screen, track ?? promo.track, promo.go);
  const h = hook(preview.data ?? undefined);
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [s.hook, { backgroundColor: color + (isDark ? '22' : '10') }, style, pressed && s.pressed]}>
      {kicker ? <Text style={s.kicker}>{kicker}</Text> : null}
      <Text style={s.hookTitle}>
        {h.em ? <Text style={{ color }}>「{h.em}」</Text> : null}{h.title}
      </Text>
      <Text style={s.hookSub}>{h.sub}</Text>
      <View style={s.hookFoot}>
        <Text style={s.hookLabel} numberOfLines={1}>{promo.title}</Text>
        <Text style={[s.hookCta, { color }]}>{have ? '다시 보기 →' : '확인하기 →'}</Text>
      </View>
    </Pressable>
  );
}

export function AskUnalCard({ screen, source, sub, questions, style }: {
  screen: string;
  source: ChatSource;
  /** 제목 아래 한 줄 (예: INTP × 병화 풀이를 기억하고 답해 줘요) */
  sub: string;
  questions: string[];
  style?: StyleProp<ViewStyle>;
}) {
  const { ask, cost } = useAskConsult(`${screen}_chip`);
  const { confirm, sheet } = useChatCostConfirm();
  useEffect(() => { trackPromo('view', screen, 'consult:chip'); }, [screen]);
  const onPress = (q: string) => {
    trackPromo('click', screen, 'consult:chip');
    confirm(cost, () => ask(q, source));
  };
  return (
    <View style={[s.ask, style]}>
      <View style={s.askHead}>
        <Image source={UNAL} style={s.unal} contentFit="contain" accessible={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={s.askTitle}>운알이에게 이어서 물어보세요</Text>
          <Text style={s.askSub} numberOfLines={1}>{sub}</Text>
        </View>
      </View>
      <View style={s.chips}>
        {questions.map(q => (
          <Pressable key={q} onPress={() => onPress(q)} accessibilityRole="button" accessibilityLabel={`운알이에게 묻기: ${q}`} style={({ pressed }) => [s.chip, pressed && s.pressed]}>
            <SolidIcon name="chat" size={14} color={SKY} />
            <Text style={s.chipText}>{q}</Text>
            <Text style={s.chipArrow}>→</Text>
          </Pressable>
        ))}
      </View>
      {sheet}
    </View>
  );
}

const INK = isDark ? colors.ink : '#000000';
const SUB = isDark ? colors.inkMute : '#666666';
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const s = StyleSheet.create({
  pressed: { opacity: 0.6 },

  // 화면 색을 옅게 깐 작은 카드 — 읽던 본문과 이어지되 한 번 더 눈이 가게
  hook: { marginTop: 10, paddingHorizontal: 12, paddingTop: 11, paddingBottom: 10, borderRadius: 10 },
  kicker: { ...sansW('500'), fontSize: 11.5, lineHeight: 15, letterSpacing: -0.35, color: SUB, marginBottom: 4, ...TIGHT },
  hookTitle: { ...sansW('700'), fontSize: 13, lineHeight: 18, letterSpacing: -0.52, color: isDark ? colors.ink : '#222222', ...TIGHT },
  hookSub: { ...sansW('400'), fontSize: 12.5, lineHeight: 17, letterSpacing: -0.5, color: isDark ? colors.inkSub : '#4F4F4F', marginTop: 3, ...TIGHT },
  hookFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 8 },
  hookLabel: { ...sansW('500'), flexShrink: 1, fontSize: 11, lineHeight: 14, letterSpacing: -0.33, color: SUB, ...TIGHT },
  hookCta: { ...sansW('700'), fontSize: 12.5, lineHeight: 15, letterSpacing: -0.5, ...TIGHT },

  // 운알톡 하늘색으로 옅게 칠한 카드 — 본문의 회색 카드와 구분된다
  ask: { marginTop: 12, padding: 14, borderRadius: radius.lg, backgroundColor: isDark ? '#14232F' : '#EEF8FF', borderWidth: 1, borderColor: isDark ? '#1E3A4F' : '#D3EDFD' },
  askHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  unal: { width: 34, height: 30.4 },
  askTitle: { ...sansW('700'), fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: isDark ? colors.ink : '#222222', ...TIGHT },
  askSub: { ...sansW('400'), fontSize: 12, lineHeight: 15, letterSpacing: -0.48, color: SUB, ...TIGHT },
  chips: { gap: 6, marginTop: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 11, borderRadius: 12, backgroundColor: colors.surface },
  chipText: { ...sansW('500'), flex: 1, fontSize: 13, lineHeight: 17, letterSpacing: -0.52, color: INK, ...TIGHT },
  chipArrow: { ...sansW('700'), fontSize: 13, lineHeight: 16, color: SKY },
});
