import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { isNewYearSeason, newYearOf, Promo } from '../../services/promo/promos';
import { ITEMS, Item, newYearFor } from '../../services/premium/catalog';
import { useScopedPremium as usePremium } from '../../context/ContentScopeContext';
import { sansW } from '../../theme/typography';
import PressableScale from '../PressableScale';
import { EVENT_PINK, PriceTag } from '../premium/Kit';
import { usePromoTrack } from '../PromoSlot';
import { useWideIOSLayout } from '../../utils/tabletLayout';

export const FORTUNE_COVERS_TITLE = '사주로 살펴보는 나의 인생 ✨';
type CoverScreen = 'home' | 'content' | 'landing';

/** 원래 가격 대비 할인율, 10% 단위로 내린다 (33% → 30%). 신년운세에서 이미 연 달을 뺀 값은 넣지 않는다 */
const offOf = (item: Item) => (item.event && item.orig ? Math.floor((1 - (item.credited ?? item.cost) / item.orig) * 10) * 10 : 0);

/** 섹션 제목 옆 할인 딱지 — 아직 안 산 신년운세·평생운·상세 사주 중 가장 큰 할인율. 모두 샀으면 없다 */
export function FortuneCoversSale({ today }: { today: string }) {
  const { owned } = usePremium();
  const offs = [newYearFor(newYearOf(today), owned), ITEMS.life(), ITEMS.sajuDeep()].filter(it => !owned(it.key)).map(offOf).filter(n => n > 0);
  if (!offs.length) return null;
  const max = Math.max(...offs);
  return (
    <View style={s.sale}>
      <Text style={s.saleText}>{offs.every(n => n === max) ? '' : '최대 '}{max}% 할인</Text>
    </View>
  );
}

const covers = {
  newyear: { art: require('../../../assets/images/home/new-year.webp'), paper: '#06293C', ink: '#FFFDF7', question: '내게 기회가 오는 달은\n언제일까?' },
  life: { art: require('../../../assets/images/home/life.webp'), paper: '#FFE1C1', ink: '#30241D', question: '내 인생의 황금기는\n언제일까?' },
  sajuDeep: { art: require('../../../assets/images/home/saju.webp'), paper: '#DDEAD7', ink: '#182B23', question: '나는 어떤 강점을\n타고났을까?' },
};
type CoverKey = keyof typeof covers;

