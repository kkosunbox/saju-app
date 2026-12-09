/**
 * 프리미엄 콘텐츠 공용 UI 조각 — HTML 미리보기의 card/hero/tip/toc/lock 등과 1:1 대응.
 */
import { Image as AssetImage } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Platform, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle, type ScrollViewInstance } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import PressableScale from '../PressableScale';
import Card from '../Card';
import Icon from '../Icon';
import PrimaryButton from '../PrimaryButton';
import Ico from '../Ico';
import { useContentScope, useScopedPremium as usePremium } from '../../context/ContentScopeContext';
import ProfileSwitch, { ProfileSheet } from './ProfileSwitch';
import { SubscriptionBadge } from './SubscriptionBadge';
import { useSharedView } from '../../context/SharedViewContext';
import { Item, fmtP, ro } from '../../services/premium/catalog';
import type { UnlockInput } from '../../services/server/pointsApi';
import { SrcKey } from '../../types/premium';
import { analysisTheme, colors, isDark } from '../../theme/colors';
import Svg, { Circle, Defs, G, Line, LinearGradient as SvgGrad, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fonts, radius, SCREEN_PX, shadow, txt, sansW } from '../../theme/typography';
import { HeadTitle } from '../SectionHeader';
import { PRINT_HEAD } from '../../utils/printHead';
import { ART, MascotPeek } from '../Mascot';
import GradientBorder from '../GradientBorder';
import HScroll from '../HScroll';
import { Coin } from '../Amount';
import { ItemContents } from './ItemContents';
import { useApp } from '../../context/AppContext';

export const scoreColor = (v: number) => (v >= 85 ? colors.purple : v >= 75 ? colors.purpleSoft : colors.inkMute);

/* ---------- 알(재화) 표시 ---------- */
export { Amount, Coin } from '../Amount';

export function Pill({ children, tone = 'default', style }: { children: React.ReactNode; tone?: 'default' | 'ok' | 'care'; style?: StyleProp<ViewStyle> }) {
  const bg = tone === 'ok' ? colors.okBg : tone === 'care' ? colors.careBg : colors.lavenderSoft;
  const fg = tone === 'ok' ? colors.success : tone === 'care' ? colors.thai : colors.purple;
  return (
    <View style={[s.pill, { backgroundColor: bg }, style]}>
      {typeof children === 'string' || typeof children === 'number' ? <Text style={[s.pillText, { color: fg }]}>{children}</Text> : children}
    </View>
  );
}

/** 남색 알약 가격 "◎ 300" — small은 '곧 오픈' 카드처럼 좁은 자리용 */
export function CostPill({ cost, orig, small, variant = 'default' }: { cost: number; orig?: number; small?: boolean; variant?: 'default' | 'figma' }) {
  const figma = variant === 'figma';
  return (
    <View style={[s.cost, small && s.costSmall, figma && s.figmaCost, !!orig && s.costSale]}>
      {orig ? (
        <>
          <Text style={[s.costText, small && s.costTextSmall, figma && s.figmaCostText, s.costOrig]}>{orig.toLocaleString('ko-KR')}</Text>
          <View style={[s.costDivider, (small || figma) && s.costDividerSmall]} />
        </>
      ) : null}
      {figma ? <Image source={ART.mascot} style={{ width: 13, height: 12 }} resizeMode="contain" /> : <Coin size={small ? 11 : 14} />}
      <Text style={[s.costText, small && s.costTextSmall, figma && s.figmaCostText]}>{cost.toLocaleString('ko-KR')}</Text>
    </View>
  );
}

export const FREE_BLUE = '#00A3FF';
export const OWNED_GREEN = '#00A220';
export const EVENT_PINK = '#FF4D8D';

/** 테두리만 있는 작은 태그 — 무료(파랑) · 보유(초록) */
export function LineTag({ label, color = FREE_BLUE, variant = 'default' }: { label: string; color?: string; variant?: 'default' | 'figma' }) {
  return <View style={[s.lineTag, { borderColor: color }, variant === 'figma' && s.figmaLineTag]}><Text style={[s.lineTagText, { color }, variant === 'figma' && s.figmaLineTagText]}>{label}</Text></View>;
}

/** 보유 여부에 따라 "보유" 또는 "◎ 300" */
export function PriceTag({ item, small, variant = 'default' }: { item: Item; small?: boolean; variant?: 'default' | 'figma' }) {
  const { owned, yearCovered, subscriptionFree } = usePremium();
  if (owned(item.key) || yearCovered(item.key)) return <LineTag label="보유" color={OWNED_GREEN} variant={variant} />;
  if (subscriptionFree(item.key)) return <SubscriptionBadge label="구독 무료" small={small} />;
  // 할인 중이면 같은 알약 안에 원래 가격을 흐리게 긋고 지금 가격을 보여 준다: [ ~~900~~ | ◎ 600 ]
  return <CostPill cost={item.cost} orig={item.event ? item.orig : undefined} small={small} variant={variant} />;
}

