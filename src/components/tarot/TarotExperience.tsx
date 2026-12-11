import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View, type ScrollViewInstance, type StyleProp, type ViewStyle } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useIsFocused } from 'expo-router';
import { dealTopicCards, getTopicCard, TAROT_DECK_SIZE, TAROT_TOPICS, topicFace, type TarotTopic } from '../../data/topicTarot';
import { useApp } from '../../context/AppContext';
import { useNavigation } from '@/navigation/compat';
import { loadTopicTarotDraws, resetTopicTarotDraw, saveTopicTarotDraw, subscribeToTopicTarotDraws } from '../../services/content/topicTarotDraws';
import { PromoKey, promosOf } from '../../services/promo/promos';
import { tarotChatSource } from '../../services/server/consultApi';
import { requestData } from '../../api/client';
import { tarotSpec } from '../../services/share/shareSpecs';
import { sansW } from '../../theme/typography';
import { LOCAL_TOOLS } from '../../utils/devTools';
import { useReducedMotion } from '../../utils/motion';
import { todayISO } from '../../utils/date';
import { useWebTopBar } from '../../utils/webThemeColor';
import Icon from '../Icon';
import PromoSlot from '../PromoSlot';
import { AskUnalCard } from '../ContentHooks';
import Screen from '../Screen';
import { ShareIconButton } from '../ShareCta';
import { ENTRANCE_DURATION } from './entranceMotion';
import TarotFan, { TarotDeck, TarotReveal } from './TarotFan';
import TarotScene from './TarotScene';

const NIGHT = '#140E1D';
const GOLD = '#E9BF83';
const INK = '#FFF6E8';
const MUTE = '#CFC0D4';
const LINE = '#503952';
const TOP_BAR = [[0, NIGHT]] as const;
const TOPIC_ENTER_DURATION = 760;
const TOPIC_RETURN_DURATION = 580;
/** 화면 전환 공통 곡선 — 천천히 출발해 길게 내려앉는다 */
const SILK = Easing.bezier(0.65, 0, 0.35, 1);
const SETTLE = Easing.bezier(0.22, 1, 0.36, 1);
const DECK_EXIT_DURATION = 460;
/** 주제 → 그 주제를 더 깊이 보는 콘텐츠 (운알톡은 위에서 내려오는 운알이가 맡는다) */
const PROMO_OF_TOPIC: Record<TarotTopic['key'], PromoKey> = {
  love: 'theme-love', money: 'theme-money', work: 'theme-career', relationship: 'crush',
};

/** 주제마다 카드를 본 뒤 흔히 이어 묻는 것 — '이 카드'로 물어도 운알이가 뽑은 카드를 안다 */
const TAROT_QUESTIONS: Record<TarotTopic['key'], string[]> = {
  love: ['이 카드가 그 사람 마음이라면 어떤 뜻이야?', '이 흐름이면 먼저 연락해도 될까?', '내 사주로 보면 인연은 언제 들어와?'],
  money: ['이 카드대로면 지금 돈을 써도 될까?', '이 흐름에서 조심할 지출은 뭐야?', '내 사주로 보면 돈이 모이는 때는 언제야?'],
  work: ['이 카드대로면 지금 옮겨도 될까?', '이 흐름에서 일할 때 조심할 건 뭐야?', '내 사주로 보면 나한테 맞는 일은 뭐야?'],
  relationship: ['이 카드가 그 사람과의 관계라면 어떤 뜻이야?', '이 흐름이면 먼저 손 내밀어도 될까?', '요즘 사람 관계가 자꾸 꼬이는 이유가 뭘까?'],
};

