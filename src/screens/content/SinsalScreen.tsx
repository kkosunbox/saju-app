import React, { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Card from '../../components/Card';
import Icon, { type IconName } from '../../components/Icon';
import PressableScale from '../../components/PressableScale';
import { usePromoTrack } from '../../components/PromoSlot';
import Screen, { TalkEnd } from '../../components/Screen';
import SinsalSky, { SINSAL_MASCOT, SINSAL_SKY_BASE } from '../../components/SinsalSky';
import { SajuPreviewBanner } from '../../components/home/FortuneCovers';
import { BodyState, HeadRow } from '../../components/premium/Kit';
import { SINSAL_INTRO, SINSAL_TITLE } from '../../content/sinsal';
import { useApp } from '../../context/AppContext';
import { useContentScope, useScopedPremium } from '../../context/ContentScopeContext';
import { BRANCHES, STEMS } from '../../data/sajuData';
import { ITEMS } from '../../services/premium/catalog';
import { SINSAL } from '../../services/premium/data';
import { sinsalChatSource } from '../../services/server/consultApi';
import { type SinsalMark, type SinsalReason, useNatalSinsal } from '../../services/server/contentApi';
import { colors, isDark } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import type { SajuChart, SinsalKey } from '../../types/premium';
import { haptic } from '../../utils/haptic';
import { motion, useReducedMotion } from '../../utils/motion';

export default function SinsalScreen() {
  const { user } = useApp();
  const scope = useContentScope();
  const result = useNatalSinsal();
  // 운알이는 신살을 다 펼친 뒤에만 — 찾는 연출 중에 짧은 화면이라고 먼저 뜨지 않게
  const [shown, setShown] = useState(false);
  if (!user) return null;
  const birthday = user.birthDateInput ?? user.birthDate;
  return (
    <Screen title={SINSAL_TITLE} back talk={shown ? sinsalChatSource(SINSAL_TITLE, scope?.profileId ?? user.profileId) : undefined}>
      <HeadRow caption={`${user.calendarType === 'lunar' ? '음력' : '양력'} ${birthday.replace(/-/g, '.')}`} />
      <SinsalExperience key={`${user.profileId}:${user.version}`} nickname={user.nickname}
        profileId={user.profileId} result={result} onShown={() => setShown(true)} />
    </Screen>
  );
}

/** 여덟 글자를 한 번 훑는 시간 */
const SWEEP_MS = 1100;
/** 훑고 나서 첫 신살을 찾기까지 */
const FIND_DELAY = 260;
/** 찾은 신살 사이 간격 — 많으면 조금씩 빨라진다 (모두 찾는 데 2.6초 안쪽) */
const findGap = (n: number) => Math.max(420, Math.min(680, 2600 / Math.max(n, 1)));
/** 다 찾은 뒤 "N가지를 찾았어요"를 보여 주는 시간 */
const FOUND_HOLD = 950;
const REVEAL_MS = 520;

type Phase = 'scan' | 'find' | 'found' | 'leave';
const NO_SIGNS: SinsalKey[] = [];

function SinsalExperience({ nickname, profileId, result, onShown }: {
  nickname: string; profileId?: number; result: ReturnType<typeof useNatalSinsal>; onShown(): void;
}) {
  const reduced = useReducedMotion();
  const [scan] = useState(() => new Animated.Value(0));
  const [transition] = useState(() => new Animated.Value(0));
  const [phase, setPhase] = useState<Phase>('scan');
  const [step, setStep] = useState(-1);
  const [revealed, setRevealed] = useState(false);
  const data = result.data;
  const failed = result.isError && !data;
  const signs = data?.sinsal ?? NO_SIGNS;
  const ready = !!data && (phase === 'leave' || reduced);

  // 기다리는 동안은 빛줄기가 빈 글자판 위를 계속 오가고, 결과가 오면 한 번 훑으며 글자를 밝힌다
  useEffect(() => {
    if (reduced || failed || phase !== 'scan') return;
    scan.setValue(0);
    const pass = Animated.timing(scan, { toValue: 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    const animation = data ? pass : Animated.loop(pass);
    animation.start(({ finished }) => { if (finished && data) setPhase('find'); });
    return () => animation.stop();
  }, [data, failed, phase, reduced, scan]);

  // 신살을 하나씩 찾아 글자에 불을 켜고, 다 찾으면 잠깐 머물렀다 결과로
  useEffect(() => {
    if (reduced || phase !== 'find') return;
    const gap = findGap(signs.length);
    const timers = signs.map((_, i) => setTimeout(() => { setStep(i); haptic.tick(); }, FIND_DELAY + i * gap));
    const end = FIND_DELAY + signs.length * gap;
    timers.push(setTimeout(() => { setPhase('found'); haptic.done(); }, end));
    return () => timers.forEach(clearTimeout);
  }, [phase, reduced, signs]);

  useEffect(() => {
    if (phase !== 'found') return;
    const timer = setTimeout(() => setPhase('leave'), FOUND_HOLD);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (!ready || revealed) return;
    const animation = Animated.timing(transition, {
      toValue: 1, duration: reduced ? 0 : REVEAL_MS, easing: motion.easeOut, useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished) setRevealed(true); });
    return () => animation.stop();
  }, [ready, reduced, revealed, transition]);

  useEffect(() => { if (revealed || (ready && reduced)) onShown(); }, [onShown, ready, reduced, revealed]);

  if (failed) return <BodyState error onRetry={result.refetch} />;
  const first = signs[0];
  const next = <SajuNext profileId={profileId} signName={first ? SINSAL[first].name : undefined} />;
  const reasons = new Map((data?.reasons ?? []).map(r => [r.key, r]));
  const skip = () => { if (data) setPhase('leave'); };
  return (
    <View>
      {ready && data ? (
        <Animated.View style={reduced || revealed ? undefined : {
          opacity: transition,
          transform: [{ translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [72, 0] }) }],
        }}>
          <SinsalIntro nickname={nickname} count={signs.length} />
          {!data.hasBirthTime ? (
            <View style={s.notice}>
              <Icon name="clock" size={16} color={colors.inkSub} />
              <Text style={[txt.small, s.noticeText]}>태어난 시간을 몰라 생년월일로 확인했어요. 시간에 따라 신살이 더해질 수 있어요.</Text>
            </View>
          ) : null}

          {signs.length ? (
            <SinsalCards signs={signs} reasons={reasons} chart={data.chart} reduced={reduced} footer={next} />
          ) : (
            <View style={s.results}>
              <Card style={s.result}>
                <Text style={txt.h3} accessibilityRole="header">확인된 신살이 없어요</Text>
                <Text style={txt.body}>운픽에서 확인하는 8가지 신살이 이 사주에는 없어요. 사주의 성향과 재능은 오행과 십성으로도 살펴볼 수 있어요.</Text>
              </Card>
              <TalkEnd />
              {next}
            </View>
          )}
        </Animated.View>
      ) : null}
      {!revealed && !(ready && reduced) ? (
        <Animated.View pointerEvents={ready ? 'none' : 'box-none'} accessibilityElementsHidden={ready} importantForAccessibility={ready ? 'no-hide-descendants' : 'auto'}
          style={ready ? [s.departing, {
            opacity: transition.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0, 0] }),
            transform: [
              { translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [0, -60] }) },
              { scale: transition.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
            ],
          }] : undefined}>
          <SearchScene nickname={nickname} scan={scan} reduced={reduced} phase={phase} step={step}
            signs={signs} reasons={reasons} chart={data?.chart} loaded={!!data} onSkip={data ? skip : undefined} />
        </Animated.View>
      ) : null}
    </View>
  );
}