/** 화면 상단: 열람 중 / 미리보기 */
export function StatusBadge({ item }: { item?: Item | null }) {
  const { owned } = usePremium();
  const shared = useSharedView();
  if (!item) return <View />;
  if (shared) {
    return <Pill tone="ok"><Text style={[s.pillText, { color: colors.success, fontSize: 11 }]}>{shared.owner.nickname}님이 공유한 풀이</Text></Pill>;
  }
  if (owned(item.key)) {
    return <Pill tone="ok"><View style={s.row4}><Icon name="check" size={12} color={colors.success} strokeWidth={2.6} /><Text style={[s.pillText, { color: colors.success, fontSize: 11 }]}>열람 중</Text></View></Pill>;
  }
  return <Pill style={{ backgroundColor: colors.badgeBg }}><Text style={[s.pillText, { color: colors.badge, fontSize: 11 }]}>미리보기</Text></Pill>;
}

/** 화면 맨 위: 왼쪽은 누구 것을 보는지(누르면 프로필 고르기, 공유 화면이면 공유한 사람), 오른쪽은 한 줄 설명 */
export function HeadRow({ item, caption }: { item?: Item | null; caption: string }) {
  const shared = useSharedView();
  const scope = useContentScope();
  return (
    <View style={[s.between, { marginTop: 4 }]}>
      {shared || !scope ? <StatusBadge item={item} /> : <ProfileSwitch contentKey={item?.key} />}
      <Text style={txt.caption}>{caption}</Text>
    </View>
  );
}

/* ---------- 글 ---------- */
export function SubHead({ title, caption, first, variant = 'default' }: { title: string; caption?: string; first?: boolean; variant?: 'default' | 'figma' }) {
  return (
    <View style={{ marginTop: first ? 12 : 32, marginBottom: 16 }} {...PRINT_HEAD}>
      <HeadTitle title={title} caption={caption} variant={variant} />
    </View>
  );
}
export function Para({ children, mt = 6, style }: { children: React.ReactNode; mt?: number; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.para, { marginTop: mt }, style]}>{children}</Text>;
}
/** textStyle: 화면마다 주변 본문과 같은 글자로 맞출 때. 점은 첫 줄 가운데에 오도록 줄높이를 따라간다 */
export function Bullet({ children, color = colors.purpleSoft, textStyle }: { children: React.ReactNode; color?: string; textStyle?: StyleProp<TextStyle> }) {
  const lh = StyleSheet.flatten(textStyle)?.lineHeight ?? 22;
  return (
    <View style={s.bullet}>
      <View style={[s.bulletDot, { backgroundColor: color, marginTop: (lh - 6) / 2 }]} />
      <Text style={[s.para, { flex: 1, marginTop: 0, lineHeight: 22 }, textStyle]}>{children}</Text>
    </View>
  );
}
export function Tip({ title, children, style }: { title: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.tip, style]}>
      <Text style={s.tipTitle}>{title}</Text>
      <Text style={s.tipText}>{children}</Text>
    </View>
  );
}
export function Divider({ my = 0 }: { my?: number }) {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong, marginVertical: my }} />;
}
export function SoftCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.soft, style]}>{children}</View>;
}

/** 체크/주의 표시가 붙은 한 줄 */
export function ActRow({ ok = true, children, icon, variant = 'default' }: { ok?: boolean; children: React.ReactNode; icon?: 'check' | 'sparkle' | 'close'; variant?: 'default' | 'figma' }) {
  const signal = icon === 'sparkle';
  const source = signal ? require('../../../assets/compatibility/signal.svg')
    : ok ? require('../../../assets/compatibility/check.svg')
    : require('../../../assets/compatibility/caution.svg');
  const size = signal ? 20 : 22;
  return (
    <View style={s.actRow}>
      {variant === 'figma' ? (
        // 아이콘만 교체한다. 원래 24px 칸을 유지해야 본문 시작점과 줄바꿈이 움직이지 않는다.
        <View style={[s.mark, { flexShrink: 0 }]}>
          <AssetImage source={source} style={{ width: size, height: size }} contentFit="contain" accessible={false} />
        </View>
      ) : (
        <View style={[s.mark, { backgroundColor: ok ? colors.okBg : colors.careBg }]}><Icon name={icon ?? (ok ? 'check' : 'sparkle')} size={14} color={ok ? colors.success : colors.thai} strokeWidth={2.4} /></View>
      )}
      <Text style={{ ...sansW('400'), flex: 1, fontSize: 14, lineHeight: 22, letterSpacing: -0.5, color: colors.ink }}>{children}</Text>
    </View>
  );
}