/** 홈 상세 사주 표지를 가로 배너로 보여 주는 미리보기 링크 */
export function SajuPreviewBanner({ title, description, cta, onPress }: {
  title: string; description: string; cta: string; onPress(): void;
}) {
  const cover = covers.sajuDeep;
  const wideLayout = useWideIOSLayout();
  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${title}, ${cta}`} accessibilityHint={description}
      style={[s.cover, s.preview, { backgroundColor: cover.paper }]}>
      <View pointerEvents="none" style={[s.previewArt, wideLayout && s.squareArt]}>
        <Image source={cover.art} accessible={false} draggable={false} style={StyleSheet.absoluteFill}
          contentFit="cover" contentPosition="bottom" />
        <LinearGradient colors={[cover.paper, `${cover.paper}00`]} start={{ x: 0, y: 0 }}
          end={{ x: 0.44, y: 0 }} style={StyleSheet.absoluteFill} />
      </View>
      <View style={[s.copy, s.previewCopy]}>
        <Text style={[s.question, { color: cover.ink }]}>{title}</Text>
        <Text style={[s.previewDescription, { color: cover.ink }]}>{description}</Text>
      </View>
      <View style={[s.cta, s.previewCta]}><Text style={s.ctaText}>{cta}  →</Text></View>
    </PressableScale>
  );
}

function FortuneCover({ kind, promo, year, screen, onSelect, featured = false, wideLayout, compact }: { kind: CoverKey; promo: Promo; year: number; screen: CoverScreen; onSelect?: (item: Item) => void; featured?: boolean; wideLayout: boolean; compact: boolean }) {
  const cover = covers[kind];
  const label = kind === 'newyear' ? `${year} 신년운세` : kind === 'life' ? '평생운' : '상세 사주 해석';
  const { owned } = usePremium();
  const wideMountain = featured && kind === 'life';
  const smallAlmanac = !featured && kind === 'newyear';
  const wideAlmanac = featured && kind === 'newyear' && wideLayout;
  // 그림 상자 — 넓은 배치의 큰 표지는 그림 비율대로 두어 잘리지 않게 하고, 표지와 만나는 가장자리는 종이색으로 녹인다.
  // 남는 쪽은 열이 넓으면 왼쪽, 좁으면(compact) 위쪽이다
  const artBox = wideAlmanac ? (compact ? s.almanacByWidth : s.almanacByHeight)
    : wideMountain ? [s.featuredMountain, wideLayout && !compact && s.squareArt]
    : smallAlmanac ? s.smallAlmanac : StyleSheet.absoluteFill;
  const fadeTop = smallAlmanac || (wideAlmanac && compact);
  const fadeLeft = wideMountain || (wideAlmanac && !compact);
  const item = kind === 'newyear' ? newYearFor(year, owned) : promo.item;
  const isOwned = owned(item.key);
  const onPress = usePromoTrack(screen, promo.track, onSelect ? () => onSelect(item) : promo.go);

  return (
    <PressableScale onPress={onPress} accessibilityLabel={`${label}, ${cover.question.replace('\n', ' ')}${isOwned ? ', 다시 보기' : ''}`}
      style={[s.cover, featured ? s.featured : s.small, wideLayout && (featured ? s.tabletFeatured : s.tabletSmall), { backgroundColor: cover.paper }]}>
      <View pointerEvents="none" style={artBox}>
        <Image source={cover.art} accessible={false} draggable={false} style={StyleSheet.absoluteFill}
          contentFit="cover" contentPosition={kind === 'newyear' ? 'right bottom' : 'bottom'} />
        {fadeLeft || fadeTop ? (
          <LinearGradient colors={[cover.paper, `${cover.paper}00`]} start={{ x: 0, y: 0 }}
            end={fadeLeft ? { x: 0.45, y: 0 } : { x: 0, y: 0.4 }} style={StyleSheet.absoluteFill} />
        ) : null}
      </View>
      <View style={[s.copy, featured && s.featuredCopy, featured && compact && s.compactFeaturedCopy]}>
        <Text style={[s.label, { color: cover.ink }]}>{label}</Text>
        <Text style={[s.question, featured ? s.featuredQuestion : compact && s.compactQuestion, { color: cover.ink }]}>{cover.question}</Text>
        {kind === 'newyear' ? (
          <Text style={s.extra}>1~12월 월별 상세운세 포함</Text>
        ) : null}
      </View>
      <View style={[s.footer, screen === 'landing' && s.landingFooter]}>
        {isOwned ? <View style={s.cta}><Text style={s.ctaText}>다시 보기  →</Text></View> : null}
        {!isOwned && screen !== 'landing' && <View style={s.price}><PriceTag item={item} small variant="figma" /></View>}
        {!isOwned && <Text style={s.arrow}>→</Text>}
      </View>
    </PressableScale>
  );
}

/** compact: 두 열로 나뉘어 휴대폰보다 좁은 자리에 놓일 때 (펼친 iPhone Duo 세로의 홈) */
export default function FortuneCovers({ today, promos, screen, onSelect, compact = false }: { compact?: boolean; onSelect?: (item: Item) => void; today: string; screen: CoverScreen; promos: Record<CoverKey, Promo> }) {
  const { width, fontScale } = useWindowDimensions();
  const wideLayout = useWideIOSLayout();
  const year = newYearOf(today);
  const seasonal = isNewYearSeason(today);
  const hero = seasonal ? 'newyear' : 'life';
  const other = seasonal ? 'life' : 'newyear';
  return (
    <View style={s.group}>
      <FortuneCover kind={hero} promo={promos[hero]} year={year} screen={screen} onSelect={onSelect} wideLayout={wideLayout} compact={compact} featured />
      <View style={[s.row, width / fontScale < 320 && s.stacked]}>
        <FortuneCover kind={other} promo={promos[other]} year={year} screen={screen} onSelect={onSelect} wideLayout={wideLayout} compact={compact} />
        <FortuneCover kind="sajuDeep" promo={promos.sajuDeep} year={year} screen={screen} onSelect={onSelect} wideLayout={wideLayout} compact={compact} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  group: { gap: 10 },
  row: { flexDirection: 'row', gap: 10 },
  stacked: { flexDirection: 'column' },
  cover: { overflow: 'hidden', borderRadius: 16, justifyContent: 'space-between' },
  preview: { marginTop: 24, minHeight: 156, padding: 16, gap: 10 },
  previewArt: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '48%' },
  previewCopy: { width: '66%' },
  previewDescription: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.4 },
  previewCta: { alignSelf: 'flex-start' },
  featured: { minHeight: 168, padding: 17, gap: 18 },
  small: { flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 180, padding: 13, gap: 58 },
  tabletFeatured: { minHeight: 192 },
  tabletSmall: { minHeight: 196, aspectRatio: 0.96 },
  copy: { gap: 4 },
  featuredCopy: { width: '62%' },
  // 좁은 열에서도 질문이 정해 둔 두 줄로 놓이게 한다
  compactFeaturedCopy: { width: '74%' },
  featuredMountain: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '57%' },
  /** 거의 정사각형인 그림(542×576)을 자르지 않고 높이에 맞춘다 */
  squareArt: { width: undefined, aspectRatio: 542 / 576 },
  almanacByHeight: { position: 'absolute', top: 0, bottom: 0, right: 0, aspectRatio: 1050 / 492 },
  almanacByWidth: { position: 'absolute', left: 0, right: 0, bottom: 0, aspectRatio: 1050 / 492 },
  smallAlmanac: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '57%' },
  label: { ...sansW('600'), fontSize: 13, lineHeight: 18, letterSpacing: -0.4 },
  sale: { borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2, backgroundColor: '#FFEEF4' },
  saleText: { ...sansW('700'), color: EVENT_PINK, fontSize: 11, lineHeight: 14, letterSpacing: -0.3, includeFontPadding: false },
  question: { ...sansW('800'), fontSize: 18, lineHeight: 23, letterSpacing: -0.9 },
  compactQuestion: { fontSize: 16, lineHeight: 21, letterSpacing: -0.8 },
  featuredQuestion: { fontSize: 22, lineHeight: 28, letterSpacing: -1.1 },
  extra: { ...sansW('600'), color: '#E6CB93', fontSize: 11.5, lineHeight: 16, letterSpacing: -0.2, marginTop: 6 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' },
  landingFooter: { justifyContent: 'flex-end' },
  cta: { backgroundColor: '#FFFDF8', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18 },
  ctaText: { ...sansW('700'), color: '#17252C', fontSize: 13, lineHeight: 18, letterSpacing: -0.4 },
  price: { borderRadius: 12, padding: 2, backgroundColor: '#FFFCF5' },
  // 어두운 표지에서도 보이게 흰 테두리를 살짝 두른다
  arrow: { ...sansW('600'), color: '#000000', fontSize: 22, lineHeight: 25, textShadowColor: 'rgba(255,255,255,0.9)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 2 },
});
