import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Card from '../../components/Card';
import Icon from '../../components/Icon';
import PressableScale from '../../components/PressableScale';
import { usePromoTrack } from '../../components/PromoSlot';
import Screen, { TalkEnd } from '../../components/Screen';
import SinsalSky, { SINSAL_MASCOT } from '../../components/SinsalSky';
import { SajuPreviewBanner } from '../../components/home/FortuneCovers';
import { BodyState, HeadRow } from '../../components/premium/Kit';
import SinsalList from '../../components/sinsal/SinsalList';
import ShareActions from '../../components/ShareActions';
import { ShareIconButton } from '../../components/ShareCta';
import { isKnownSinsal, SINSAL_INFO, SINSAL_TITLE } from '../../content/sinsal';
import { useApp } from '../../context/AppContext';
import { useContentScope, useScopedPremium } from '../../context/ContentScopeContext';
import { BRANCHES, STEMS } from '../../data/sajuData';
import { useOpened } from '../../services/content/opened';
import { ITEMS } from '../../services/premium/catalog';
import { sinsalChatSource } from '../../services/server/consultApi';
import { type ShareSpec, sinsalSpec } from '../../services/share/shareSpecs';
import { type SinsalMark, type SinsalReason, useNatalSinsal } from '../../services/server/contentApi';
import { colors } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import type { NatalSinsalKey, SajuChart } from '../../types/premium';
import { haptic } from '../../utils/haptic';
import { motion, useReducedMotion } from '../../utils/motion';
import { useSharedView } from '../../context/SharedViewContext';
import { hookedSigns, SinsalAsk, SinsalHook, SinsalYear } from './SinsalBridges';

export default function SinsalScreen() {
  const { user } = useApp();
  const scope = useContentScope();
  const result = useNatalSinsal();
  // 프로필마다 처음 한 번은 버튼을 눌러 찾는 연출을 보고, 그다음부터는 결과를 바로 연다
  const draw = useOpened('sinsal');
  // 운알이는 신살을 다 펼친 뒤에만 — 찾는 연출 중에 짧은 화면이라고 먼저 뜨지 않게
  const [shown, setShown] = useState(false);
  const found = useMemo(() => result.data?.sinsal.filter(isKnownSinsal), [result.data]);
  if (!user) return null;
  const birthday = user.birthDateInput ?? user.birthDate;
  const spec = found ? sinsalSpec(user, found) : null;
  return (
    <Screen title={SINSAL_TITLE} back talk={shown ? sinsalChatSource(SINSAL_TITLE, scope?.profileId ?? user.profileId) : undefined}
      // 공유는 결과를 펼친 뒤에만 (찾는 연출 중에 결과가 먼저 새지 않게)
      right={shown && spec ? <ShareIconButton spec={spec} /> : undefined}>
      <HeadRow caption={`${user.calendarType === 'lunar' ? '음력' : '양력'} ${birthday.replace(/-/g, '.')}`} />
      {draw.ready ? (
        <SinsalExperience key={`${user.profileId}:${user.version}`} nickname={user.nickname} played={draw.opened} spec={spec}
          profileId={user.profileId} result={result} onShown={played => { setShown(true); if (!played) draw.open(); }} />
      ) : <BodyState />}
    </Screen>
  );
}

/** 여덟 글자를 한 번 훑는 시간 */
const SWEEP_MS = 1100;
/** 훑고 나서 첫 신살을 찾기까지 */
const FIND_DELAY = 260;
/** 찾은 신살 사이 간격 — 많으면 빨라진다 (열 개쯤이면 3초 안쪽, 그보다 많으면 0.24초씩) */
const findGap = (n: number) => Math.max(240, Math.min(680, 3000 / Math.max(n, 1)));
/** 다 찾은 뒤 "N가지를 찾았어요"를 보여 주는 시간 */
const FOUND_HOLD = 950;
const REVEAL_MS = 520;

