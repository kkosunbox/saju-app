import React, { useRef, useState } from 'react';
import { StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@/navigation/compat';
import Screen from '../../components/Screen';
import Card from '../../components/Card';
import ScoreBar from '../../components/ScoreBar';
import PressableScale from '../../components/PressableScale';
import ShareActions from '../../components/ShareActions';
import { Logo } from '../../components/Mascot';
import { ShareIconButton } from '../../components/ShareCta';
import ProfileSwitch from '../../components/premium/ProfileSwitch';
import { SubHead } from '../../components/premium/Kit';
import { useApp } from '../../context/AppContext';
import { useFreeContent } from '../../services/server/contentApi';
import LoadingScreen from '../../components/LoadingScreen';
import { MBTI_INFO } from '../../data/mbtiData';
import { colors } from '../../theme/colors';
import { radius, sansW, txt } from '../../theme/typography';
import { mbtiSpec } from '../../services/share/shareSpecs';
import FriendCompare from '../../components/FriendCompare';
import MbtiDeck from '../../components/MbtiDeck';
import MbtiArt from '../../components/MbtiArt';
import MbtiScoreRing from '../../components/MbtiScoreRing';
import Reveal from '../../components/Reveal';
import { useOpened } from '../../services/content/opened';
import { AskUnalCard, HookLink, manualHook, type Hook } from '../../components/ContentHooks';
import { useContentScope } from '../../context/ContentScopeContext';
import { useSharedView } from '../../context/SharedViewContext';
import { freeContentChatSource } from '../../services/server/consultApi';
import type { SpousePreview } from '../../types/premium';
import { promosOf } from '../../services/promo/promos';

const LIME = '#DFEEA5';
const HERO_BG = require('../../../assets/figma/mbti/hero.webp');

/** 무료: 나와 가장 잘 맞는 MBTI */
export default function MbtiMatchScreen() {
  const nav = useNavigation();
  const { user: u, today } = useApp();
  const card = useRef<ViewInstance>(null);
  const [showAll, setShowAll] = useState(false);
  const scope = useContentScope();
  const shared = !!useSharedView();
  const q = useFreeContent('mbti-match');
  const draw = useOpened('mbti-match');
  const [drawn, setDrawn] = useState(false);
  if (!u) return null;
  if (!q.data || !draw.ready) return <LoadingScreen title={TITLE} error={q.error} onRetry={q.refetch} />;
  const { best, worst, all } = q.data;
  const top = best[0];
  const promos = promosOf(nav, today, scope?.profileId ?? undefined);
  const talk = freeContentChatSource('mbti-match', TITLE, scope?.profileId);
  // 공유 링크로 연 화면에는 이어 보기를 두지 않는다
  const hook = (node: React.ReactNode) => (shared ? null : node);

  const wrap = (node: React.ReactNode) => (drawn ? <Reveal>{node}</Reveal> : node);
  // 처음엔 엎어 둔 16장 — 다 뒤집히면 결과 화면
  if (!draw.opened) {
    return (
      <Screen title={TITLE} back>
        {/* 누구 것을 볼지 — 다른 콘텐츠와 같은 프로필 선택 (메인 오늘의 운세 선택과는 따로) */}
        <ProfileSwitch style={{ marginBottom: 12 }} />
        <Text style={[txt.title, { marginTop: 8 }]}>16가지 MBTI 중{'\n'}{u.nickname}님의 찰떡은?</Text>
        <Text style={[txt.small, { marginTop: 8, marginBottom: 24 }]}>{u.mbti}인 나와의 궁합 점수 순서대로 카드가 뒤집혀요</Text>
        <MbtiDeck all={all} top={top.type} onDone={() => { setDrawn(true); draw.open(); }} />
      </Screen>
    );
  }

  return (
    <Screen title={TITLE} back talk={shared ? undefined : talk} right={<ShareIconButton spec={mbtiSpec(u, q.data)} />}>
      <ProfileSwitch style={{ marginBottom: 12 }} />
      <FriendCompare route="MbtiMatch" spec={mbtiSpec(u, q.data)} />
      {/* 결과 카드 */}
      {wrap(
      <View ref={card} collapsable={false} style={s.card}>
        <Image source={HERO_BG} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
        <View style={s.cardLogo}><Logo height={30} /></View>
        <Text style={s.eyebrow}>{u.nickname}님의 찰떡 MBTI는</Text>
        <View style={s.pair}>
          <View style={s.pairCell}>
            <MbtiArt type={u.mbti} size={80} />
            <Text style={s.pairType}>{u.mbti}</Text>
          </View>
          <MbtiScoreRing score={top.score} style={{ marginTop: 13 }} />
          <View style={s.pairCell}>
            <MbtiArt type={top.type} size={80} />
            <Text style={s.pairType}>{top.type}</Text>
          </View>
        </View>
        <Text style={s.reason}>{top.reason}</Text>
      </View>
      )}
      <View style={s.rankRow}>
        {best.slice(1).map((b, i) => (
          <View key={b.type} style={s.rankCell}>
            <Text style={s.rankNo}>{i + 2}위</Text>
            <Text style={s.rankType}>{b.type}</Text>
          </View>
        ))}
        <View style={s.rankCell}>
          <Text style={[s.rankNo, { color: colors.love }]}>조심</Text>
          <Text style={[s.rankType, { color: colors.love }]}>{worst.type}</Text>
        </View>
      </View>
      <ShareActions spec={mbtiSpec(u, q.data)} title="나의 찰떡 MBTI를 공유해 볼까요?" sub="친구와 내가 서로 찰떡인지 확인해 보세요" />

      <SubHead title="TOP3 찰떡궁합" caption="함께하면 서로를 빛내주는 성향" />
      <View style={{ gap: 12 }}>
        {best.map((b, i) => (
          <Card key={b.type} style={{ padding: 16 }}>
            <View style={s.between}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={[s.medal, i === 0 && { backgroundColor: colors.navy }]}><Text style={[s.medalText, i === 0 && { color: LIME }]}>{i + 1}</Text></View>
                <Text style={s.topType}>{b.type}</Text>
                <Text style={txt.small}>{b.nickname}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={txt.small}>궁합점수</Text>
                <Text style={s.topScore}>{b.score}</Text>
              </View>
            </View>
            <Text style={[txt.small, { marginTop: 12 }]}>{b.reason}</Text>
            <Text style={s.together}>함께라면 · {b.together}</Text>
          </Card>
        ))}
      </View>
      {hook(<HookLink screen={SCREEN} promo={promos.spouse} track="spouse:top" color={colors.mbti} hook={spouseHook} variant="card" />)}

      <SubHead title="조금 노력이 필요한 사이" />
      <Card>
        <View style={s.between}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <MbtiArt type={worst.type} size={36} />
            <Text style={s.topType}>{worst.type} <Text style={txt.small}>{worst.nickname}</Text></Text>
          </View>
          <Text style={[s.topScore, { color: colors.inkMute }]}>{worst.score}</Text>
        </View>
        <Text style={[txt.body, { marginTop: 8, fontSize: 14 }]}>보는 방식이 많이 달라 오해가 생기기 쉬워요. 대신 서로의 다름을 인정하면 가장 크게 배우는 사이이기도 해요. {u.mbti}인 내가 &apos;{MBTI_INFO[u.mbti].watch}&apos;만 조심하면 충분해요.</Text>
        {hook(<HookLink screen={SCREEN} promo={promos.crush} track="crush:worst" color={colors.mbti} hook={() => worstHook(worst.type)} />)}
      </Card>
      {hook(<AskUnalCard screen={SCREEN} source={talk} sub={`${u.mbti}의 찰떡 · 노력이 필요한 유형을 기억하고 답해 줘요`} questions={[
        // MBTI는 모두 J · P(제이 · 피)로 끝나서 늘 '랑'
        `${worst.type}랑은 어떻게 지내면 좋아?`,
        `${top.type}인 사람한테는 어떻게 다가가면 좋아?`,
        '사주로 보면 나랑 잘 맞는 사람은 어떤 사람이야?',
      ]} />)}

      <SubHead title="16가지 MBTI 궁합 순위" />
      <Card style={{ gap: 12 }}>
        {(showAll ? all : all.slice(0, 6)).map(m => (
          <View key={m.type} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ width: 44, fontSize: 14, fontWeight: '700', color: m.type === u.mbti ? colors.purpleSoft : colors.ink }}>{m.type}</Text>
            <View style={{ flex: 1 }}><ScoreBar value={m.score} color={m.score >= 85 ? colors.accent : colors.purpleSoft} track={colors.lineStrong} /></View>
            <Text style={{ width: 26, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.inkSub }}>{m.score}</Text>
          </View>
        ))}
        <PressableScale onPress={() => setShowAll(v => !v)} hitSlop={8}><Text style={s.more}>{showAll ? '접기' : '전체 16개 보기'}</Text></PressableScale>
      </Card>

      {hook(<HookLink screen={SCREEN} promo={promos.manual} track="manual:end" color={colors.mbti} hook={manualHook} variant="card" />)}

      <Text style={[txt.caption, { textAlign: 'center', marginTop: 24 }]}>MBTI 궁합은 재미로 보는 성향 조합이에요.</Text>
    </Screen>
  );
}