/* ---------- 4가지 관점 ---------- */
export function ViewRow({ k, children }: { k: SrcKey; children: React.ReactNode }) {
  const t = analysisTheme[k];
  return (
    <View style={s.viewRow}>
      <View style={[s.vdot, { borderColor: t.color }]}><Text style={{ fontFamily: fonts.serif, fontSize: 13, fontWeight: '600', color: t.color }}>{t.emoji}</Text></View>
      <Text style={{ ...sansW('400'), flex: 1, fontSize: 14, lineHeight: 21, letterSpacing: -0.5, color: colors.ink }}>
        <Text style={{ ...sansW('700'), color: t.color, fontSize: 12 }}>{t.label}  </Text>{children}
      </Text>
    </View>
  );
}
export function ViewsCard({ views, style }: { views: Partial<Record<SrcKey, React.ReactNode>>; style?: StyleProp<ViewStyle> }) {
  const keys = (['saju', 'thai', 'mbti', 'tarot'] as SrcKey[]).filter(k => !!views[k]);
  return (
    <Card style={[{ paddingVertical: 8, paddingHorizontal: 16 }, style]}>
      {keys.map((k, i) => <View key={k} style={i ? s.topLine : null}><ViewRow k={k}>{views[k]}</ViewRow></View>)}
    </Card>
  );
}

/** 이모지/한자 · 라벨 · 값 목록 (개운법 표 등) */
export function InfoRows({ rows, labelWidth = 110 }: { rows: [string, string, string][]; labelWidth?: number }) {
  return (
    <Card style={{ paddingVertical: 4, paddingHorizontal: 18 }}>
      {rows.map(([e, l, v], i) => (
        <View key={l} style={[s.infoRow, i ? s.topLine : null]}>
          <Text style={[s.infoIco, { fontFamily: fonts.serif }]}>{e}</Text>
          <Text style={[txt.small, { width: labelWidth }]}>{l}</Text>
          <Text style={s.infoVal}>{v}</Text>
        </View>
      ))}
    </Card>
  );
}

/** 한자 인장 아이콘 칸 */
export function Seal({ ch, size = 36 }: { ch: string; bg?: string; size?: number; color?: string }) {
  return <Ico ch={ch} size={size} />;
}

