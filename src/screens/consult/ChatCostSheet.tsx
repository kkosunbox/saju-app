/**
 * 운알톡 알 안내 — 알은 답이 나온 뒤 답의 깊이와 길이에 따라 든다 (가격표는 따로 보여 주지 않는다).
 * - 무료를 다 쓰고 처음 알이 드는 말을 보낼 때 한 번만 시트로 알려 준다 (이 기기에서 한 번). 그 뒤로는 묻지 않고 바로 보낸다.
 * - 한 마디에 드는 최소 알도 없으면 충전 시트: 권하는 상품과 무료로 알 모으는 길을 함께 보여 준다.
 *   출석이나 공유로 알이 생기면 그 자리에서 바로 보낼 수 있고, 충전하러 가면 질문을 적어 뒀다가 돌아와서 입력창에 채운다.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomSheet from '../../components/BottomSheet';
import PrimaryButton from '../../components/PrimaryButton';
import PressableScale from '../../components/PressableScale';
import { ChargeOptions, EarnOptions, usePremium } from '../../context/PremiumContext';
import { PACKS } from '../../services/premium/catalog';
import { keepConsultAsk, type ConsultAsk } from '../../services/loginIntent';
import { deviceKey } from '../../services/storage/storageService';
import { colors } from '../../theme/colors';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { trackAction } from '../../services/screenViews';
import { CHAT_DEPTH_PRICES } from '../../services/content/consult';
import { useConsultStatus } from '../../services/server/consultApi';

const NOTICE_KEY = deviceKey('chatPricingNoticeSeen');
const MASCOT = require('../../../assets/figma/consult/counselor-mascot.webp');
/**
 * confirm(cost, run, ask): cost는 한 마디에 드는 최소 알 (0이면 무료 · 구독), ask는 보내려던 질문 (충전하고 돌아오면 입력창에 채운다).
 * 바로 보냈으면 true, 시트를 띄웠으면 false. sheet는 화면에 그려 둔다
 */
export function useChatCostConfirm() {
  const { points, goWallet, openCharge, firstCharge, attend, attendedToday, attendanceReward, shareForPoints, shareRewardsLeft } = usePremium();
  // 한 마디 최소 알 — 이 시트를 쓰는 화면이 이미 불러 둔 상태 값을 읽기만 한다
  const leastCost = (useConsultStatus(false).data?.chat?.depthPrices ?? CHAT_DEPTH_PRICES).ask.min;
  const [seen, setSeen] = useState(true);
  const [pending, setPending] = useState<{ short: boolean; cost: number; ask: ConsultAsk; run(): void } | null>(null);
  const [earning, setEarning] = useState<'attend' | 'share' | null>(null);
  useEffect(() => {
    let live = true;
    void AsyncStorage.getItem(NOTICE_KEY).then(v => { if (live) setSeen(v === '1'); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const markSeen = () => {
    if (seen) return;
    setSeen(true);
    void AsyncStorage.setItem(NOTICE_KEY, '1').catch(() => {});
  };

  const confirm = (cost: number, run: () => void, ask: ConsultAsk): boolean => {
    const short = points < cost;
    if (cost <= 0 || (!short && seen)) { run(); return true; }
    if (short) trackAction('chat_cost_short');
    setPending({ short, cost, ask, run });
    markSeen();
    return false;
  };
  const close = () => setPending(null);
  const send = () => { const p = pending; setPending(null); p?.run(); };
  /** 충전하러 — 질문을 적어 두고 간다 */
  const leave = (go: (returnTo: string) => void) => {
    const p = pending;
    if (!p) return;
    setPending(null);
    go(keepConsultAsk(p.ask));
  };
  const earn = async (kind: 'attend' | 'share') => {
    if (earning) return;
    trackAction(`chat_cost_${kind}`);
    setEarning(kind);
    try { await (kind === 'attend' ? attend() : shareForPoints()); } finally { setEarning(null); }
  };

  const shortfall = pending ? pending.cost - points : 0;
  const short = !!pending?.short && shortfall > 0;
  // 시트에서 출석 · 공유로 알을 받아 이제 보낼 수 있다
  const earned = !!pending?.short && !short;
  const title = short ? '알이 조금 모자라요' : earned ? '이제 보낼 수 있어요' : '이제부턴 알이 사용돼요';
  const sub = short ? `한 마디에 최소 ${leastCost}알이 있어야 보낼 수 있어요.`
    : earned ? `지금 ${points}알이 있어요. 답한 깊이와 길이만큼만 차감돼요.`
    : '답을 받은 뒤, 운알이가 답한 깊이와 길이만큼만 알이 차감돼요.';
  const sheet = (
    <BottomSheet visible={!!pending} onClose={close} scrollable>
      <View style={[s.head, { marginBottom: 18 }]}>
        <Image source={MASCOT} style={s.mascot} contentFit="contain" accessible={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.sub}>{sub}</Text>
        </View>
      </View>
      {short ? (
        <>
          <ChargeOptions
            shortfall={shortfall} firstCharge={firstCharge} track="chat_cost" disabled={!!earning}
            onCharge={pack => leave(returnTo => openCharge(PACKS.indexOf(pack), returnTo))}
            onWallet={() => { trackAction('chat_cost_wallet'); leave(() => goWallet?.()); }}
          />
          <EarnOptions
            attended={attendedToday} attendanceReward={attendanceReward} attendDetail="매일 한 번, 지금 바로 받기"
            attending={earning === 'attend'} onAttend={() => { void earn('attend'); }}
            shareRewardsLeft={shareRewardsLeft} sharing={earning === 'share'} onShare={() => { void earn('share'); }}
          />
        </>
      ) : <PrimaryButton label="보내기" onPress={send} />}
      {/* 구독은 한 줄로만 살짝 — 구독하면 운알톡을 알 없이 쓴다 */}
      <PressableScale onPress={() => { close(); trackAction('chat_cost_subscribe'); router.push('/subscribe'); }} scaleTo={0.98} style={s.plan} accessibilityLabel="정기 구독 알아보기">
        <Text style={s.planText}>구독하면 운알톡을 알 없이 마음껏 이야기해요</Text>
        <Text style={s.planGo}>구독 알아보기 ›</Text>
      </PressableScale>
    </BottomSheet>
  );
  return { confirm, sheet };
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  mascot: { width: 40, height: 36 },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink, letterSpacing: -0.6 },
  sub: { fontSize: 13, color: colors.inkSub, letterSpacing: -0.4 },
  plan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 16, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.card },
  planText: { flex: 1, fontSize: 12, color: colors.inkSub, letterSpacing: -0.4 },
  planGo: { fontSize: 12, fontWeight: '700', color: colors.accent, letterSpacing: -0.4 },
});