const TITLE = '찰떡 MBTI';
const SCREEN = 'mbti_match';

/* MBTI 궁합에서 실제 사람 · 실제 짝으로 — 사주로만 볼 수 있는 것을 물음으로 남긴다 */
const spouseHook = (x?: unknown): Hook => {
  const p = x as SpousePreview | undefined;
  return p?.headline
    ? { pre: '내 짝은 ', em: p.headline, title: `${euro(p.headline)} 그려져요`, sub: '그 사람을 언제, 어디서 만나게 될까요?' }
    : { title: '내 사주가 그리는 배우자는 어떤 사람일까요?', sub: '미래 배우자의 성격과 만나는 때를 볼 수 있어요' };
};
/** '으로/로' — 받침이 없거나 ㄹ이면 '로' */
const euro = (w: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 && c % 28 !== 8 ? '으로' : '로'; };
const worstHook = (type: string): Hook => ({ title: `주변에 ${type}인 사람이 있다면?`, sub: '두 사람의 사주로 그 사람의 마음 온도를 볼 수 있어요' });

const s = StyleSheet.create({
  // 피그마 482:1517 — 327×219, 밤하늘 구름 배경
  card: { backgroundColor: colors.heroBg, borderRadius: radius.lg, paddingTop: 20, paddingBottom: 16, overflow: 'hidden' },
  // 피그마 흰 로고 36×20 (말풍선 포함) — Logo 상자(65:55)로는 높이 30
  cardLogo: { position: 'absolute', left: 12, top: 2 },
  eyebrow: { ...sansW('400'), color: '#DDDDDD', fontSize: 13, lineHeight: 18, letterSpacing: -0.65, textAlign: 'center' },
  pair: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 28, marginTop: 10 },
  pairCell: { width: 80, alignItems: 'center' },
  pairType: { ...sansW('600'), color: colors.white, fontSize: 20, lineHeight: 24, letterSpacing: -1, marginTop: 1 },
  reason: { ...sansW('500'), color: colors.white, fontSize: 13, lineHeight: 18, letterSpacing: -0.65, textAlign: 'center', alignSelf: 'center', maxWidth: 240, marginTop: 14 },
  rankRow: { flexDirection: 'row', marginTop: 19, paddingTop: 12, paddingBottom: 14, paddingHorizontal: 12, borderRadius: radius.lg, backgroundColor: colors.card },
  rankCell: { flex: 1, alignItems: 'center', gap: 4 },
  rankNo: { ...sansW('600'), color: colors.inkMute, fontSize: 13, lineHeight: 18, letterSpacing: -0.65 },
  rankType: { ...sansW('600'), color: colors.ink, fontSize: 20, lineHeight: 24, letterSpacing: -1 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  medal: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  medalText: { ...sansW('700'), fontSize: 16, lineHeight: 19, letterSpacing: -0.64, color: colors.inkSub },
  topType: { fontSize: 20, fontWeight: '600', color: colors.ink, letterSpacing: -1 },
  topScore: { fontSize: 16, fontWeight: '700', color: colors.ink, letterSpacing: -0.6 },
  together: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: colors.mbti, letterSpacing: -0.6, marginTop: 8 },
  more: { fontSize: 13, color: colors.purpleSoft, fontWeight: '600', textAlign: 'center' },
});