/* ---------- 히어로 ---------- */
export function Hero({ children, style, mascot = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; /** 화면이 자기 그림을 오른쪽에 둘 때는 꺼서 겹치지 않게 한다 */ mascot?: boolean }) {
  const flat = StyleSheet.flatten(style) ?? {};
  return (
    <View style={[{ borderRadius: radius.xl, backgroundColor: colors.heroBg, marginTop: 12 }, shadow.hero, { marginTop: flat.marginTop ?? 12 }]}>
      <View style={[{ borderRadius: radius.xl, padding: 20, overflow: 'hidden', backgroundColor: colors.heroBg }, style, { marginTop: 0 }]}>
        {/* 오른쪽 끝에서 들여다보는 마스코트 (장식, 터치 없음) — 카드 높이가 화면마다 달라 아래에 붙인다. 내 알(높이 114)에서 Figma 위치(위에서 23)와 같다 */}
        {mascot ? <MascotPeek width={109} bottom={-40} opacity={0.2} /> : null}
        {children}
      </View>
    </View>
  );
}
export const heroTxt = StyleSheet.create({
  eyebrow: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  summ: { fontFamily: fonts.serif, color: colors.white, fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.4, marginTop: 4 },
  body: { ...sansW('400'), color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 22, letterSpacing: -0.5, marginTop: 8 },
});
export function DarkChip({ children, gold }: { children: React.ReactNode; gold?: boolean }) {
  return (
    <View style={[s.darkChip, gold && { backgroundColor: colors.moon, borderColor: colors.moon }]}>
      <Text style={{ color: gold ? '#161A27' : colors.white, fontSize: 14, fontWeight: '600' }}>{children}</Text>
    </View>
  );
}
export function HeroPill({ label, onPress }: { label: string; onPress(): void }) {
  return (
    <PressableScale onPress={onPress} style={s.lpill} scaleTo={0.95}>
      <Text style={{ color: colors.white, fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </PressableScale>
  );
}

/* ---------- 가로 칩 선택 ---------- */
export function ChipSelect<T extends string | number>({ items, value, onChange }: { items: [T, string, string?][]; value: T; onChange(v: T): void }) {
  const ref = useRef<ScrollViewInstance>(null);
  const xs = useRef<Record<string, number>>({});
  const scrollTo = (k: string, animated: boolean) => {
    const x = xs.current[k];
    if (x !== undefined) ref.current?.scrollTo({ x: Math.max(0, x - 120), animated });
  };
  useEffect(() => { scrollTo(String(value), true); }, [value]);
  return (
    <HScroll scrollRef={ref} style={{ marginHorizontal: -SCREEN_PX, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: SCREEN_PX, gap: 8, paddingVertical: 2 }}>
      {items.map(([k, l, sub]) => {
        const on = String(k) === String(value);
        return (
          // 선택된 칩이 처음부터 보이도록 위치를 기억해 둔다
          <View key={String(k)} onLayout={e => { xs.current[String(k)] = e.nativeEvent.layout.x; if (on) scrollTo(String(k), false); }}>
            <PressableScale onPress={() => onChange(k)} haptic scaleTo={0.95} style={[s.ychip, on && s.ychipOn]} accessibilityState={{ selected: on }}>
              <Text style={[s.ychipText, on && { color: colors.white }]}>{l}</Text>
              {sub ? <Text style={[s.ychipSub, on && { color: 'rgba(255,255,255,0.7)' }]}>{sub}</Text> : null}
            </PressableScale>
          </View>
        );
      })}
    </HScroll>
  );
}

export function Rank({ n, first }: { n: number; first?: boolean }) {
  return <View style={[s.rank, first && { backgroundColor: colors.navy }]}><Text style={[s.rankText, first && { color: colors.white }]}>{n}</Text></View>;
}

/* ---------- 잠금 ---------- */
/** 잠긴 본문 자리에 까는 가짜 줄 — 유료 내용은 열기 전에는 서버에서 받지 않는다 */
function GhostBody() {
  const line = (w: `${number}%`, i: number) => <View key={i} style={[s.ghostLine, { width: w }]} />;
  return (
    <View style={{ gap: 14 }}>
      {[0, 1, 2].map(k => (
        <View key={k}>
          <View style={s.ghostHead} />
          <View style={s.ghostCard}>{(['92%', '100%', '84%', '96%', '60%'] as const).map(line)}</View>
        </View>
      ))}
    </View>
  );
}

/**
 * 열기 버튼 — 잠금 패널과 미리보기 바로 밑(메인 미리보기 아래)에서 같은 모양으로 쓴다. 열람했으면 그리지 않는다.
 * 신년운세에 포함된 달 · 구독 무료 · 손님 · 프로필이 바뀐 뒤(새로 풀기)에 따라 글이 바뀐다.
 */
export function UnlockButton({ item, onUnlocked, guestActionLabel, style }: { item: Item; onUnlocked?(): void; guestActionLabel?: string; style?: StyleProp<ViewStyle> }) {
  const { owned, openUnlock, subscriptionFree, yearCovered, records } = usePremium();
  const { account } = useApp();
  const scope = useContentScope();
  if (owned(item.key)) return null;
  const open = () => openUnlock(item, onUnlocked);
  const st = [{ alignSelf: 'stretch' as const }, style];
  if (yearCovered(item.key)) return <PrimaryButton label="잠금 해제하고 풀이 보기" onPress={open} style={st} />;
  if (subscriptionFree(item.key)) return <PrimaryButton label="구독 혜택으로 무료 보기" onPress={open} style={st} />;
  const guestAction = !account ? guestActionLabel : undefined;
  const earlier = !!scope && records(item.key).some(e => !e.current);
  return (
    <PrimaryButton
      label={guestAction ?? (earlier ? `${item.cost}${ro(item.cost)} 새로 풀기` : `${item.cost}${ro(item.cost)} 전체 보기`)}
      icon={guestAction ? undefined : item.event && item.orig && !earlier
        ? <View style={s.btnPrice}><Coin size={18} /><Text style={s.btnOrig}>{item.orig.toLocaleString('ko-KR')}</Text></View>
        : <Coin size={18} />}
      onPress={open}
      style={st}
    />
  );
}

/** 잠긴 본문: 가짜 줄을 흐리게 깔고 그 위에 열람 패널. 열려 있으면 children(본문) */
/** plain: 흐린 가짜 본문과 항목 칩 없이 결제 패널만 (화면이 목차를 따로 보여 줄 때) */
export function LockGate({ item, children, onUnlocked, guestActionLabel, plain }: { item: Item; children?: React.ReactNode; onUnlocked?(): void; guestActionLabel?: string; plain?: boolean }) {
  const { ready, owned, points, subscriptionFree, yearCovered, records } = usePremium();
  const { account } = useApp();
  const scope = useContentScope();
  const [picking, setPicking] = useState(false);
  // 패널은 흐린 본문 위에 떠 있어서, 패널이 길어지면 감싸는 칸도 같이 늘린다
  const [panelH, setPanelH] = useState(0);
  if (owned(item.key)) return <>{children}</>;
  const free = subscriptionFree(item.key);
  // 그해 신년운세에 포함된 달: 알 없이 버튼을 누르면 풀이를 시작한다
  const viaYear = yearCovered(item.key);
  const guestAction = !account ? guestActionLabel : undefined;
  const balance = account && ready
    ? points < item.cost ? `보유 ${fmtP(points)} · ${fmtP(item.cost - points)} 부족` : `보유 ${fmtP(points)} · ${item.scope}`
    : item.scope;
  const caption = guestAction ? `상세 리포트 ${fmtP(item.cost)} · ${item.scope}` : balance;
  // 프로필을 고치기 전 정보로 본 풀이가 있으면: 프로필 고르기(이전 풀이가 그 아래에 있다)를 열거나, 바뀐 정보로 새로 푼다
  const earlier = !!scope && records(item.key).some(e => !e.current);
  const showOlder = () => setPicking(true);
  const blur = Platform.OS === 'web' ? ({ filter: 'blur(3px)' } as object) : null;
  return (
    <View style={plain ? s.lockPlainWrap : [s.lockWrap, { minHeight: Math.max(420, panelH + 56) }]}>
      {plain ? null : (
        <View style={[s.lockBlur, blur]} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <GhostBody />
          <LinearGradient colors={[colors.cream + '00', colors.cream]} locations={[0.25, 0.95]} style={StyleSheet.absoluteFill} />
        </View>
      )}
      <View style={[s.lockPanel, plain && s.lockPanelPlain]} onLayout={e => setPanelH(e.nativeEvent.layout.height)}>
        <View style={s.lockIco}><Icon name="lock" size={26} color={colors.accent} strokeWidth={1.8} /></View>
        {viaYear ? null
          : free ? <SubscriptionBadge label="구독 혜택 · 이번 달 무료" style={{ alignSelf: 'center', marginTop: 10 }} />
          : null}
        <Text style={[txt.h3, { marginTop: 10, textAlign: 'center' }]}>{item.title}</Text>
        {earlier
          ? <Text style={[txt.small, { marginTop: 2, textAlign: 'center' }]}>프로필이 바뀌었어요</Text>
          : plain ? null : <ItemContents desc={item.desc} center style={{ marginTop: 10 }} />}
        {earlier ? <PrimaryButton label="이전 풀이 보기" variant="soft" small onPress={showOlder} style={{ marginTop: 12, alignSelf: 'stretch' }} /> : null}
        <UnlockButton item={item} onUnlocked={onUnlocked} guestActionLabel={guestActionLabel} style={{ marginTop: earlier && !viaYear && !free ? 8 : 16 }} />
        <Text style={[txt.caption, { marginTop: 10, textAlign: 'center' }]}>{viaYear ? '알을 쓰지 않아요 · 신년운세에 포함된 달이에요' : free ? `알을 쓰지 않아요 · ${item.scope}` : caption}</Text>
      </View>
      <ProfileSheet contentKey={item.key} visible={picking} onClose={() => setPicking(false)} />
    </View>
  );
}

/** 열람한 본문을 서버에서 받는 중이거나 받지 못했을 때 */
export function BodyState({ error, onRetry }: { error?: boolean; onRetry?(): void }) {
  return (
    <View style={s.bodyState}>
      {error ? (
        <>
          <Text style={[txt.body, { textAlign: 'center' }]}>내용을 불러오지 못했어요.</Text>
          {onRetry ? <PrimaryButton label="다시 불러오기" variant="soft" onPress={onRetry} style={{ marginTop: 12, alignSelf: 'stretch' }} /> : null}
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.purple} />
          <Text style={[txt.small, { marginTop: 10 }]}>풀이를 불러오고 있어요</Text>
        </>
      )}
    </View>
  );
}

/** 다른 화면에서 프리미엄 콘텐츠로 들어가는 카드 */
/** 유료 콘텐츠로 이어지는 회색 카드 — (그림) + 제목 · 보유/가격 · › + 한 줄 설명 */
export function LockCard({ title, desc, item, onPress, mt = 24, art }: { title: string; desc?: string; item: Item; onPress(): void; mt?: number; art?: number }) {
  return (
    <PressableScale onPress={onPress} style={[s.lockCard, { marginTop: mt }]} scaleTo={0.98} accessibilityLabel={title}>
      {art ? <Image source={art} style={s.lockArt} resizeMode="contain" /> : null}
      <View style={{ flex: 1 }}>
        <View style={s.lockHead}>
          <Text style={s.lockTitle} numberOfLines={1}>{title}</Text>
          <PriceTag item={item} variant="figma" />
          <Icon name="chevronRight" size={16} color={colors.ink} strokeWidth={2} />
        </View>
        {desc ? <Text style={s.lockDesc}>{desc}</Text> : null}
      </View>
    </PressableScale>
  );
}

/** 잠긴 상품 소개 카드(누르면 열람 시트) */
export function PriceCard({ item, onUnlocked }: { item: Item; onUnlocked?(): void }) {
  const { openUnlock } = usePremium();
  return (
    <PressableScale onPress={() => openUnlock(item, onUnlocked)} style={s.priceCard} accessibilityLabel={`${item.title} 열기`}>
      <View style={s.between}><PriceTag item={item} /><View style={s.row4}><Icon name="lock" size={13} color={colors.inkMute} /><Text style={txt.caption}>잠김</Text></View></View>
      <Text style={[txt.h3, { marginTop: 10 }]}>{item.title}</Text>
      <ItemContents desc={item.desc} style={{ marginTop: 8 }} />
    </PressableScale>
  );
}

/** 잠긴 리포트 카드 (궁합 결과 아래) — 하늘색 테두리 · 마스코트 · 남색 "◎150으로 전부 열기" */
/** children: 설명과 버튼 사이에 두는 입력 (속마음의 지금 상황·고민) · input: 열 때 함께 보낼 값 */
export function LockedCard({ item, onUnlocked, children, input }: { item: Item; onUnlocked?(): void; children?: React.ReactNode; input?: UnlockInput }) {
  const { openUnlock } = usePremium();
  return (
    <GradientBorder width={1.5} outer={{ marginTop: 24 }} style={{ padding: 16 }}>
      <Image source={ART.crush} style={s.lockedArt} resizeMode="contain" />
      <View style={s.between}>
        <Text style={s.lockedTitle}>{item.title}</Text>
        <View style={s.lockedChip}><Icon name="lock" size={12} color={FREE_BLUE} strokeWidth={2} /><Text style={s.lockedChipText}>잠김</Text></View>
      </View>
      <ItemContents desc={item.desc} style={{ marginTop: 10 }} />
      {children}
      <PressableScale onPress={() => openUnlock(item, onUnlocked, input)} style={s.lockedBtn} scaleTo={0.98} accessibilityLabel={`${item.title} ${item.cost}알로 열기`}>
        <Coin size={14} />
        <Text style={s.lockedBtnText}>{item.cost.toLocaleString('ko-KR')}으로 전부 열기</Text>
      </PressableScale>
    </GradientBorder>
  );
}

/* ---------- 차트 ---------- */
// Figma 운픽_16 12개월 흐름: 334×130 카드 좌표 그대로 (폭에 맞춰 같은 비율로 줄어든다)
const ML = { W: 334, H: 130, x0: 20.75, dx: 26.5, top: 38.75, bot: 67.75, base: 92.5, left: 9, right: 325 };
const ML_LINE = '#0B93FD';
const ML_BOLD = sansW('700').fontFamily; const ML_SEMI = sansW('600').fontFamily;

/** 12개월 점수 꺾은선 — 가장 높은 달은 말풍선과 파란 칸으로 표시, 누르면 그 달로 이동 */
export function MonthLine({ months, onPress }: { months: { m: number; total: number }[]; onPress?(m: number): void }) {
  const mx = Math.max(...months.map(x => x.total)), mn = Math.min(...months.map(x => x.total));
  const X = (i: number) => ML.x0 + i * ML.dx;
  const Y = (v: number) => mx === mn ? (ML.top + ML.bot) / 2 : ML.top + (mx - v) / (mx - mn) * (ML.bot - ML.top);
  const pts = months.map((x, i) => [X(i), Y(x.total)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const area = `M${ML.left},${pts[0][1]} ${pts.map(([x, y]) => `L${x},${y}`).join(' ')} L${ML.right},${pts[pts.length - 1][1]} L${ML.right},${ML.base} L${ML.left},${ML.base}Z`;
  return (
    <View style={s.lineCard}>
      <Svg viewBox={`0 0 ${ML.W} ${ML.H}`} width="100%" style={{ aspectRatio: ML.W / ML.H }} accessibilityLabel="12개월 점수 흐름">
        <Defs>
          <SvgGrad id="mlArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={ML_LINE} stopOpacity={0.24} />
            <Stop offset="1" stopColor={ML_LINE} stopOpacity={0} />
          </SvgGrad>
        </Defs>
        {[9.25, 23, 57.5, 74.5].map(y => <Line key={y} x1={ML.left} x2={ML.right} y1={y} y2={y} stroke={ML_GRID} strokeWidth={0.5} strokeDasharray="3 3" />)}
        <Path d={area} fill="url(#mlArea)" />
        <Line x1={ML.left} x2={ML.right} y1={ML.base} y2={ML.base} stroke={ML_GRID} strokeWidth={0.5} />
        <Path d={line} fill="none" stroke={ML_LINE} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
        {months.map((x, i) => {
          const [cx, cy] = pts[i]; const top = x.total === mx;
          return (
            <G key={x.m}>
              {top ? (
                <>
                  <Rect x={cx - 10.5} y={cy - 18.75} width={21} height={10.5} rx={5.25} fill={ML_LINE} />
                  <Path d={`M${cx - 2},${cy - 8.5} L${cx},${cy - 6.25} L${cx + 2},${cy - 8.5}Z`} fill={ML_LINE} />
                  <SvgText x={cx} y={cy - 10.5} textAnchor="middle" fill={colors.white} fontSize={8} fontFamily={ML_BOLD} fontWeight="700">{x.total}</SvgText>
                  <Circle cx={cx} cy={cy} r={3.25} fill={ML_LINE} stroke={colors.white} strokeWidth={0.75} />
                  <Circle cx={cx} cy={cy} r={1.25} fill={colors.white} />
                </>
              ) : (
                <>
                  <SvgText x={cx} y={cy - 6} textAnchor="middle" fill={colors.ink} fontSize={8} fontFamily={ML_SEMI} fontWeight="600">{x.total}</SvgText>
                  <Circle cx={cx} cy={cy} r={2.5} fill={colors.white} stroke={ML_LINE} strokeWidth={1.25} />
                </>
              )}
              {top ? <Rect x={cx - 10.5} y={97.5} width={21} height={13} rx={6.5} fill={ML_PILL} /> : null}
              <SvgText x={cx} y={107.25} textAnchor="middle" fill={top ? ML_PILL_TEXT : ML_LABEL} fontSize={9} fontFamily={top ? ML_BOLD : ML_SEMI} fontWeight={top ? '700' : '600'}>{x.m}</SvgText>
            </G>
          );
        })}
      </Svg>
      {onPress ? (
        <View style={s.lineHits}>
          {months.map(x => <PressableScale key={x.m} onPress={() => onPress(x.m)} scaleTo={0.92} style={{ flex: 1 }} accessibilityLabel={`${x.m}월 ${x.total}점`} />)}
        </View>
      ) : null}
    </View>
  );
}
const ML_GRID = isDark ? colors.lineStrong : '#E3E9F1';
const ML_PILL = isDark ? colors.surface : '#DEEDFC';
const ML_PILL_TEXT = isDark ? colors.purpleSoft : '#086DDE';
const ML_LABEL = isDark ? colors.inkMute : '#767C8D';

/** 운세 달력 — 진할수록 흐름이 좋은 날, 노란 점은 최고의 날 */
export function FortuneCalendar({ days, first, today, sel, best, onSelect }: { days: { iso: string; d: number; total: number }[]; first: number; today: string; sel: string | null; best: Set<number>; onSelect(iso: string): void }) {
  const lo = Math.min(...days.map(d => d.total)), hi = Math.max(...days.map(d => d.total));
  const cells: ({ iso: string; d: number; total: number } | null)[] = [...Array(first).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const rows: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  const mix = (t: number) => {
    // 하늘색(#15ABFE)을 카드색 위에 8~80% 덮은 색 (HTML color-mix와 같음)
    const a = 0.08 + t * 0.72; const base = [1, 3, 5].map(i => parseInt(colors.card.slice(i, i + 2), 16));
    const [r, g, b] = [0x15, 0xab, 0xfe].map((v, i) => Math.round(base[i] + (v - base[i]) * a));
    return `rgb(${r},${g},${b})`;
  };
  return (
    <View style={{ gap: 5 }}>
      <View style={s.calRow}>{['일', '월', '화', '수', '목', '금', '토'].map((w, i) => <Text key={w} style={[s.cw, i === 0 && { color: colors.seal }]}>{w}</Text>)}</View>
      {rows.map((r, ri) => (
        <View key={ri} style={s.calRow}>
          {r.map((x, ci) => {
            if (!x) return <View key={ci} style={s.cdEmpty} />;
            const t = (x.total - lo) / Math.max(hi - lo, 1);
            const dark = t > 0.55;
            return (
              <PressableScale key={x.iso} onPress={() => onSelect(x.iso)} scaleTo={0.9} style={[s.cd, { backgroundColor: mix(t) }, x.iso === today && s.cdToday, sel === x.iso && s.cdSel]} accessibilityLabel={`${x.d}일 ${x.total}점`}>
                <Text style={[s.cdD, dark && { color: colors.white }]}>{x.d}</Text>
                <Text style={[s.cdS, dark && { color: 'rgba(255,255,255,0.8)' }]}>{x.total}</Text>
                {best.has(x.d) ? <View style={s.cdDot} /> : null}
              </PressableScale>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lockCard: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: radius.lg, backgroundColor: colors.card, paddingHorizontal: 12, paddingVertical: 16 },
  lockArt: { width: 36, height: 34 },
  lockHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lockTitle: { ...sansW('600'), fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: colors.ink, flexShrink: 1 },
  lockDesc: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -1.04, color: colors.inkMute, marginTop: 3 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill },
  pillText: { fontSize: 12, fontWeight: '800', color: colors.purple },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 5, paddingRight: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: colors.heroBg },
  costSmall: { gap: 2, paddingRight: 6, paddingVertical: 2 },
  costText: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: colors.white },
  costTextSmall: { fontSize: 10, lineHeight: 14 },
  costSale: { paddingLeft: 8 },
  costOrig: { ...sansW('500'), color: 'rgba(255,255,255,0.5)', textDecorationLine: 'line-through', textDecorationColor: 'rgba(255,255,255,0.5)' },
  costDivider: { width: StyleSheet.hairlineWidth, height: 10, marginHorizontal: 2, backgroundColor: 'rgba(255,255,255,0.28)' },
  costDividerSmall: { height: 8, marginHorizontal: 1 },
  figmaCost: { height: 18, gap: 2, paddingLeft: 5, paddingRight: 6, paddingVertical: 3 },
  figmaCostText: { ...sansW('700'), fontSize: 10, lineHeight: 12, letterSpacing: 0, includeFontPadding: false },
  figmaLineTag: { paddingVertical: 2, borderWidth: 0.5, opacity: 1 },
  figmaLineTagText: { ...sansW('600'), lineHeight: 14, letterSpacing: 0, opacity: 0.8, includeFontPadding: false },
  // 0.5px 테두리와 줄높이 없는 글자는 iOS 사파리에서 아래가 잘려서 1px 테두리 · 줄높이를 정하고 전체를 옅게 한다
  lineTag: { paddingHorizontal: 4, paddingVertical: 1, borderRadius: 5, borderWidth: 1, opacity: 0.85 },
  lineTagText: { fontSize: 12, lineHeight: 16, fontWeight: '600' },
  // 본문 글자는 글꼴·자간을 직접 준다 (기본값에 맡기면 자간 -0.2로 그려져 디자인의 -0.04em 본문과 달라 보인다)
  para: { ...sansW('400'), fontSize: 14, lineHeight: 23, letterSpacing: -0.5, color: colors.inkSub },
  bullet: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 4 },
  bulletDot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  tip: { marginTop: 12, backgroundColor: colors.accentSoft, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14 },
  tipTitle: { ...sansW('700'), fontSize: 12, letterSpacing: -0.4, color: colors.purpleSoft, marginBottom: 2 },
  tipText: { ...sansW('400'), fontSize: 14, lineHeight: 21, letterSpacing: -0.5, color: colors.ink },
  soft: { backgroundColor: colors.accentSoft, borderRadius: radius.lg, padding: 18 },
  actRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  mark: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  viewRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 9 },
  vdot: { width: 28, height: 28, borderRadius: 9, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  topLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  infoIco: { width: 24, textAlign: 'center', fontSize: 16, fontWeight: '700', color: colors.purpleSoft },
  infoVal: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink, textAlign: 'right' },
  darkChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  lpill: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 14, paddingVertical: 9, borderRadius: radius.pill },
  ychip: { minWidth: 64, height: 52, paddingHorizontal: 14, borderRadius: radius.lg, backgroundColor: colors.cream, borderWidth: 1, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  ychipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  ychipText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  ychipSub: { fontSize: 11, fontWeight: '600', color: colors.inkMute, marginTop: 1 },
  rank: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontSize: 14, fontWeight: '800', color: colors.purpleSoft },
  lockWrap: { marginTop: 12, minHeight: 420 },
  lockPlainWrap: { marginTop: 16 },
  lockPanelPlain: { position: 'relative', left: 0, right: 0, top: 0 },
  // 열람 버튼 안 원래 가격 (흰 글자 60% · 취소선)
  btnPrice: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btnOrig: { color: colors.white, opacity: 0.6, fontSize: 15, fontWeight: '500', letterSpacing: -0.5, textDecorationLine: 'line-through' },
  lockIco: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  bodyState: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 16 },
  ghostHead: { width: '40%', height: 16, borderRadius: 8, backgroundColor: colors.lineStrong, marginTop: 20, marginBottom: 12 },
  ghostCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, gap: 10 },
  ghostLine: { height: 11, borderRadius: 6, backgroundColor: colors.line },
  lockBlur: { maxHeight: 440, overflow: 'hidden', opacity: 0.5 },
  lockPanel: { position: 'absolute', left: 4, right: 4, top: 40, backgroundColor: colors.cream, borderRadius: radius.lg, paddingVertical: 24, paddingHorizontal: 20, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, shadowColor: '#28200A', shadowOpacity: 0.22, shadowRadius: 25, shadowOffset: { width: 0, height: 20 }, elevation: 12 },
  lockedArt: { position: 'absolute', right: 0, bottom: 0, width: 112, height: 137, opacity: 0.55 },
  lockedTitle: { flexShrink: 1, fontSize: 16, lineHeight: 18, fontWeight: '700', letterSpacing: -0.8, color: colors.ink },
  lockedChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 2, borderRadius: radius.xs, backgroundColor: colors.accentSoft },
  lockedChipText: { fontSize: 12, fontWeight: '600', color: FREE_BLUE, opacity: 0.8 },
  lockedBtn: { marginTop: 12, marginHorizontal: -4, height: 40, borderRadius: radius.sm, backgroundColor: colors.navy, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  lockedBtnText: { fontSize: 14, fontWeight: '500', color: colors.white },
  priceCard: { marginTop: 24, backgroundColor: colors.cream, borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: colors.accent },
  lineCard: { backgroundColor: isDark ? colors.card : '#F7F7FC', borderRadius: 12, overflow: 'hidden' },
  // 달 칸 12개를 점 위치에 맞춰 겹친다 (x0 - dx/2 = 7.5 부터 dx 간격)
  lineHits: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row', left: `${7.5 / 334 * 100}%`, right: `${(334 - 7.5 - 12 * 26.5) / 334 * 100}%` },
  calRow: { flexDirection: 'row', gap: 5 },
  cw: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: colors.inkMute, paddingBottom: 4 },
  cdEmpty: { flex: 1, aspectRatio: 1 },
  cd: { flex: 1, aspectRatio: 1, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  cdToday: { borderWidth: 2, borderColor: colors.accent },
  cdSel: { borderWidth: 2, borderColor: colors.ink },
  cdD: { fontFamily: fonts.serif, fontSize: 13, fontWeight: '600', color: colors.ink, lineHeight: 15 },
  cdS: { fontSize: 10, fontWeight: '600', color: colors.inkSub, lineHeight: 12 },
  cdDot: { position: 'absolute', top: 4, right: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: colors.moon },
});
