import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { isNewYearSeason, newYearOf, Promo } from '../../services/promo/promos';
import { newYearFor } from '../../services/premium/catalog';
import { usePremium } from '../../context/PremiumContext';
import { sansW } from '../../theme/typography';
import PressableScale from '../PressableScale';
import { PriceTag } from '../premium/Kit';
import { usePromoTrack } from '../PromoSlot';

export const FORTUNE_COVERS_TITLE = '한 해, 평생, 그리고 나 ✨';
type CoverScreen = 'home' | 'content';

const covers = {
  newyear: { art: require('../../../assets/images/home/new-year.webp'), paper: '#06293C', ink: '#FFFDF7', question: '내게 기회가 오는 달은\n언제일까?', cta: '월별 흐름 보기' },
  life: { art: require('../../../assets/images/home/life.webp'), paper: '#FFE1C1', ink: '#30241D', question: '내 인생의 황금기는\n언제일까?', cta: '내 대운 보기' },
  sajuDeep: { art: require('../../../assets/images/home/saju.webp'), paper: '#DDEAD7', ink: '#182B23', question: '나는 어떤 강점을\n타고났을까?', cta: '내 강점 보기' },
};
type CoverKey = keyof typeof covers;

function FortuneCover({ kind, promo, year, screen, featured = false }: { kind: CoverKey; promo: Promo; year: number; screen: CoverScreen; featured?: boolean }) {
  const cover = covers[kind];
  const label = kind === 'newyear' ? `${year} 신년운세` : kind === 'life' ? '평생운' : '상세 사주 해석';
  const onPress = usePromoTrack(screen, promo.track, promo.go);
  const { owned } = usePremium();
  const wideMountain = featured && kind === 'life';
  const smallAlmanac = !featured && kind === 'newyear';
  const item = kind === 'newyear' ? newYearFor(year, owned) : promo.item;
  const isOwned = owned(item.key);
  const action = isOwned ? '다시 보기' : cover.cta;

  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${label}, ${cover.question.replace('\n', ' ')}${isOwned ? ', 다시 보기' : ''}`}
      style={[s.cover, featured ? s.featured : s.small, { backgroundColor: cover.paper }]}>
      <View pointerEvents="none" style={wideMountain ? s.featuredMountain : smallAlmanac ? s.smallAlmanac : StyleSheet.absoluteFill}>
        <Image source={cover.art} accessible={false} draggable={false} style={StyleSheet.absoluteFill}
          contentFit="cover" contentPosition={kind === 'newyear' ? 'right bottom' : 'bottom'} />
        {wideMountain || smallAlmanac ? (
          <LinearGradient colors={[cover.paper, `${cover.paper}00`]} start={{ x: 0, y: 0 }}
            end={wideMountain ? { x: 0.45, y: 0 } : { x: 0, y: 0.4 }} style={StyleSheet.absoluteFill} />
        ) : null}
      </View>
      <View style={[s.copy, featured && s.featuredCopy]}>
        <Text style={[s.label, { color: cover.ink }]}>{label}</Text>
        <Text style={[s.question, featured && s.featuredQuestion, { color: cover.ink }]}>{cover.question}</Text>
      </View>
      <View style={s.footer}>
        {featured || isOwned ? <View style={s.cta}><Text style={s.ctaText}>{action}  →</Text></View> : null}
        {!isOwned && <View style={s.price}><PriceTag item={item} small variant="figma" /></View>}
        {!featured && !isOwned && <Text style={[s.arrow, { color: cover.ink }]}>→</Text>}
      </View>
    </PressableScale>
  );
}

export default function FortuneCovers({ today, promos, screen }: { today: string; screen: CoverScreen; promos: Record<CoverKey, Promo> }) {
  const { width, fontScale } = useWindowDimensions();
  const year = newYearOf(today);
  const seasonal = isNewYearSeason(today);
  const hero = seasonal ? 'newyear' : 'life';
  const other = seasonal ? 'life' : 'newyear';
  return (
    <View style={s.group}>
      <FortuneCover kind={hero} promo={promos[hero]} year={year} screen={screen} featured />
      <View style={[s.row, width / fontScale < 320 && s.stacked]}>
        <FortuneCover kind={other} promo={promos[other]} year={year} screen={screen} />
        <FortuneCover kind="sajuDeep" promo={promos.sajuDeep} year={year} screen={screen} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  group: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  stacked: { flexDirection: 'column' },
  cover: { overflow: 'hidden', borderRadius: 16, justifyContent: 'space-between' },
  featured: { minHeight: 168, padding: 17, gap: 18 },
  small: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 180, padding: 13, gap: 58 },
  copy: { gap: 4 },
  featuredCopy: { width: '62%' },
  featuredMountain: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '57%' },
  smallAlmanac: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '57%' },
  label: { ...sansW('600'), fontSize: 13, lineHeight: 18, letterSpacing: -0.4 },
  question: { ...sansW('800'), fontSize: 18, lineHeight: 23, letterSpacing: -0.9 },
  featuredQuestion: { fontSize: 22, lineHeight: 28, letterSpacing: -1.1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' },
  cta: { backgroundColor: '#FFFDF8', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18 },
  ctaText: { ...sansW('700'), color: '#17252C', fontSize: 13, lineHeight: 18, letterSpacing: -0.4 },
  price: { borderRadius: 12, padding: 2, backgroundColor: '#FFFCF5' },
  arrow: { ...sansW('600'), fontSize: 22, lineHeight: 25 },
});