const STARS = [
  { x: '7%', y: '9%', size: 13 }, { x: '27%', y: '4%', size: 10 },
  { x: '70%', y: '3%', size: 16 }, { x: '91%', y: '20%', size: 12 },
  { x: '86%', y: '74%', size: 15 }, { x: '6%', y: '68%', size: 17 },
] as const;

/** 만세력처럼 시 · 일 · 월 · 년으로 놓고, 빛줄기는 오른쪽 태어난 해부터 왼쪽으로 훑는다 */
const COLUMNS = [
  { key: 'hour', label: '시' }, { key: 'day', label: '일' }, { key: 'month', label: '월' }, { key: 'year', label: '년' },
] as const;
const PARTS = ['stem', 'branch'] as const;

function SearchScene({ nickname, scan, reduced, phase, step, signs, reasons, chart, loaded, onSkip }: {
  nickname: string; scan: Animated.Value; reduced: boolean; phase: Phase; step: number;
  signs: SinsalKey[]; reasons: Map<SinsalKey, SinsalReason>; chart?: SajuChart; loaded: boolean; onSkip?(): void;
}) {
  const { width, height } = useWindowDimensions();
  // 좁은 화면에서도 네 기둥이 한 줄에 들어가게 (화면 여백 · 패널 여백 · 글자판 여백 · 기둥 사이)
  const tileW = Math.min(54, Math.floor((width - 48 - 32 - 26 - 30) / 4));
  const [boardW, setBoardW] = useState(0);
  const [bob] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1300, easing: motion.easeInOut, useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 1300, easing: motion.easeInOut, useNativeDriver: true }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [bob, reduced]);

  const active = step >= 0 ? reasons.get(signs[step])?.marks ?? [] : [];
  const seen = new Set<SinsalMark>(signs.slice(0, step + 1).flatMap(k => reasons.get(k)?.marks ?? []));
  const found = phase === 'found' || phase === 'leave';
  const count = Math.min(step + 1, signs.length);
  const title = !loaded || phase === 'scan' ? '여덟 글자에서 신살을 찾고 있어요'
    : found ? (signs.length ? `신살 ${signs.length}가지를 찾았어요` : '눈에 띄는 신살이 없어요')
    : count ? `신살 ${count}가지 발견` : '여덟 글자에서 신살을 찾고 있어요';

  return (
    <View style={[s.search, { minHeight: Math.max(420, Math.min(height - 182, 640)) }]}>
      <SinsalSky />
      <View style={s.dusk} />
      {STARS.map(({ x, y, size }, i) => (
        <Animated.View key={x} pointerEvents="none" style={[s.spark, { left: x, top: y, opacity: reduced ? 0.8 : bob.interpolate({
          inputRange: [0, 1], outputRange: i % 2 ? [0.25, 0.9] : [0.9, 0.3],
        }) }]}>
          <Icon name="sparkle" size={size} color="#FFF3CB" filled />
        </Animated.View>
      ))}

      <Animated.View style={[s.scout, !reduced && { transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) }] }]}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image source={SINSAL_MASCOT} style={StyleSheet.absoluteFill} contentFit="contain" accessible={false} />
      </Animated.View>
      <Text style={s.searchOwner}>{nickname}님의 사주 여덟 글자</Text>
      <Text style={s.searchTitle} accessibilityRole="header" accessibilityLiveRegion="polite">{title}</Text>

      {/* 원국 글자판 — 빛줄기가 훑고 지나가면 글자가 떠오르고, 신살을 찾을 때마다 그 신살을 만든 글자에 불이 켜진다 */}
      <View style={s.board} onLayout={e => setBoardW(e.nativeEvent.layout.width)}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {COLUMNS.map((col, c) => {
          const pillar = chart?.[col.key];
          return (
            <View key={col.key} style={s.column}>
              <Text style={s.columnLabel}>{col.label}</Text>
              {PARTS.map(part => {
                const mark = `${col.key}.${part}` as SinsalMark;
                const index = pillar ? (part === 'stem' ? pillar.stem : pillar.branch) : -1;
                const char = index < 0 ? null : part === 'stem' ? STEMS[index] : BRANCHES[index];
                return (
                  <BoardTile key={part} width={tileW} char={char} unknown={loaded && !!chart && !pillar}
                    state={active.includes(mark) ? 'active' : seen.has(mark) ? 'found' : 'idle'}
                    reveal={reduced || !chart ? null : scan.interpolate({
                      inputRange: [(3 - c) / 4, (3 - c + 0.8) / 4], outputRange: [0, 1], extrapolate: 'clamp',
                    })} />
                );
              })}
            </View>
          );
        })}
        {!reduced && boardW && phase === 'scan' ? (
          <Animated.View pointerEvents="none" style={[s.beam, { transform: [{ translateX: scan.interpolate({
            inputRange: [0, 1], outputRange: [boardW, -BEAM_W],
          }) }] }]}>
            <LinearGradient colors={['#FFF1C400', '#FFF1C466', '#FFF1C400']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        ) : null}
      </View>

      {/* 찾은 신살 — 하나씩 튀어나와 쌓인다 */}
      <View style={s.foundList}>
        {signs.slice(0, step + 1).map((key, i) => <FoundChip key={key} sign={key} active={i === step && !found} />)}
      </View>

      {onSkip && !found ? (
        <PressableScale onPress={onSkip} hitSlop={10} scaleTo={0.95} style={s.skip} accessibilityLabel="바로 결과 보기">
          <Text style={s.skipText}>바로 보기</Text>
        </PressableScale>
      ) : <View style={s.skipSpace} />}
    </View>
  );
}

