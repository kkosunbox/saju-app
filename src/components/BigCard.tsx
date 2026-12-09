import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from './PressableScale';
import { colors, isDark } from '../theme/colors';
import { sansW } from '../theme/typography';

const CARD = isDark ? colors.card : '#F6F6F6';
/** 고민상담 버튼에서 강조하는 말의 글자색 (Figma #28B2FE) */
const LEAD_INK = '#28B2FE';

/** 큰 카드 제목 · 설명 글자 — 같은 줄에 놓이는 다른 배너(내 신살 보기)도 이 글자를 쓴다 */
export const BIG_CARD_TEXT = {
  title: { ...sansW('700'), fontSize: 16, lineHeight: 18, letterSpacing: -0.8, color: '#000000', includeFontPadding: false },
  desc: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#000000', marginTop: 8, includeFontPadding: false },
} as const;

/** Figma 327×128 그림 카드 — 제목 · 설명 · 흰 알약 버튼 (홈 '가장 인기있는' 카드).
 * 화면이 넓어지면 높이 · 글 · 그림은 디자인 그대로 두고 폭만 늘린다: 그림은 원래 크기로 오른쪽에 붙이고,
 * 늘어난 왼쪽은 그림 왼쪽 가장자리(그림 없는 바탕)를 좌우로 뒤집어 이어 붙여 이음매 없이 채운다 */
export default function BigCard({ bg, edge, title, desc, cta, ctaLead, onPress, style }: {
  bg: number; edge: number; title: string; desc: string; cta: string;
  /** 버튼 글 앞에 파랗게 붙는 말 (예: 고민상담) */
  ctaLead?: string;
  onPress(): void; style?: object;
}) {
  return (
    <PressableScale onPress={onPress} style={[s.bigCard, style]} scaleTo={0.98} accessibilityLabel={`${title} ${desc}`}>
      <Image source={bg} style={s.bigArt} contentFit="fill" accessible={false} />
      <Image source={edge} style={s.bigEdge} contentFit="fill" accessible={false} />
      <Text style={s.bigTitle} numberOfLines={1}>{title}</Text>
      <Text style={s.bigDesc} numberOfLines={1}>{desc}</Text>
      <BigCardCta>{ctaLead ? <Text style={{ color: LEAD_INK }}>{ctaLead}</Text> : null}{cta}</BigCardCta>
    </PressableScale>
  );
}

export function BigCardCta({ children }: { children: React.ReactNode }) {
  return <View style={s.pill}><Text style={s.pillText}>{children}</Text></View>;
}

/** 홈과 같은 미래 배우자 리포트 카드 (그림 · 문구) */
export function SpouseBigCard({ onPress, style }: { onPress(): void; style?: object }) {
  return (
    <BigCard
      bg={require('../../assets/figma/home/popular-spouse.webp')}
      edge={require('../../assets/figma/home/popular-spouse-edge.webp')}
      title="미래 배우자 리포트" desc="나의 미래 배우자가 궁금하다면?"
      cta="바로 확인하기 →"
      onPress={onPress}
      style={style}
    />
  );
}

const s = StyleSheet.create({
  bigCard: { height: 128, borderRadius: 12, overflow: 'hidden', paddingTop: 25, paddingLeft: 16, backgroundColor: CARD },
  bigArt: { position: 'absolute', top: 0, right: 0, width: 327, height: 128 },
  // 뒤집은 가장자리 띠(110) — 오른쪽 끝을 그림 왼쪽 12(둥근 모서리 자리)까지 덮는다
  bigEdge: { position: 'absolute', top: 0, height: 128, width: 110, right: 327 - 12 },
  bigTitle: BIG_CARD_TEXT.title,
  bigDesc: BIG_CARD_TEXT.desc,
  pill: { alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 24, backgroundColor: '#FFFFFF' },
  pillText: { ...sansW('700'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#000000', includeFontPadding: false },
});