/** idle: 버튼을 누르기 전 · scan: 글자를 훑는 중 · find: 신살을 하나씩 찾는 중 · found: 다 찾음 · leave: 결과로 */
type Phase = 'idle' | 'scan' | 'find' | 'found' | 'leave';
const NO_SIGNS: NatalSinsalKey[] = [];

function SinsalExperience({ nickname, profileId, played, result, spec, onShown }: {
  nickname: string; profileId?: number; played: boolean; result: ReturnType<typeof useNatalSinsal>; spec: ShareSpec | null;
  /** 결과를 펼친 뒤 한 번 — played: 들어올 때 이미 본 적이 있었는지 */
  onShown(played: boolean): void;
}) {
  const reduced = useReducedMotion();
  const shared = !!useSharedView();
  // 들어올 때 이미 본 적이 있으면 연출 없이 결과부터 (보는 중에 기록이 바뀌어도 그대로)
  const [instant] = useState(played);
  const quiet = reduced || instant;
  const [scan] = useState(() => new Animated.Value(0));
  const [transition] = useState(() => new Animated.Value(0));
  const [phase, setPhase] = useState<Phase>(instant ? 'leave' : 'idle');
  const [step, setStep] = useState(-1);
  const [revealed, setRevealed] = useState(false);
  const data = result.data;
  const failed = result.isError && !data;
  // 서버가 앱보다 새 신살을 먼저 보내도 아는 것만
  const signs = useMemo(() => (data?.sinsal ?? NO_SIGNS).filter(isKnownSinsal), [data]);
  const ready = !!data && (phase === 'leave' || (reduced && phase !== 'idle'));
  const notified = useRef(false);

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
      toValue: 1, duration: quiet ? 0 : REVEAL_MS, easing: motion.easeOut, useNativeDriver: true,
    });
    animation.start(({ finished }) => { if (finished) setRevealed(true); });
    return () => animation.stop();
  }, [quiet, ready, revealed, transition]);

  useEffect(() => {
    if (notified.current || !(revealed || (ready && reduced))) return;
    notified.current = true;
    onShown(instant);
  }, [instant, onShown, ready, reduced, revealed]);

  if (failed) return <BodyState error onRetry={result.refetch} />;
  const first = signs[0];
  // 상세 사주 추천 다음, 맨 아래에 공유
  const next = (
    <>
      <SajuNext profileId={profileId} signName={first ? SINSAL_INFO[first].name : undefined} />
      {spec ? (
        <ShareActions spec={spec} title="그 사람 사주엔 어떤 신살이 있을까?" sub="내 신살을 보내고, 상대의 신살도 찾아 보세요" pose="question" outlined marginTop={16} />
      ) : null}
    </>
  );
  const reasons = new Map((data?.reasons ?? []).map(r => [r.key, r]));
  // 목록 끝 · 운알이 알림 전에: 운알이 질문 → 해마다 들어오는 신살 (공유 링크로 연 화면에는 두지 않는다)
  const middle = shared ? null : (
    <>
      <SinsalAsk signs={signs} source={sinsalChatSource(SINSAL_TITLE, profileId)} />
      <SinsalYear />
    </>
  );
  const hooked = shared ? new Set<NatalSinsalKey>() : hookedSigns(signs);
  const skip = () => { if (data) setPhase('leave'); };
  const start = () => { haptic.tap(); setPhase(reduced ? 'leave' : 'scan'); };
  // 이미 본 결과인데 아직 불러오는 중이면 연출 대신 기다림 표시
  if (instant && !data) return <BodyState />;
  return (
    <View>
      {ready && data ? (
        <Animated.View style={quiet || revealed ? undefined : {
          opacity: transition,
          transform: [{ translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [72, 0] }) }],
        }}>
          <SinsalIntro nickname={nickname} signs={signs} />
          {!data.hasBirthTime ? (
            <View style={s.notice}>
              <Icon name="clock" size={16} color={colors.inkSub} />
              <Text style={[txt.small, s.noticeText]}>태어난 시간을 몰라 생년월일로 확인했어요. 시간에 따라 신살이 더해질 수 있어요.</Text>
            </View>
          ) : null}

          {signs.length ? (
            <SinsalResults signs={signs} reasons={reasons} chart={data.chart} reduced={quiet} middle={middle} hooked={hooked} footer={next} />
          ) : (
            <View style={s.results}>
              <Card style={s.result}>
                <Text style={txt.h3} accessibilityRole="header">확인된 신살이 없어요</Text>
                <Text style={txt.body}>운픽에서 확인하는 17가지 신살이 이 사주에는 없어요. 사주의 성향과 재능은 오행과 십성으로도 살펴볼 수 있어요.</Text>
              </Card>
              {middle}
              <TalkEnd />
              {next}
            </View>
          )}
        </Animated.View>
      ) : null}
      {!revealed && !(ready && quiet) ? (
        <Animated.View pointerEvents={ready ? 'none' : 'box-none'} accessibilityElementsHidden={ready} importantForAccessibility={ready ? 'no-hide-descendants' : 'auto'}
          style={ready ? [s.departing, {
            opacity: transition.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0, 0] }),
            transform: [
              { translateY: transition.interpolate({ inputRange: [0, 1], outputRange: [0, -60] }) },
              { scale: transition.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
            ],
          }] : undefined}>
          <SearchScene nickname={nickname} scan={scan} reduced={reduced} phase={phase} step={step}
            signs={signs} reasons={reasons} chart={phase === 'idle' ? undefined : data?.chart} loaded={!!data}
            onStart={start} onSkip={data ? skip : undefined} />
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

