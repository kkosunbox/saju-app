import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SINSAL_INFO, SINSAL_TONE_TITLE, SINSAL_TONES, type SinsalTone } from '../../content/sinsal';
import { BRANCHES, STEMS } from '../../data/sajuData';
import type { SinsalMark, SinsalReason } from '../../services/server/contentApi';
import { colors, isDark } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import type { NatalSinsalKey, SajuChart } from '../../types/premium';

/**
 * 신살 색 — 밤하늘(보라)과 어울리게 한 가족의 세 빛으로만: 길신은 금빛, 양면은 자줏빛, 주의는 남빛.
 * 카드도 회색 대신 아주 옅은 라벤더로 깔아 위 하늘과 이어지게 한다
 */
export const SINSAL_TONE_COLOR: Record<SinsalTone, { color: string; background: string }> = {
  good: { color: isDark ? '#F0CB78' : '#9A6A12', background: isDark ? '#3A3021' : '#FBEFD3' },
  mix: { color: isDark ? '#D5B3F4' : '#7A48AE', background: isDark ? '#36294A' : '#EFE3FB' },
  care: { color: isDark ? '#B4B9F4' : '#4C52A6', background: isDark ? '#272B47' : '#E6E7FA' },
};

export const sinsalStyle = (key: NatalSinsalKey) => SINSAL_TONE_COLOR[SINSAL_INFO[key].tone];

/** 만세력처럼 시 · 일 · 월 · 년 */
const COLUMNS = [['hour', '시'], ['day', '일'], ['month', '월'], ['year', '년']] as const;
const PARTS = ['stem', 'branch'] as const;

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
  // 원진은 기준 없이 서로 짝이라 둘 다 채운다
  const filled = new Set<SinsalMark>(to.length && sign !== 'wonjin' ? to : [...from, ...to]);
  const ring = new Set<SinsalMark>(to.length && sign !== 'wonjin' ? from : []);
  const filledLabel = sign === 'wonjin' ? '서로 원진인 짝' : !to.length && from.length > 1 ? `${name}이 붙은 일주` : `${name} 자리`;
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

/** 신살 카드 — 이름과 한 줄 키워드, 뜻(또는 풀이), 이유 그림을 늘 펼쳐 둔다 */
function SinsalCard({ sign, why, chart, body }: {
  sign: NatalSinsalKey; why?: SinsalReason; chart?: SajuChart; body?: React.ReactNode;
}) {
  const info = SINSAL_INFO[sign];
  return (
    <View style={s.card}>
      <View style={s.head}>
        <Text style={s.name}>{info.name} <Text style={s.hanja}>{info.h}</Text></Text>
        <Text style={s.keyword}>{info.keyword}</Text>
      </View>
      <View style={s.body}>
        {body ?? <Text style={s.meaning}>{info.meaning}</Text>}
        {why && chart ? <WhyBoard sign={sign} why={why} chart={chart} /> : null}
      </View>
    </View>
  );
}

/**
 * 찾은 신살을 길신 · 양면 · 주의로 묶어 보여 준다.
 * body: 카드 본문을 바꿀 때 — 없으면 정해진 뜻
 */
export default function SinsalList({ signs, reasons, chart, body }: {
  signs: NatalSinsalKey[]; reasons: Map<NatalSinsalKey, SinsalReason>; chart?: SajuChart;
  body?: (key: NatalSinsalKey) => React.ReactNode | undefined;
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
            <SinsalCard key={key} sign={key} why={reasons.get(key)} chart={chart} body={body?.(key)} />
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
  card: { borderRadius: 14, backgroundColor: isDark ? '#221D2E' : '#FAF6FE', borderWidth: 1, borderColor: isDark ? '#342B45' : '#EFE6F8', overflow: 'hidden' },
  head: { gap: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  name: { ...txt.h3, fontSize: 16 },
  hanja: { ...txt.caption, color: colors.inkMute },
  keyword: { ...txt.small, color: colors.inkSub },
  body: { gap: 12, paddingHorizontal: 16, paddingBottom: 16 },
  meaning: { ...txt.body, fontSize: 15, lineHeight: 23 },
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
