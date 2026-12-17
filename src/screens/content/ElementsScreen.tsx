import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@/navigation/compat';
import { AskUnalCard } from '../../components/ContentHooks';
import ElementDiagram from '../../components/elements/ElementDiagram';
import FriendCompare from '../../components/FriendCompare';
import Icon from '../../components/Icon';
import LoadingScreen from '../../components/LoadingScreen';
import ProfileHintBubble from '../../components/premium/ProfileHintBubble';
import ProfileSwitch from '../../components/premium/ProfileSwitch';
import { QuickReadingLoader } from '../../components/premium/ReadingLoaders';
import Reveal from '../../components/Reveal';
import Screen, { TalkEnd } from '../../components/Screen';
import ShareActions from '../../components/ShareActions';
import { ShareIconButton } from '../../components/ShareCta';
import { ELEMENT_COLOR, ELEMENT_LEVEL_LABEL, ELEMENTS_TITLE } from '../../content/fiveElements';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { useSharedView } from '../../context/SharedViewContext';
import { useOpened } from '../../services/content/opened';
import { promosOf } from '../../services/promo/promos';
import { freeContentChatSource } from '../../services/server/consultApi';
import { type FiveElementRow, type FiveElements, useFiveElements } from '../../services/server/contentApi';
import { elementsSpec, josa } from '../../services/share/shareSpecs';
import { colors, isDark } from '../../theme/colors';
import { radius, sansW } from '../../theme/typography';
import { NeedBridge, SpouseHook, WorkHook } from './ElementsBridges';

const LOADING_MSGS = ['여덟 글자를 펼치고 있어요', '나무·불·흙·쇠·물을 세고 있어요', '많은 기운과 없는 기운을 살펴보고 있어요'];

/** 무료: 내 사주에 다섯 기운이 몇 개씩 있고 성격에 어떻게 드러나는지. 필요한 기운(용신)은 상세 사주로 잇는다 */
export default function ElementsScreen() {
  const { user: u, today } = useApp();
  const nav = useNavigation();
  const shared = !!useSharedView();
  const scope = useContentScope();
  const q = useFiveElements();
  const draw = useOpened('elements');
  const [drawn, setDrawn] = useState(false);
  // 처음 열 때는 잠깐 세는 화면을 보여 준 뒤 결과를 펼친다
  const pending = !!q.data && draw.ready && !draw.opened;
  const open = draw.open;
  useEffect(() => {
    if (!pending) return;
    const t = setTimeout(() => { setDrawn(true); open(); }, 2700);
    return () => clearTimeout(t);
  }, [pending, open]);
  if (!u) return null;
  if (pending) {
    return (
      <Screen title={ELEMENTS_TITLE} back scroll={false}>
        <QuickReadingLoader title={`${u.nickname}님의 사주에서\n다섯 기운을 세고 있어요`} messages={LOADING_MSGS} />
      </Screen>
    );
  }
  if (!q.data || !draw.ready) return <LoadingScreen title={ELEMENTS_TITLE} error={q.error} onRetry={q.refetch} />;
  const d = q.data;
  const spec = elementsSpec(u, d);
  const talk = freeContentChatSource('elements', ELEMENTS_TITLE, scope?.profileId ?? u.profileId);
  // 이어 보는 문구가 지금 고른 사람의 결과라서, 유료 화면도 그 사람 것으로 연다
  const P = promosOf(nav, today, scope?.profileId ?? undefined);
  const strong = d.strong.length ? d.strong : d.even ? [{ key: null, ...d.even }] : [];
  const hero = <Hero d={d} nickname={u.nickname} />;

  return (
    <Screen key="result" title={ELEMENTS_TITLE} back contentStyle={s.content} right={<ShareIconButton spec={spec} />} talk={talk}>
      <View style={{ zIndex: 10, marginBottom: 12 }}>
        <ProfileSwitch />
        <ProfileHintBubble text="프로필을 추가해서 다른 사람 것도 확인해 보세요" style={{ marginTop: 2 }} />
      </View>
      <FriendCompare route="Elements" spec={spec} />
      {drawn ? <Reveal>{hero}</Reveal> : hero}
      {!d.hasBirthTime ? (
        <View style={s.notice}>
          <Icon name="clock" size={16} color={colors.inkSub} />
          <Text style={s.noticeText}>태어난 시간을 몰라 여섯 글자로 셌어요. 시간을 알면 두 글자가 더해져요.</Text>
        </View>
      ) : null}

      <Section title="나의 오행 살펴보기" />
      <View style={s.rows}>
        {d.elements.map((e, i) => <ElementRow key={e.key} e={e} last={i === d.elements.length - 1} />)}
      </View>

      <Section title="오행으로 보는 나" />
      {strong.map((x, i) => (
        <TraitCard key={x.title} tag={x.key ? tagOf(d, x.key) : null} color={x.key ? ELEMENT_COLOR[x.key] : colors.purpleSoft}
          title={x.title} parts={[['빛날 때', x.shines], [x.key ? '지나칠 때' : '아쉬울 때', x.over]]} first={i === 0}>
          {!shared && i === strong.length - 1 ? <WorkHook promo={P['theme-career']} color={x.key ? ELEMENT_COLOR[x.key] : colors.purpleSoft} /> : null}
        </TraitCard>
      ))}
      {shared ? null : (
        <AskUnalCard screen="elements" source={talk} sub="내 다섯 기운을 기억하고 답해 줘요" questions={questionsOf(d)} />
      )}

      <Section title={d.missing.length ? '나에게 부족한 기운' : '빠진 기운이 없는 사주'} />
      {d.missing.map((x, i) => (
        <TraitCard key={x.key} tag={tagOf(d, x.key)} color={ELEMENT_COLOR[x.key]}
          title={x.title} parts={[['티가 나는 순간', x.shows], ['그래서 좋은 점', x.bright]]} first={i === 0}>
          {!shared && i === d.missing.length - 1 ? <SpouseHook data={d} promo={P.spouse} color={ELEMENT_COLOR[x.key]} /> : null}
        </TraitCard>
      ))}
      {!d.missing.length ? (
        <View style={s.card}>
          <Text style={s.cardTitle}>다섯 기운이 하나씩은 다 있어요</Text>
          <Text style={[s.body, { marginTop: 6 }]}>꼭 하나씩 다 갖춘 사주가 흔하지는 않아요. 어떤 일이 닥쳐도 꺼내 쓸 카드가 한 장씩은 있는 셈이에요.</Text>
          {shared ? null : <SpouseHook data={d} promo={P.spouse} color={colors.purpleSoft} />}
        </View>
      ) : null}

      {/* 여기까지 읽으면 남는 물음: 그래서 뭘 채워야 하지? */}
      {shared ? null : <NeedBridge data={d} promo={P.sajuDeep} />}
      <TalkEnd />

      <ShareActions spec={spec} title="그 사람은 어떤 기운이 많을까?" sub="내 오행을 보내고, 상대의 오행도 받아 보세요" pose="question" outlined marginTop={16} />
    </Screen>
  );
}

