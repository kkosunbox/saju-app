/**
 * 내 신살 보기 중간에 끼우는 다음 이야기 — 신살 카드마다의 이어 보기 · 해마다 들어오는 신살 · 운알이 질문.
 * 노출·클릭은 sinsal 화면으로 남긴다 (이어 보기는 상품 키 뒤에 신살 키를 붙여 어느 카드에서 왔는지까지).
 */
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@/navigation/compat';
import { AskUnalCard, HookLink, type Hook } from '../../components/ContentHooks';
import { usePromoTrack } from '../../components/PromoSlot';
import { SINSAL_TONE_COLOR } from '../../components/sinsal/SinsalList';
import { SINSAL_INFO, SINSAL_TONES } from '../../content/sinsal';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { promosOf, type PromoKey } from '../../services/promo/promos';
import type { ChatSource } from '../../services/server/consultApi';
import { BRANCHES, STEMS } from '../../data/sajuData';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW } from '../../theme/typography';
import type { NatalSinsalKey, ThemePreview } from '../../types/premium';

const SCREEN = 'sinsal';

/* ---------- 1. 신살 카드마다 이어 보기 ---------- */

const careerHook = (fallback: Hook) => (x?: unknown): Hook => {
  const p = x as ThemePreview | undefined;
  return p?.kind === 'career' && p.jobs?.[0]
    ? { em: p.jobs[0], title: ' 쪽에서 이 기운이 가장 빛나요', sub: '커리어가 올라가는 때도 함께 볼까요?' }
    : fallback;
};
const TALENT = careerHook({ title: '이 재능이 가장 빛나는 일은 뭘까요?', sub: '맞는 일과 커리어가 올라가는 때를 볼 수 있어요' });
const LEAD = careerHook({ title: '앞에 서는 이 힘, 어떤 자리에서 커질까요?', sub: '맞는 일과 커리어가 올라가는 때를 볼 수 있어요' });
const STRONG: Hook = { title: '이 센 힘이 크게 터지는 때는 언제일까요?', sub: '인생 그래프로 황금기와 조심할 때를 볼 수 있어요' };
const DISTANCE: Hook = { title: '내 거리를 존중해 줄 사람은 어떤 사람일까요?', sub: '미래 배우자의 성격과 만나는 때를 볼 수 있어요' };

/** 신살 → 이어 줄 콘텐츠와 문구. 길신 귀인(천을 · 천덕 · 월덕)은 그 자체로 좋은 소식이라 걸지 않는다 */
const SINSAL_HOOK: Partial<Record<NatalSinsalKey, { promo: PromoKey; hook(data?: unknown): Hook }>> = {
  dohwa: { promo: 'theme-love', hook: () => ({ title: '이 매력, 언제 인연으로 이어질까요?', sub: '인연이 오는 때와 결혼까지 닿는 해를 볼 수 있어요' }) },
  hongyeom: { promo: 'theme-love', hook: () => ({ title: '은근히 끌리는 이 매력, 언제 인연이 될까요?', sub: '인연이 오는 때와 결혼까지 닿는 해를 볼 수 있어요' }) },
  gosin: { promo: 'spouse', hook: () => DISTANCE },
  gwasuk: { promo: 'spouse', hook: () => DISTANCE },
  wonjin: { promo: 'crush', hook: () => ({ title: '유독 엇갈리는 그 사람, 내 마음과 맞긴 할까요?', sub: '그 사람의 마음 온도를 미리 볼 수 있어요' }) },
  gwimun: { promo: 'crush', hook: () => ({ title: '자꾸 신경 쓰이는 그 사람, 내 촉이 맞을까요?', sub: '그 사람의 마음 온도를 미리 볼 수 있어요' }) },
  yeokma: { promo: 'lucky', hook: () => ({ title: '움직이면 풀리는 사주, 언제 옮기면 좋을까요?', sub: '이사 · 계약하기 좋은 날을 골라 볼 수 있어요' }) },
  munchang: { promo: 'theme-career', hook: TALENT },
  hwagae: { promo: 'theme-career', hook: TALENT },
  jangseong: { promo: 'theme-career', hook: LEAD },
  banan: { promo: 'theme-career', hook: LEAD },
  yangin: { promo: 'life', hook: () => STRONG },
  goegang: { promo: 'life', hook: () => STRONG },
  baekho: { promo: 'life', hook: () => STRONG },
  geopsal: { promo: 'life', hook: () => STRONG },
  mangsin: { promo: 'life', hook: () => ({ title: '드러나는 이 기운, 언제 빛이 되고 언제 조심할까요?', sub: '인생 그래프로 황금기와 조심할 때를 볼 수 있어요' }) },
};
/** 카드가 많아도 광고처럼 보이지 않게 — 화면 순서(길신 · 양면 · 주의)대로 같은 콘텐츠는 한 번만, 셋까지 */
const MAX_HOOKS = 3;

