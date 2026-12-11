import React, { forwardRef, useId } from 'react';
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { STORY_FRAME, STORY_WIDTH, STORY_HEIGHT, BLUE_LINE, NIGHT_LOCATIONS, NIGHT_BORDER_LINE, NIGHT_BORDER_LOCATIONS } from './ShareCardBackdrop';
import { Logo } from './Mascot';
import ShareLinkBadge from './ShareLinkBadge';
import { dayStemMascot, type MascotBox } from '../screens/content/dayStemMascots';
import { DAY_STEM_SHARE_CLOUDS, DAY_STEM_TONES } from '../data/dayStemTones';
import type { ShareSpec } from '../services/share/shareSpecs';
import { formatKoreanDate } from '../utils/date';
import { sansW } from '../theme/typography';

/**
 * MBTI × 일간 공유 카드 — 결과 화면 히어로를 그대로 옮긴 카드.
 * 그림은 내 MBTI · 성별 · 일간 마스코트(결과 화면과 같은 그림), 색은 일간 보석색(갑목 초록 · 병화 다홍 …).
 * 바탕 · 액자 테두리 · 액자 안 밤하늘과 구름 · 마스코트 빛무리 · 태그 색이 모두 일간을 따른다.
 * 그라디언트 선은 다른 공유 카드처럼 피그마 렌더 픽셀로 맞춘 값(바탕 152°, 테두리 168.45°)을 쓴다.
 */
const EXTRA = Platform.OS === 'web' ? sansW('800') : { fontFamily: 'Pretendard-ExtraBold' };
const KEEP = (Platform.OS === 'web' ? { wordBreak: 'keep-all' } : {}) as object;
const MUTE = '#DDDDDD';

/** 웹 Text는 adjustsFontSizeToFit이 없어 글자 수로 크기를 맞춘다 (ShareCard와 같은 셈) */
const fit = (text: string, base: number, width: number) => {
  const units = Array.from(text).reduce((n, c) => n + (/\s/.test(c) ? 0.3 : c.charCodeAt(0) <= 255 ? 0.6 : 1), 0);
  return Math.min(base, Math.floor(width / Math.max(1, units - text.length * 0.05)));
};

/** 캐릭터가 서는 칸 (카드 좌표) — 그림마다 여백이 달라도 캐릭터가 이 칸에 맞게(아래·가운데 기준) 키운다 */
const CHAR = { left: 98, top: 98, right: 213, bottom: 222 };
const GLOW = 180;
const GLOW_TOP = (CHAR.top + CHAR.bottom) / 2 - GLOW / 2;
function mascotPlace([l, t, r, b]: MascotBox) {
  const size = Math.min((CHAR.right - CHAR.left) / (r - l), (CHAR.bottom - CHAR.top) / (b - t));
  return { position: 'absolute' as const, width: size, height: size, left: (CHAR.left + CHAR.right) / 2 - size * (l + r) / 2, top: CHAR.bottom - size * b };
}

const FRAME_INNER_W = STORY_FRAME.width - 6;
const CLOUDS_H = FRAME_INNER_W * 476 / 800;