const BEAM_W = 56;

function BoardTile({ width, char, unknown, state, reveal }: {
  width: number; char: { ko: string; hanja: string } | null; unknown: boolean; state: 'idle' | 'active' | 'found';
  reveal: Animated.AnimatedInterpolation<number> | null;
}) {
  const [glow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.spring(glow, {
      toValue: state === 'active' ? 1 : state === 'found' ? 0.42 : 0,
      useNativeDriver: true, friction: 6, tension: 90,
    });
    animation.start();
    return () => animation.stop();
  }, [glow, state]);
  return (
    <Animated.View style={[s.tile, { width }, unknown && s.tileUnknown, { transform: [{ scale: glow.interpolate({ inputRange: [0, 0.42, 1], outputRange: [1, 1, 1.1] }) }] }]}>
      <Animated.View style={[s.tileGlow, { opacity: glow }]} />
      {char ? (
        <Animated.View style={[s.tileChar, reveal && { opacity: reveal, transform: [{ translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
          <Text style={s.tileHanja}>{char.hanja}</Text>
          <Text style={s.tileKo}>{char.ko}</Text>
        </Animated.View>
      ) : <Text style={s.tilePlaceholder}>{unknown ? '?' : '·'}</Text>}
    </Animated.View>
  );
}

function FoundChip({ sign, active }: { sign: SinsalKey; active: boolean }) {
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 5, tension: 120 });
    animation.start();
    return () => animation.stop();
  }, [enter]);
  const icon = signIcons[sign];
  return (
    <Animated.View style={[s.chip, active && s.chipActive, {
      opacity: enter.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      transform: [
        { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
      ],
    }]}>
      <Icon name={icon.name} size={13} color="#FFE7A6" />
      <Text style={s.chipText}>{SINSAL[sign].name}</Text>
    </Animated.View>
  );
}

const CARD_INTERVAL = 180;
const CARD_SETTLE = 240;

const signIcons: Record<SinsalKey, { name: IconName; color: string; background: string }> = {
  gwiin: { name: 'link', color: colors.relation, background: colors.relationBg },
  munchang: { name: 'bookOpen', color: colors.work, background: colors.workBg },
  dohwa: { name: 'heart', color: colors.love, background: colors.loveBg },
  yeokma: { name: 'mapPin', color: colors.mbti, background: colors.mbtiBg },
  hwagae: { name: 'palette', color: colors.thai, background: colors.thaiBg },
  yangin: { name: 'bolt', color: colors.saju, background: colors.sajuBg },
  goegang: { name: 'crown', color: colors.mbti, background: colors.mbtiBg },
  baekho: { name: 'target', color: colors.work, background: colors.workBg },
};

/** 글자 아래 이름 — 지지는 태어난 때로, 일간은 '나'로 */
const MARK_PLACE: Record<SinsalMark, string> = {
  'year.stem': '태어난 해', 'year.branch': '태어난 해', 'month.stem': '태어난 달', 'month.branch': '태어난 달',
  'day.stem': '나 (일간)', 'day.branch': '태어난 날', 'hour.stem': '태어난 시', 'hour.branch': '태어난 시',
};
/** 삼합 무리 — 인오술 · 신자진 · 사유축 · 해묘미 (도화 · 역마 · 화개는 이 무리로 자리가 정해진다) */
const SAMHAP = [[2, 6, 10], [8, 0, 4], [5, 9, 1], [11, 3, 7]];
const SEAT: Partial<Record<SinsalKey, string>> = {
  gwiin: '귀인', munchang: '문창', yangin: '양인', dohwa: '도화', yeokma: '역마', hwagae: '화개',
};

function markChar(chart: SajuChart, mark: SinsalMark): string | null {
  const [pillarKey, part] = mark.split('.') as [keyof SajuChart, 'stem' | 'branch'];
  const pillar = chart[pillarKey];
  if (!pillar) return null;
  return part === 'stem' ? STEMS[pillar.stem].hanja : BRANCHES[pillar.branch].hanja;
}

/**
 * 신살이 나온 이유를 그림으로 — 기준 글자에서 그 신살 자리에 놓인 글자로 화살표를 잇는다.
 * 괴강 · 백호는 일주 두 글자 자체가 그 신살이라 일주에서 신살로 잇는다. 문장은 읽어 주기로만 쓴다
 */
function WhyDiagram({ sign, why, chart }: { sign: SinsalKey; why: SinsalReason; chart: SajuChart }) {
  const icon = signIcons[sign];
  const tiles = why.marks.flatMap(mark => {
    const char = markChar(chart, mark);
    return char ? [{ mark, char }] : [];
  });
  if (!tiles.length) return null;
  const byPillar = sign === 'goegang' || sign === 'baekho';
  const [source, ...targets] = byPillar ? [{ mark: 'day.stem' as SinsalMark, char: tiles.map(t => t.char).join('') }] : tiles;
  let rule = `${SEAT[sign]} 자리`;
  if (byPillar) rule = `${SINSAL[sign].name.replace('살', '')} 일주`;
  else if (sign === 'dohwa' || sign === 'yeokma' || sign === 'hwagae') {
    const branch = chart[source.mark.split('.')[0] as keyof SajuChart]?.branch;
    const group = SAMHAP.find(g => branch != null && g.includes(branch));
    if (group) rule = `${group.map(b => BRANCHES[b].ko).join('')} 무리의\n${SEAT[sign]} 자리`;
  }

  const tile = (t: { mark: SinsalMark; char: string }, wide = false) => (
    <View key={t.mark} style={s.whyNode}>
      <View style={[s.whyTile, wide && s.whyTileWide, { backgroundColor: icon.background }]}>
        <Text style={[s.whyChar, { color: icon.color }]}>{t.char}</Text>
      </View>
      <Text style={s.whyPlace} numberOfLines={1}>{byPillar ? '태어난 날' : MARK_PLACE[t.mark]}</Text>
    </View>
  );
  return (
    <View style={s.why} accessible accessibilityLabel={why.reason}>
      {tile(source, byPillar)}
      <View style={s.whyLink}>
        <Text style={[s.whyRule, { color: icon.color }]} numberOfLines={2}>{rule}</Text>
        <View style={s.whyLine}>
          <View style={[s.whyBar, { backgroundColor: icon.color }]} />
          <Icon name="chevronRight" size={14} color={icon.color} strokeWidth={2.4} />
        </View>
      </View>
      {targets.length ? (
        <View style={s.whyTargets}>{targets.slice(0, 3).map(t => tile(t))}</View>
      ) : (
        <View style={s.whyNode}>
          <View style={[s.whyTile, s.whySign, { borderColor: icon.color }]}>
            <Icon name={icon.name} size={20} color={icon.color} />
          </View>
          <Text style={s.whyPlace} numberOfLines={1}>{SINSAL[sign].name}</Text>
        </View>
      )}
    </View>
  );
}

function SinsalCards({ signs, reasons, chart, reduced, footer }: {
  signs: SinsalKey[]; reasons: Map<SinsalKey, SinsalReason>; chart?: SajuChart; reduced: boolean; footer: React.ReactNode;
}) {
  const [complete, setComplete] = useState(false);
  const [elapsed] = useState(() => new Animated.Value(0));
  const duration = (signs.length - 1) * CARD_INTERVAL + CARD_SETTLE;

  useEffect(() => {
    if (reduced) {
      elapsed.setValue(duration);
      return;
    }
    const animation = Animated.timing(elapsed, {
      toValue: duration, duration, delay: 160, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    });
    animation.start(({ finished }) => { if (finished) setComplete(true); });
    return () => animation.stop();
  }, [duration, elapsed, reduced]);

  return (
    <View style={s.results}>
      {signs.map((key, index) => {
        const start = index * CARD_INTERVAL;
        const sign = SINSAL[key];
        const intro = SINSAL_INTRO[key];
        const icon = signIcons[key];
        const why = reasons.get(key);
        return (
          <Animated.View key={key} style={reduced ? undefined : {
            opacity: elapsed.interpolate({
              inputRange: [start, start + 60], outputRange: [0, 1], extrapolate: 'clamp',
            }),
            transform: [
              { translateY: elapsed.interpolate({
                inputRange: [start, start + 110, start + CARD_SETTLE], outputRange: [14, -2, 0], extrapolate: 'clamp',
              }) },
              { scale: elapsed.interpolate({
                inputRange: [start, start + 105, start + CARD_SETTLE], outputRange: [0.97, 1.009, 1], extrapolate: 'clamp',
              }) },
            ],
          }}>
            <Card style={s.result}>
              <View style={s.resultHeader}>
                <View style={[s.icon, { backgroundColor: icon.background }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <Icon name={icon.name} size={22} color={icon.color} />
                </View>
                <View style={s.resultHeading}>
                  <Text style={s.signName} accessibilityRole="header">
                    {sign.name} <Text style={s.hanja}>{sign.h}</Text>
                  </Text>
                  <Text style={s.keyword}>{intro.keyword}</Text>
                </View>
              </View>
              <Text style={s.meaning}>{intro.meaning}</Text>
              {why && chart ? <WhyDiagram sign={key} why={why} chart={chart} /> : null}
            </Card>
          </Animated.View>
        );
      })}
      {reduced || complete ? <><TalkEnd />{footer}</> : null}
    </View>
  );
}

const SPARKS = [
  { left: '6%', top: 24, size: 17 },
  { left: '76%', top: 14, size: 13 },
  { left: '87%', top: 83, size: 19 },
] as const;

function SinsalIntro({ nickname, count }: { nickname: string; count: number }) {
  return (
    <View style={s.intro}>
      <SinsalSky />
      <View style={s.heroRow}>
        <View style={s.heroText}>
          <Text style={s.owner}>{nickname}님의 사주</Text>
          <Text style={s.heroTitle} accessibilityRole="header" accessibilityLiveRegion="polite"
            accessibilityLabel={`${nickname}님의 신살 ${count}가지`}>
            신살 <Text style={s.count}>{count}</Text>가지
          </Text>
        </View>
        <View style={s.scene} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image source={SINSAL_MASCOT} style={s.mascot} contentFit="contain" accessible={false} />
          {SPARKS.map(({ left, top, size }) => (
            <View key={left} style={[s.spark, { left, top }]}>
              <Icon name="sparkle" size={size} color="#FFF6CC" filled />
            </View>
          ))}
        </View>
      </View>
      <Text style={s.introCopy}>사주 속 매력과 재능, 인연을 읽는 단서예요.</Text>
    </View>
  );
}

function SajuNext({ profileId, signName }: { profileId?: number; signName?: string }) {
  const { owned } = useScopedPremium();
  const item = ITEMS.sajuDeep();
  const have = owned(item.key);
  const openPreview = usePromoTrack('sinsal', item.key, () => router.push(
    profileId == null ? '/premium/saju' : { pathname: '/premium/saju', params: { profileId } },
  ));

  return (
    <SajuPreviewBanner
      title={signName ? `${signName}은 이 사주에서 어떻게 나타날까요?` : '내 사주의 다른 특징도 궁금하다면'}
      description="오행과 십성을 함께 읽어 타고난 재능과 연애·재물·일의 성향까지 살펴봐요."
      cta={have ? '상세 사주 다시 보기' : '상세 사주 미리보기'}
      onPress={openPreview}
    />
  );
}

const ink = isDark ? '#F4E6FC' : '#382541';
const GOLD = '#FFE7A6';

const s = StyleSheet.create({
  intro: { marginTop: 16, borderRadius: 18, overflow: 'hidden', backgroundColor: SINSAL_SKY_BASE },
  heroRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 18, paddingRight: 6, minHeight: 132 },
  heroText: { flex: 1, gap: 4, paddingVertical: 14 },
  owner: { ...txt.bodyStrong, color: ink },
  heroTitle: { ...sansW('800'), fontSize: 26, lineHeight: 42, letterSpacing: -1.2, color: ink },
  count: { fontSize: 37 },
  departing: { position: 'absolute', top: 0, left: 0, right: 0 },
  search: { marginTop: 16, borderRadius: 22, paddingHorizontal: 16, paddingTop: 22, paddingBottom: 14, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#302841' },
  dusk: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(32,24,61,0.72)' },
  scout: { width: 150, height: 96, marginBottom: 6 },
  searchOwner: { ...txt.small, color: '#E6DFF3', textAlign: 'center' },
  searchTitle: { ...txt.title, fontSize: 22, color: '#FFFFFF', textAlign: 'center', marginTop: 4 },
  board: { flexDirection: 'row', gap: 10, marginTop: 20, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12,
    borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  column: { alignItems: 'center', gap: 7 },
  columnLabel: { ...sansW('600'), fontSize: 11, lineHeight: 14, color: '#BDB2D6', letterSpacing: -0.2 },
  tile: { height: 58, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  tileUnknown: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  tileGlow: { ...StyleSheet.absoluteFill, borderRadius: 13, borderWidth: 1.5, borderColor: GOLD, backgroundColor: 'rgba(255,214,120,0.24)',
    shadowColor: '#FFD978', shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  tileChar: { alignItems: 'center' },
  tileHanja: { ...sansW('700'), fontSize: 24, lineHeight: 28, color: '#FFFFFF' },
  tileKo: { ...sansW('500'), fontSize: 10, lineHeight: 12, color: '#D9D0EC' },
  tilePlaceholder: { ...sansW('600'), fontSize: 18, color: 'rgba(255,255,255,0.32)' },
  beam: { position: 'absolute', top: 0, bottom: 0, left: 0, width: BEAM_W },
  foundList: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 18, minHeight: 72, alignContent: 'flex-start', maxWidth: 320 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 30, paddingHorizontal: 11, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,231,166,0.35)' },
  chipActive: { backgroundColor: 'rgba(255,214,120,0.24)', borderColor: GOLD },
  chipText: { ...sansW('600'), fontSize: 13, lineHeight: 17, color: '#FFFFFF', letterSpacing: -0.4 },
  skip: { marginTop: 6, paddingHorizontal: 12, paddingVertical: 6 },
  skipText: { ...sansW('500'), fontSize: 12, lineHeight: 16, color: '#BDB2D6', textDecorationLine: 'underline' },
  skipSpace: { height: 34 },
  scene: { width: '43%', height: 120, justifyContent: 'center' },
  mascot: { width: '100%', height: 105 },
  spark: { position: 'absolute' },
  introCopy: { ...txt.small, color: ink, backgroundColor: `${SINSAL_SKY_BASE}DB`, paddingHorizontal: 18, paddingVertical: 12 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 14 },
  noticeText: { flex: 1 },
  results: { marginTop: 18, gap: 10 },
  result: { gap: 12, padding: 18, borderRadius: 14 },
  resultHeader: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  resultHeading: { flex: 1, gap: 1 },
  signName: { ...txt.h2, ...sansW('700') },
  hanja: { ...txt.caption, color: colors.inkSub },
  keyword: { ...txt.small, color: colors.inkSub },
  meaning: { ...txt.body, fontSize: 15, lineHeight: 23 },
  why: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 14, paddingTop: 14, paddingBottom: 10,
    borderRadius: 12, backgroundColor: colors.surface },
  whyNode: { alignItems: 'center', gap: 5 },
  whyTile: { minWidth: 46, height: 50, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  whyTileWide: { minWidth: 72 },
  whySign: { backgroundColor: 'transparent', borderWidth: 1.5, borderStyle: 'dashed' },
  whyChar: { ...sansW('700'), fontSize: 22, lineHeight: 28, letterSpacing: 1 },
  whyPlace: { ...sansW('500'), fontSize: 11, lineHeight: 14, color: colors.inkMute, letterSpacing: -0.3 },
  whyLink: { flex: 1, height: 50, justifyContent: 'center', alignItems: 'center', gap: 3 },
  whyRule: { ...sansW('700'), fontSize: 11.5, lineHeight: 14, letterSpacing: -0.4, textAlign: 'center' },
  whyLine: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
  whyBar: { flex: 1, height: 1.5, borderRadius: 1, marginRight: -6, opacity: 0.5 },
  whyTargets: { flexDirection: 'row', gap: 6 },
});
