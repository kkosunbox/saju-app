import React, { forwardRef, useId } from 'react';
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { BAD, GOOD, LINE, ORB, sizeOf, STEP } from './elements/elementArt';
import { Logo } from './Mascot';
import { STORY_HEIGHT, STORY_WIDTH } from './ShareCardBackdrop';
import ShareLinkBadge from './ShareLinkBadge';
import { ELEMENT_INFO } from '../data/sajuData';
import type { ShareSpec } from '../services/share/shareSpecs';
import { formatKoreanDate } from '../utils/date';
import { sansW } from '../theme/typography';

/**
 * 내 오행 공유 카드 — 결과 화면의 궤도를 내 개수 그대로 멈춰 세운 밤하늘 카드. 가장 많은 기운이 맨 앞에 온다.
 * 웹 캡처(html2canvas)에서도 같게 나오도록 도형은 Svg 한 장, 글자는 그 위 Text로 나눠 그린다.
 */
const EXTRA = Platform.OS === 'web' ? sansW('800') : { fontFamily: 'Pretendard-ExtraBold' };
const KEEP = (Platform.OS === 'web' ? { wordBreak: 'keep-all' } : {}) as object;
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};

/** 웹 Text는 adjustsFontSizeToFit이 없어 글자 수로 크기를 맞춘다 (ShareCard와 같은 셈) */
const fit = (text: string, base: number, width: number) => {
  const units = Array.from(text).reduce((n, c) => n + (/\s/.test(c) ? 0.3 : c.charCodeAt(0) <= 255 ? 0.6 : 1), 0);
  return Math.min(base, Math.floor(width / Math.max(1, units - text.length * 0.05)));
};

/** 궤도 칸 (카드 폭 그대로) */
const W = STORY_WIDTH;
const H = 304;
const TOP = 176;
const CX = W / 2;
const CY = 132;
const RX = 109;
const RY = 82;
const R = 122;
const HUB = 41;
const onOrbit = (a: number, k = 1) => `${(CX + RX * k * Math.sin(a)).toFixed(2)} ${(CY + RY * k * Math.cos(a)).toFixed(2)}`;
const TICKS = Array.from({ length: 60 }, (_, i) => `M${onOrbit((Math.PI * i) / 30, 1.05)} L${onOrbit((Math.PI * i) / 30, i % 12 ? 1.08 : 1.13)}`).join(' ');
const STARS = [[24, 96, 1], [58, 128, 0.8], [282, 110, 1.2], [246, 70, 0.8], [18, 300, 1], [296, 330, 0.9], [34, 418, 1.2], [276, 436, 1], [150, 62, 0.7], [292, 210, 0.8]] as const;

