import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@/navigation/compat';
import BrandMark from '../../components/BrandMark';
import PressableScale from '../../components/PressableScale';
import BottomSheet from '../../components/BottomSheet';
import Icon from '../../components/Icon';
import { SOCIAL_PROVIDERS, SocialCircle } from '../../components/auth/AuthKit';
import { usePremium } from '../../context/PremiumContext';
import { useApp } from '../../context/AppContext';
import { getFriendResult, getPendingInvite } from '../../services/share/linkShare';
import { storage } from '../../services/storage/storageService';
import { colors } from '../../theme/colors';
import { fonts, radius, txt } from '../../theme/typography';
import { COPY } from '../../content/copy';
import { clearLoginIntent } from '../../services/loginIntent';
import { trackAction } from '../../services/screenViews';
import { SIGNUP_BONUS } from '../../services/premium/catalog';

/** 로그인: 큰 문구 + 소셜 아이콘 한 줄. 이메일은 보조 동선으로. 유료 콘텐츠·포인트·마이 탭에서 띄운다 */
export default function LoginScreen() {
  const nav = useNavigation();
  const { toast } = usePremium();
  const { onboarded, completeOnboarding } = useApp();
  // 로그인 화면이 열린 뒤 완료 처리해야 온보딩의 보호 경로가 프로필 입력으로 먼저 보내지 않는다.
  useEffect(() => {
    if (!onboarded) void completeOnboarding();
  }, [onboarded, completeOnboarding]);
  const [help, setHelp] = useState(false);
  // 친구가 보낸 결과·궁합 초대 링크로 들어왔다면 가입 전에 먼저 보여준다
  const [gift, setGift] = useState<{ who: string; what: string; line: string } | null>(null);
  // 이 기기에서 마지막으로 쓴 로그인 방법 위에 '최근 로그인' 말풍선
  const [last, setLast] = useState<string | null>(null);
  useEffect(() => { storage.getLastLogin().then(setLast); }, []);
  useEffect(() => {
    (async () => {
      const f = await getFriendResult();
      if (f) return setGift({ who: f.n, what: `'${f.k}' 결과를 보냈어요`, line: f.h });
      const inv = await getPendingInvite();
      if (inv) setGift({ who: inv.inviterNickname, what: '궁합을 신청했어요', line: '가입하면 둘의 궁합이 바로 나와요' });
    })();
  }, []);

  const helpItem = (label: string, onPress: () => void) => (
    <PressableScale key={label} onPress={() => { setHelp(false); onPress(); }} style={s.helpRow} scaleTo={0.98}>
      <Text style={s.helpText}>{label}</Text>
      <Icon name="chevronRight" size={18} color={colors.inkMute} />
    </PressableScale>
  );

  return (
    <SafeAreaView style={s.root}>
      {/* 필요한 순간에 위로 띄우는 화면이라 닫고 돌아갈 수 있게 */}
      {nav.canGoBack() ? (
        <PressableScale onPress={() => { trackAction('login_closed'); clearLoginIntent(); nav.goBack(); }} hitSlop={12} style={s.close} accessibilityLabel="닫기" scaleTo={0.9}>
          <Icon name="close" size={22} />
        </PressableScale>
      ) : null}
      <View style={s.hero}>
        {gift ? (
          <View style={s.gift}>
            <Text style={s.giftWho}>{gift.who}님이 {gift.what}</Text>
            <Text style={s.giftLine} numberOfLines={2}>“{gift.line}”</Text>
            <Text style={[txt.caption, { marginTop: 6 }]}>30초 가입하고 내 결과와 바로 비교해 보세요</Text>
          </View>
        ) : null}
        <BrandMark size={58} />
        <Text style={s.headline}>{COPY.ask}</Text>
        <Text style={[txt.small, { marginTop: 6 }]}>{COPY.pickMe}</Text>
      </View>

      <View style={s.bottom}>
        {/* 가입 축하 알은 SNS 가입에만 준다 (서버 정책) — 처음 오는 사람에게 살짝 알린다 */}
        <Text style={s.caption}>SNS 계정으로 처음 가입하면 <Text style={s.bonus}> +{SIGNUP_BONUS}알 </Text></Text>
        {/* 말풍선이 설명 문구를 가리지 않게 그만큼 내린다 */}
        <View style={[s.circles, last && last !== 'email' ? { marginTop: 40 } : null]}>
          {SOCIAL_PROVIDERS.map(p => (
            <View key={p}>
              {last === p ? <LastBadge /> : null}
              <SocialCircle provider={p} onPress={() => { trackAction(`login_click_${p}`); nav.navigate('SocialLogin', { provider: p }); }} />
            </View>
          ))}
        </View>
        {/* 로그인 화면부터 — 처음이면 거기서 회원가입으로 */}
        <View style={{ marginTop: 26 }}>
          <PressableScale onPress={() => { trackAction('login_click_email'); nav.navigate('EmailLogin'); }} hitSlop={8}>
            <Text style={s.emailLink}>이메일로 시작하기</Text>
          </PressableScale>
          {last === 'email' ? <LastBadge side="right" /> : null}
        </View>
        <PressableScale onPress={() => setHelp(true)} style={s.helpPill} scaleTo={0.96}>
          <Text style={s.helpPillText}>로그인에 어려움이 있나요?</Text>
        </PressableScale>
      </View>

      <BottomSheet visible={help} onClose={() => setHelp(false)}>
        <Text style={[txt.h2, { marginBottom: 6 }]}>무엇을 도와드릴까요?</Text>
        {helpItem('이메일로 로그인', () => nav.navigate('EmailLogin'))}
        {helpItem('비밀번호를 잊어버렸어요', () => nav.navigate('FindPassword'))}
        {helpItem('어떤 방법으로 가입했는지 모르겠어요', () => toast('가입할 때 쓴 SNS 아이콘을 차례로 눌러 보세요'))}
        {helpItem('고객센터에 문의하기', () => toast('support@petbridgecore.com으로 문의해 주세요'))}
      </BottomSheet>
    </SafeAreaView>
  );
}

