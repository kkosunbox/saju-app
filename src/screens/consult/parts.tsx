import React, { RefObject, useEffect, useLayoutEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View, type TextInputInstance } from 'react-native';
import Card from '../../components/Card';
import PressableScale from '../../components/PressableScale';
import { ITEMS, Item } from '../../services/premium/catalog';
import { ConsultCat, catOf } from '../../services/content/consult';
import { ConsultView } from '../../services/server/consultApi';
import { colors, isDark } from '../../theme/colors';
import { sansW, txt } from '../../theme/typography';
import { StreamBlock, StreamText } from '../../components/Stream';
import Icon from '../../components/Icon';
import { Image } from 'expo-image';
import CatIcon from './CatIcon';

export const kstDate = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 9 * 3600_000).toISOString().slice(0, 10).replace(/-/g, '.') : '');
/** 같은 달끼리 묶는 이름 (KST, 2026년 10월) */
export const kstMonth = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(Date.parse(iso) + 9 * 3600_000);
  return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월`;
};
/** 대화 시각 (KST, 22:24) */
export const kstHM = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(Date.parse(iso) + 9 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
export const kstTime = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(Date.parse(iso) + 9 * 3600_000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};

/** 웹 textarea 는 기본 두 줄이라 한 줄로 시작한다 — 입력창에 펼쳐 넣는다 */
export const WEB_ONE_ROW = (Platform.OS === 'web' ? { rows: 1 } : {}) as object;

/** 웹: Enter 는 보내기, Shift+Enter 는 줄바꿈 (한글 조합 중 Enter 는 글자 확정이라 넘긴다). 앱은 그대로 줄바꿈 */
export function webEnterToSend(onSend: () => void) {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyPress: (e: { key?: string; shiftKey?: boolean; nativeEvent: { key: string; isComposing?: boolean; keyCode?: number; shiftKey?: boolean }; preventDefault(): void }) => {
      const n = e.nativeEvent;
      if ((e.key ?? n.key) !== 'Enter' || (e.shiftKey ?? n.shiftKey) || n.isComposing || n.keyCode === 229) return;
      e.preventDefault();
      onSend();
    },
  };
}

/** 웹: 입력창을 쓰는 만큼 max 까지 늘린다 (앱은 multiline 입력창이 스스로 늘어난다) */
export function useWebAutoGrow(ref: RefObject<TextInputInstance | null>, value: string, max: number) {
  useLayoutEffect(() => {
    const el = ref.current as unknown as HTMLTextAreaElement | null;
    if (Platform.OS !== 'web' || !el?.style) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, [ref, value, max]);
}

/** 대화 기록 카드 — 한 줄에 한 대화 (주제 아이콘 · 첫 말(예전 상담은 답의 한 줄) · 시작한 화면 · 날짜 · ›) */
export function ConsultRows({ rows, onOpen }: { rows: ConsultView[]; onOpen(e: ConsultView): void }) {
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {rows.map((e, i) => {
        const C = catOf(e.topic);
        const chat = e.status === 'chat';
        const title = chat ? e.question ?? '운알톡' : e.answer?.headline ?? C.label;
        // 운알톡은 시작한 화면(오늘의 운세 · 리포트), 예전 상담은 주제
        const where = chat ? e.source?.title ?? '' : `${C.label.replace('·', ' · ')} 고민`;
        return (
          <PressableScale key={e.id} onPress={() => onOpen(e)} style={[s.hist, i > 0 && s.histLine]} scaleTo={0.98} accessibilityLabel={title}>
            <CatIcon cat={e.topic} />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.histT} numberOfLines={1}>{title}</Text>
              <Text style={s.histM} numberOfLines={1}>{[e.profileNickname, where, kstDate(e.createdAt)].filter(Boolean).join(' · ')}</Text>
            </View>
            <Icon name="chevronRight" size={16} color={colors.inkMute} />
          </PressableScale>
        );
      })}
    </Card>
  );
}

/** 내가 한 말 (오른쪽 회색 말풍선 · 아래 시각) */
export function MyBubble({ children, at }: { children: string; at?: string | null }) {
  return (
    <View style={s.mineWrap}>
      <View style={s.mine}>
        <Text style={s.mineText}>{children}</Text>
      </View>
      {at ? <Text style={s.time}>{kstHM(at)}</Text> : null}
    </View>
  );
}

/** 운알이 얼굴 (배경 동그라미 없이 마스코트만) */
export function CounselorAvatar() {
  return (
    <View style={s.avatar} accessibilityLabel="운알이">
      <Image source={require('../../../assets/figma/consult/counselor-mascot.webp')} style={s.avatarImg} contentFit="contain" />
    </View>
  );
}

/** 운알이가 하는 말 묶음 — 왼쪽에 얼굴, 오른쪽에 내용. note: 시각 옆에 붙이는 한마디 (운알톡: 무료 · -3알) */
export function Counselor({ children, at, note }: { children: React.ReactNode; at?: string | null; note?: string | null }) {
  // 답이 써질 때(Stream 안)는 말풍선이 차례대로 나타나고 안의 글이 이어서 써진다
  return (
    <StreamBlock>
      <View style={s.counselor}>
        <CounselorAvatar />
        <View style={{ flex: 1, gap: 8 }}>
          {children}
          {at || note ? <Text style={[s.time, { alignSelf: 'flex-start' }]}>{[at ? kstHM(at) : null, note].filter(Boolean).join(' · ')}</Text> : null}
        </View>
      </View>
    </StreamBlock>
  );
}

/** 상담가 이름표 — 예전 이름(얼굴만 보여 준다) */
export function CounselorTag() {
  return <View style={{ marginTop: 24 }}><CounselorAvatar /></View>;
}

/** 답을 쓰는 동안 보여 줄 단계 문구 (몇 초마다 넘어가고 마지막에서 멈춘다) */
export const STAGES = {
  first: ['고민을 읽고 있어요…', '사주를 펼쳐 보고 있어요…', '이번 달 기운을 살피는 중이에요…', '답을 정리하고 있어요…'],
  rest: ['사주로 본 나를 풀어 보고 있어요…', '앞으로 3개월 흐름을 보는 중이에요…', '행동하기 좋은 날을 고르고 있어요…', '거의 다 됐어요…'],
  reply: ['질문을 읽고 있어요…', '사주를 다시 보며 답을 쓰고 있어요…'],
  /** 운알톡 가벼운 대화 */
  chat: ['운알이가 읽고 있어요…', '운알이가 답을 쓰고 있어요…'],
};
const STAGE_MS = 3500;

function Typing({ stages }: { stages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI(n => Math.min(n + 1, stages.length - 1)), STAGE_MS);
    return () => clearInterval(t);
  }, [stages]);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <ActivityIndicator size="small" color={colors.purple} />
      <Text style={[txt.small, { color: colors.inkSub }]} accessibilityLiveRegion="polite">{stages[i]}</Text>
    </View>
  );
}

/** 상담가의 답 (얼굴 + 글) · typing이면 단계 문구를 보여 주며 쓰는 중 */
export function ReplyBubble({ children, typing, at }: { children?: string; typing?: string[]; at?: string | null }) {
  return (
    <Counselor at={typing ? null : at}>
      {typing ? (
        <View style={s.typing}><Typing stages={typing} /></View>
      ) : (
        <StreamText style={s.replyText}>{children ?? ''}</StreamText>
      )}
    </Counselor>
  );
}

/** 이어 물어볼 질문 칩 */
export function SuggestionChips({ items, onPick, caption, onLayout }: { items: string[]; onPick(q: string): void; caption?: string; onLayout?: React.ComponentProps<typeof StreamBlock>['onLayout'] }) {
  if (!items.length) return null;
  return (
    <StreamBlock style={{ marginTop: 16 }} onLayout={onLayout}>
      {caption ? <Text style={[txt.caption, { textAlign: 'center' }]}>{caption}</Text> : null}
      <View style={s.counselor}>
        <CounselorAvatar />
        <View style={s.chips}>
          {items.map(q => (
            <PressableScale key={q} onPress={() => onPick(q)} style={s.chip} scaleTo={0.97} accessibilityLabel={`${q} 물어보기`}>
              <Text style={s.chipText}>{q}</Text>
            </PressableScale>
          ))}
        </View>
      </View>
    </StreamBlock>
  );
}

export const CRUSH_ITEM: Item = { ...ITEMS.crush(0, ''), key: 'crush:preview', title: '그 사람의 속마음' };

/** 고민 주제에 맞는 다음 리포트 — 서버 suggestedReport(consult-report.ts)와 같은 선택. 답변 아래에서 대화를 심층 리포트로 잇는다 */
export const TOPIC_REC: Record<ConsultCat, { key: string; title: string; desc: string; item: Item; to: [string, Record<string, unknown>?] }> = {
  love: { key: 'theme-love', title: '연애·결혼 운세로 더 깊이', desc: '연애 스타일 · 잘 맞는 사람 · 인연이 오는 해', item: ITEMS.theme('love'), to: ['Theme', { kind: 'love' }] },
  reunion: { key: 'crush', title: '그 사람의 속마음', desc: '궁합을 본 뒤 마음 온도 · 연락하기 좋은 날까지', item: CRUSH_ITEM, to: ['Compatibility'] },
  work: { key: 'theme-career', title: '직업·적성 운세로 더 깊이', desc: '맞는 일 · 커리어 상승기 · 이직 타이밍', item: ITEMS.theme('career'), to: ['Theme', { kind: 'career' }] },
  study: { key: 'theme-career', title: '직업·적성 운세로 더 깊이', desc: '맞는 일 · 커리어 상승기 · 진로 타이밍', item: ITEMS.theme('career'), to: ['Theme', { kind: 'career' }] },
  money: { key: 'theme-money', title: '재물 운세로 더 깊이', desc: '돈 버는 방식 · 재물이 모이는 시기', item: ITEMS.theme('money'), to: ['Theme', { kind: 'money' }] },
  people: { key: 'crush', title: '그 사람과의 궁합', desc: '생년월일만 넣으면 둘의 궁합 · 속마음까지', item: CRUSH_ITEM, to: ['Compatibility'] },
  family: { key: 'crush', title: '가족과의 궁합', desc: '생년월일만 넣으면 둘의 궁합과 잘 지내는 법', item: CRUSH_ITEM, to: ['Compatibility'] },
  crush: { key: 'crush', title: '그 사람의 속마음', desc: '궁합을 본 뒤 마음 온도 · 고백하기 좋은 날까지', item: CRUSH_ITEM, to: ['Compatibility'] },
  marriage: { key: 'spouse', title: '미래 배우자 리포트', desc: '어떤 사람을, 언제, 어디서 만나게 될까?', item: ITEMS.spouse(), to: ['Spouse'] },
  job: { key: 'lucky', title: '길일 찾기', desc: '면접 · 계약하기 좋은 날 TOP 5', item: ITEMS.lucky('interview', new Date().toISOString().slice(0, 10)), to: ['Lucky'] },
  business: { key: 'theme-money', title: '재물 운세로 더 깊이', desc: '돈 버는 방식 · 재물이 모이는 시기', item: ITEMS.theme('money'), to: ['Theme', { kind: 'money' }] },
  friend: { key: 'crush', title: '친구와의 궁합', desc: '생년월일만 넣으면 둘의 궁합과 잘 지내는 법', item: CRUSH_ITEM, to: ['Compatibility'] },
  children: { key: 'child', title: '우리 아이 사주', desc: '타고난 기질 · 재능 · 맞는 공부 방식 · 보호자와의 궁합', item: ITEMS.child(0, ''), to: ['Child'] },
  decision: { key: 'lucky', title: '길일 찾기', desc: '이사 · 계약 · 시작하기 좋은 날 TOP 5', item: ITEMS.lucky('move', new Date().toISOString().slice(0, 10)), to: ['Lucky'] },
  self: { key: 'life', title: '평생운 · 10년 대운', desc: '인생 그래프 · 황금기와 위기 · 앞으로 10년', item: ITEMS.life(), to: ['Life'] },
};

/** 운알톡이 대화 중 권하는 콘텐츠 (서버 turns[].suggest — consult-report.ts의 키). 문구는 고정 (토큰을 쓰지 않는다) */
export const REPORT_REC: Record<string, (typeof TOPIC_REC)[ConsultCat]> = {
  'theme:love': TOPIC_REC.love,
  'theme:money': TOPIC_REC.money,
  'theme:career': TOPIC_REC.work,
  crush: TOPIC_REC.crush,
  compat: TOPIC_REC.people,
  spouse: TOPIC_REC.marriage,
  child: TOPIC_REC.children,
  life: TOPIC_REC.self,
  manual: { key: 'manual', title: '내 설명서', desc: '지쳤을 때 · 서운할 때 · 부탁할 때 나를 대하는 법', item: ITEMS.manual(), to: ['Manual'] },
  lucky: TOPIC_REC.decision,
};

const s = StyleSheet.create({
  hist: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingVertical: 12, paddingLeft: 12, paddingRight: 16 },
  histLine: { borderTopWidth: 1, borderTopColor: colors.lineStrong },
  histT: { fontSize: 14, lineHeight: 17, fontWeight: '700', color: colors.ink, letterSpacing: -0.56 },
  histM: { fontSize: 11, lineHeight: 18, color: colors.inkMute, letterSpacing: -0.55 },
  mineWrap: { alignItems: 'flex-end', marginTop: 16, gap: 8 },
  mine: { maxWidth: '82%', padding: 12, borderRadius: 16, borderBottomRightRadius: 0, backgroundColor: colors.card },
  mineText: { ...sansW('500'), fontSize: 14, lineHeight: 22, color: isDark ? colors.ink : '#000000', letterSpacing: 0.1, opacity: 0.95 },
  time: { ...sansW('400'), fontSize: 12, lineHeight: 14, letterSpacing: 0, color: isDark ? colors.inkMute : '#808080' },
  // 384×343 그림을 30px 줄 높이에 맞춰 34×30.4로 (동그라미·배경 없이)
  avatar: { width: 34, height: 30.4 },
  avatarImg: { width: 34, height: 30.4 },
  counselor: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 20 },
  typing: { paddingTop: 4 },
  replyText: { ...sansW('400'), fontSize: 14, lineHeight: 24, color: colors.ink, letterSpacing: -0.7, marginRight: 5 },
  chips: { flex: 1, gap: 12, alignItems: 'flex-start' },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: colors.card },
  chipText: { fontSize: 14, fontWeight: '500', color: colors.ink, letterSpacing: -0.5 },
});