const DayStemShareCard = forwardRef<ViewInstance, { spec: ShareSpec; today: string }>(function DayStemShareCard({ spec, today }, ref) {
  const data = spec.dayStem!;
  const tone = DAY_STEM_TONES[data.stem] ?? DAY_STEM_TONES[0];
  const mascot = dayStemMascot(data.mbti, data.gender, data.stem);
  const gid = useId().replace(/:/g, '');
  const titleSize = fit(spec.headline, 30, 251);
  return (
    <View ref={ref} collapsable={false} style={[s.card, { backgroundColor: tone.bottom }]} testID="share-card">
      <LinearGradient pointerEvents="none" colors={[tone.top, tone.bottom, tone.cloud]} locations={NIGHT_LOCATIONS} {...BLUE_LINE} style={StyleSheet.absoluteFill} />
      {/* 액자 — 일간 색 그라디언트 테두리 3 안에 결과 화면 히어로와 같은 밤하늘 + 구름 */}
      <View pointerEvents="none" style={s.frame} testID="share-frame">
        <LinearGradient colors={[tone.cloud, tone.tag, tone.bottom, tone.cloud]} locations={NIGHT_BORDER_LOCATIONS} {...NIGHT_BORDER_LINE} style={StyleSheet.absoluteFill} />
        <View style={s.frameInner}>
          <LinearGradient colors={[tone.top, tone.bottom]} style={StyleSheet.absoluteFill} />
          <Image source={DAY_STEM_SHARE_CLOUDS[data.stem]} style={s.clouds} contentFit="fill" accessible={false} />
        </View>
      </View>
      <View style={s.logo}><Logo height={49} /></View>
      <Text style={[s.row, s.date]}>{formatKoreanDate(today)}</Text>

      {/* 마스코트 — 뒤에 일간 색 빛무리, 발밑에 옅은 그림자 */}
      {/* 웹 캡처(html2canvas)는 절대 위치 Svg를 잘라 그려서, 자리는 View가 잡고 Svg는 그 안에 둔다 */}
      <View pointerEvents="none" style={s.glow}><Svg width={GLOW} height={GLOW}>
        <Defs>
          <RadialGradient id={`g${gid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={tone.cloud} stopOpacity={0.95} />
            <Stop offset="0.5" stopColor={tone.cloud} stopOpacity={0.4} />
            <Stop offset="1" stopColor={tone.cloud} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`s${gid}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#000000" stopOpacity={0.5} />
            <Stop offset="1" stopColor="#000000" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill={`url(#g${gid})`} />
        <Ellipse cx={GLOW / 2} cy={CHAR.bottom - GLOW_TOP} rx={38} ry={6} fill={`url(#s${gid})`} />
      </Svg></View>
      {mascot ? <Image source={mascot.source as number} style={mascotPlace(mascot.box)} contentFit="contain" accessible={false} /> : null}

      <Text style={[s.row, s.eyebrow]} numberOfLines={1}>{spec.eyebrow}</Text>
      <Text style={[s.row, s.title, { fontSize: titleSize, letterSpacing: -titleSize * 0.05 }, KEEP]} numberOfLines={1}>{spec.headline}</Text>
      <Text style={[s.row, s.line, { color: tone.tag }]} numberOfLines={1}>{data.line}</Text>
      <View style={s.tags}>
        {data.tags.slice(0, 3).map(tag => <View key={tag} style={[s.tag, { borderColor: tone.tag }]}><Text style={[s.tagText, { color: tone.tag }]} numberOfLines={1}>{tag}</Text></View>)}
      </View>

      {/* 반투명이라 뒤의 일간 색 구름이 비친다 */}
      <View style={[s.stats, { backgroundColor: `${tone.top}B3`, borderColor: tone.cloud }]} testID="share-stats">
        {spec.stats.map(([label, value]) => (
          <View key={label} style={s.stat}>
            <Text style={s.statValue} numberOfLines={1}>{value}</Text>
            <Text style={s.statLabel} numberOfLines={1}>{label}</Text>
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

export default DayStemShareCard;

const s = StyleSheet.create({
  card: { width: STORY_WIDTH, height: STORY_HEIGHT, borderRadius: 20, overflow: 'hidden' },
  frame: { position: 'absolute', left: STORY_FRAME.left, top: STORY_FRAME.top, width: STORY_FRAME.width, height: STORY_FRAME.height, borderRadius: 32, overflow: 'hidden' },
  frameInner: { position: 'absolute', left: 3, top: 3, right: 3, bottom: 3, borderRadius: 29, overflow: 'hidden' },
  clouds: { position: 'absolute', left: 0, bottom: 0, width: FRAME_INNER_W, height: CLOUDS_H },
  logo: { position: 'absolute', left: 20, top: 9 },
  row: { position: 'absolute', left: 30, right: 30, textAlign: 'center' },
  date: { ...sansW('500'), top: 70, fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: MUTE },
  glow: { position: 'absolute', left: (STORY_WIDTH - GLOW) / 2, top: GLOW_TOP, width: GLOW, height: GLOW },
  eyebrow: { ...sansW('600'), top: 236, fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: MUTE },
  title: { ...EXTRA, top: 255, fontSize: 30, lineHeight: 38, color: '#FFFFFF' },
  line: { ...sansW('600'), top: 297, fontSize: 14, lineHeight: 18, letterSpacing: -0.7 },
  tags: { position: 'absolute', left: 30, right: 30, top: 325, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  tag: { paddingHorizontal: 5, paddingVertical: 2, borderRadius: 5, borderWidth: 0.5 },
  tagText: { ...sansW('600'), fontSize: 12, lineHeight: 15, opacity: 0.85 },
  // 지표 칸 — 액자 아래쪽 구름 위에 얹는 일간 색 칸 (아래 모서리만 25)
  stats: { position: 'absolute', left: 28, top: 398, width: 255, height: 61, flexDirection: 'row', alignItems: 'center', borderBottomLeftRadius: 25, borderBottomRightRadius: 25, borderTopWidth: 0.5 },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 3, gap: 3 },
  statValue: { ...EXTRA, fontSize: 17, lineHeight: 21, letterSpacing: -0.68, color: '#FFFFFF' },
  statLabel: { ...sansW('600'), fontSize: 12, lineHeight: 14, letterSpacing: -0.48, color: MUTE },
  // 다른 공유 카드와 같이 글 묶음·링크 뱃지를 액자 아래 칸(466~541)의 가운데에 맞춘다
  foot: { position: 'absolute', left: 24, right: 24, top: STORY_FRAME.top + STORY_FRAME.height, bottom: 7, flexDirection: 'row', alignItems: 'center', gap: 12 },
  hook: { ...EXTRA, fontSize: 16, lineHeight: 18, letterSpacing: -0.8, color: '#FFFFFF' },
  url: { ...sansW('500'), marginTop: 8, fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: '#FFFFFF' },
  link: { marginRight: -4 },
});
