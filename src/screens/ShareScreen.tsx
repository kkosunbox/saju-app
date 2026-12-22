import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View, type ViewInstance } from 'react-native';
import { RouteProp, useRoute } from '@/navigation/compat';
import Screen from '../components/Screen';
import ShareCard from '../components/ShareCard';
import PrimaryButton from '../components/PrimaryButton';
import Icon from '../components/Icon';
import { useApp } from '../context/AppContext';
import { SHARE_P, usePremium } from '../context/PremiumContext';
import { RootStackParamList } from '../navigation/types';
import { WebCard, renderCardWeb, shareCardImage, shareFileName } from '../services/shareService';
import { todaySpec } from '../services/share/shareSpecs';
import { useShare, useShareRewardAvailable } from '../services/share/useShare';
import { copyText } from '../services/share/linkShare';
import { shareContentOf, trackShare } from '../services/share/trackShare';
import { colors, isDark } from '../theme/colors';
import { sansW } from '../theme/typography';
import { dayNumber, parseISO } from '../utils/date';

/** 그해의 날 수 (365 · 366) */
const daysInYear = (iso: string) => {
  const { y } = parseISO(iso);
  return dayNumber(`${y + 1}-01-01`) - dayNumber(`${y}-01-01`);
};

/** 공유 카드 미리보기 · 이미지 저장 / 공유 */
export default function ShareScreen() {
  const { params } = useRoute<RouteProp<RootStackParamList, 'Share'>>();
  const { fortune, user, fortuneUser, today } = useApp();
  const { toast } = usePremium();
  const { sendImage, urlOf } = useShare();
  const rewardAvailable = useShareRewardAvailable();
  const ref = useRef<ViewInstance>(null);
  const [busy, setBusy] = useState<'share' | 'save' | null>(null);
  const spec = params?.spec ?? (fortune && fortuneUser ? todaySpec(fortuneUser, fortune.combined, fortune.shareCard) : null);
  // 받는 쪽에 보이는 파일 이름 (spec.file은 공유 보상 기준이라 그대로 둔다)
  const fileName = spec ? shareFileName((params?.spec ? user : fortuneUser)?.nickname ?? '', spec.kind) : 'woonpick';
  const spouse = spec?.route === 'Spouse';
  const portrait = spec?.spousePortrait;
  const artKey = portrait ? `spouse:${portrait}` : spec?.pastLife ? JSON.stringify(spec.pastLife) : spec?.sinsal ? `sinsal:${spec.sinsal}` : null;
  const [displayedArt, setDisplayedArt] = useState<string | null>(null);
  const artReady = !artKey || displayedArt === artKey;
  const onArtReady = useCallback(() => setDisplayedArt(artKey), [artKey]);
  const webCaptureKey = Platform.OS === 'web' && (portrait || spec?.sinsal) ? JSON.stringify([artKey, fileName, spec?.text]) : null;
  const [preparedCapture, setPreparedCapture] = useState<string | null>(null);
  const cardReady = artReady && (!webCaptureKey || preparedCapture === webCaptureKey);
  const showReward = spouse && rewardAvailable;
  // 웹은 미리 그려 둔다 — 누른 뒤에 그리면 iOS 사파리가 공유를 막는다 (아직 못 그렸으면 누를 때 그린다)
  const prepared = useRef<WebCard | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !spec || !artReady) return;
    let alive = true;
    const t = setTimeout(() => {
      renderCardWeb(ref, fileName)
        .then(card => { if (alive) prepared.current = card; })
        .catch(() => {})
        .finally(() => { if (alive && webCaptureKey) setPreparedCapture(webCaptureKey); });
    }, webCaptureKey ? 0 : 300);
    return () => { alive = false; clearTimeout(t); prepared.current = null; };
    // spec은 매번 새로 만들어지니 내용(파일 이름·문구)이 바뀔 때만 다시 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fileName, spec?.text, artKey, artReady, webCaptureKey]);
  if (!spec) return null;

  const save = async () => {
    if (!cardReady) return;
    setBusy('save');
    const r = await shareCardImage(ref, { file: fileName, text: spec.text, url: urlOf(spec), mode: 'save', prepared: prepared.current });
    setBusy(null);
    // iOS 웹은 공유 시트의 '이미지 저장'으로 저장해서 'shared'로 끝난다
    if (r === 'saved' || r === 'shared') trackShare(shareContentOf(spec.file), 'card', 'save');
    if (r === 'saved') toast('이미지를 저장했어요');
    // 저장은 친구에게 보낸 게 아니니 공유 보상을 주지 않는다
  };
  // 웹: PC 공유 시트는 이미지만 넘기니(shareService 참고) 문구·링크는 따로 복사해 붙여 넣게 한다
  const copyLink = async () => {
    const message = [spec.text, urlOf(spec)].filter(Boolean).join('\n');
    const copied = await copyText(message);
    if (copied) trackShare(shareContentOf(spec.file), 'link', 'copy');
    toast(copied ? '문구와 링크를 복사했어요' : '복사하지 못했어요');
  };
  // 이미지 공유가 안 되는 브라우저(데스크톱 · 일부 인앱)는 다운로드 대신 문구·링크로 공유한다
  const share = async () => {
    if (!cardReady) return;
    setBusy('share');
    await sendImage(spec, { ref, prepared: () => prepared.current });
    setBusy(null);
  };

  return (
    <Screen
      title="공유하기"
      back
      titleStyle={{ ...sansW('600'), fontSize: 18, lineHeight: 21, letterSpacing: 0 }}
      contentStyle={{ alignItems: 'center', flexGrow: 1, paddingTop: 16 }}
      footer={
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <PrimaryButton size="medium" label={busy === 'save' ? '만드는 중…' : '이미지 저장'} variant="soft" onPress={save} disabled={!!busy || !cardReady} style={{ flex: 111 }} icon={busy === 'save' ? undefined : <View style={{ marginRight: -4 }}><Icon name="download" size={16} strokeWidth={1.95} color={colors.ink} /></View>} />
          {Platform.OS === 'web' && (
            <PrimaryButton size="medium" label="링크 복사" variant="soft" onPress={copyLink} disabled={!!busy} style={{ flex: 100 }} icon={<View style={{ marginRight: -4 }}><Icon name="copy" size={16} strokeWidth={1.95} color={colors.ink} /></View>} />
          )}
          <PrimaryButton size="medium" label={busy === 'share' || ((portrait || spec.sinsal) && !cardReady) ? '만드는 중…' : showReward ? `공유하고 ${SHARE_P}알` : '공유하기'} onPress={share} disabled={!!busy || !cardReady} style={{ flex: Platform.OS === 'web' ? 111 : 204 }} icon={busy || showReward ? undefined : <View style={{ marginRight: -4 }}><Icon name="external" size={16} strokeWidth={1.95} color={colors.white} /></View>} />
        </View>
      }
    >
      <View style={[s.todayShadow, spec.tarot && { backgroundColor: '#1B2D65' }, spec.elements && { backgroundColor: '#141C43' }, !!portrait && { backgroundColor: '#21141E' }]}>
        <ShareCard ref={ref} spec={spec} today={today} onArtReady={onArtReady} />
      </View>
      <Text style={s.todayCaption}>{spec.today
        ? `올해 ${daysInYear(today)}일 중 오늘의 순위를 담았어요.`
        : showReward ? `오늘 첫 공유를 완료하면 ${SHARE_P}알을 받아요.`
        : '나의 결과를 공유해 보세요.'}</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  // 피그마: 0 2 12 rgba(0,0,0,.2)
  todayShadow: { borderRadius: 20, backgroundColor: '#8ACAFF', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 6 },
  // 피그마: 카드 아래 16, 12/17 Regular #838383 — 카드 바깥이라 다크 모드에서는 글자색만 화면을 따른다
  todayCaption: { ...sansW('400'), marginTop: 16, fontSize: 12, lineHeight: 17, fontWeight: '400', letterSpacing: -0.48, textAlign: 'center', color: isDark ? colors.inkMute : '#838383' },
});