/** topic: 이 주제를 오늘 뽑았으면 그 결과를 바로 연다 (운알톡 대화에서 돌아올 때) */
export default function TarotExperience({ topic }: { topic?: string } = {}) {
  const { user } = useApp();
  const [, refreshDate] = useState(0);
  const date = todayISO();
  const onDateChange = useCallback(() => refreshDate(value => value + 1), []);
  useEffect(() => {
    const nextMidnight = Date.parse(`${date}T00:00:00+09:00`) + 86_400_000;
    const timer = setTimeout(onDateChange, nextMidnight - Date.now() + 10);
    return () => clearTimeout(timer);
  }, [date, onDateChange]);
  if (!user) return null;
  return (
    <TarotSession
      key={JSON.stringify([user.id, date])}
      userId={user.id}
      nickname={user.nickname}
      date={date}
      onDateChange={onDateChange}
      initialTopic={topic}
    />
  );
}

function TarotSession({ userId, nickname, date, onDateChange, initialTopic }: {
  userId: string;
  nickname: string;
  date: string;
  onDateChange: () => void;
  initialTopic?: string;
}) {
  const nav = useNavigation();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const [draws, setDraws] = useState<Awaited<ReturnType<typeof loadTopicTarotDraws>>>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [topic, setTopic] = useState<TarotTopic>();
  const [topicDirection, setTopicDirection] = useState<'enter' | 'return'>();
  const [topicMotion] = useState(() => new Animated.Value(0));
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [deck, setDeck] = useState<ReturnType<typeof dealTopicCards>>([]);
  const [animateReveal, setAnimateReveal] = useState(false);
  const [revealFinished, setRevealFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetFailed, setResetFailed] = useState(false);
  const [introPlayed, setIntroPlayed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [gesture] = useState(() => new Animated.Value(0));
  const prepareScene = useCallback(() => setSceneReady(true), []);
  const [topicEntrance] = useState(() => new Animated.Value(0));
  const [deckExit] = useState(() => new Animated.Value(0));
  const [chosenId, setChosenId] = useState<number>();
  const loadVersion = useRef(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const writing = useRef(false);
  const finishReveal = useCallback(() => setRevealFinished(true), []);
  useWebTopBar(TOP_BAR);

  useEffect(() => {
    if (!sceneReady || introPlayed) return;
    const spread = Animated.timing(gesture, {
      toValue: 1, duration: reduced ? 0 : ENTRANCE_DURATION, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    });
    spread.start(({ finished }) => { if (finished) setIntroPlayed(true); });
    return () => spread.stop();
  }, [gesture, introPlayed, reduced, sceneReady]);

  useEffect(() => {
    if (!introPlayed) return;
    if (reduced) {
      topicEntrance.setValue(1);
      return;
    }
    const reveal = Animated.timing(topicEntrance, {
      toValue: 1, duration: 560, easing: SETTLE, useNativeDriver: true,
    });
    reveal.start();
    return () => reveal.stop();
  }, [introPlayed, reduced, topicEntrance]);

  useEffect(() => {
    if (!topicDirection) return;
    const returning = topicDirection === 'return';
    // Scene height and card placement share one clock. The layout needs the JS driver.
    const transition = Animated.timing(topicMotion, {
      toValue: returning ? 0 : 1,
      duration: reduced ? 0 : returning ? TOPIC_RETURN_DURATION : TOPIC_ENTER_DURATION,
      easing: SILK,
      useNativeDriver: false,
      isInteraction: false,
    });
    transition.start(({ finished }) => {
      if (!finished) return;
      if (returning) {
        setTopic(undefined);
        setDeck([]);
        setAnimateReveal(false);
        setRevealFinished(false);
        setSaveFailed(false);
        setResetFailed(false);
        setChosenId(undefined);
        deckExit.setValue(0);
      }
      setTopicDirection(undefined);
    });
    return () => transition.stop();
  }, [deckExit, reduced, topicDirection, topicMotion]);

  const load = useCallback(async () => {
    if (date !== todayISO()) return onDateChange();
    const version = ++loadVersion.current;
    try {
      const saved = await loadTopicTarotDraws(userId, date);
      if (version !== loadVersion.current) return;
      setDraws(saved);
      setLoadFailed(false);
    } catch {
      if (version === loadVersion.current) setLoadFailed(true);
    }
  }, [date, onDateChange, userId]);

  useFocusEffect(useCallback(() => {
    const unsubscribe = subscribeToTopicTarotDraws(userId, load);
    void load();
    return unsubscribe;
  }, [load, userId]));

  // 운알톡에서 돌아왔으면 그 주제의 결과를 바로 연다 — 들어올 때마다 한 번 (다른 화면에 다녀오면 다시)
  const openedTopic = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!focused) { openedTopic.current = undefined; return; }
    if (!initialTopic || openedTopic.current === initialTopic || !draws || topicDirection || writing.current) return;
    const next = TAROT_TOPICS.find(t => t.key === initialTopic);
    openedTopic.current = initialTopic;
    if (!next || draws[next.key] === undefined || topic?.key === next.key) return;
    topicMotion.setValue(1);
    setTopic(next);
    setDeck([]);
    setAnimateReveal(false);
    setRevealFinished(false);
    setSaveFailed(false);
    setResetFailed(false);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [draws, focused, initialTopic, topic, topicDirection, topicMotion]);

  const draw = topic ? draws?.[topic.key] : undefined;
  const selected = draw ? getTopicCard(draw.cardId) : undefined;
  const reversed = !!draw?.reversed;
  const face = selected ? topicFace(selected, reversed) : undefined;
  const card = selected && { id: selected.id, name: selected.name, orientation: reversed ? 'reversed' as const : 'upright' as const };
  const showReading = !animateReveal || revealFinished;
  const reading = topic && face ? face.readings[topic.key] : undefined;
  const insight = topic && face ? face.insight[topic.key] : undefined;
  const detail = face && reading && insight ? [face.symbol, reading, insight].join('\n\n') : null;
  const spec = topic && card && face && reading && detail
    ? tarotSpec(nickname, topic.label, { ...card, keyword: face.keyword }, reading, detail)
    : null;

  const scrollToTop = () => scrollRef.current?.scrollTo({ y: 0, animated: !reduced });

  const selectTopic = (next: TarotTopic) => {
    if (!draws || topic) return;
    if (date !== todayISO()) return onDateChange();
    scrollToTop();
    deckExit.setValue(0);
    setChosenId(undefined);
    setTopic(next);
    setDeck(dealTopicCards());
    setTopicDirection('enter');
  };

  const choose = async (id: number) => {
    if (!topic || selected || topicDirection || writing.current) return;
    writing.current = true;
    setSaving(true);
    setSaveFailed(false);
    setChosenId(id);
    // 저장을 기다리는 동안 덱을 거둬들여, 고른 카드가 그대로 뒤집히는 카드로 이어지게
    const gather = new Promise<void>(resolve => Animated.timing(deckExit, {
      toValue: 1, duration: reduced ? 0 : DECK_EXIT_DURATION, easing: SILK, useNativeDriver: false, isInteraction: false,
    }).start(() => resolve()));
    try {
      const [result] = await Promise.all([saveTopicTarotDraw(userId, topic.key, date, id), gather]);
      if (!result || date !== todayISO()) return onDateChange();
      loadVersion.current += 1;
      setRevealFinished(false);
      scrollToTop();
      setAnimateReveal(result.newlySaved);
      // 카드는 기기에만 남는다 — 서버에는 그날 타로를 뽑았다는 기록만 (어드민 이용 기록용, 대표 프로필에)
      if (result.newlySaved) void requestData('/v1/contents/draw-completion', { content: 'tarot' }, 'PUT').catch(() => {});
      setDraws(current => ({ ...current, [topic.key]: { cardId: result.cardId, reversed: result.reversed } }));
      void load();
    } catch {
      Animated.timing(deckExit, {
        toValue: 0, duration: reduced ? 0 : 320, easing: SETTLE, useNativeDriver: false, isInteraction: false,
      }).start();
      setChosenId(undefined);
      setSaveFailed(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const resetLocalDraw = async () => {
    if (!LOCAL_TOOLS || !topic || !selected || writing.current) return;
    writing.current = true;
    setSaving(true);
    setResetFailed(false);
    try {
      if (!(await resetTopicTarotDraw(userId, topic.key, date))) return onDateChange();
      loadVersion.current += 1;
      scrollToTop();
      setDraws(current => ({ ...current, [topic.key]: undefined }));
      deckExit.setValue(0);
      setChosenId(undefined);
      setDeck(dealTopicCards());
      setAnimateReveal(false);
      setRevealFinished(false);
      void load();
    } catch {
      setResetFailed(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  };

  const reset = () => {
    if (topicDirection || writing.current) return;
    if (date !== todayISO()) return onDateChange();
    scrollToTop();
    setTopicDirection('return');
  };

  const changingTopic = !!topicDirection;
  // 주제 전환: 메뉴가 떠오르며 걷히고 → 부채꼴 카드가 내려와 덱으로 펼쳐지고 → 문구가 뒤따라 내려앉는다 (돌아올 땐 그대로 거꾸로)
  const copyOpacity = topicMotion.interpolate({ inputRange: [0, 0.48, 0.9], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  const copyRise = topicMotion.interpolate({ inputRange: [0.48, 1], outputRange: [12, 0], extrapolate: 'clamp', easing: Easing.out(Easing.cubic) });
  const noteOpacity = topicMotion.interpolate({ inputRange: [0, 0.62, 1], outputRange: [0, 0, 1] });
  const deckOpacity = topicMotion.interpolate({ inputRange: [0, 0.08, 0.44], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  const deckTravel = topicMotion.interpolate({ inputRange: [0, 1], outputRange: [-162, 0] });
  const deckScale = topicMotion.interpolate({ inputRange: [0, 0.82], outputRange: [0.83, 1], extrapolate: 'clamp' });
  // 이미 뽑은 주제의 풀이는 돌아갈 때 메뉴가 나타나기 전에 먼저 걷힌다
  const resultOpacity = topicMotion.interpolate({ inputRange: [0, 0.38, 0.72], outputRange: [0, 0, 1], extrapolate: 'clamp' });
  const introOpacity = topicMotion.interpolate({ inputRange: [0, 0.06, 0.4], outputRange: [1, 1, 0], extrapolate: 'clamp' });
  const fanSink = topicMotion.interpolate({ inputRange: [0, 0.4], outputRange: [0, 56], extrapolate: 'clamp' });
  const introMenuOpacity = topicMotion.interpolate({ inputRange: [0, 0.26], outputRange: [1, 0], extrapolate: 'clamp' });
  const introMenuLift = topicMotion.interpolate({ inputRange: [0, 0.3], outputRange: [0, -12], extrapolate: 'clamp' });
  // 카드를 고르면 덱의 문구도 함께 걷힌다
  const deckFade = deckExit.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const deckCopyOpacity = Animated.multiply(copyOpacity, deckFade);
  const deckNoteOpacity = Animated.multiply(noteOpacity, deckFade);
  const revealStyle = { opacity: copyOpacity, transform: [{ translateY: copyRise }] };

  return (
    <Screen
      scrollRef={scrollRef}
      title="오늘의 타로"
      titleStyle={s.barTitle}
      bg={NIGHT}
      contentStyle={s.screen}
      right={!changingTopic && showReading && spec ? <ShareIconButton spec={spec} color={INK} /> : undefined}
      // 카드 풀이를 끝까지 읽으면 운알이가 내려와 이 카드를 기억한 채 이어서 이야기한다
      talk={!changingTopic && showReading && topic && selected && detail ? tarotChatSource(topic.key, topic.label, selected.id, reversed, detail) : undefined}
      left={
        <Pressable
          onPress={topic ? reset : nav.goBack}
          disabled={saving || changingTopic}
          hitSlop={8}
          style={s.back}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
        >
          <Icon name="chevronLeft" size={24} color={INK} />
        </Pressable>
      }
    >
      {focused ? <StatusBar style="light" /> : null}
      <TarotScene recede={topicMotion} onReady={prepareScene} />
      <View style={s.stage}>
        {topic ? (
          <View pointerEvents={changingTopic ? 'none' : 'auto'} accessibilityElementsHidden={changingTopic} importantForAccessibility={changingTopic ? 'no-hide-descendants' : 'auto'} aria-hidden={changingTopic}>
            <Animated.View style={[s.dealPrompt, selected ? revealStyle : { ...revealStyle, opacity: deckCopyOpacity }]} testID="tarot-topic-prompt">
              <Appear key={selected ? 'reading' : 'pick'} animate={!!selected && animateReveal} style={s.promptCopy}>
                <Text style={s.speaker}>타로술사 · {topic.label}</Text>
                <Text accessibilityRole="header" style={s.heading}>{selected ? '카드가 전하는 이야기' : '마음이 가는 카드 한 장'}</Text>
                <Text style={s.description}>
                  {selected ? '오늘 이 주제에 뽑은 카드예요.' : topic.prompt}
                </Text>
              </Appear>
            </Animated.View>
            {selected && card ? (
              <Animated.View style={{
                opacity: resultOpacity,
                transform: [
                  { translateY: topicMotion.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
                  { scale: topicMotion.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                ],
              }}>
                <TarotReveal card={card} animate={animateReveal} onFinished={finishReveal} />
                {showReading ? (
                  <View style={s.result}>
                    <Appear animate={animateReveal} style={s.nameBlock}>
                      <Text style={s.english}>{selected.englishName}</Text>
                      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={s.cardName}>{selected.name}</Text>
                      <Text style={s.keyword}>{face?.keyword} · {reversed ? '역방향' : '정방향'}</Text>
                    </Appear>
                    <Appear animate={animateReveal} delay={140} style={s.stretch}>
                    <View style={s.reading}>
                      <Text accessibilityRole="header" style={s.speaker}>타로술사가 읽어주는 {topic.label}</Text>
                      <Text style={s.readingText}>{face?.symbol}</Text>
                      <Text style={s.readingText}>{reading}</Text>
                      <Text style={s.readingText}>{insight}</Text>
                    </View>
                    </Appear>
                    <Appear animate={animateReveal} delay={280} style={s.stretch}>
                    {/* 풀이 다음 — 이 카드를 기억한 운알이에게 이어서 (서버가 카드와 풀이를 같이 읽는다) */}
                    {detail ? (
                      <AskUnalCard night screen={`tarot_${topic.key}`} source={tarotChatSource(topic.key, topic.label, selected.id, reversed, detail)}
                        sub={`${selected.name} 카드 풀이를 기억하고 답해 줘요`} questions={TAROT_QUESTIONS[topic.key]} style={s.ask} />
                    ) : null}
                    <Pressable accessibilityRole="button" onPress={reset} style={({ pressed }) => [s.restart, pressed && s.pressed]}>
                      <Icon name="refresh" size={16} color={NIGHT} />
                      <Text style={s.restartText}>다른 주제 보기</Text>
                    </Pressable>
                    {LOCAL_TOOLS ? (
                      <Pressable accessibilityRole="button" disabled={saving} onPress={resetLocalDraw} style={s.change}>
                        <Text style={s.localReset}>이 주제 뽑기 초기화 (테스트)</Text>
                      </Pressable>
                    ) : null}
                    {resetFailed ? <Text style={s.error} accessibilityLiveRegion="polite">뽑기 기록을 초기화하지 못했어요. 다시 눌러 주세요.</Text> : null}
                    <View style={s.promo}>
                      <PromoSlot screen={`tarot_${topic.key}`} promo={promosOf(nav, date)[PROMO_OF_TOPIC[topic.key]]} teaser />
                    </View>
                    </Appear>
                  </View>
                ) : null}
              </Animated.View>
            ) : (
              <>
                <Animated.Text style={[s.deckNote, { opacity: deckNoteOpacity, transform: [{ translateY: copyRise }] }]}>{TAROT_DECK_SIZE}장 중 한 장 · 주제마다 하루 한 번</Animated.Text>
                <Animated.View testID="tarot-topic-deck" style={{
                  opacity: deckOpacity,
                  transform: [{ translateY: deckTravel }, { scale: deckScale }],
                }}>
                  <TarotDeck cards={deck} disabled={saving || changingTopic} hintOpacity={deckCopyOpacity} exit={deckExit} chosen={chosenId} onChoose={choose} />
                </Animated.View>
                {saveFailed ? <Text style={s.error} accessibilityLiveRegion="polite">카드를 저장하지 못했어요. 다시 눌러 주세요.</Text> : null}
                <Animated.View style={{ opacity: deckNoteOpacity }}>
                  <Pressable accessibilityRole="button" disabled={saving || changingTopic} onPress={reset} style={({ pressed }) => [s.change, pressed && s.pressed]}>
                    <Text style={s.changeText}>주제 다시 고르기</Text>
                  </Pressable>
                </Animated.View>
              </>
            )}
          </View>
        ) : null}
        {!topic || topicDirection ? (
          <Animated.View style={[topic && s.introOverlay, { opacity: introOpacity }]} pointerEvents={topic ? 'none' : 'auto'} accessibilityElementsHidden={!!topic} importantForAccessibility={topic ? 'no-hide-descendants' : 'auto'} aria-hidden={!!topic}>
            <Animated.View style={[s.introFan, { transform: [{ translateY: fanSink }] }]}><TarotFan progress={gesture} /></Animated.View>
            {introPlayed ? (
              <Animated.View style={{ opacity: introMenuOpacity, transform: [{ translateY: introMenuLift }] }}>
                <Animated.View style={{
                  opacity: topicEntrance,
                  transform: [{ translateY: topicEntrance.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
                }}>
                  <View style={s.intro}>
                    <Text style={s.speaker}>타로술사</Text>
                    <Text accessibilityRole="header" style={s.heading}>어떤 이야기가 궁금한가요?</Text>
                    <Text style={s.description}>주제마다 오늘의 카드 한 장을 뽑아 보세요.</Text>
                  </View>
                  <View style={s.topics}>
                    {TAROT_TOPICS.map(topic => (
                      <Pressable
                        key={topic.key}
                        onPress={() => selectTopic(topic)}
                        disabled={!draws}
                        accessibilityRole="button"
                        accessibilityLabel={topic.label}
                        accessibilityHint={draws?.[topic.key] !== undefined ? '오늘 뽑은 카드 해설 보기' : '카드 고르기'}
                        style={({ pressed }) => [s.topic, pressed && s.topicPressed]}
                      >
                        <View style={s.topicIcon}><Icon name={topic.icon} size={18} color={GOLD} /></View>
                        <Text style={s.topicLabel}>{topic.label}</Text>
                        <Icon name="chevronRight" size={14} color={GOLD} />
                      </Pressable>
                    ))}
                  </View>
                  {!draws ? (
                    loadFailed ? (
                      <Pressable accessibilityRole="button" onPress={() => { setLoadFailed(false); void load(); }} style={s.change}>
                        <Text style={s.changeText}>뽑기 기록 다시 불러오기</Text>
                      </Pressable>
                    ) : <Text style={s.deckNote} accessibilityLiveRegion="polite">오늘의 뽑기 기록을 확인하고 있어요.</Text>
                  ) : null}
                </Animated.View>
              </Animated.View>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </Screen>
  );
}

/** 처음 나타날 때 부드럽게 떠오른다 — animate가 아니면 그 자리에 바로 */
function Appear({ animate, delay = 0, style, children }: {
  animate: boolean;
  delay?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(animate ? 0 : 1));
  useEffect(() => {
    if (!animate || reduced) {
      progress.setValue(1);
      return;
    }
    const rise = Animated.timing(progress, { toValue: 1, duration: 620, delay, easing: SETTLE, useNativeDriver: true, isInteraction: false });
    rise.start();
    return () => rise.stop();
  }, [animate, delay, progress, reduced]);
  return (
    <Animated.View style={[style, {
      opacity: progress,
      transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
    }]}>
      {children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  screen: { paddingHorizontal: 0, paddingTop: 0, paddingBottom: 28 },
  back: { width: 34, minHeight: 44, justifyContent: 'center' },
  barTitle: { color: INK },
  stage: { position: 'relative' },
  introOverlay: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 },
  introFan: { marginTop: -62 },
  intro: { marginHorizontal: 20, marginTop: 12, alignItems: 'center' },
  dealPrompt: { marginHorizontal: 20, marginTop: -18, alignItems: 'center' },
  promptCopy: { alignItems: 'center' },
  nameBlock: { alignItems: 'center' },
  stretch: { alignSelf: 'stretch' },
  speaker: { ...sansW('600'), color: GOLD, fontSize: 13, lineHeight: 19, letterSpacing: 0.2 },
  heading: { ...sansW('700'), color: INK, fontSize: 25, lineHeight: 33, letterSpacing: -1.05, textAlign: 'center', marginTop: 5 },
  description: { ...sansW('400'), color: MUTE, fontSize: 14, lineHeight: 22, marginTop: 5, textAlign: 'center' },
  deckNote: { ...sansW('500'), color: GOLD, fontSize: 13, textAlign: 'center', marginTop: 12, marginHorizontal: 20 },
  error: { ...sansW('500'), color: '#FFC4C4', fontSize: 14, textAlign: 'center', margin: 12 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 20, marginTop: 20 },
  topic: { flexBasis: '47%', flexGrow: 1, paddingHorizontal: 8, paddingVertical: 10, minHeight: 62, gap: 5, flexDirection: 'row', alignItems: 'center', backgroundColor: '#25192F', borderColor: LINE, borderWidth: 1, borderRadius: 11 },
  topicPressed: { backgroundColor: '#3D2946', borderColor: GOLD },
  topicIcon: { padding: 3 },
  topicLabel: { ...sansW('700'), flex: 1, color: INK, fontSize: 15, lineHeight: 20, letterSpacing: -0.55 },
  result: { marginHorizontal: 20, alignItems: 'center' },
  english: { fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' }), color: GOLD, fontSize: 15, lineHeight: 22, textAlign: 'center' },
  cardName: { ...sansW('700'), color: INK, fontSize: 27, lineHeight: 36, letterSpacing: -1, textAlign: 'center' },
  keyword: { ...sansW('500'), color: MUTE, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 2 },
  reading: { alignSelf: 'stretch', marginTop: 16, borderColor: LINE, borderWidth: 1, borderRadius: 12, padding: 16, backgroundColor: '#25192F', gap: 12 },
  readingText: { ...sansW('400'), color: INK, fontSize: 16, lineHeight: 26, letterSpacing: -0.25 },
  restart: { alignSelf: 'stretch', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 48, padding: 10, marginTop: 12, borderRadius: 8, backgroundColor: GOLD },
  restartText: { ...sansW('700'), color: NIGHT, fontSize: 15 },
  promo: { alignSelf: 'stretch', marginTop: 12 },
  ask: { marginTop: 16, marginBottom: 4 },
  localReset: { ...sansW('500'), color: MUTE, fontSize: 13, textDecorationLine: 'underline' },
  change: { alignSelf: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: 14 },
  changeText: { ...sansW('600'), color: GOLD, fontSize: 14, textDecorationLine: 'underline' },
  pressed: { opacity: 0.7 },
});
