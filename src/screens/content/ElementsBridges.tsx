/**
 * 내 오행 보기에서 유료 콘텐츠로 이어 주는 자리 (노출·클릭은 elements 화면으로 남긴다).
 * 이 화면은 개수와 성격까지만 말한다. 적은 기운이 꼭 필요한 기운은 아니라서, '내게 필요한 기운'(용신)은
 * 물음으로 남기고 상세 사주로 잇는다 — 여기서 "물을 채우세요"라고 쓰면 상세 사주와 반대말이 될 수 있다.
 */
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { HookLink, type Hook } from '../../components/ContentHooks';
import PressableScale from '../../components/PressableScale';
import { usePromoTrack } from '../../components/PromoSlot';
import { ELEMENT_COLOR } from '../../content/fiveElements';
import { useContentScope } from '../../context/ContentScopeContext';
import { usePremium } from '../../context/PremiumContext';
import type { Element } from '../../data/sajuData';
import type { Promo } from '../../services/promo/promos';
import type { FiveElements } from '../../services/server/contentApi';
import { josa } from '../../services/share/shareSpecs';
import { usePremiumPreview } from '../../services/server/premiumApi';
import type { SajuPreview, SpousePreview, ThemePreview } from '../../types/premium';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW } from '../../theme/typography';

const SCREEN = 'elements';

/** 많은 기운(타고난 힘) 다음 — 그 힘을 쓸 일 */
export function WorkHook({ promo, color }: { promo: Promo; color: string }) {
  const hook = (x?: unknown): Hook => {
    const p = x as ThemePreview | undefined;
    return p?.kind === 'career' && p.jobs?.[0]
      ? { pre: '내 사주에는 ', em: p.jobs[0], title: ' 쪽이 잘 맞아요', sub: '이 힘이 일에서 가장 잘 풀리는 때는 언제일까요?' }
      : { title: '타고난 힘이 빛나는 일이 따로 있어요', sub: '이 힘이 일에서 가장 잘 풀리는 때는 언제일까요?' };
  };
  return <HookLink screen={SCREEN} promo={promo} color={color} hook={hook} />;
}

/** 없는 기운 다음 — 인연이 가진 기운. 배우자의 기운이 마침 내게 없는 기운이면 그렇게 말해 준다 */
export function SpouseHook({ data, promo, color }: { data: FiveElements; promo: Promo; color: string }) {
  // 인연의 기운은 그 기운 색으로 (흙이면 흙색)
  const el = usePremiumPreview<SpousePreview>({ kind: 'spouse' }).data?.spouseEl;
  const hook = (x?: unknown): Hook => {
    const row = data.elements.find(e => e.key === (x as SpousePreview | undefined)?.spouseEl);
    if (!row) return { title: '내 인연이 가진 기운도 사주에 나와 있어요', sub: '어떤 사람을 언제, 어디서 만나게 될까요?' };
    return {
      pre: row.count ? '내 인연은 ' : '내 인연은 내게 없는 ', em: `${row.name} 기운`, title: '을 가진 사람이에요',
      sub: '이 사람을 언제, 어디서 만나게 될까요?',
    };
  };
  return <HookLink screen={SCREEN} promo={promo} color={el ? ELEMENT_COLOR[el] : color} hook={hook} />;
}

/** 이 화면에서 답하지 않은 것 세 가지 — 상세 사주의 용신 · 희신 · 기신 */
const SLOTS = [['가장 필요한 기운', '내 편'], ['그걸 돕는 기운', '지원군'], ['조심할 기운', '지치는 쪽']] as const;

/** 이어지는 물음 — 용신이 없는 기운과 다르면 그 사실만 알려 준다 (어떤 기운인지는 말하지 않는다) */
function bridgeTitle(data: FiveElements, need?: Element): string {
  const { missing } = data;
  const names = missing.map(m => data.elements.find(e => e.key === m.key)!.name).join('·');
  if (!missing.length) return '다 갖고 있어도, 내게 가장 필요한 기운은 따로 있어요';
  if (need && !missing.some(m => m.key === need)) return `내게 가장 필요한 기운은\n없는 ${names}${josa(names, '이', '가')} 아니에요`;
  return `없는 ${names}, 꼭 채워야 할까요?`;
}