/** 버튼을 가리키는 작은 말풍선 — 소셜 아이콘은 위에서, 이메일 링크는 오른쪽에서 */
function LastBadge({ side = 'top' }: { side?: 'top' | 'right' }) {
  const right = side === 'right';
  return (
    <View style={right ? s.badgeRight : s.badgeTop} pointerEvents="none">
      {right ? <View style={s.tailLeft} /> : null}
      <View style={s.badge}><Text style={s.badgeText}>최근 로그인</Text></View>
      {right ? null : <View style={s.tailDown} />}
    </View>
  );
}

const s = StyleSheet.create({
  close: { position: 'absolute', top: 8, left: 12, zIndex: 1, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  root: { flex: 1, backgroundColor: colors.cream },
  hero: { flex: 1, justifyContent: 'center', paddingHorizontal: 32 },
  headline: { fontFamily: fonts.display, fontSize: 21, lineHeight: 29, fontWeight: '700', color: colors.ink, letterSpacing: -0.6, marginTop: -24 }, // 로고 아래 여백(약 46)을 빼고 레터링에서 22
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 },
  logoText: { fontFamily: fonts.serif, fontSize: 44, lineHeight: 56, fontWeight: '800', color: colors.purple, letterSpacing: -1, marginTop: 20 },
  logoDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.moon, marginTop: 22 },
  bottom: { alignItems: 'center', paddingBottom: 20, paddingHorizontal: 24 },
  caption: { fontSize: 13, color: colors.inkMute, fontWeight: '500' },
  bonus: { fontWeight: '700', color: colors.heroBg, backgroundColor: colors.moon },
  circles: { flexDirection: 'row', gap: 16, marginTop: 16 },
  emailLink: { fontSize: 15, fontWeight: '600', color: colors.inkSub, textDecorationLine: 'underline' },
  helpPill: { marginTop: 28, paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.lineStrong },
  helpPillText: { fontSize: 13, color: colors.inkMute, fontWeight: '500' },
  gift: { marginBottom: 32, padding: 16, borderRadius: radius.lg, backgroundColor: colors.loveBg, borderWidth: 1, borderColor: colors.love },
  giftWho: { fontSize: 13, fontWeight: '800', color: colors.love },
  giftLine: { fontFamily: fonts.display, fontSize: 19, lineHeight: 27, fontWeight: '700', color: colors.ink, marginTop: 6 },
  helpRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
  helpText: { fontSize: 15, color: colors.ink, fontWeight: '500' },
  badgeTop: { position: 'absolute', bottom: '100%', left: -40, right: -40, alignItems: 'center', marginBottom: 4, zIndex: 1 },
  badgeRight: { position: 'absolute', left: '100%', top: 0, bottom: 0, marginLeft: 8, flexDirection: 'row', alignItems: 'center' },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.navy },
  badgeText: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: colors.white },
  // 꼬리는 테두리로 만든 삼각형 — 45° 돌린 네모는 둥근 알약 끝과 어긋나 혹처럼 튀어나온다
  tailLeft: {
    width: 0, height: 0, marginRight: -1,
    borderTopWidth: 5, borderBottomWidth: 5, borderRightWidth: 6,
    borderTopColor: 'transparent', borderBottomColor: 'transparent', borderRightColor: colors.navy,
  },
  tailDown: {
    width: 0, height: 0, marginTop: -1,
    borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 6,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.navy,
  },
});