const rowOf = (d: FiveElements, key: FiveElementRow['key']) => d.elements.find(e => e.key === key)!;
/** 불 3개 · 물 없음 */
const tagOf = (d: FiveElements, key: FiveElementRow['key']) => { const e = rowOf(d, key); return e.count ? `${e.name} ${e.count}개` : `${e.name} 없음`; };

/** 운알이에게 이어서 물어볼 만한 것 — 내 결과에 있는 기운으로 */
function questionsOf(d: FiveElements): string[] {
  const many = d.strong[0] && rowOf(d, d.strong[0].key).name;
  const none = d.missing[0] && rowOf(d, d.missing[0].key).name;
  return [
    many ? `${many}${josa(many, '이', '가')} 많은 나는 어떤 사람이랑 잘 맞아?` : '이렇게 고른 나는 어떤 사람이랑 잘 맞아?',
    none ? `${none}${josa(none, '이', '가')} 없으면 살면서 뭐가 불편해?` : '빠진 기운이 없으면 어떤 점이 좋아?',
    '요즘 자꾸 지치는 게 내 기운 때문일까?',
  ];
}

function Hero({ d, nickname }: { d: FiveElements; nickname: string }) {
  return (
    <LinearGradient colors={['#1B2450', '#0C1130']} style={s.hero}>
      <Text style={s.eyebrow}>{nickname}님은</Text>
      <Text accessibilityRole="header" style={s.heroTitle}>{d.title}</Text>
      {/* 다른 프로필을 고르면 그림도 처음부터 */}
      <ElementDiagram key={`${nickname}:${d.me.name}:${d.title}`} elements={d.elements} me={d.me} caption={`나를 나타내는 글자는 ${d.me.name}, ${d.me.core}이 바탕이에요`} />
    </LinearGradient>
  );
}

