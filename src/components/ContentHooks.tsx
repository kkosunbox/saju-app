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
import Icon from './Icon';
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

/**
 * 이어 보기 문구 — 문장 하나에 내 결과 한 조각(em)을 색으로만 걸고(괄호 없이), 열어 보고 싶게 하는 물음(sub)으로 닫는다.
 * pre + em + title 이 한 문장으로 읽힌다 (예: '이번 생엔 ' + '곁을 지키는 상대' + '를 만나요')
 */
export interface Hook { pre?: string; em?: string; title: string; sub: string }

/** 받침이 있으면 '이라고', 없으면 '라고' */
const rago = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? '이라고' : '라고'; };
/** 내 설명서로 잇는 문구 — 표지의 한 줄 소개(미리보기)를 걸 수 있으면 건다 */
export const manualHook = (x?: unknown): Hook => {
  const name = (x as { name?: string } | undefined)?.name;
  return name
    ? { pre: '내 설명서 표지엔 ', em: name, title: `${rago(name)} 적혀 있어요`, sub: '이런 나를 어떻게 대하면 되는지 볼까요?' }
    : { title: '이럴 때 나를 어떻게 대하면 좋을까요?', sub: '지쳤을 때 · 서운할 때 · 부탁할 때, 상황별로 볼 수 있어요' };
};

export function HookLink({ screen, promo, track, previewRef, hook, color, variant = 'inline', style }: {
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
  /**
   * inline: 카드 안 본문 다음 — 가는 선 아래 글 한 덩이로 (상자 없이)
   * card: 카드 사이에 홀로 — 화면의 카드와 같은 회색 카드로
   */
  variant?: 'inline' | 'card';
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
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={`${promo.title}: ${h.pre ?? ''}${h.em ?? ''}${h.title}`}
      style={({ pressed }) => [variant === 'card' ? s.hookCard : s.hookInline, style, pressed && s.pressed]}>
      <View style={{ flex: 1 }}>
        <Text style={[s.hookKicker, { color }]} numberOfLines={1}>{promo.title}{have ? ' · 다시 보기' : ''}</Text>
        <Text style={s.hookTitle}>
          {h.pre}{h.em ? <Text style={[s.hookEm, { color }]}>{h.em}</Text> : null}{h.title}
        </Text>
        <Text style={s.hookSub}>{h.sub}</Text>
      </View>
      <Icon name="chevronRight" size={16} strokeWidth={2.2} color={color} />
    </Pressable>
  );
}

export function AskUnalCard({ screen, source, sub, questions, night, style }: {
  screen: string;
  source: ChatSource;
  /** 제목 아래 한 줄 (예: INTP × 병화 풀이를 기억하고 답해 줘요) */
  sub: string;
  questions: string[];
  /** 밤하늘 화면(오늘의 타로) 위 — 늘 어두운 색으로 */
  night?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { ask, cost } = useAskConsult(`${screen}_chip`);
  const { confirm, sheet } = useChatCostConfirm();
  useEffect(() => { trackPromo('view', screen, 'consult:chip'); }, [screen]);
  const onPress = (q: string) => {
    trackPromo('click', screen, 'consult:chip');
    confirm(cost, () => ask(q, source), { worry: q, source });
  };
  return (
    <View style={[s.ask, night && s.askNight, style]}>
      <View style={s.askHead}>
        <Image source={UNAL} style={s.unal} contentFit="contain" accessible={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={[s.askTitle, night && s.nightTitle]}>운알이에게 이어서 물어보세요</Text>
          <Text style={[s.askSub, night && s.nightSub]} numberOfLines={1}>{sub}</Text>
        </View>
      </View>
      <View style={s.chips}>
        {questions.map(q => (
          <Pressable key={q} onPress={() => onPress(q)} accessibilityRole="button" accessibilityLabel={`운알이에게 묻기: ${q}`} style={({ pressed }) => [s.chip, night && s.chipNight, pressed && s.pressed]}>
            <SolidIcon name="chat" size={14} color={SKY} />
            <Text style={[s.chipText, night && s.nightTitle]}>{q}</Text>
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

  // 이어 보기 — 카드 안에서는 가는 선 아래 글 한 덩이, 홀로 둘 때는 화면의 회색 카드
  hookInline: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: isDark ? colors.lineStrong : '#D9DCE2' },
  hookCard: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.lg, backgroundColor: colors.card },
  hookKicker: { ...sansW('600'), fontSize: 11.5, lineHeight: 14, letterSpacing: -0.3, marginBottom: 4, ...TIGHT },
  hookTitle: { ...sansW('600'), fontSize: 13.5, lineHeight: 19, letterSpacing: -0.55, color: isDark ? colors.ink : '#222222', ...TIGHT },
  hookEm: { ...sansW('700') },
  hookSub: { ...sansW('400'), fontSize: 12.5, lineHeight: 17, letterSpacing: -0.5, color: SUB, marginTop: 2, ...TIGHT },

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
  // 오늘의 타로 밤하늘 (#140E1D) 위 — 테마와 상관없이, 타로술사 풀이 칸(#25192F · 테두리 #503952)과 같은 보라로
  askNight: { backgroundColor: '#25192F', borderColor: '#503952' },
  chipNight: { backgroundColor: '#33243F' },
  nightTitle: { color: '#FFFFFF' },
  nightSub: { color: '#BFAFC6' },
});
