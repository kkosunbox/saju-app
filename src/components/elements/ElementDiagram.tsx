import React, { useId, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { ELEMENT_BOND } from '../../content/fiveElements';
import type { FiveElementRow } from '../../services/server/contentApi';
import { josa } from '../../services/share/shareSpecs';
import { sansW } from '../../theme/typography';
import { useReducedMotion } from '../../utils/motion';
import { BAD, type DiagramProps, GOOD, ORB, TIGHT } from './elementArt';
import ElementOrbit from './ElementOrbit';

/** 내 오행 궤도 + 고른 기운이 다른 기운에 주는 영향. caption은 아무 기운도 고르지 않았을 때 보일 글. 어두운 바탕 위에 놓는다 */
export default function ElementDiagram({ elements, me, caption }: Pick<DiagramProps, 'elements' | 'me'> & { caption: string }) {
  const reduced = useReducedMotion();
  const [sel, setSel] = useState<number | null>(null);
  const picked = sel === null ? null : elements[sel];
  return (
    <View>
      <ElementOrbit elements={elements} me={me} sel={sel} onPick={setSel} reduced={reduced} />
      <View style={s.panel} accessibilityLiveRegion="polite">
        {picked && sel !== null ? (
          <>
            <View style={s.head}>
              <Text style={s.headText}>{picked.name}{josa(picked.name, '이', '가')} 다른 기운에 주는 영향</Text>
              <Pressable onPress={() => setSel(null)} hitSlop={12} accessibilityRole="button"><Text style={s.reset}>처음으로</Text></Pressable>
            </View>
            <View style={s.tiles}>
              <Effect from={picked} to={elements[(sel + 1) % 5]} good text={ELEMENT_BOND[picked.key].helps} />
              <Effect from={picked} to={elements[(sel + 2) % 5]} text={ELEMENT_BOND[picked.key].blocks} />
            </View>
          </>
        ) : (
          <>
            <Text style={s.caption}>{caption}</Text>
            <Text style={s.hint}>구슬을 누르거나 옆으로 밀어 보세요</Text>
          </>
        )}
      </View>
    </View>
  );
}

/** 물 → 나무 [좋음] · 깊이 생각하면 시작할 힘이 나요 — 초록은 좋은 영향, 빨강은 안 좋은 영향. 선 모양과 칩 색은 그림에서 이어지는 선과 같다 */
function Effect({ from, to, good, text }: { from: FiveElementRow; to: FiveElementRow; good?: boolean; text: string }) {
  const color = good ? GOOD : BAD;
  const a = ORB[from.key].hi; const b = ORB[to.key].hi;
  return (
    <View style={s.tile} accessible accessibilityLabel={`${from.name}${josa(from.name, '은', '는')} ${to.name}에 ${good ? '좋은' : '안 좋은'} 영향을 줘요. ${text.replace('\n', ' ')}`}>
      <View style={s.pair}>
        <Text style={[s.pairName, { color: a }]}>{from.name}</Text>
        <Arrow from={a} to={b} dashed={!good} />
        <Text style={[s.pairName, { color: b }]}>{to.name}</Text>
        <View style={[s.chip, { backgroundColor: `${color}33` }]}><Text style={[s.chipText, { color }]}>{good ? '좋음' : '나쁨'}</Text></View>
      </View>
      <Text style={s.text}>{text}</Text>
    </View>
  );
}

/** 한 기운의 색에서 다음 기운의 색으로 번지는 화살표 — 선 끝이 촉의 꼭짓점과 맞닿는다 */
function Arrow({ from, to, dashed }: { from: string; to: string; dashed?: boolean }) {
  const id = `arrow${useId().replace(/:/g, '')}`;
  return (
    <Svg width={24} height={10}>
      <Defs>
        <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={1} y1={5} x2={23} y2={5}>
          <Stop offset="0" stopColor={from} stopOpacity={0.35} /><Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Path d={dashed ? 'M22.5 5 H1.5' : 'M1.5 5 H22.5'} stroke={`url(#${id})`} strokeWidth={1.5} strokeLinecap="round" strokeDasharray={dashed ? '3 3.6' : undefined} />
      <Path d="M19 1.7 L22.5 5 L19 8.3" fill="none" stroke={to} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const s = StyleSheet.create({
  // 고르기 전후로 카드 높이가 바뀌지 않게
  panel: { minHeight: 112, justifyContent: 'center', marginTop: 8 },
  caption: { ...sansW('500'), fontSize: 13, lineHeight: 19, letterSpacing: -0.6, color: '#C9D1EA', textAlign: 'center', ...TIGHT },
  hint: { ...sansW('400'), fontSize: 11.5, lineHeight: 15, letterSpacing: -0.4, color: '#8E9AC4', textAlign: 'center', marginTop: 12, ...TIGHT },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, paddingHorizontal: 2 },
  headText: { ...sansW('700'), fontSize: 13, lineHeight: 18, letterSpacing: -0.6, color: '#FFFFFF', ...TIGHT },
  reset: { ...sansW('500'), fontSize: 12, lineHeight: 18, letterSpacing: -0.5, color: '#8E9AC4', textDecorationLine: 'underline', ...TIGHT },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 12, padding: 10, backgroundColor: 'rgba(255,255,255,0.07)' },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pairName: { ...sansW('700'), fontSize: 12.5, lineHeight: 16, letterSpacing: -0.5, ...TIGHT },
  chip: { marginLeft: 'auto', paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 999 },
  chipText: { ...sansW('700'), fontSize: 11, lineHeight: 15, letterSpacing: -0.4, ...TIGHT },
  text: { ...sansW('500'), fontSize: 13.5, lineHeight: 19, letterSpacing: -0.7, color: '#E6EAF8', marginTop: 7, ...TIGHT },
});
