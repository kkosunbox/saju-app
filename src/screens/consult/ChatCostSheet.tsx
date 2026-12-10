/**
 * 운알톡 알 안내 — 알은 답이 나온 뒤 답의 깊이에 따라 든다 (되묻기 · 짧은 답 · 자세한 풀이).
 * - 무료를 다 쓰고 처음 알이 드는 말을 보낼 때 한 번만 시트로 알려 준다 (이 기기에서 한 번). 그 뒤로는 묻지 않고 바로 보낸다.
 * - 한 마디에 드는 최소 알도 없으면 충전 시트.
 */
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BottomSheet from '../../components/BottomSheet';
import PrimaryButton from '../../components/PrimaryButton';
import PressableScale from '../../components/PressableScale';
import { usePremium } from '../../context/PremiumContext';
import { deviceKey } from '../../services/storage/storageService';
import { colors } from '../../theme/colors';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { trackAction } from '../../services/screenViews';
import { CHAT_DEPTH_COST } from '../../services/content/consult';

const NOTICE_KEY = deviceKey('chatPricingNoticeSeen');
const MASCOT = require('../../../assets/figma/consult/counselor-mascot.webp');
/** 답의 깊이별 알 — 운알이가 어떻게 답하느냐에 따라 든다 */
const PRICES = [
  { label: '되물어 볼 때', hint: '사정을 더 듣고 싶을 때', cost: CHAT_DEPTH_COST.ask },
  { label: '짧게 답할 때', hint: '핵심만 콕 짚어 줄 때', cost: CHAT_DEPTH_COST.light },
  { label: '자세히 풀어 줄 때', hint: '결론·시기·할 일까지', cost: CHAT_DEPTH_COST.deep },
];

/** confirm(cost, run): cost는 한 마디에 드는 최소 알 (0이면 무료 · 구독). sheet는 화면에 그려 둔다 */
export function useChatCostConfirm() {
  const { points, goWallet } = usePremium();
  const [seen, setSeen] = useState(true);
  const [pending, setPending] = useState<{ short: boolean; run(): void } | null>(null);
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

  const confirm = (cost: number, run: () => void) => {
    if (cost <= 0) { run(); return; }
    if (points < cost) { setPending({ short: true, run }); markSeen(); return; }
    if (!seen) { setPending({ short: false, run }); markSeen(); return; }
    run();
  };
  const close = () => setPending(null);
  const send = () => { const p = pending; setPending(null); p?.run(); };

  const short = !!pending?.short;
  const sheet = (
    <BottomSheet visible={!!pending} onClose={close}>
      <View style={s.head}>
        <Image source={MASCOT} style={s.mascot} contentFit="contain" accessible={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.title}>{short ? '알이 조금 모자라요' : '이제부터는 알로 이야기해요'}</Text>
          <Text style={s.sub}>
            {short ? `한 마디에 최소 ${CHAT_DEPTH_COST.ask}알이 있어야 보낼 수 있어요.` : '답을 받은 뒤, 운알이가 답한 만큼만 알이 빠져요.'}
          </Text>
        </View>
      </View>
      <View style={s.prices}>
        {PRICES.map((p, i) => (
          <View key={p.label} style={[s.priceRow, i > 0 && s.priceLine]}>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={s.priceLabel}>{p.label}</Text>
              <Text style={s.priceHint}>{p.hint}</Text>
            </View>
            <Text style={s.priceCost}>{p.cost}알</Text>
          </View>
        ))}
      </View>
      <Text style={s.note}>답을 못 받으면 알은 빠지지 않아요. 알이 모자라면 남은 알만큼 답해 드려요.</Text>
      {short ? (
        <PrimaryButton label="충전하러 가기 →" onPress={() => { close(); goWallet?.(); }} style={{ marginTop: 18 }} />
      ) : (
        <PrimaryButton label="보내기" onPress={send} style={{ marginTop: 18 }} />
      )}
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
  prices: { marginTop: 16, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
  priceLine: { borderTopWidth: 1, borderTopColor: colors.line },
  priceLabel: { fontSize: 14, fontWeight: '600', color: colors.ink, letterSpacing: -0.4 },
  priceHint: { fontSize: 12, color: colors.inkMute, letterSpacing: -0.4 },
  priceCost: { fontSize: 15, fontWeight: '700', color: colors.ink, letterSpacing: -0.4 },
  note: { marginTop: 10, paddingHorizontal: 4, fontSize: 12, color: colors.inkMute, letterSpacing: -0.4, lineHeight: 17 },
  plan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 16, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.card },
  planText: { flex: 1, fontSize: 12, color: colors.inkSub, letterSpacing: -0.4 },
  planGo: { fontSize: 12, fontWeight: '700', color: colors.accent, letterSpacing: -0.4 },
});