function SearchScene({ nickname, scan, reduced, phase, step, signs, reasons, chart, loaded, onStart, onSkip }: {
  nickname: string; scan: Animated.Value; reduced: boolean; phase: Phase; step: number;
  signs: NatalSinsalKey[]; reasons: Map<NatalSinsalKey, SinsalReason>; chart?: SajuChart; loaded: boolean; onStart(): void; onSkip?(): void;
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
  const idle = phase === 'idle';
  const title = idle ? '숨은 신살을 찾아볼까요?'
    : !loaded || phase === 'scan' ? '여덟 글자에서 신살을 찾고 있어요'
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
                  <BoardTile key={part} width={tileW} char={char} unknown={loaded && !!chart && !pillar} mystery={idle}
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

      {idle ? (
        <>
          <Text style={s.teaser}>태어난 해·달·날·시의 여덟 글자로{'\n'}내 사주에 숨어 있는 신살을 찾아 드려요</Text>
          <PressableScale onPress={onStart} scaleTo={0.97} style={s.startButton} accessibilityRole="button" accessibilityLabel="내 신살 찾기">
            <Icon name="sparkle" size={16} color={PLUM_DEEP} filled />
            <Text style={s.startText}>내 신살 찾기</Text>
          </PressableScale>
        </>
      ) : (
        /* 찾은 신살 — 하나씩 튀어나와 쌓인다 */
        <View style={s.foundList}>
          {signs.slice(0, step + 1).map((key, i) => <FoundChip key={key} sign={key} active={i === step && !found} />)}
        </View>
      )}

      {idle ? null : onSkip && !found ? (
        <PressableScale onPress={onSkip} hitSlop={10} scaleTo={0.95} style={s.skip} accessibilityLabel="바로 결과 보기">
          <Text style={s.skipText}>바로 보기</Text>
        </PressableScale>
      ) : <View style={s.skipSpace} />}
    </View>
  );
}

const BEAM_W = 56;

function BoardTile({ width, char, unknown, mystery, state, reveal }: {
  width: number; mystery: boolean; char: { ko: string; hanja: string } | null; unknown: boolean; state: 'idle' | 'active' | 'found';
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
      ) : <Text style={s.tilePlaceholder}>{unknown || mystery ? '?' : '·'}</Text>}
    </Animated.View>
  );
}

function FoundChip({ sign, active }: { sign: NatalSinsalKey; active: boolean }) {
  const [enter] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.spring(enter, { toValue: 1, useNativeDriver: true, friction: 5, tension: 120 });
    animation.start();
    return () => animation.stop();
  }, [enter]);
  return (
    <Animated.View style={[s.chip, active && s.chipActive, {
      opacity: enter.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
      transform: [
        { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
      ],
    }]}>
      <Text style={s.chipText}>{SINSAL_INFO[sign].name}</Text>
    </Animated.View>
  );
}