const ElementsShareCard = forwardRef<ViewInstance, { spec: ShareSpec; today: string }>(function ElementsShareCard({ spec, today }, ref) {
  const { elements, me, tip } = spec.elements!;
  const gid = useId().replace(/:/g, '');
  const front = elements.reduce((best, e, i) => (e.count > elements[best].count ? i : best), 0);
  const orbs = elements.map((e, i) => {
    const a = (i - front) * STEP;
    const near = (1 + Math.cos(a)) / 2;
    return { ...e, near, x: CX + RX * Math.sin(a), y: CY + RY * Math.cos(a), r: (sizeOf(e.count) / 2) * (0.7 + 0.3 * near) };
  }).sort((a, b) => a.near - b.near);
  const mine = ORB[me.key].base;
  const lead = ORB[elements[front].key].base;
  const rows = [{ chip: '필요', text: tip.need, color: GOOD }, { chip: '금지', text: tip.avoid, color: BAD }];
  const titleSize = Math.min(...rows.map(r => fit(r.text, 26, 212)));
  return (
    <View ref={ref} collapsable={false} style={s.card} testID="share-card">
      <LinearGradient pointerEvents="none" colors={['#26336F', '#141C43', '#0A0E28']} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={W} height={STORY_HEIGHT}>
          <Defs>
            <RadialGradient id={`sky${gid}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor={lead} stopOpacity={0.34} /><Stop offset="1" stopColor={lead} stopOpacity={0} /></RadialGradient>
          </Defs>
          <Circle cx={CX} cy={TOP + CY + 30} r={200} fill={`url(#sky${gid})`} />
          {STARS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={i % 2 ? 0.45 : 0.8} />)}
        </Svg>
      </View>
      <View style={s.logo}><Logo height={49} /></View>
      <Text style={s.date}>{formatKoreanDate(today)}</Text>

      <View style={s.head}>
        <Text style={s.eyebrow} numberOfLines={1}>{spec.eyebrow}</Text>
        <View style={s.rows}>
          {rows.map(({ chip, text, color }) => (
            <View key={chip} style={s.tipRow}>
              <View style={[s.chip, { backgroundColor: `${color}33` }]}><Text style={[s.chipText, { color }]}>{chip}</Text></View>
              <Text style={[s.title, { fontSize: titleSize, letterSpacing: -titleSize * 0.05 }]} numberOfLines={1}>{text}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={s.orbit}>
        <Svg width={W} height={H}>
          <Defs>
            <RadialGradient id={`ball${gid}`} cx="38%" cy="30%" r="75%">
              <Stop offset="0" stopColor="#8DA2FF" stopOpacity={0.3} /><Stop offset="0.6" stopColor="#4557B8" stopOpacity={0.1} /><Stop offset="1" stopColor="#8FA4FF" stopOpacity={0.22} />
            </RadialGradient>
            <RadialGradient id={`sun${gid}`} cx="50%" cy="50%" r="50%"><Stop offset="0.3" stopColor={mine} stopOpacity={0.6} /><Stop offset="1" stopColor={mine} stopOpacity={0} /></RadialGradient>
            {orbs.map(({ key }) => (
              <React.Fragment key={key}>
                <RadialGradient id={`g${key}${gid}`} cx="50%" cy="50%" r="50%"><Stop offset="0.5" stopColor={ORB[key].base} stopOpacity={0.6} /><Stop offset="0.72" stopColor={ORB[key].base} stopOpacity={0.18} /><Stop offset="1" stopColor={ORB[key].base} stopOpacity={0} /></RadialGradient>
                <RadialGradient id={`b${key}${gid}`} cx="36%" cy="28%" r="78%"><Stop offset="0" stopColor={ORB[key].hi} /><Stop offset="0.42" stopColor={ORB[key].base} /><Stop offset="1" stopColor={ORB[key].lo} /></RadialGradient>
              </React.Fragment>
            ))}
            <RadialGradient id={`h${gid}`} cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.85} /><Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0.45} /><Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></RadialGradient>
          </Defs>
          <Circle cx={CX} cy={CY} r={R} fill={`url(#ball${gid})`} stroke={LINE} strokeOpacity={0.5} strokeWidth={1} />
          {/* 구를 세로로 감싼 고리 */}
          <G transform={`rotate(-18 ${CX} ${CY})`}>
            {[0.25, 0.62, 0.9].map(k => <Ellipse key={k} cx={CX} cy={CY} rx={R * k} ry={R} fill="none" stroke={LINE} strokeOpacity={0.24} strokeWidth={0.8} />)}
          </G>
          <Ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="#0C1130" fillOpacity={0.25} stroke={LINE} strokeOpacity={0.65} strokeWidth={1.3} />
          <Ellipse cx={CX} cy={CY} rx={RX * 1.05} ry={RY * 1.05} fill="none" stroke={LINE} strokeOpacity={0.3} strokeWidth={0.8} />
          <Path d={TICKS} stroke={LINE} strokeOpacity={0.5} strokeWidth={0.9} />
          <Circle cx={CX} cy={CY} r={HUB * 1.9} fill={`url(#sun${gid})`} />
          <Circle cx={CX} cy={CY} r={HUB} fill="#111838" />
          <Circle cx={CX} cy={CY} r={HUB} fill={mine} fillOpacity={0.24} stroke={mine} strokeOpacity={0.85} strokeWidth={1.3} />
          {orbs.map(({ key, count, x, y, r }) => (count ? (
            <React.Fragment key={key}>
              <Circle cx={x} cy={y} r={r * 1.9} fill={`url(#g${key}${gid})`} />
              <Circle cx={x} cy={y} r={r} fill={`url(#b${key}${gid})`} />
              <Circle cx={x} cy={y} r={r - 0.6} fill="none" stroke={ORB[key].hi} strokeOpacity={0.45} strokeWidth={1.1} />
              <Ellipse cx={x - r * 0.22} cy={y - r * 0.6} rx={r * 0.5} ry={r * 0.27} fill={`url(#h${gid})`} />
            </React.Fragment>
          ) : (
            <React.Fragment key={key}>
              <Circle cx={x} cy={y} r={r} fill="#10173A" />
              <Circle cx={x} cy={y} r={r} fill={ORB[key].base} fillOpacity={0.12} stroke={ORB[key].hi} strokeOpacity={0.75} strokeWidth={1.2} strokeDasharray="4 4" />
            </React.Fragment>
          )))}
        </Svg>
        <View style={s.hub}>
          <Text style={s.hubLabel}>나는</Text>
          <Text style={[s.hubName, { fontSize: fit(me.image, 17, 72) }]} numberOfLines={1}>{me.image}</Text>
          <Text style={s.hubLabel}>{me.name}</Text>
        </View>
        {orbs.map(({ key, name, count, x, y, r }) => (
          <View key={key} style={[s.tag, { left: x - 45, top: y - r }]}>
            <View style={{ height: r * 2 - 10, justifyContent: 'center' }}>
              <Text style={[s.hanja, { fontSize: r * 0.88, lineHeight: Math.round(r * 1.12) }, !count && { color: ORB[key].hi, opacity: 0.6 }]}>{ELEMENT_INFO[key].hanja}</Text>
            </View>
            <View style={[s.pill, !count && s.pillEmpty]}><Text style={[s.pillText, !count && s.pillTextEmpty]}>{name} {count || '없음'}</Text></View>
          </View>
        ))}
      </View>

      <View style={s.foot}>
        <View style={{ flex: 1 }}>
          <Text style={[s.hook, KEEP]} numberOfLines={2}>{spec.hook}</Text>
          <Text style={s.url}>생일만 넣으면 30초 · 운픽</Text>
        </View>
        <ShareLinkBadge style={s.link} />
      </View>
    </View>
  );
});

export default ElementsShareCard;

const s = StyleSheet.create({
  card: { width: STORY_WIDTH, height: STORY_HEIGHT, borderRadius: 20, overflow: 'hidden', backgroundColor: '#141C43' },
  logo: { position: 'absolute', left: 20, top: 9 },
  date: { ...sansW('500'), position: 'absolute', right: 20, top: 36, fontSize: 11.5, lineHeight: 16, letterSpacing: -0.5, color: '#A9B4DA' },
  head: { position: 'absolute', left: 24, right: 24, top: 70, height: 100, justifyContent: 'center', alignItems: 'center' },
  eyebrow: { ...sansW('600'), fontSize: 14, lineHeight: 18, letterSpacing: -0.56, color: '#C9D1EA', ...TIGHT },
  // 두 줄의 칩이 세로로 나란하도록 왼쪽을 맞추고, 묶음은 가운데에 둔다
  rows: { marginTop: 8, gap: 6 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chip: { height: 24, paddingHorizontal: 9, borderRadius: 12, justifyContent: 'center' },
  chipText: { ...sansW('700'), fontSize: 13, lineHeight: 17, letterSpacing: -0.5, ...TIGHT },
  title: { ...EXTRA, lineHeight: 32, color: '#FFFFFF', ...TIGHT },
  orbit: { position: 'absolute', left: 0, top: TOP, width: W, height: H },
  hub: { position: 'absolute', left: CX - HUB, top: CY - HUB, width: HUB * 2, height: HUB * 2, alignItems: 'center', justifyContent: 'center' },
  hubLabel: { ...sansW('500'), fontSize: 10.5, lineHeight: 14, letterSpacing: -0.4, color: '#C9D1EA', ...TIGHT },
  hubName: { ...sansW('700'), lineHeight: 23, letterSpacing: -0.9, color: '#FFFFFF', ...TIGHT },
  tag: { position: 'absolute', width: 90, alignItems: 'center' },
  hanja: { ...sansW('700'), textAlign: 'center', color: '#FFFFFF', ...TIGHT },
  pill: { height: 20, paddingHorizontal: 8, borderRadius: 10, backgroundColor: '#FFFFFF', justifyContent: 'center' },
  pillEmpty: { backgroundColor: '#232C55', borderWidth: 1, borderColor: '#5A679C' },
  pillText: { ...sansW('700'), fontSize: 11.5, lineHeight: 15, letterSpacing: -0.4, color: '#2A3152', ...TIGHT },
  pillTextEmpty: { color: '#D3DAF0' },
  // 다른 공유 카드와 같은 아래 칸 (글 묶음 · 링크 뱃지)
  foot: { position: 'absolute', left: 24, right: 24, top: 468, bottom: 7, flexDirection: 'row', alignItems: 'center', gap: 5 },
  hook: { ...EXTRA, fontSize: 16, lineHeight: 18, letterSpacing: -0.8, color: '#FFFFFF' },
  url: { ...sansW('500'), marginTop: 8, fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: '#C9D1EA' },
  link: { marginRight: -4, backgroundColor: '#2C3768' },
});