/** 막대 한 칸이 글자 하나 — 다섯 개부터는 다 찬 것으로 */
const CELLS = [1, 2, 3, 4, 5];
function ElementRow({ e, last }: { e: FiveElementRow; last: boolean }) {
  const color = ELEMENT_COLOR[e.key];
  return (
    <View style={[s.row, !last && s.rowLine]} accessible accessibilityLabel={`${e.name}, ${e.keyword}, ${e.count}개, ${ELEMENT_LEVEL_LABEL[e.level]}. ${e.line}`}>
      <View style={s.rowHead}>
        <View style={[s.dot, { backgroundColor: color }]} />
        <Text style={s.rowName}>{e.name}</Text>
        <Text style={s.rowKeyword} numberOfLines={1}>{e.label} · {e.keyword}</Text>
        <View style={s.cells}>
          {CELLS.map(n => <View key={n} style={[s.cell, n <= e.count && { backgroundColor: color }]} />)}
        </View>
        <Text style={[s.level, { color }]}>{ELEMENT_LEVEL_LABEL[e.level]}</Text>
      </View>
      <Text style={[s.body, { marginTop: 4 }]}>{e.line}</Text>
    </View>
  );
}

function TraitCard({ tag, color, title, parts, first, children }: {
  tag: string | null; color: string; title: string; parts: [string, string][]; first: boolean; children?: React.ReactNode;
}) {
  return (
    <View style={[s.card, !first && { marginTop: 12 }]}>
      <View style={s.cardHead}>
        <Text accessibilityRole="header" style={[s.cardTitle, { flexShrink: 1 }]}>{title}</Text>
        {tag ? <View style={[s.tag, { borderColor: color }]}><Text style={[s.tagText, { color }]}>{tag}</Text></View> : null}
      </View>
      {parts.map(([label, text]) => (
        <View key={label} style={{ marginTop: 10 }}>
          <Text style={[s.partLabel, { color }]}>{label}</Text>
          <Text style={[s.body, { marginTop: 2 }]}>{text}</Text>
        </View>
      ))}
      {children}
    </View>
  );
}

function Section({ title }: { title: string }) {
  return <Text accessibilityRole="header" style={s.section}>{title}</Text>;
}

const INK = isDark ? colors.ink : '#222222';
const LINE = isDark ? colors.line : '#E8E8E8';
const TIGHT = Platform.OS === 'android' ? { includeFontPadding: false } : {};
const s = StyleSheet.create({
  content: { paddingTop: 0, paddingBottom: 60 },
  hero: { paddingTop: 32, paddingBottom: 18, paddingHorizontal: 16, borderRadius: radius.lg, overflow: 'hidden' },
  eyebrow: { ...sansW('400'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: '#B9C3E0', textAlign: 'center', ...TIGHT },
  heroTitle: { ...sansW('700'), fontSize: 22, lineHeight: 30, letterSpacing: -1.1, color: '#FFFFFF', textAlign: 'center', marginTop: 2, marginBottom: 6, ...TIGHT },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, paddingHorizontal: 4 },
  noticeText: { ...sansW('400'), flex: 1, fontSize: 12.5, lineHeight: 18, letterSpacing: -0.5, color: colors.inkSub, ...TIGHT },

  section: { ...sansW('800'), fontSize: 16, lineHeight: 19, letterSpacing: -0.64, color: INK, marginTop: 32, marginBottom: 16, ...TIGHT },
  rows: { borderRadius: radius.lg, borderWidth: 1, borderColor: LINE, overflow: 'hidden' },
  row: { paddingHorizontal: 16, paddingVertical: 12 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: LINE },
  rowHead: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  rowName: { ...sansW('700'), fontSize: 14, lineHeight: 18, letterSpacing: -0.56, color: INK, ...TIGHT },
  rowKeyword: { ...sansW('400'), flex: 1, fontSize: 12, lineHeight: 16, letterSpacing: -0.5, color: colors.inkMute, marginLeft: 6, ...TIGHT },
  cells: { flexDirection: 'row', gap: 3, marginLeft: 8 },
  cell: { width: 9, height: 9, borderRadius: 2.5, backgroundColor: isDark ? colors.lineStrong : '#E6E9EF' },
  level: { ...sansW('600'), width: 50, fontSize: 12, lineHeight: 16, letterSpacing: -0.5, textAlign: 'right', ...TIGHT },
  body: { ...sansW('400'), fontSize: 13, lineHeight: 20, letterSpacing: -0.6, color: isDark ? colors.ink : '#333333', ...TIGHT },

  card: { padding: 16, borderRadius: radius.lg, backgroundColor: colors.card },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { ...sansW('700'), fontSize: 15, lineHeight: 20, letterSpacing: -0.6, color: INK, ...TIGHT },
  tag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.pill, borderWidth: 1 },
  tagText: { ...sansW('600'), fontSize: 11.5, lineHeight: 15, letterSpacing: -0.4, ...TIGHT },
  partLabel: { ...sansW('600'), fontSize: 12, lineHeight: 16, letterSpacing: -0.5, ...TIGHT },
});
