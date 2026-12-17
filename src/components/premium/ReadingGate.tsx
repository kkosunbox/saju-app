/**
 * 알로 연 콘텐츠의 AI 풀이를 기다리는 연출.
 *
 * B방식(단독 유료 화면): 쓰는 동안 화면 전체를 단계 체크리스트로 덮는다 — useReadingGate · ReadingStepsScreen.
 * C방식(무료 결과 안에 붙는 유료 섹션 — 심층 궁합 · 속마음 · 반려동물 궁합): 본문은 그대로 두고,
 *   아직 안 쓴 파트의 섹션은 숨기고 그 자리에 로딩 카드 하나만 둔 뒤, 다 쓴 파트부터 나타낸다 — useReadingSections · ReadingPart.
 *
 * (B방식)
 * 풀이를 쓰는 동안은 본문 대신 화면 전체를 체크리스트 로딩으로 덮고, 다 쓰면 "다 썼어요"를 잠깐 보여 준 뒤 본문을 띄운다.
 * 계산 결과도 풀이가 끝날 때까지 미리 보여 주지 않는다.
 */
import React, { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { skipToken, useQuery } from '@tanstack/react-query';
import Icon from '../Icon';
import PressableScale from '../PressableScale';
import Screen from '../Screen';
import Reveal from '../Reveal';
import { LoaderStep, ReadingWritingCard, StepReadingLoader, useNow } from './ReadingLoaders';
import { ReadingView } from '../../types/reading';
import { useApp } from '../../context/AppContext';
import { usePremium } from '../../context/PremiumContext';
import { useSharedView } from '../../context/SharedViewContext';
import { useAnyFortuneOpened } from '../../services/content/opened';
import { fortuneApi } from '../../services/server/fortuneApi';
import { colors } from '../../theme/colors';
import { radius, txt } from '../../theme/typography';

interface StepDef { key: string; label: string; sub: string }
interface StepsDef { title: string; steps: StepDef[] }

/** 콘텐츠마다 서버가 나눠 쓰는 풀이 파트 (server: *.reading.ts 의 파트 이름과 같다) */
export const READING_STEPS = {
  saju: { title: '상세사주를 풀고 있어요', steps: [
    { key: 'core', label: '타고난 성품', sub: '겉모습 · 속마음 · 강점과 보완점' },
    { key: 'structure', label: '오행 · 용신 · 십성', sub: '다섯 기운의 균형과 타고난 재능' },
    { key: 'fields', label: '분야별 타고난 운', sub: '연애 · 재물 · 일 · 관계 · 건강' },
    { key: 'flow', label: '네 기둥과 개운법', sub: '년주 · 월주 · 시주가 말하는 나' },
  ] },
  life: { title: '평생운을 풀고 있어요', steps: [
    { key: 'overview', label: '인생의 큰 흐름', sub: '초년 · 중년 · 말년 · 황금기 · 전환점' },
    { key: 'flows', label: '인생 시간표와 영역별 흐름', sub: '재물 · 일과 자리 · 사람과 인연' },
    { key: 'daeun', label: '10년 대운', sub: '대운마다의 흐름 · 지금 집중할 것 · 다음 대운' },
    { key: 'years', label: '해마다의 운', sub: '앞으로 몇 해의 흐름' },
  ] },
  year: { title: '신년운세를 풀고 있어요', steps: [
    { key: 'overview', label: '올해의 큰 흐름', sub: '기운 · 좋은 신호 · 조심할 점' },
    { key: 'fields', label: '분야별 운', sub: '재물 · 일 · 연애 · 건강 · 관계 · 공부' },
    { key: 'months', label: '달마다의 운', sub: '열두 달과 분기별 흐름' },
  ] },
  month: { title: '이달의 운세를 풀고 있어요', steps: [
    { key: 'overview', label: '이달의 흐름', sub: '분야별 운과 이달의 미션' },
    { key: 'days', label: '주별 · 날짜별 운', sub: '좋은 날과 조심할 날' },
  ] },
  themeLove: { title: '연애·결혼운을 풀고 있어요', steps: [
    { key: 'core', label: '나의 연애 성향', sub: '연애 패턴 · 매력 · 조심할 점' },
    { key: 'match', label: '잘 맞는 사람', sub: '어울리는 인연과 부딪히는 인연' },
    { key: 'timing', label: '인연이 오는 시기', sub: '좋은 해 · 좋은 달 · 개운법' },
    { key: 'next', label: '결혼운과 지금 할 일', sub: '결혼이 가까운 해 · 상황별 조언' },
  ] },
  themeMoney: { title: '재물운을 풀고 있어요', steps: [
    { key: 'core', label: '나의 재물 그릇', sub: '감당하는 힘 · 버는 법' },
    { key: 'habit', label: '돈을 쓰고 지키는 법', sub: '새는 곳 · 맞춤 관리법' },
    { key: 'life', label: '돈과 사람, 인생의 흐름', sub: '함께 버는 법 · 돈이 모이는 때' },
    { key: 'timing', label: '재물이 들어오는 시기', sub: '좋은 해 · 좋은 달 · 새기 쉬운 달' },
  ] },
  themeCareer: { title: '직업운을 풀고 있어요', steps: [
    { key: 'core', label: '나에게 맞는 일', sub: '직업 유형 · 어울리는 직군 · 강점과 보완점' },
    { key: 'work', label: '일하는 방식', sub: '리더십 · 일터의 사람들 · 결이 덜 맞는 일' },
    { key: 'timing', label: '일이 풀리는 시기', sub: '좋은 해 · 좋은 달 · 지금의 흐름' },
  ] },
  lucky: { title: '길일을 풀고 있어요', steps: [
    { key: 'days', label: '고른 날의 이유', sub: '좋은 날 · 피할 날 · 실천 팁' },
  ] },
  spouse: { title: '미래 배우자를 그리고 있어요', steps: [
    { key: 'portrait', label: '미래 배우자의 모습', sub: '성격 · 외모 · 연애와 생활 방식' },
    { key: 'mine', label: '내 사주 속 배우자 자리', sub: '배우자의 별과 결혼 생활' },
    { key: 'timing', label: '만나는 시기와 장소', sub: '좋은 해 · 좋은 달 · 만날 곳' },
  ] },
  manual: { title: '내 설명서를 쓰고 있어요', steps: [
    { key: 'know', label: '먼저 알아 둘 것', sub: '이 말의 속뜻 · 자주 받는 오해 · 이것만은 피해 주세요' },
    { key: 'daily', label: '평소에, 말을 건넬 때', sub: '연락 · 약속 · 칭찬 · 부탁 · 싫은 소리' },
    { key: 'heart', label: '마음이 움직일 때', sub: '지쳤을 때 · 서운할 때 · 고민 · 사과' },
    { key: 'love', label: '연인 사이', sub: '마음을 드러낼 때 · 데이트 · 다투고 나서 · 앞날' },
    { key: 'people', label: '그 밖의 사이', sub: '친구 · 같이 일하는 사람 · 가족에게' },
  ] },
  child: { title: '아이의 사주를 풀고 있어요', steps: [
    { key: 'portrait', label: '아이의 타고난 기질', sub: '기질 유형 · 매력 · 이럴 때 이런 마음' },
    { key: 'talent', label: '재능과 배우는 방식', sub: '재능 TOP 3 · 맞는 공부법 · 칭찬' },
    { key: 'parenting', label: '아이와 지내는 법', sub: '혼낼 때 · 친구 · 속상할 때' },
    { key: 'family', label: '엄마·아빠와의 사이', sub: '서로의 사주 속 자리 · 함께 키우는 법' },
    { key: 'growth', label: '자라는 흐름', sub: '대운으로 본 시기 · 사춘기 · 입학 · 올해' },
  ] },
  // C방식 (무료 결과 안의 유료 섹션) — 화면에 나오는 순서와 같다
  compat: { title: '심층 궁합을 풀고 있어요', steps: [
    { key: 'bond', label: '두 사람의 인연', sub: '사주로 본 인연 · 띠 · 서로에게 어떤 사람인지' },
    { key: 'energy', label: '두 사람의 기운', sub: '오행 · 용신과 기신 · 서로 채워 주는 기운' },
    { key: 'fields', label: '분야별 궁합', sub: '연애 · 생활 · 대화 · 돈' },
    { key: 'scenes', label: '이럴 때 두 사람은', sub: '누가 더? · 상황별 두 사람' },
    { key: 'together', label: '함께하는 법', sub: '부딪히는 순간 · 서로를 위한 조언 · 좋은 날' },
    { key: 'years', label: '두 사람의 5년', sub: '가까워지는 해 · 고비의 해' },
  ] },
  crush: { title: '그 사람의 속마음을 풀고 있어요', steps: [
    { key: 'heart', label: '그 사람의 마음', sub: '나를 느끼는 방식 · 끌리는 이유' },
    { key: 'approach', label: '다가가는 법', sub: '관계의 속도 · 연락하기 좋은 날 · 대화' },
  ] },
  // 열 때 지금 상황·고민을 남긴 속마음
  crushAsked: { title: '그 사람의 속마음을 풀고 있어요', steps: [
    { key: 'heart', label: '그 사람의 마음', sub: '나를 느끼는 방식 · 끌리는 이유' },
    { key: 'answer', label: '고민에 대한 답', sub: '지금 상황 풀이 · 해 볼 것' },
    { key: 'approach', label: '다가가는 법', sub: '관계의 속도 · 연락하기 좋은 날 · 대화' },
  ] },
  pet: { title: '아이와의 궁합을 풀고 있어요', steps: [
    { key: 'portrait', label: '아이의 성격과 이야기', sub: '타고난 성격 · 매력 · 사용 설명서' },
    { key: 'bond', label: '우리 사이', sub: '서로에게 어떤 존재인지 · 아이의 편지' },
    { key: 'days', label: '함께하는 하루', sub: '루틴 · 놀이 · 계절마다 챙길 것' },
  ] },
} satisfies Record<string, StepsDef>;
export type ReadingStepsKind = keyof typeof READING_STEPS;

const HOLD_MS = 900;
/** 다 쓴 뒤 남은 항목을 하나씩 체크하는 간격 */
const CHECK_GAP_MS = 300;
/** 쓰는 동안 항목이 차례로 '쓰는 중'이 되는 간격 */
const START_GAP_MS = 500;

/**
 * 콘텐츠마다 쓰는 중인 걸 처음 본 시각 — 화면을 나갔다가 아직 쓰는 중에 다시 들어와도 체크리스트가
 * '곧 시작해요'부터 다시 켜지지 않고 이어지게 한다. (방금 열어 받는 동안의 로딩 카드도 같은 시각을 쓴다)
 * 서버는 15초 안팎이면 다 쓰니, 오래된 기록은 새로 시작한 것으로 본다.
 */
const writingSince = new Map<ReadingStepsKind, number>();
const WRITING_CARRY_MS = 3 * 60_000;
function writingStartedAt(kind: ReadingStepsKind) {
  const t = writingSince.get(kind);
  if (t != null && Date.now() - t < WRITING_CARRY_MS) return t;
  const now = Date.now();
  writingSince.set(kind, now);
  return now;
}
function forgetWritingStart(kind: ReadingStepsKind) {
  writingSince.delete(kind);
}

/**
 * 체크리스트 로딩을 보여 줄지. 쓰는 중이면 true, 방금 다 썼으면 "다 썼어요"를 잠깐 더 보여 준다.
 * appeared: 이번에 로딩을 거쳐 본문이 열렸는지 (본문을 부드럽게 띄울 때 쓴다).
 */
interface ContentState { open: boolean; data?: unknown; isError?: boolean }

/**
 * 방금 알로 열어서 콘텐츠를 받아 오는 중인지. 이때 예전 '풀이를 불러오고 있어요' 대신 바로 새 로딩을 띄운다.
 * (이미 열어 둔 콘텐츠를 다시 볼 때는 해당 없음 — 앱을 켜고 보유 목록을 받는 순간은 '방금 연 것'으로 치지 않는다)
 */
export function useJustOpenedFetching(content: ContentState | undefined) {
  const { ready } = usePremium();
  const open = !!content?.open;
  // 잠금 → 열림으로 바뀐 그 렌더에서 바로 안다 (effect로 알면 그 사이 한 프레임에 예전 로딩이 그려진다)
  const [prev, setPrev] = useState<boolean | null>(null);
  const [justOpened, setJustOpened] = useState(false);
  const flipped = ready && prev === false && open;
  if (ready && prev !== open) {
    setPrev(open);
    if (flipped) setJustOpened(true);
  }
  return (justOpened || flipped) && open && !content?.data && !content?.isError;
}

export function useReadingGate(reading: ReadingView<unknown> | null | undefined, content?: ContentState) {
  const fetching = useJustOpenedFetching(content);
  const writing = reading?.status === 'writing';
  const done = reading?.status === 'done';
  const [hold, setHold] = useState(false);
  const [appeared, setAppeared] = useState(writing);
  // 쓰는 중 → 다 씀으로 바뀐 그 렌더에서 바로 hold를 켠다. effect로 켜면 그 사이 한 렌더 동안 show가 false가 되어
  // 체크리스트 화면이 내려갔다 다시 올라오고(새로 마운트), 이미 체크한 항목까지 처음부터 다시 체크된다
  const [prevWriting, setPrevWriting] = useState(writing);
  if (prevWriting !== writing) {
    setPrevWriting(writing);
    if (writing) setAppeared(true);
    // 쓰다 실패하면 본문(실패 안내 · 다시 쓰기)으로 바로
    else if (done) setHold(true);
  }
  // 남은 항목을 하나씩 체크하는 시간(ReadingStepsScreen) + "다 썼어요"
  const holdMs = (reading?.total ?? 0) * CHECK_GAP_MS + HOLD_MS;
  useEffect(() => {
    if (!hold) return;
    const t = setTimeout(() => setHold(false), holdMs);
    return () => clearTimeout(t);
  }, [hold, holdMs]);
  return { show: writing || hold || fetching, appeared: appeared || writing || fetching };
}

function useCanSuggestTodayFortune(waiting = true) {
  const { user, today, fortune, fortuneProfileId, fortuneLoading, fortuneError } = useApp();
  const shared = useSharedView();
  const { ready, opened } = useAnyFortuneOpened();
  const userId = user?.id;
  const candidate = waiting && !shared && ready && !opened && !fortuneLoading && !fortuneError
    && fortune?.hasDrawnOnDate === false && fortune.userId === userId
    && fortune.date === today && fortune.forProfile === fortuneProfileId;
  // 앱을 켠 뒤 다른 기기에서 본 운세도 안내 전에 확인한다.
  const status = useQuery({
    queryKey: ['premium-waiting-fortune', userId, today, fortuneProfileId],
    enabled: candidate,
    staleTime: 0,
    select: daily => daily.hasDrawnOnDate,
    queryFn: userId ? () => fortuneApi.daily(userId, today, fortuneProfileId) : skipToken,
  });
  return candidate && status.isSuccess && !status.isFetching && status.data === false;
}

function openTodayFortune() {
  router.push({ pathname: '/today', params: { from: 'premium-reading' } });
}

export function WaitingFortuneLink({ onPress = openTodayFortune }: { onPress?(): void }) {
  return (
    <PressableScale
      onPress={onPress}
      style={s.fortuneLink}
      accessibilityLabel="기다리는 동안 오늘의 운세 보기"
    >
      <View style={s.fortuneCopy}>
        <Text style={txt.small}>풀이를 기다리는 동안</Text>
        <Text style={txt.bodyStrong}>오늘의 운세 먼저 보기</Text>
      </View>
      <Icon name="chevronRight" size={20} color={colors.ink} />
    </PressableScale>
  );
}

/** 풀이를 쓰는 동안의 화면 — 상단 바(뒤로 가기)는 그대로, 아래는 체크리스트 로딩 */
export function ReadingStepsScreen({ title, kind, reading, right, heading }: {
  title: string; kind: ReadingStepsKind; reading: ReadingView<unknown> | null | undefined; right?: React.ReactNode;
  /** 로딩 제목을 바꿀 때 (월별: '2027년 1월의 운세를 풀고 있어요') */
  heading?: string;
}) {
  const def: StepsDef = READING_STEPS[kind];
  const parts = (reading?.parts ?? {}) as Record<string, unknown>;
  const finished = reading?.status === 'done';
  const suggestToday = useCanSuggestTodayFortune(!finished);
  const n = def.steps.length;
  // 서버는 파트를 동시에 써서 끝날 때 한꺼번에 체크된다 → 쓰는 동안은 위에서부터 차례로 '쓰는 중'을 켜고,
  // 다 쓰면 남은 항목을 하나씩 체크한다
  // 나갔다 다시 들어와도 처음 본 시각을 이어 쓴다 (이미 켜진 항목은 바로 '쓰는 중')
  const [startedAt] = useState(() => (finished ? Date.now() : writingStartedAt(kind)));
  useEffect(() => { if (finished) forgetWritingStart(kind); }, [finished, kind]);
  const now = useNow(!finished, 250);
  // 실제로는 동시에 쓰니 '곧 시작해요'는 잠깐만 — 0.5초 간격으로 차례로 '쓰는 중'이 된다
  const started = Math.min(n, 1 + Math.floor((now - startedAt) / START_GAP_MS));
  const [checked, setChecked] = useState(0);
  useEffect(() => {
    if (!finished) return;
    let i = 0;
    const t = setInterval(() => { i += 1; setChecked(i); if (i >= n) clearInterval(t); }, CHECK_GAP_MS);
    return () => clearInterval(t);
  }, [finished, n]);
  // 다 쓰기 전에 이미 받은 파트 (다 쓴 응답에는 모든 파트가 한꺼번에 들어 있다)
  const seen = useRef(new Set<string>());
  if (!finished) for (const k of Object.keys(parts)) seen.current.add(k);
  const pending = def.steps.filter(x => !seen.current.has(x.key)).map(x => x.key);
  const steps = def.steps.map((x, i): LoaderStep => {
    const done = seen.current.has(x.key) || (finished && pending.indexOf(x.key) < checked);
    return { ...x, done, state: done ? 'done' : i < started || finished ? 'writing' : 'waiting' };
  });
  return (
    <Screen title={title} back right={right} scroll={false}>
      <StepReadingLoader title={heading ?? def.title} steps={steps} note="화면을 나가셔도 괜찮아요. 완료되면 알려드릴게요."
        afterNote={suggestToday ? <WaitingFortuneLink /> : undefined} />
    </Screen>
  );
}

/** 로딩을 거쳐 열린 본문은 부드럽게 나타난다 */
export function ReadingReveal({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? <Reveal>{children}</Reveal> : <>{children}</>;
}

/* ---------- C방식 ---------- */

export interface ReadingSections {
  kind: ReadingStepsKind;
  reading: ReadingView<unknown> | null | undefined;
  writing: boolean;
  parts: Record<string, unknown>;
  /**
   * 로딩 카드를 둘 파트 — 쓰기 시작한 걸 처음 봤을 때 아직 안 쓴 첫 파트. 쓰는 동안 바뀌지 않는다.
   * (먼저 끝난 파트를 따라 카드가 다음 섹션으로 옮겨 가면 카드가 새로 그려져 마스코트·구름이 처음부터 다시 돈다)
   */
  anchor: string | null;
  /** 이 화면에서 쓰는 중인 걸 처음 본 시각 (로딩 카드의 진행 막대가 이어지게) */
  startedAt: number;
}

/** kind의 단계 순서 = 화면에 나오는 순서 */
export function useReadingSections(reading: ReadingView<unknown> | null | undefined, kind: ReadingStepsKind): ReadingSections {
  const writing = reading?.status === 'writing';
  const parts = (reading?.parts ?? {}) as Record<string, unknown>;
  const firstPending = READING_STEPS[kind].steps.map(x => x.key).find(k => parts[k] == null) ?? null;
  // 시작 시각은 방금 열 때의 로딩 카드 · 나가기 전 화면에서 처음 본 시각을 이어 쓴다 (체크리스트가 처음으로 돌아가지 않게).
  // 전환 렌더에서는 첫 대기 파트를 바로 사용한다.
  const [run, setRun] = useState(() => ({ writing, startedAt: writing ? writingStartedAt(kind) : Date.now(), anchor: writing ? firstPending : null }));
  useEffect(() => {
    if (run.writing !== writing) {
      setRun({ writing, startedAt: writing ? writingStartedAt(kind) : run.startedAt, anchor: writing ? firstPending : null });
    }
  }, [writing, firstPending, run, kind]);
  // 다 썼거나 쓰지 못했으면 기록을 지운다 (다음에 새로 쓸 때는 처음부터)
  const settled = !!reading && !writing;
  useEffect(() => { if (settled) forgetWritingStart(kind); }, [settled, kind]);
  return { kind, reading, writing, parts, startedAt: run.startedAt, anchor: writing ? (run.writing ? run.anchor : firstPending) : null };
}

/**
 * 풀이 파트 하나에 딸린 섹션(제목 포함). 쓰는 동안은 카드 자리(anchor)부터 아래 파트의 섹션을 제목·계산 결과까지 숨기고,
 * anchor 파트의 첫 섹션(lead) 자리에만 로딩 카드를 하나 둔다. 다 쓰면 한꺼번에 부드럽게 나타난다.
 * (서버는 파트를 동시에 써서 1~2초 안에 함께 끝나니, 먼저 끝난 파트만 따로 띄우지 않는다)
 * 쓰지 못했으면(실패 · 쓸 수 없음) 본문이 계산 결과의 문장으로 채운다.
 */
export function ReadingPart({ s, part, lead, children }: { s: ReadingSections; part: string; lead?: boolean; children: React.ReactNode }) {
  const waited = useRef(false);
  const order = READING_STEPS[s.kind].steps.map(x => x.key);
  const hidden = s.writing && (s.parts[part] == null || (s.anchor != null && order.indexOf(part) >= order.indexOf(s.anchor)));
  if (hidden) {
    waited.current = true;
    return lead && s.anchor === part ? <PremiumWritingCard startedAt={s.startedAt} kind={s.kind} doneKeys={Object.keys(s.parts)} /> : null;
  }
  return waited.current ? <Reveal>{children}</Reveal> : <>{children}</>;
}

/** C방식에서 방금 열어 콘텐츠를 받아 오는 동안 — 본문 자리에 로딩 카드를 바로 둔다 */
export function ReadingOpeningCard({ kind }: { kind: ReadingStepsKind }) {
  const [startedAt] = useState(() => writingStartedAt(kind));
  return <PremiumWritingCard startedAt={startedAt} kind={kind} doneKeys={[]} />;
}

function PremiumWritingCard({ kind, startedAt, doneKeys }: { kind: ReadingStepsKind; startedAt: number; doneKeys: string[] }) {
  const suggestToday = useCanSuggestTodayFortune();
  return (
    <ReadingWritingCard startedAt={startedAt} steps={READING_STEPS[kind].steps} doneKeys={doneKeys}
      afterNote={suggestToday ? <WaitingFortuneLink /> : undefined} />
  );
}

/* ---------- 미리보기 단계 (반려동물 · 궁합) ---------- */

/** 새로 본 궁합 결과 전에 보여 주는 단계 — 서버를 기다리는 게 아니라 정해진 간격으로 넘어간다 */
export const PREVIEW_STEP_MS = 900;

/**
 * 미리보기 단계 화면 (B방식 모양). step: 끝난 단계 수 — steps.length면 "다 봤어요"를 보여 주는 마지막 한 박자.
 * 부모가 step < steps.length + 1 동안 이 화면을 보여 주고 PREVIEW_STEP_MS마다 step을 올린다.
 */
export function PreviewStepsScreen({ title, heading, steps, step, onBack }: {
  title: string; heading: string; steps: StepDef[]; step: number; onBack?(): void;
}) {
  return (
    <Screen title={title} back onBack={onBack} scroll={false}>
      <StepReadingLoader
        title={heading}
        steps={steps.map((x, i): LoaderStep => ({ ...x, done: i < step, state: i < step ? 'done' : i === step ? 'writing' : 'waiting' }))}
        doneTitle="궁합을 다 봤어요!"
        activeText="보는 중…"
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  fortuneLink: {
    alignSelf: 'stretch',
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    backgroundColor: colors.accentSoft,
  },
  fortuneCopy: { flex: 1, gap: 2 },
});