/** 이어 보기를 붙일 신살 */
export function hookedSigns(signs: NatalSinsalKey[]): Set<NatalSinsalKey> {
  const ordered = SINSAL_TONES.flatMap(tone => signs.filter(k => SINSAL_INFO[k].tone === tone));
  const used = new Set<PromoKey>();
  const out = new Set<NatalSinsalKey>();
  for (const key of ordered) {
    const h = SINSAL_HOOK[key];
    if (!h || used.has(h.promo)) continue;
    used.add(h.promo);
    out.add(key);
    if (out.size >= MAX_HOOKS) break;
  }
  return out;
}

export function SinsalHook({ sign }: { sign: NatalSinsalKey }) {
  const nav = useNavigation();
  const { today } = useApp();
  const profileId = useContentScope()?.profileId ?? undefined;
  const h = SINSAL_HOOK[sign];
  if (!h) return null;
  const promo = promosOf(nav, today, profileId)[h.promo];
  const careerRef = h.promo === 'theme-career' ? { kind: 'theme' as const, theme: 'career' as const } : undefined;
  return (
    <HookLink screen={SCREEN} promo={promo} track={`${promo.track}:${sign}`} previewRef={careerRef} hook={h.hook}
      color={SINSAL_TONE_COLOR[SINSAL_INFO[sign].tone].color} />
  );
}

/* ---------- 2. 해마다 들어오는 신살 ---------- */

/*
 * 서버 신년운세(year-reading-facts)가 그해 신살을 고르는 기준 그대로 — 지지 번호 0 자(子) … 11 해(亥).
 * 도화 · 역마 · 삼재는 띠(태어난 해, 도화·역마는 태어난 날 지지도)로, 천을귀인은 일간으로 본다.
 */
const SAMHAP = [[2, 6, 10], [8, 0, 4], [5, 9, 1], [11, 3, 7]];
const DOHWA = [3, 9, 6, 0];
const YEOKMA = [8, 2, 11, 5];
const SAMJAE_YEARS = [[8, 9, 10], [2, 3, 4], [11, 0, 1], [5, 6, 7]];
const GWIIN: Record<number, number[]> = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 7: [2, 6], 8: [5, 3], 9: [5, 3] };
const SAMJAE_NAME = ['들삼재', '눌삼재', '날삼재'];
const SAMJAE_LINE = ['3년 삼재가 시작되는 해', '삼재 한가운데를 지나는 해', '3년 삼재가 끝나 가는 해'];

const animals = (group: number) => SAMHAP[group].map(b => BRANCHES[b].animal).join(' · ') + '띠';

/** 그해 들어오는 신살과, 누구에게 들어오는지 (도화 · 역마 · 천을귀인 · 삼재 순, 셋까지) */
export function yearSinsal(year: number): { name: string; who: string; line: string }[] {
  const yb = (((year - 4) % 12) + 12) % 12;
  const rows: { name: string; who: string; line: string }[] = [];
  SAMHAP.forEach((_, g) => {
    if (DOHWA[g] === yb) rows.push({ name: '도화', who: animals(g), line: '사람이 몰리고 인연이 들어오는 해' });
  });
  SAMHAP.forEach((_, g) => {
    if (YEOKMA[g] === yb) rows.push({ name: '역마', who: animals(g), line: '이사 · 이직처럼 자리가 움직이는 해' });
  });
  const stems = Object.keys(GWIIN).map(Number).filter(st => GWIIN[st].includes(yb)).sort((x, y) => x - y);
  if (stems.length) rows.push({ name: '천을귀인', who: `${stems.map(st => STEMS[st].ko).join(' · ')} 일간`, line: '도와줄 사람이 나타나는 해' });
  SAMJAE_YEARS.forEach((years, g) => {
    const i = years.indexOf(yb);
    if (i >= 0) rows.push({ name: SAMJAE_NAME[i], who: animals(g), line: SAMJAE_LINE[i] });
  });
  return rows.slice(0, 3);
}

