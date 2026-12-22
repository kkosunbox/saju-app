import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { Image as AssetImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import Screen from '../../components/Screen';
import Icon from '../../components/Icon';
import { ShareIconButton } from '../../components/ShareCta';
import ProfileSwitch from '../../components/premium/ProfileSwitch';
import ShareActions from '../../components/ShareActions';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { usePremium } from '../../context/PremiumContext';
import { useFreeContent } from '../../services/server/contentApi';
import LoadingScreen from '../../components/LoadingScreen';
import { formatKoreanDate } from '../../utils/date';
import { sansW, txt } from '../../theme/typography';
import { colors } from '../../theme/colors';
import { talismanSpec } from '../../services/share/shareSpecs';
import { shareLink, appUrl, copyText } from '../../services/share/linkShare';
import { WebCard, canvasToCard, shareCardImage } from '../../services/shareService';
import { shareContentOf, trackLinkShare, trackShare } from '../../services/share/trackShare';
import TalismanPaper, { GiftTalismanPaper, PAPER_H as H, PAPER_W as W, giftPaperDrawing, todayPaperDrawing } from '../../components/TalismanPaper';
import { PaperDrawing, drawPaperCanvas } from '../../components/talismanPaperCanvas';
import FriendCompare from '../../components/FriendCompare';
import ScratchCover from '../../components/ScratchCover';
import PrimaryButton from '../../components/PrimaryButton';
import PressableScale from '../../components/PressableScale';
import Segmented from '../../components/Segmented';
import TextField from '../../components/TextField';
import { GIFT_TALISMANS } from '../../content/giftTalismans';
import { useOpened } from '../../services/content/opened';
import PromoSlot from '../../components/PromoSlot';
import { useNavigation } from '@/navigation/compat';
import { promosOf, type Promo, type PromoKey } from '../../services/promo/promos';

const LUCK_ICONS = {
  color: require('../../../assets/figma/talisman/color.svg'),
  number: require('../../../assets/figma/talisman/number.svg'),
  time: require('../../../assets/figma/talisman/time.svg'),
};

type Tab = 'mine' | 'gift';
const TABS: { key: Tab; label: string }[] = [{ key: 'mine', label: '오늘 나의 부적' }, { key: 'gift', label: '부적 선물하기' }];
const GIFT_FILE = 'woonpick-talisman-gift';
const EFFECT = '효력은 오늘 자정까지 지속되어요.';

/** 웹: 부적 종이를 html2canvas 없이 캔버스에 직접 그려 PNG로 (흐림 · 사파리 한자 깨짐 방지) */
const paperCard = async (drawing: PaperDrawing, file: string) => canvasToCard(await drawPaperCanvas(drawing), file);

/**
 * 웹은 부적을 미리 그려 둔다 — 누른 뒤에 그리면 iOS 사파리가 공유(사진첩 저장)를 막는다.
 * 부적을 고르거나 이름을 치는 중에는 그리지 않고 손을 멈춘 뒤 한 번만 그린다.
 */
const PREPARE_DELAY = 800;
function usePreparedCard(drawing: PaperDrawing | null, ready: boolean, file: string, key: string) {
  const prepared = useRef<WebCard | null>(null);
  const latest = useRef(drawing);
  latest.current = drawing;
  useEffect(() => {
    if (Platform.OS !== 'web' || !ready || !latest.current) return;
    let alive = true;
    const d = latest.current;
    const t = setTimeout(() => {
      paperCard(d, file).then(c => { if (alive) prepared.current = c; }).catch(e => console.warn('[talisman] draw failed', e));
    }, PREPARE_DELAY);
    return () => { alive = false; clearTimeout(t); prepared.current = null; };
  }, [ready, key, file]);
  /** 미리 그린 게 없으면(손을 멈추자마자 누른 경우) 지금 그린다 */
  const get = async () => prepared.current ?? (Platform.OS === 'web' && latest.current ? paperCard(latest.current, file).catch(() => null) : null);
  return { ref: prepared, get };
}

/** 무료: 매일 바뀌는 오늘의 부적 + 친구에게 보내는 선물 부적 */
export default function TalismanScreen() {
  const { user: u, today } = useApp();
  const nav = useNavigation();
  const profileId = useContentScope()?.profileId ?? undefined;
  const { toast, rewardShare } = usePremium();
  const card = useRef<ViewInstance>(null);
  const giftCard = useRef<ViewInstance>(null);
  const q = useFreeContent('talisman');
  const draw = useOpened('talisman');
  const [tab, setTab] = useState<Tab>('mine');
  const [revealDay, setRevealDay] = useState<string | null>(null);
  const [scratching, setScratching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [paperReady, setPaperReady] = useState(false);
  const [giftKey, setGiftKey] = useState(GIFT_TALISMANS[0].key);
  const [giftReady, setGiftReady] = useState(false);
  const [to, setTo] = useState('');
  const [showFrom, setShowFrom] = useState(true);
  const opened = draw.ready && draw.opened;
  const gift = GIFT_TALISMANS.find(g => g.key === giftKey) ?? GIFT_TALISMANS[0];
  const receiver = to.trim();
  const fromName = showFrom ? u?.nickname ?? '' : '';
  const preparedMine = usePreparedCard(q.data && u ? todayPaperDrawing({ hanja: q.data.hanja, mantra: q.data.mantra, keyword: q.data.keyword, nickname: u.nickname }, today) : null,
    tab === 'mine' && opened && paperReady, 'woonpick-talisman', `${q.data?.hanja}|${q.data?.mantra}|${q.data?.keyword}|${u?.nickname}|${today}`);
  const preparedGift = usePreparedCard(giftPaperDrawing(gift, receiver, fromName, today), tab === 'gift' && giftReady, GIFT_FILE, `${giftKey}|${receiver}|${today}|${fromName}`);
  if (!u) return null;
  if (!q.data) return <LoadingScreen title="오늘의 부적" error={q.error} onRetry={q.refetch} />;
  const t = q.data;
  const sealed = !opened;
  const spec = talismanSpec(u, t);
  const mine = tab === 'mine';
  const canSave = mine ? !sealed && paperReady : giftReady;

  const switchTab = (next: Tab) => {
    // 탭을 바꾸면 그 탭의 종이를 새로 그리므로 그림이 다시 뜰 때까지 기다린다
    setPaperReady(false);
    setGiftReady(false);
    setTab(next);
  };
  const pickGift = (key: string) => {
    if (key === giftKey) return;
    setGiftReady(false);
    setGiftKey(key);
  };
  const save = async () => {
    if (!canSave || busy) return;
    setBusy(true);
    try {
      const result = await shareCardImage(mine ? card : giftCard, {
        file: mine ? spec.file : GIFT_FILE, mode: 'save', aspectRatio: W / H, prepared: await (mine ? preparedMine : preparedGift).get(),
      });
      // iOS 웹은 공유 시트의 '이미지 저장'으로 저장해서 'shared'로 끝난다
      if (result === 'saved' || result === 'shared') trackShare(shareContentOf(mine ? spec.file : GIFT_FILE), 'card', 'save');
      if (result === 'saved') toast('부적 이미지를 저장했어요');
    } finally {
      setBusy(false);
    }
  };
  // 보내는 사람을 숨기면 공유 문구에도 이름을 쓰지 않는다
  const giftText = () => {
    const head = showFrom ? `${u.nickname}님이 ${receiver ? `${receiver}님에게 ` : ''}${gift.label}의 부적을 보냈어요.` : `${receiver ? `${receiver}님에게 ` : ''}${gift.label}의 부적이 도착했어요.`;
    return `${head}\n"${gift.wish}"\n나의 오늘 부적도 받아 보세요.`;
  };
  // 웹: PC 공유 시트는 이미지만 넘기니(shareService 참고) 문구·링크는 따로 복사해 붙여 넣게 한다
  const copyGiftLink = async () => {
    const copied = await copyText(`${giftText()}\n${appUrl()}`);
    if (copied) trackShare(shareContentOf(GIFT_FILE), 'link', 'copy');
    toast(copied ? '문구와 링크를 복사했어요' : '복사하지 못했어요');
  };
  // 부적 이미지와 함께 운픽으로 들어오는 링크를 보낸다 — 이미지 공유가 안 되는 브라우저는 링크만
  const sendGift = async () => {
    if (!giftReady || busy) return;
    setBusy(true);
    try {
      const text = giftText();
      const result = await shareCardImage(giftCard, { file: GIFT_FILE, text, url: appUrl(), mode: 'share', fallback: 'none', aspectRatio: W / H, prepared: await preparedGift.get() });
      if (result === 'shared') {
        trackShare(shareContentOf(GIFT_FILE), 'card', 'send');
        void rewardShare(GIFT_FILE);
      } else if (result === 'saved') trackShare(shareContentOf(GIFT_FILE), 'card', 'save'); // 저장으로 끝난 경우는 보상 없음
      if (result === 'unsupported') {
        const r = await shareLink(text);
        trackLinkShare(shareContentOf(GIFT_FILE), 'link', r);
        if (r === 'copied') toast('링크를 복사했어요.');
        if (r === 'shared') void rewardShare(GIFT_FILE); // 복사만 한 경우는 보상 없음
      }
    } finally {
      setBusy(false);
    }
  };
  const luck = [
    ['color', '행운의 색', t.color],
    ['number', '행운의 숫자', String(t.number)],
    ['time', '행운의 시간', t.time.replace('~', ' – ')],
  ] as const;

  return (
    <Screen
      title="오늘의 부적" titleStyle={s.screenTitle} back scrollEnabled={!scratching}
      contentStyle={s.content}
      right={mine ? (!sealed ? <ShareIconButton spec={spec} /> : undefined) : canSave || busy ? (
        <PressableScale onPress={sendGift} disabled={busy} style={s.save} accessibilityLabel="선물 부적 공유하기" accessibilityState={{ disabled: busy, busy }}>
          {busy ? <ActivityIndicator size="small" color={colors.ink} /> : <Icon name="external" size={24} strokeWidth={2} color={colors.ink} />}
        </PressableScale>
      ) : undefined}
      footer={mine ? undefined : (
        <View style={s.footer}>
          <PressableScale onPress={save} disabled={!giftReady || busy} style={[s.footBtn, Platform.OS === 'web' ? s.footCopy : s.footSave]} scaleTo={0.96} accessibilityLabel="선물 부적 이미지 저장">
            <Icon name="download" size={16} strokeWidth={1.95} color={colors.ink} />
            <Text style={[s.footText, { color: colors.ink }]}>이미지 저장</Text>
          </PressableScale>
          {Platform.OS === 'web' && (
            <PressableScale onPress={copyGiftLink} disabled={busy} style={[s.footBtn, s.footCopy]} scaleTo={0.96} accessibilityLabel="부적 문구와 링크 복사">
              <Icon name="copy" size={16} strokeWidth={1.95} color={colors.ink} />
              <Text style={[s.footText, { color: colors.ink }]}>링크 복사</Text>
            </PressableScale>
          )}
          <PressableScale onPress={sendGift} disabled={!giftReady || busy} style={[s.footBtn, s.footSend]} scaleTo={0.96} haptic accessibilityLabel="부적 보내기">
            <Text style={[s.footText, { color: colors.white }]} numberOfLines={1}>부적 보내기</Text>
          </PressableScale>
        </View>
      )}
    >
      {/* 누구의 부적을 볼지 — 다른 콘텐츠와 같은 프로필 선택 (탭 위) */}
      <ProfileSwitch style={{ marginBottom: 12 }} />
      <Segmented<Tab> variant="figma" options={TABS} value={tab} onChange={switchTab} />
      {mine ? <>
        {sealed ? null : <View style={s.compare}><FriendCompare route="Talisman" spec={spec} /></View>}
        <View style={[s.frame, { opacity: draw.ready ? 1 : 0 }]}>
          <LinearGradient colors={['#FFD277', '#FDFCF5', '#FFE399']} locations={[0.21, 0.56, 0.96]} start={{ x: 0.85, y: 0 }} end={{ x: 0.15, y: 1 }} style={s.frameBg} />
          <AssetImage source={require('../../../assets/figma/talisman/mascot.webp')} style={s.mascot} contentFit="contain" accessible={false} />
          <Svg width={12} height={30} style={s.tail} pointerEvents="none">
            <Path d="M10 17.4C7.5 15.1 2.2 14.5 0 14.5C2 12.2 6.2 11.3 10 11.1L12 11V18Z" fill="#FFFFFF" />
          </Svg>
          <View style={s.bubble}>
            <Text style={s.bubbleText}>
              {u.nickname}님,{'\n'}
              {sealed ? '오늘의 부적을 긁어 열어 보세요!' : <>오늘은 <Text style={s.bubbleStrong}>{t.keyword} ({t.hanja})</Text> 부적이 딱이에요!</>}
            </Text>
          </View>
          <View style={s.paperWrap}>
            <TalismanPaper ref={card} data={{ hanja: t.hanja, mantra: t.mantra, keyword: t.keyword, nickname: u.nickname }} today={today} onLoad={() => setPaperReady(true)} />
            {sealed ? <ScratchCover key={today} width={W} height={H} radius={32} title="오늘의 부적" hint="손가락으로 금박을 긁어 보세요" reveal={revealDay === today} onDone={draw.open} onScratching={setScratching} /> : null}
          </View>
        </View>
        {sealed ? (
          <>
            <Text style={[txt.caption, s.sealedCaption]}>{formatKoreanDate(today)} · {u.nickname}님에게 온 부적</Text>
            <PrimaryButton variant="text" small label="한 번에 보기" onPress={() => setRevealDay(today)} style={s.reveal} />
          </>
        ) : <>
          <Text style={s.effect}>{EFFECT}</Text>
          <ShareActions spec={spec} title="오늘의 부적, 공유해 볼까요?" sub="서로 어떤 부적이 나왔는지 확인해 보세요" pose="clover" outlined image={{ ref: card, aspectRatio: W / H, prepared: () => preparedMine.ref.current }} />
          <View style={s.sectionHead}>
            <Text style={s.sectionTitle} accessibilityRole="header">부적과 함께하는 행운</Text>
            <View style={s.sectionCaption}>
              <View style={s.divider} />
              <Text style={s.captionText}>매일 자정에 새 부적으로 바뀌어요</Text>
            </View>
          </View>
          <View style={s.luck}>
            {luck.map(([icon, label, value], i) => (
              <View key={icon} style={[s.luckRow, i > 0 && s.rowBorder]}>
                <AssetImage source={LUCK_ICONS[icon]} style={s.luckIcon} contentFit="contain" />
                <Text style={s.luckLabel}>{label}</Text>
                <Text style={s.luckValue}>{value}</Text>
              </View>
            ))}
          </View>
          <Text style={s.tip}>휴대폰 배경화면으로 저장해 두고 하루를 시작해 보세요.</Text>
          {/* 오늘의 행운 다음은 그날 부적 글자에 맞는 이야기 — 財는 재물, 新은 인연, 機 · 挑 · 學 · 集은 일, 그 밖은 길일 찾기 */}
          <View style={{ marginTop: 24 }}><TalismanPromo hanja={t.hanja} promos={promosOf(nav, today, profileId)} profileId={profileId} /></View>
        </>}
      </> : <>
        <View style={s.form}>
          <Text style={s.formLabel}>어떤 마음을 담을까요?</Text>
          <View style={s.kinds}>
            {[GIFT_TALISMANS.slice(0, 4), GIFT_TALISMANS.slice(4, 8), GIFT_TALISMANS.slice(8)].map((row, i) => (
              <View key={i} style={s.kindRow}>
                {row.map(g => {
                  const on = g.key === giftKey;
                  return (
                    <PressableScale key={g.key} onPress={() => pickGift(g.key)} style={[s.kind, on && s.kindOn]} scaleTo={0.94} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${g.label} 부적`}>
                      <Text style={[s.kindHanja, { color: g.mark }]}>{g.hanja}</Text>
                      <Text style={[s.kindLabel, on && { color: colors.white }]}>{g.label}</Text>
                    </PressableScale>
                  );
                })}
                {/* 마지막 줄이 덜 차도 칸 폭은 네 칸 기준으로 둔다 */}
                {Array.from({ length: 4 - row.length }, (_, k) => <View key={`gap${k}`} style={s.kindGap} />)}
              </View>
            ))}
          </View>
          <Text style={[s.formLabel, s.toLabel]}>누구에게 보낼까요?</Text>
          <TextField compact value={to} onChangeText={setTo} placeholder="이름 또는 닉네임" maxLength={10} returnKeyType="done" accessibilityLabel="받는 사람 이름 또는 닉네임" />
          <PressableScale onPress={() => setShowFrom(v => !v)} style={s.checkRow} scaleTo={0.98} accessibilityRole="checkbox" accessibilityState={{ checked: showFrom }} accessibilityLabel="보내는 사람 표시">
            <View style={[s.checkBox, showFrom && s.checkOn]}>{showFrom ? <Icon name="check" size={12} color={colors.white} /> : null}</View>
            <Text style={s.checkText}>보내는 사람({u.nickname}) 표시</Text>
          </PressableScale>
        </View>
        <View style={s.giftPaper}>
          <View style={s.paperShadow}>
            <GiftTalismanPaper ref={giftCard} gift={gift} to={receiver} from={showFrom ? u.nickname : ''} today={today} onLoad={() => setGiftReady(true)} />
          </View>
          <Text style={s.effect}>{EFFECT}</Text>
        </View>
      </>}
    </Screen>
  );
}

/** 부적 글자 → 그 기운을 더 길게 보는 콘텐츠와 카드 제목 */
const TALISMAN_PROMO: Record<string, [PromoKey, (hanja: string) => string]> = {
  財: ['theme-money', h => `오늘은 ${h} 부적 · 돈이 모이는 때는 따로 있어요`],
  新: ['theme-love', h => `오늘은 ${h} 부적 · 인연이 들어오는 해는 언제일까요?`],
  機: ['theme-career', h => `오늘은 ${h} 부적 · 커리어가 올라가는 때는 언제일까요?`],
  挑: ['theme-career', h => `오늘은 ${h} 부적 · 커리어가 올라가는 때는 언제일까요?`],
  學: ['theme-career', h => `오늘은 ${h} 부적 · 나한테 맞는 일은 따로 있어요`],
  集: ['theme-career', h => `오늘은 ${h} 부적 · 나한테 맞는 일은 따로 있어요`],
};

function TalismanPromo({ hanja, promos, profileId }: { hanja: string; promos: Record<PromoKey, Promo>; profileId?: number }) {
  const [key, title] = TALISMAN_PROMO[hanja] ?? (['lucky', () => '중요한 일, 좋은 날에 하고 싶다면'] as const);
  return <PromoSlot screen="talisman" promo={promos[key]} profileId={profileId} tone="gold" title={title(hanja)} teaser />;
}

const FRAME_W = 311, FRAME_H = 548;
const SHADOW = { shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 6 };
const s = StyleSheet.create({
  content: { paddingTop: 3 },
  screenTitle: { ...sansW('600'), fontSize: 18, lineHeight: 21, letterSpacing: 0 },
  save: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  compare: { marginTop: 16, marginBottom: -16 },
  // 금빛 카드 (Figma 운픽_14_2) — 다크 모드에서도 그림처럼 밝게 둔다
  frame: { alignSelf: 'center', width: FRAME_W, height: FRAME_H, marginTop: 24, borderRadius: 20, backgroundColor: '#FDFCF5', ...SHADOW },
  frameBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: 20 },
  mascot: { position: 'absolute', left: 29, top: 21, width: 53, height: 53 },
  tail: { position: 'absolute', left: 89, top: 18 },
  bubble: { position: 'absolute', left: 98, top: 18, width: 187, minHeight: 58, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  bubbleText: { ...sansW('600'), fontSize: 13, lineHeight: 16, letterSpacing: -0.52, color: '#222222' },
  bubbleStrong: { ...sansW('800'), color: '#BC3827' },
  paperWrap: { position: 'absolute', left: 24, top: 108, width: W, height: H, borderRadius: 32, ...SHADOW },
  sealedCaption: { textAlign: 'center', marginTop: 16 },
  reveal: { marginTop: 4, alignSelf: 'center' },
  effect: { ...sansW('400'), marginTop: 16, fontSize: 12, lineHeight: 17, letterSpacing: -0.48, color: '#838383', textAlign: 'center' },
  sectionHead: { marginTop: 32, marginBottom: 16, flexDirection: 'row', alignItems: 'center', columnGap: 12, rowGap: 4, flexWrap: 'wrap' },
  sectionTitle: { ...sansW('600'), fontSize: 18, lineHeight: 21, letterSpacing: -0.9, color: colors.ink },
  sectionCaption: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: '100%' },
  divider: { width: 1, height: 14, backgroundColor: '#999999' },
  captionText: { ...sansW('500'), fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: colors.inkMute, flexShrink: 1 },
  luck: { borderRadius: 12, backgroundColor: colors.card, overflow: 'hidden' },
  luckRow: { paddingLeft: 16, paddingRight: 20, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowBorder: { borderTopWidth: 1, borderColor: colors.lineStrong },
  luckIcon: { width: 16, height: 16 },
  luckLabel: { ...sansW('600'), fontSize: 14, lineHeight: 18, letterSpacing: -0.7, color: colors.ink },
  luckValue: { ...sansW('600'), flex: 1, fontSize: 14, lineHeight: 18, letterSpacing: -0.7, textAlign: 'right', color: colors.ink },
  tip: { ...sansW('700'), marginTop: 20, fontSize: 12, lineHeight: 17, letterSpacing: -0.48, color: colors.inkMute, textAlign: 'center' },
  // 선물하기 (Figma 운픽_14_3)
  form: { marginTop: 16, paddingHorizontal: 16, paddingTop: 19, paddingBottom: 16, borderRadius: 12, backgroundColor: colors.card },
  formLabel: { ...sansW('600'), fontSize: 14, lineHeight: 17, letterSpacing: -0.56, color: colors.ink },
  toLabel: { marginTop: 16, marginBottom: 8 },
  kinds: { marginTop: 8, gap: 8 },
  kindRow: { flexDirection: 'row', gap: 12 },
  kind: { flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 5, borderWidth: 1, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  kindGap: { flex: 1, borderWidth: 1, borderColor: 'transparent' },
  kindOn: { borderColor: colors.navy, backgroundColor: colors.navy },
  kindHanja: { ...sansW('600'), fontSize: 20, lineHeight: 24, letterSpacing: -0.4 },
  kindLabel: { ...sansW('600'), fontSize: 13, lineHeight: 16, letterSpacing: -0.26, color: colors.inkMute },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, alignSelf: 'flex-start' },
  checkBox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  checkOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  checkText: { ...sansW('500'), fontSize: 13, letterSpacing: -0.4, color: colors.ink },
  giftPaper: { marginTop: 28, alignItems: 'center' },
  paperShadow: { width: W, height: H, borderRadius: 32, ...SHADOW },
  footer: { flexDirection: 'row', gap: 12 },
  footBtn: { height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4 },
  footSave: { width: 111, backgroundColor: colors.card },
  // 웹: 저장 · 링크 복사는 글자 폭만큼
  footCopy: { paddingHorizontal: 14, backgroundColor: colors.card },
  footSend: { flex: 1, backgroundColor: colors.navy },
  footText: { ...sansW('500'), fontSize: 14, letterSpacing: -0.28 },
});
