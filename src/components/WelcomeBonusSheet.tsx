import React, { useEffect } from 'react';
import { usePathname } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import BottomSheet from './BottomSheet';
import Mascot from './Mascot';
import { Amount } from './Amount';
import PrimaryButton from './PrimaryButton';
import { usePremium } from '../context/PremiumContext';
import { fmtP } from '../services/premium/catalog';
import { colors } from '../theme/colors';
import { radius, txt } from '../theme/typography';

/** 가입·로그인·프로필 입력 중인 화면. 여기서는 알림을 띄우지 않고, 가입을 마치고 나간 화면에서 띄운다. */
const SIGNUP_FLOW = /^\/(login|signup|signup-terms|auth|oauth|onboarding|profile-setup|profile-edit|profiles\/new)(\/|$)/;

/**
 * 가입을 마치고 돌아간 화면에서 가입 축하 알을 받았다고 한 번 알려 준다 (앱 맨 위에 하나만 둔다).
 * 가입·프로필 입력 화면에 있는 동안, 그리고 열기 시트나 화면이 미뤄 달라고 한 동안(useHoldWelcomeBonus)은 기다렸다가 띄운다.
 */
export default function WelcomeBonusSheet() {
  const { welcomeBonus, welcomeBonusHeld, points, dismissWelcomeBonus } = usePremium();
  const inSignupFlow = SIGNUP_FLOW.test(usePathname());
  return (
    <BottomSheet visible={welcomeBonus > 0 && !welcomeBonusHeld && !inSignupFlow} onClose={dismissWelcomeBonus}>
      <View style={s.body}>
        <Mascot name="coin" size={96} />
        <Text style={[txt.caption, s.center, { marginTop: 8 }]}>가입 선물</Text>
        <Text style={[txt.h2, s.center, { marginTop: 4 }]}>가입 축하 {fmtP(welcomeBonus)}을 드렸어요</Text>
        <Text style={[txt.small, s.center, { marginTop: 4 }]}>궁금한 풀이를 열 때 써 보세요{'\n'}받은 알은 1년 동안 쓸 수 있어요</Text>
        <View style={s.box}>
          <Text style={txt.small}>지금 보유한 알</Text>
          <Amount value={points} size={15} style={s.val} />
        </View>
      </View>
      <PrimaryButton label="고마워요" onPress={dismissWelcomeBonus} />
    </BottomSheet>
  );
}

/** active인 동안 가입 축하 알림을 미룬다 (화면의 다른 시트와 겹치지 않게) */
export function useHoldWelcomeBonus(active: boolean) {
  const { holdWelcomeBonus } = usePremium();
  useEffect(() => {
    if (!active) return;
    holdWelcomeBonus(1);
    return () => holdWelcomeBonus(-1);
  }, [active, holdWelcomeBonus]);
}

const s = StyleSheet.create({
  body: { alignItems: 'center' },
  center: { textAlign: 'center' },
  box: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.cream, borderRadius: radius.lg, padding: 16, marginTop: 18, marginBottom: 14 },
  val: { fontSize: 15, fontWeight: '700', color: colors.purple },
});