/** 신살 목록 끝 — 신살은 해마다 새로 들어오기도 한다는 걸 그해 예로 설명하고, 내 경우는 신년운세로 */
export function SinsalYear() {
  const nav = useNavigation();
  const { today } = useApp();
  const profileId = useContentScope()?.profileId ?? undefined;
  const promo = promosOf(nav, today, profileId).newyear;
  const onPress = usePromoTrack(SCREEN, `${promo.track}:sinsal`, promo.go);
  const year = promo.ref?.kind === 'newyear' ? promo.ref.year : undefined;
  if (!year) return null;
  const yb = (((year - 4) % 12) + 12) % 12;
  const ys = (((year - 4) % 10) + 10) % 10;
  const rows = yearSinsal(year);
  const color = SINSAL_TONE_COLOR.mix.color;
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [y.card, pressed && { opacity: 0.6 }]}>
      <Text accessibilityRole="header" style={y.title}>신살은 타고나는 것만 있는 게 아니에요</Text>
      <Text style={y.body}>
        해마다 새로 들어오는 신살도 있어요. {year}년 {STEMS[ys].ko}{BRANCHES[yb].ko}년({STEMS[ys].hanja}{BRANCHES[yb].hanja})에는 이렇게 들어와요.
      </Text>
      <View style={y.rows}>
        {rows.map(r => (
          <View key={r.name} style={y.row}>
            <View style={[y.tag, { backgroundColor: SINSAL_TONE_COLOR.mix.background }]}><Text style={[y.tagText, { color }]}>{r.name}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={y.who}>{r.who}</Text>
              <Text style={y.line}>{r.line}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={y.foot}>
        <Text style={y.ask}>나한테는 {year}년에 무엇이 들어올까요?</Text>
        <Text style={[y.cta, { color }]}>{promo.title} →</Text>
      </View>
    </Pressable>
  );
}

const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const y = StyleSheet.create({
  card: { marginTop: 16, padding: 16, borderRadius: radius.lg, backgroundColor: isDark ? '#221C2E' : '#F8F3FD', borderWidth: 1, borderColor: isDark ? '#342B45' : '#EFE6F8' },
  title: { ...sansW('700'), fontSize: 16, lineHeight: 21, letterSpacing: -0.6, color: colors.ink, ...TIGHT },
  body: { ...sansW('400'), fontSize: 13, lineHeight: 19, letterSpacing: -0.5, color: colors.inkSub, marginTop: 6, ...TIGHT },
  rows: { gap: 8, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, backgroundColor: colors.surface },
  tag: { minWidth: 62, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  tagText: { ...sansW('700'), fontSize: 12.5, lineHeight: 15, letterSpacing: -0.4, ...TIGHT },
  who: { ...sansW('700'), fontSize: 13, lineHeight: 17, letterSpacing: -0.5, color: colors.ink, ...TIGHT },
  line: { ...sansW('400'), fontSize: 12, lineHeight: 16, letterSpacing: -0.4, color: colors.inkSub, marginTop: 2, ...TIGHT },
  foot: { marginTop: 14, gap: 4 },
  ask: { ...sansW('700'), fontSize: 14, lineHeight: 19, letterSpacing: -0.5, color: colors.ink, ...TIGHT },
  cta: { ...sansW('700'), fontSize: 13, lineHeight: 17, letterSpacing: -0.5, ...TIGHT },
});

/* ---------- 3. 운알이 질문 ---------- */

/** 신살마다 사람들이 흔히 겁먹거나 궁금해하는 것 — 이름이 들어가야 운알이가 그 신살 풀이를 같이 읽는다 */
const SINSAL_QUESTION: Partial<Record<NatalSinsalKey, string>> = {
  baekho: '백호살이 있으면 정말 사고가 잦아?',
  yangin: '양인살이 있으면 사람들이랑 자주 부딪혀?',
  goegang: '괴강살이 있으면 결혼 생활이 힘들어?',
  wonjin: '원진살이 있으면 가까운 사람이랑 자꾸 틀어져?',
  gwimun: '귀문관살이 있으면 정말 촉이 좋아?',
  geopsal: '겁살이 있으면 돈을 잃기 쉬워?',
  mangsin: '망신살이 있으면 구설에 자주 올라?',
  dohwa: '도화살이 있으면 바람기도 있는 거야?',
  hongyeom: '홍염살은 도화살이랑 뭐가 달라?',
  yeokma: '역마살이면 한곳에 오래 못 붙어 있어?',
  hwagae: '화개살이 있으면 외로운 팔자야?',
  gosin: '고신살이 있으면 결혼이 늦어?',
  gwasuk: '과숙살이면 혼자 살 팔자야?',
  gwiin: '천을귀인은 언제 어떻게 나타나?',
  munchang: '문창귀인이면 어떤 공부가 잘 맞아?',
};
const FILL = ['내 신살 중에 제일 조심할 건 뭐야?', '내 신살로 보면 나는 어떤 사람이야?', '신살은 타고나면 바꿀 수 없는 거야?'];
const NONE = ['신살이 하나도 없으면 평범한 사주야?', '내 사주에서 제일 센 기운은 뭐야?', '신살은 타고나면 바꿀 수 없는 거야?'];

/** 주의 · 양면 · 길신 순으로 (걱정되는 것부터) 셋 — 모자라면 두루 묻는 질문으로 */
export function sinsalQuestions(signs: NatalSinsalKey[]): string[] {
  if (!signs.length) return NONE;
  const ordered = [...SINSAL_TONES].reverse().flatMap(tone => signs.filter(k => SINSAL_INFO[k].tone === tone));
  const picked = ordered.map(k => SINSAL_QUESTION[k]).filter((q): q is string => !!q).slice(0, 3);
  return [...picked, ...FILL].slice(0, 3);
}

export function SinsalAsk({ signs, source }: { signs: NatalSinsalKey[]; source: ChatSource }) {
  return (
    <AskUnalCard screen={SCREEN} source={source} questions={sinsalQuestions(signs)} style={{ marginTop: 16 }}
      sub={signs.length ? `찾은 신살 ${signs.length}가지를 기억하고 답해 줘요` : '내 사주 원국을 보고 답해 줘요'} />
  );
}