/** 결과 — 길신 · 양면 · 주의로 묶은 신살 카드, 그 아래 운알이 기준점과 다음 추천 */
function SinsalResults({ signs, reasons, chart, reduced, middle, hooked, footer }: {
  signs: NatalSinsalKey[]; reasons: Map<NatalSinsalKey, SinsalReason>; chart?: SajuChart; reduced: boolean;
  /** 목록과 운알이 알림 사이 (운알이 질문 · 내년 신살) */
  middle: React.ReactNode;
  /** 이어 보기를 붙일 신살 카드 */
  hooked: Set<NatalSinsalKey>;
  footer: React.ReactNode;
}) {
  const [enter] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) return;
    const animation = Animated.timing(enter, { toValue: 1, duration: 420, delay: 140, easing: motion.easeOut, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [enter, reduced]);
  return (
    <Animated.View style={[s.results, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }]}>
      <SinsalList signs={signs} reasons={reasons} chart={chart} extra={key => (hooked.has(key) ? <SinsalHook sign={key} /> : undefined)} />
      {middle}
      <TalkEnd />
      {footer}
    </Animated.View>
  );
}

function SinsalIntro({ nickname, signs }: { nickname: string; signs: NatalSinsalKey[] }) {
  return (
    <View style={s.intro}>
      <SinsalSky />
      <View style={s.dusk} />
      <View style={s.heroRow}>
        <View style={s.heroText}>
          <Text style={s.owner}>{nickname}님의 사주</Text>
          <Text style={s.heroTitle} accessibilityRole="header" accessibilityLiveRegion="polite"
            accessibilityLabel={`${nickname}님의 신살 ${signs.length}가지`}>
            신살 <Text style={s.count}>{signs.length}</Text>가지
          </Text>
        </View>
        <View style={s.scene} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image source={SINSAL_MASCOT} style={s.mascot} contentFit="contain" accessible={false} />
        </View>
      </View>
      {signs.length ? (
        <View style={s.heroChips} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {signs.map(key => (
            <View key={key} style={s.chip}>
              <Text style={s.chipText}>{SINSAL_INFO[key].name}</Text>
            </View>
          ))}
        </View>
      ) : null}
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

const GOLD = '#FFE7A6';
/** 시작 버튼 글자 — 금빛 버튼 위 짙은 자주 */
const PLUM_DEEP = '#2E2343';

const s = StyleSheet.create({
  intro: { marginTop: 16, borderRadius: 22, overflow: 'hidden', backgroundColor: '#302841' },
  heroRow: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 124 },
  heroText: { flex: 1, gap: 2, paddingTop: 18 },
  owner: { ...txt.small, color: '#E6DFF3' },
  heroTitle: { ...sansW('800'), fontSize: 26, lineHeight: 42, letterSpacing: -1.2, color: '#FFFFFF' },
  count: { fontSize: 37, color: GOLD },
  heroChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, paddingHorizontal: 20, paddingBottom: 16 },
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
  introCopy: { ...txt.small, color: '#D9D0EC', backgroundColor: 'rgba(20,14,40,0.45)', paddingHorizontal: 20, paddingVertical: 12 },
  teaser: { ...sansW('500'), fontSize: 13, lineHeight: 20, color: '#CFC6E6', textAlign: 'center', marginTop: 18, letterSpacing: -0.4 },
  startButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18, height: 50,
    alignSelf: 'stretch', marginHorizontal: 8, borderRadius: 14, backgroundColor: GOLD },
  startText: { ...sansW('700'), fontSize: 16, lineHeight: 20, color: PLUM_DEEP, letterSpacing: -0.5 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, marginTop: 14 },
  noticeText: { flex: 1 },
  results: { marginTop: 18, gap: 10 },
  result: { gap: 12, padding: 18, borderRadius: 14 },
});
