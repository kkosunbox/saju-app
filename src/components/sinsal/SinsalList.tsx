import React, { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { SINSAL_INFO, SINSAL_TONE_TITLE, SINSAL_TONES, type SinsalTone } from '../../content/sinsal';
import { SINSAL_SHARE_ART } from '../../content/sinsalShareArt';
import { BRANCHES, STEMS } from '../../data/sajuData';
import type { SinsalMark, SinsalReason } from '../../services/server/contentApi';
import { colors, isDark } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import type { NatalSinsalKey, SajuChart } from '../../types/premium';

/**
 * 신살 색 — 밤하늘(보라)과 어울리게 한 가족의 세 빛으로만: 길신은 장밋빛, 양면은 자줏빛, 주의는 남빛.
 * 카드도 회색 대신 아주 옅은 라벤더로 깔아 위 하늘과 이어지게 한다
 */
export const SINSAL_TONE_COLOR: Record<SinsalTone, { color: string; background: string }> = {
  good: { color: isDark ? '#F2A8CB' : '#B8437D', background: isDark ? '#40263A' : '#FBE6F0' },
  mix: { color: isDark ? '#D5B3F4' : '#7A48AE', background: isDark ? '#36294A' : '#EFE3FB' },
  care: { color: isDark ? '#B4B9F4' : '#4C52A6', background: isDark ? '#272B47' : '#E6E7FA' },
};

export const sinsalStyle = (key: NatalSinsalKey) => SINSAL_TONE_COLOR[SINSAL_INFO[key].tone];

/** 만세력처럼 시 · 일 · 월 · 년 */
const COLUMNS = [['hour', '시'], ['day', '일'], ['month', '월'], ['year', '년']] as const;
const PARTS = ['stem', 'branch'] as const;

/** 기준 글자 없이 두 글자가 서로 짝인 신살 — 둘 다 채운다 */
const PAIR_LABEL: Partial<Record<NatalSinsalKey, string>> = { wonjin: '서로 원진인 짝', gwimun: '서로 귀문관인 짝' };

/**
 * 신살이 나온 이유 — 내 사주 여덟 글자를 작게 놓고, 신살이 붙은 글자는 채우고 그 기준이 된 글자는 테두리로.
 * 이을 글자가 없으면(괴강 · 백호, 기준 글자 자체가 자리인 화개) 기준 글자를 채운다. 문장은 읽어 주기로만 쓴다
 */
export function WhyBoard({ sign, why, chart }: { sign: NatalSinsalKey; why: SinsalReason; chart: SajuChart }) {
  const tone = sinsalStyle(sign);
  const name = SINSAL_INFO[sign].name;
  // 예전 서버는 marks만 준다 — 첫 글자가 기준, 나머지가 자리
  const from = why.from ?? why.marks.slice(0, 1);
  const to = why.to ?? why.marks.slice(1);
  const pairLabel = PAIR_LABEL[sign];
  const filled = new Set<SinsalMark>(to.length && !pairLabel ? to : [...from, ...to]);
  const ring = new Set<SinsalMark>(to.length && !pairLabel ? from : []);
  const filledLabel = pairLabel ? pairLabel : !to.length && from.length > 1 ? `${name}이 붙은 일주` : `${name} 자리`;
  return (
    <View style={s.why} accessible accessibilityLabel={why.reason}>
      <View style={s.board}>
        {COLUMNS.map(([key, label]) => {
          const pillar = chart[key];
          return (
            <View key={key} style={s.column}>
              <Text style={s.columnLabel}>{label}</Text>
              {PARTS.map(part => {
                const mark = `${key}.${part}` as SinsalMark;
                const char = pillar ? (part === 'stem' ? STEMS[pillar.stem].hanja : BRANCHES[pillar.branch].hanja) : '?';
                const on = filled.has(mark);
                const base = ring.has(mark);
                return (
                  <View key={part} style={[s.cell, on && { backgroundColor: tone.color }, base && { borderColor: tone.color, backgroundColor: tone.background }]}>
                    <Text style={[s.cellChar, !pillar && s.cellUnknown, on && s.cellOn, base && { color: tone.color }]}>{char}</Text>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
      <View style={s.legend}>
        <View style={s.legendRow}>
          <View style={[s.legendDot, { backgroundColor: tone.color }]} />
          <Text style={s.legendText}>{filledLabel}</Text>
        </View>
        {ring.size ? (
          <View style={s.legendRow}>
            <View style={[s.legendDot, s.legendRing, { borderColor: tone.color, backgroundColor: tone.background }]} />
            <Text style={s.legendText}>{from[0]?.startsWith('day.stem') ? '기준 · 나(일간)' : '기준이 된 글자'}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const CARD_BG = isDark ? '#221D2E' : '#FAF6FE';
/** 카드 머리 노을 — 길신·양면·주의 상관없이 위 밤하늘과 같은 라일락 한 빛. 위가 가장 짙고 뜻 문장 앞에서 카드 바탕으로 녹는다 */
const HEAD_GLOW = isDark ? ['#3A2D52', '#2A2338', CARD_BG] as const : ['#EBDDFB', '#F4ECFD', CARD_BG] as const;
const GLOW_SIZE = 112;
/** 캐릭터 뒤 은은한 빛 — 가운데는 옅은 라일락빛으로 밝히고, 가장자리로 번지다 사라진다 */
const GLOW = isDark
  ? [['#EADFFF', 0.42], ['#C7AEF2', 0.26], ['#A98BE0', 0.12], ['#A98BE0', 0]] as const
  : [['#F7F0FF', 0.7], ['#F1E7FD', 0.55], ['#DCC8F8', 0.35], ['#D4BDF5', 0]] as const;
const GLOW_STOPS = [0, 0.35, 0.68, 1];

function ArtGlow() {
  const id = `sinsalGlow${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <Svg width={GLOW_SIZE} height={GLOW_SIZE} viewBox="0 0 100 100" style={s.glow} pointerEvents="none">
      <Defs>
        <RadialGradient id={id}>
          {GLOW.map(([color, opacity], i) => (
            <Stop key={i} offset={GLOW_STOPS[i]} stopColor={color} stopOpacity={opacity} />
          ))}
        </RadialGradient>
      </Defs>
      <Circle cx="50" cy="50" r="50" fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * 신살 카드 — 이름과 한 줄 키워드, 뜻(또는 풀이), 이유 그림을 늘 펼쳐 둔다.
 * 머리에는 그 신살의 운알이(공유 카드와 같은 그림)를 라일락 노을 위에 은은한 빛과 함께 앉힌다
 */
function SinsalCard({ sign, why, chart, body, extra }: {
  sign: NatalSinsalKey; why?: SinsalReason; chart?: SajuChart; body?: React.ReactNode; extra?: React.ReactNode;
}) {
  const info = SINSAL_INFO[sign];
  return (
    <View style={s.card}>
      <LinearGradient pointerEvents="none" colors={HEAD_GLOW} locations={[0, 0.5, 1]} style={s.headGlow} />
      <View style={s.head}>
        <View style={s.headText}>
          <Text style={s.name}>{info.name} <Text style={s.hanja}>{info.h}</Text></Text>
          <Text style={s.keyword}>{info.keyword}</Text>
        </View>
        <View style={s.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ArtGlow />
          <Image source={SINSAL_SHARE_ART[sign]} style={s.artImage} contentFit="contain" accessible={false} />
        </View>
      </View>
      <View style={s.body}>
        {body ?? (
          <>
            <Text style={s.meaning}>{info.meaning}</Text>
            <View style={s.dark}>
              <Text style={s.darkLabel}>조심할 점</Text>
              <Text style={s.darkText}>{info.dark}</Text>
            </View>
          </>
        )}
        {why && chart ? <WhyBoard sign={sign} why={why} chart={chart} /> : null}
        {extra}
      </View>
    </View>
  );
}

/**
 * 찾은 신살을 길신 · 양면 · 주의로 묶어 보여 준다.
 * body: 카드 본문을 바꿀 때 — 없으면 정해진 뜻 · extra: 카드 맨 아래에 덧붙일 때
 */
export default function SinsalList({ signs, reasons, chart, body, extra }: {
  signs: NatalSinsalKey[]; reasons: Map<NatalSinsalKey, SinsalReason>; chart?: SajuChart;
  body?: (key: NatalSinsalKey) => React.ReactNode | undefined;
  /** 카드 맨 아래(이유 그림 다음)에 붙일 것 — 내 신살 보기의 이어 보기 */
  extra?: (key: NatalSinsalKey) => React.ReactNode | undefined;
}) {
  const groups = SINSAL_TONES.map(tone => ({ tone, keys: signs.filter(k => SINSAL_INFO[k].tone === tone) })).filter(g => g.keys.length);
  return (
    <View style={s.groups}>
      {groups.map(({ tone, keys }) => (
        <View key={tone} style={s.group}>
          <View style={s.groupHead}>
            <View style={[s.dot, { backgroundColor: SINSAL_TONE_COLOR[tone].color }]} />
            <Text style={s.groupTitle} accessibilityRole="header">{SINSAL_TONE_TITLE[tone]}</Text>
            <Text style={[s.groupCount, { color: SINSAL_TONE_COLOR[tone].color }]}>{keys.length}</Text>
          </View>
          {keys.map(key => (
            <SinsalCard key={key} sign={key} why={reasons.get(key)} chart={chart} body={body?.(key)} extra={extra?.(key)} />
          ))}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  groups: { gap: 22 },
  group: { gap: 8 },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  groupTitle: { ...sansW('700'), fontSize: 15, lineHeight: 20, color: colors.ink, letterSpacing: -0.5 },
  groupCount: { ...sansW('700'), fontSize: 15, lineHeight: 20 },
  card: { borderRadius: 14, backgroundColor: CARD_BG, borderWidth: 1, borderColor: isDark ? '#342B45' : '#EFE6F8', overflow: 'hidden' },
  headGlow: { position: 'absolute', left: 0, right: 0, top: 0, height: 110 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 16, paddingRight: 8, paddingTop: 8, paddingBottom: 6 },
  headText: { flex: 1, gap: 1 },
  art: { width: 84, height: 84, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', left: (84 - GLOW_SIZE) / 2, top: (84 - GLOW_SIZE) / 2 },
  artImage: { width: 84, height: 84 },
  name: { ...txt.h3, fontSize: 16 },
  hanja: { ...txt.caption, color: colors.inkMute },
  keyword: { ...txt.small, color: colors.inkSub },
  body: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  meaning: { ...txt.body, fontSize: 15, lineHeight: 23 },
  dark: { borderLeftWidth: 3, borderLeftColor: colors.danger, paddingLeft: 12, gap: 3 },
  darkLabel: { ...sansW('700'), fontSize: 13, lineHeight: 18, color: colors.danger, letterSpacing: -0.4 },
  darkText: { ...txt.body, fontSize: 14, lineHeight: 21 },
  why: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14, borderRadius: 12, backgroundColor: isDark ? '#1A1624' : '#FFFFFF' },
  board: { flexDirection: 'row', gap: 5 },
  column: { alignItems: 'center', gap: 4 },
  columnLabel: { ...sansW('500'), fontSize: 11, lineHeight: 14, color: colors.inkMute },
  cell: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'transparent', backgroundColor: isDark ? '#2A2436' : '#F3F0F7' },
  cellChar: { ...sansW('600'), fontSize: 16, lineHeight: 20, color: colors.inkMute },
  cellUnknown: { opacity: 0.5 },
  cellOn: { color: '#FFFFFF', ...sansW('700') },
  legend: { flex: 1, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 4 },
  legendRing: { borderWidth: 1.5 },
  legendText: { ...sansW('600'), fontSize: 12.5, lineHeight: 17, color: colors.inkSub, letterSpacing: -0.3, flexShrink: 1 },
});
