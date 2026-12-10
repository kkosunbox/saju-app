/**
 * 운알톡 알 안내 — 알은 답이 나온 뒤 쓴 만큼(답에 따라) 든다.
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

const NOTICE_KEY = deviceKey('chatPricingNoticeSeen');
const MASCOT = require('../../../assets/figma/consult/counselor-mascot.webp');
const RULE = '운알톡은 사용한 만큼 알이 차감돼요.';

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
          {short ? <Text style={s.title}>알이 조금 모자라요</Text> : null}
          <Text style={short ? s.sub : s.title}>{RULE}</Text>
        </View>
      </View>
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
  plan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 16, paddingHorizontal: 14, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.card },
  planText: { flex: 1, fontSize: 12, color: colors.inkSub, letterSpacing: -0.4 },
  planGo: { fontSize: 12, fontWeight: '700', color: colors.accent, letterSpacing: -0.4 },
});