export function NeedBridge({ data, promo }: { data: FiveElements; promo: Promo }) {
  const { owned } = usePremium();
  const scope = useContentScope();
  const have = owned(promo.item.key, scope?.profileId ?? undefined);
  const preview = usePremiumPreview<SajuPreview>({ kind: 'saju' });
  const onPress = usePromoTrack(SCREEN, `${promo.track}:yongsin`, promo.go);
  return (
    <PressableScale onPress={onPress} scaleTo={0.98} style={s.card} accessibilityRole="link" accessibilityLabel={`${promo.title}에서 내게 필요한 기운 확인하기`}>
      <Text style={s.kicker}>{promo.title}</Text>
      <Text style={s.title}>{bridgeTitle(data, preview.data?.yongsin)}</Text>
      <Text style={s.body}>적은 기운이 꼭 필요한 기운은 아니에요. 태어난 계절과 내 사주의 힘까지 함께 봐야, 나를 살리는 기운과 지치게 하는 기운이 갈려요.</Text>
      <View style={s.slots}>
        {SLOTS.map(([label, sub]) => (
          <View key={label} style={s.slot}>
            <View style={s.mark}><Text style={s.q}>?</Text></View>
            <Text style={s.slotLabel}>{label}</Text>
            <Text style={s.slotSub}>{sub}</Text>
          </View>
        ))}
      </View>
      <View style={s.cta}>
        <Text style={s.ctaText}>{have ? '상세 사주 다시보기 →' : `${promo.item.cost}알 · 내게 필요한 기운 확인하기 →`}</Text>
      </View>
    </PressableScale>
  );
}

const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const POINT = ELEMENT_COLOR.water;
const s = StyleSheet.create({
  card: { marginTop: 32, padding: 18, borderRadius: radius.lg, backgroundColor: isDark ? '#182233' : '#EFF5FF', borderWidth: 1, borderColor: isDark ? '#2A3B57' : '#D5E3FB' },
  kicker: { ...sansW('600'), fontSize: 12, lineHeight: 15, letterSpacing: -0.4, color: isDark ? colors.purpleSoft : POINT, ...TIGHT },
  title: { ...sansW('700'), fontSize: 18, lineHeight: 25, letterSpacing: -0.8, color: colors.ink, marginTop: 6, ...TIGHT },
  body: { ...sansW('400'), fontSize: 13, lineHeight: 20, letterSpacing: -0.6, color: colors.inkSub, marginTop: 8, ...TIGHT },
  slots: { flexDirection: 'row', gap: 8, marginTop: 16 },
  slot: { flex: 1, alignItems: 'center', paddingVertical: 12, paddingHorizontal: 4, borderRadius: 10, backgroundColor: colors.surface },
  mark: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: isDark ? colors.purpleSoft : POINT, alignItems: 'center', justifyContent: 'center' },
  q: { ...sansW('700'), fontSize: 17, lineHeight: 21, color: isDark ? colors.purpleSoft : POINT, ...TIGHT },
  slotLabel: { ...sansW('600'), fontSize: 12, lineHeight: 16, letterSpacing: -0.6, color: colors.ink, marginTop: 8, textAlign: 'center', ...TIGHT },
  slotSub: { ...sansW('400'), fontSize: 11, lineHeight: 14, letterSpacing: -0.4, color: colors.inkMute, marginTop: 2, ...TIGHT },
  cta: { marginTop: 14, height: 44, borderRadius: radius.md, backgroundColor: isDark ? '#3A76DA' : colors.navy, alignItems: 'center', justifyContent: 'center' },
  ctaText: { ...sansW('600'), fontSize: 14, lineHeight: 18, letterSpacing: -0.5, color: '#FFFFFF', ...TIGHT },
});
