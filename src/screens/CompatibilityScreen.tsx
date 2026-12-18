import React, { useCallback, useEffect, useState } from 'react';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@/navigation/compat';
import { TabParamList } from '../navigation/types';
import CrushView from '../components/premium/Crush';
import { Image, ImageBackground, ImageSourcePropType, Keyboard, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import Screen from '../components/Screen';
import { PointPill } from '../components/HeaderPoints';
import Card from '../components/Card';
import OptionChip from '../components/OptionChip';
import HScroll from '../components/HScroll';
import TextField from '../components/TextField';
import { BirthDateField, CalendarType, JasiSide, SijinGrid, checkBirth, sijinLabel, sijinOf, sijinTime } from '../components/BirthFields';
import PrimaryButton from '../components/PrimaryButton';
import PressableScale from '../components/PressableScale';
import ScoreBar from '../components/ScoreBar';
import SectionHeader from '../components/SectionHeader';
import Icon from '../components/Icon';
import Mascot, { ART, Logo } from '../components/Mascot';
import SolidIcon, { RelationIcon, SolidIconName } from '../components/SolidIcon';
import Disclaimer from '../components/Disclaimer';
import { useApp } from '../context/AppContext';
import { useSharedView } from '../context/SharedViewContext';
import { usePremium } from '../context/PremiumContext';
import { BodyState, LockedCard } from '../components/premium/Kit';
import ProfileSwitch from '../components/premium/ProfileSwitch';
import CompatDeep from '../components/premium/CompatDeep';
import { ITEMS } from '../services/premium/catalog';
import { usePremiumContent, useReading } from '../services/server/premiumApi';
import { PREVIEW_STEP_MS, PreviewStepsScreen, ReadingOpeningCard, useJustOpenedFetching } from '../components/premium/ReadingGate';
import Reveal from '../components/Reveal';
import { CompatReading, CrushReading } from '../types/reading';
import { CrushReport, DeepCompatibility } from '../types/premium';
import { compatApi, compatKeys, isPrivateInvite } from '../services/server/compatApi';
import { placeLabel } from '../services/server/birthPlaceApi';
import BirthPlaceSearch from '../components/BirthPlaceSearch';
import { useQuery } from '@tanstack/react-query';
import { queryClient } from '../api/query';
import BottomSheet from '../components/BottomSheet';
import { ApiError } from '../api/client';
import { BirthPlace, CompatibilityResult, Gender, MBTI, PartnerInput, ProfileRelationship, RELATIONSHIP_LABEL, Relationship, User } from '../types';
import { MBTI_INFO, MBTI_LIST } from '../data/mbtiData';
import { RELATIONSHIPS, RELATIONSHIP_INFO } from '../data/relationships';
import { colors, gradients, isDark } from '../theme/colors';
import { radius, sansW, txt } from '../theme/typography';
import ShareCta, { ShareIconButton } from '../components/ShareCta';
import { compatSpec, crushSpec } from '../services/share/shareSpecs';
import { useInviteShare } from '../services/share/useInviteShare';

// 성격·대화는 3D 그림 아이콘(피그마: 20칸 / 대화는 그 안의 18), 연애·금전은 단색 아이콘
const BARS: { k: 'love' | 'personality' | 'conversation' | 'money'; c: string; icon: SolidIconName | { src: ImageSourcePropType; size: number } }[] = [
  { k: 'love', c: colors.love, icon: 'heart' },
  { k: 'personality', c: '#FCBD51', icon: { src: require('../../assets/compatibility/field-personality.webp'), size: 20 } },
  { k: 'conversation', c: colors.purpleSoft, icon: { src: require('../../assets/compatibility/field-conversation.webp'), size: 18 } },
  { k: 'money', c: '#5FB884', icon: 'coins' },
];
/** 두 사람 카드 바탕 — 옅은 하늘이 가운데서 밝아진다 */
const PAIR_SKY = isDark ? [colors.accentSoft, colors.card, colors.accentSoft] as const : ['#D0EEFE', '#EFF9FF', '#CBECFE'] as const;

/** 아는 것만: "ENFP · A형" / 하나도 모르면 null */
const traitsOf = (p: PartnerInput): string | null => [p.mbti].filter(Boolean).join(' · ') || null;
/** 저장된 상대 이름 옆 생일 (양력, 1998.07.01). 공개 동의 없이 본 예전 초대 궁합은 없다 */
const birthOf = (p: PartnerInput): string | null => p.birthDate ? p.birthDate.replaceAll('-', '.') : null;

function Label({ children }: { children: string }) {
  return <Text style={s.fieldLabel}>{children}</Text>;
}

/** 낮은 선택 버튼 (성별) — 고르면 남색 */
function Pick({ label, selected, onPress }: { label: string; selected: boolean; onPress(): void }) {
  return (
    <PressableScale onPress={onPress} haptic scaleTo={0.95} style={[s.pick, selected && s.pickOn]} accessibilityRole="radio" accessibilityState={{ selected }}>
      <Text style={[s.pickText, selected && s.pickTextOn]}>{label}</Text>
    </PressableScale>
  );
}

function Avatar({ name, me }: { name: string; me?: boolean }) {
  return (
    <View style={[s.avatar, { backgroundColor: me ? '#FFF386' : '#AAD8FF' }]}>
      <Text style={s.avatarText}>{name.slice(0, 1)}</Text>
    </View>
  );
}

/** 종합 점수 — 하늘색 그라디언트 고리(왼쪽 위가 살짝 열린) 안에 숫자 */
function ScoreHalo({ score }: { score: number }) {
  const size = 78, w = 4, r = (size - w) / 2, c = 2 * Math.PI * r;
  return (
    <View style={s.halo} accessible accessibilityLabel={`종합 궁합 ${score}점`}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <SvgGradient id="halo" x1="0" y1="0" x2="1" y2="0.1">
            {gradients.border.map((g, i) => <Stop key={g} offset={[0, 0.47, 1][i]} stopColor={g} />)}
          </SvgGradient>
        </Defs>
        {/* 12시에서 시계 방향으로 299° — 10시 방향이 비어 있다 */}
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="url(#halo)" strokeWidth={w} fill="none" strokeLinecap="round"
          strokeDasharray={`${c * (299 / 360)} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      <Text style={s.haloScore}>{score}</Text>
      <Text style={s.haloLabel}>종합 궁합</Text>
    </View>
  );
}

/** 내 프로필의 관계 → 궁합의 사이 (모르면 고르게 둔다) */
const RELATION_OF: Partial<Record<ProfileRelationship, Relationship>> = {
  lover: 'lover', spouse: 'lover', parent: 'family', child: 'family', sibling: 'family', friend: 'friend', work: 'work',
};

export default function CompatibilityScreen() {
  const { sendInvite, inviteShareSheet } = useInviteShare();
  // 나로 볼 프로필 — 다른 콘텐츠처럼 왼쪽 위 이름에서 고른다 (화면 범위가 user를 그 프로필로 바꿔 준다, 기본은 대표 프로필)
  const { user, profiles } = useApp();
  const primary = user;
  const { toast, owned } = usePremium();
  // 상대를 내 프로필 목록에서 불러왔으면 그 프로필 id (칸을 고치면 그대로 두고 함께 기록만)
  const [partnerProfileId, setPartnerProfileId] = useState<number | null>(null);
  // 불러온 상대의 정확한 태어난 시간 (시진 칸으로 나타낼 수 없을 때)
  const [presetTime, setPresetTime] = useState<string | null>(null);
  // 공유 링크(/r/{token})로 열면 공유된 궁합 결과를 바로 보여 주고, 입력 · 기록 · 지우기는 숨긴다
  const sharedView = useSharedView();
  const nav = useNavigation();
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [calendar, setCalendar] = useState<CalendarType>('solar');
  const [leap, setLeap] = useState(false);
  // 태어난 시간은 선택 — 고르지 않으면 모름
  const [sijin, setSijin] = useState<number | null>(null);
  const [jasi, setJasi] = useState<JasiSide | null>(null);
  const [showTime, setShowTime] = useState(false);
  // 모르면 null (서울로 계산)
  const [place, setPlace] = useState<BirthPlace | null>(null);
  const [showPlace, setShowPlace] = useState(false);
  const [gender, setGender] = useState<Gender | null>(null);
  const [mbti, setMbti] = useState<MBTI | null>(null);
  const [result, setResult] = useState<CompatibilityResult | null>(sharedView?.compat ?? null);
  const [showMbti, setShowMbti] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // 천생연분 스타에서 '궁합 상대로 추가'로 들어왔으면 그 스타 이름 (입력 칸을 채워 두고 폼을 먼저 보여 준다)
  const [fromStar, setFromStar] = useState<string | null>(null);
  // 저장된 상대 = 궁합 기록 (상대마다 하나, 최근에 본 순)
  const saved = useQuery({ queryKey: [...compatKeys.list, primary?.id, primary?.version], queryFn: () => compatApi.list(primary!.id), enabled: !!primary && !sharedView });
  // 내 링크로 상대가 본 궁합이 언제든 들어오니 탭에 올 때마다 새로
  const { refetch } = saved;
  useFocusEffect(useCallback(() => { if (user && !sharedView) refetch(); }, [user, sharedView, refetch]));

  const { ok: dateOk, iso: birthISO } = checkBirth(birth, calendar);
  const timeOk = sijin !== 0 || !!jasi;
  // MBTI는 모르면 비워 둔다 (궁합에서 빠진다)
  const ok = !!relationship && !!name.trim() && dateOk && !!gender && timeOk;
  // 버튼이 왜 안 눌리는지 — 하나라도 채우기 시작하면 남은 칸을 알려 준다
  const missing = [
    !relationship && '어떤 사이',
    !name.trim() && '이름',
    !dateOk && '생년월일',
    !gender && '성별',
    !timeOk && '자시의 자정 전·후',
  ].filter(Boolean) as string[];
  const started = !!relationship || !!name.trim() || !!birth || !!gender;

  // 생년월일을 다 쓰면 키보드를 내려 아래 칸이 보이게
  useEffect(() => { if (dateOk) Keyboard.dismiss(); }, [dateOk]);

  const resetForm = () => {
    setRelationship(null); setName(''); setBirth(''); setCalendar('solar'); setLeap(false);
    setSijin(null); setJasi(null); setShowTime(false);
    setPlace(null); setShowPlace(false);
    setGender(null); setMbti(null); setShowMbti(false);
    setPartnerProfileId(null); setPresetTime(null);
    setFromStar(null);
  };

  /** 상대 칸을 내 프로필 목록의 사람으로 채운다 */
  const fillFrom = (p: User) => {
    setPartnerProfileId(p.profileId ?? null);
    setName(p.nickname);
    setBirth((p.birthDateInput ?? p.birthDate).replace(/\D/g, ''));
    setCalendar(p.calendarType ?? 'solar');
    setLeap(!!p.isLeapMonth);
    const chip = p.birthTime ? sijinOf(p.birthTime) : null;
    setSijin(chip?.sijin ?? null);
    setJasi(chip?.jasi ?? null);
    setPresetTime(chip ? null : p.birthTime);
    setPlace(p.birthPlace ?? null);
    setGender(p.gender);
    setMbti(p.mbtiUnknown ? null : p.mbti);
    if (!relationship) setRelationship(RELATION_OF[p.relationship ?? 'other'] ?? null);
  };

  const [busy, setBusy] = useState(false);
  // 새로 본 궁합은 결과 전에 '궁합을 보고 있어요' 단계를 잠깐 보여 준다 (반려동물 궁합과 같다). 목록에서 다시 열면 바로
  const [fresh, setFresh] = useState<CompatibilityResult | null>(null);
  const [step, setStep] = useState(0);
  /** 서버가 계산하고 내 궁합 기록에 저장한다 (상대 정보는 기록을 지우면 함께 삭제). */
  const run = async (partner: PartnerInput & { relationship: Relationship; calendarType: CalendarType; isLeapMonth: boolean }) => {
    if (!user || busy) return;
    setBusy(true);
    try {
      const r = await compatApi.create(user.id, partner, { profileId: user.profileId, partnerProfileId });
      setStep(0);
      setFresh(r);
      setResult(r);
      queryClient.invalidateQueries({ queryKey: compatKeys.list });
      // 결과가 저장됐으니 다음 상대를 위해 입력 칸을 비운다 (실패하면 고칠 수 있게 남긴다)
      resetForm();
    } catch (e) {
      toast(e instanceof ApiError && e.code === 'INVALID_BIRTH_DATE' ? '상대의 생년월일을 확인해 주세요' : e instanceof ApiError && e.code === 'INVALID_BIRTH_PLACE' ? '상대가 태어난 곳을 다시 골라 주세요' : '궁합을 보지 못했어요. 잠시 후 다시 시도해 주세요');
    } finally {
      setBusy(false);
    }
  };
  const analyze = () => {
    if (!ok) return;
    run({
      relationship: relationship!,
      nickname: name.trim(),
      calendarType: calendar,
      birthDate: birthISO,
      isLeapMonth: calendar === 'lunar' && leap,
      birthTime: sijin === null ? presetTime : sijinTime(sijin, jasi),
      birthPlace: place,
      gender: gender!, mbti, bloodType: null,
    });
  };

  const removeResult = async () => {
    setConfirmDelete(false);
    if (result?.id == null) return;
    try {
      await compatApi.remove(result.id);
      queryClient.invalidateQueries({ queryKey: compatKeys.list });
      setResult(null);
      toast('상대 정보를 지웠어요');
    } catch {
      toast('지우지 못했어요. 잠시 후 다시 시도해 주세요');
    }
  };

  const { params } = useRoute<RouteProp<TabParamList, 'Compatibility'>>();
  // 친구 초대를 수락하면 서버가 계산한 결과가 바로 넘어온다 (파라미터가 바뀐 렌더에서 바로 반영)
  const [seenResult, setSeenResult] = useState<CompatibilityResult | undefined>();
  if (params?.result !== seenResult) {
    setSeenResult(params?.result);
    if (params?.result) setResult(params.result);
  }
  // 천생연분 스타에서 '궁합 상대로 추가' — 스타 정보로 칸을 채운다 (양력 · 시간 모름 · 동성이면 친구, 아니면 연인)
  const [seenStar, setSeenStar] = useState<NonNullable<typeof params>['star']>();
  if (params?.star && params.star !== seenStar) {
    const star = params.star;
    setSeenStar(star);
    resetForm();
    setResult(null);
    setName(star.nickname.slice(0, 12));
    setBirth(star.birthDate.replace(/\D/g, ''));
    setCalendar('solar');
    setGender(star.gender);
    // 나와 같은 성별이면 친구, 아니면 연인으로 골라 둔다
    setRelationship(user && star.gender === user.gender ? 'friend' : 'lover');
    setFromStar(star.nickname);
  }
  // 풀이 완성 알림을 눌러 오면 그 상대의 궁합을 연다 (기록 목록이 온 뒤 한 번)
  const [seenResultId, setSeenResultId] = useState<string | undefined>();
  if (params?.resultId && params.resultId !== seenResultId && saved.data) {
    setSeenResultId(params.resultId);
    const found = saved.data.find(r => String(r.id) === params.resultId);
    if (found) setResult(found);
  }
  // 내 링크로 상대가 본 궁합을 열면 '새 결과'를 끈다 (홈 알림·목록의 NEW)
  const newId = result?.isNew ? result.id : undefined;
  useEffect(() => {
    if (newId == null) return;
    compatApi.markSeen(newId).then(() => queryClient.invalidateQueries({ queryKey: compatKeys.list })).catch(() => {});
  }, [newId]);

  const isFresh = !!result && result === fresh;
  const steps = result ? LOADING_STEPS(user?.nickname ?? '', result.target.nickname) : [];
  // steps.length번째 한 박자는 "궁합을 다 봤어요"
  const loading = isFresh && step <= steps.length;
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setStep(n => n + 1), PREVIEW_STEP_MS);
    return () => clearTimeout(t);
  }, [loading, step]);

  if (!user) return null;

  if (result && loading) return <PreviewStepsScreen title="우리 둘의 궁합" heading="두 사람의 궁합을 보고 있어요" steps={steps} step={step} onBack={() => setResult(null)} />;

  if (result) {
    const rel = RELATIONSHIP_INFO[result.relationship];
    // 이 궁합을 본 내 프로필 (그때의 이름)
    const meProfile = (result.profileId != null ? profiles.find(p => p.profileId === result.profileId) : null) ?? primary ?? user;
    const me: User = { ...meProfile, nickname: result.myNickname ?? meProfile.nickname };
    const Appear = isFresh ? Reveal : React.Fragment;
    // 심층 궁합을 열었으면 공유 버튼에서 전체 리포트 링크도 고를 수 있다
    const deepItem = result.id != null ? ITEMS.compat(result.id, result.target.nickname, result.relationship) : null;
    const shareItem = deepItem && owned(deepItem.key) ? deepItem : undefined;
    return (
      <Screen title="우리 둘의 궁합" titleStyle={{ lineHeight: 21, letterSpacing: 0, color: isDark ? colors.ink : '#000000' }} contentStyle={{ paddingTop: 5 }} onBack={sharedView ? () => nav.goBack() : () => setResult(null)} right={<ShareIconButton item={shareItem} spec={compatSpec(me, result)} />}>
        <Appear>
        <ImageBackground source={HERO[result.relationship]} style={s.hero} imageStyle={s.fill} resizeMode="cover">
          <View style={s.heroLogo}><Logo height={29} /></View>
          <View style={s.pair}>
            <Avatar name={me.nickname} me />
            <RelationIcon relationship={result.relationship} />
            <Avatar name={result.target.nickname} />
          </View>
          <Text style={s.pairNames}>{me.nickname} · {result.target.nickname} · {rel.label}</Text>
          <ScoreHalo score={result.total} />
          <Text style={s.heroSummary}>{result.summary}</Text>
        </ImageBackground>

        <SectionHeader title="분야별 궁합" variant="figma" style={{ marginTop: 18 }} />
        <Card style={{ padding: 12, gap: 16 }}>
          {BARS.map((b, i) => (
            <View key={b.k} style={s.barRow}>
              <View style={s.barIco}>{typeof b.icon === 'string'
                ? <SolidIcon name={b.icon} size={b.icon === 'coins' ? 15 : 18} color={b.c} />
                : <Image source={b.icon.src} style={{ width: b.icon.size, height: b.icon.size }} resizeMode="contain" accessible={false} />}</View>
              <View style={{ flex: 1, gap: 8 }}>
                <View style={s.barHead}>
                  <Text style={s.barLabel}>{rel.bars[b.k]}</Text>
                  <Text style={[s.barLabel, { color: b.c }]}>{result[b.k]}</Text>
                </View>
                <ScoreBar value={result[b.k]} color={b.c} track={colors.lavender} height={6} delay={300 + i * 90} />
              </View>
            </View>
          ))}
        </Card>

        <ShareCta item={shareItem} spec={compatSpec(me, result)} style={{ marginTop: 12 }} />

        <SectionHeader title="관점별 풀이" variant="figma" />
        <View style={{ gap: 16 }}>
          {result.points.map(p => (
            <Card key={p.title} style={s.point}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <SolidIcon name="book" size={20} color={colors.accent} />
                {/* 제목 앞 한자 한 글자("命 ")는 떼고 쓴다 */}
                <Text style={s.pointTitle}>{p.title.slice(2)}</Text>
              </View>
              <Text style={s.pointText}>{p.text}</Text>
            </Card>
          ))}
        </View>

        {isPrivateInvite(result) ? (
          <Text style={[txt.small, { marginTop: 20 }]}>상대의 생년월일은 공개하지 않고, 두 사람의 프로필로 심층 궁합을 볼 수 있어요.</Text>
        ) : null}

        {result.id != null ? (
          <>
            <DeepSection u={me} r={result} id={result.id} />
            {/* 속마음은 연애 리포트라 연인일 때만 */}
            {!isPrivateInvite(result) && result.relationship === 'lover' ? <CrushSection u={me} r={result} id={result.id} /> : null}
          </>
        ) : null}

        {sharedView ? null : <PrimaryButton label="다른 사람과 궁합 보기" variant="soft" size="medium" labelStyle={{ ...sansW('600'), fontSize: 14, letterSpacing: 0, color: colors.ink }} onPress={() => setResult(null)} style={{ marginTop: 16 }} />}
        {result.id != null && !sharedView ? (
          <PressableScale onPress={() => setConfirmDelete(true)} hitSlop={8} style={{ alignSelf: 'center', marginTop: 12 }}>
            <Text style={s.deleteLink}>{result.target.nickname}님 정보 지우기</Text>
          </PressableScale>
        ) : null}
        <Disclaimer compact />
        </Appear>
        <BottomSheet visible={confirmDelete} onClose={() => setConfirmDelete(false)}>
          <Text style={[txt.h2, { textAlign: 'center' }]}>{result.target.nickname}님 정보를 지울까요?</Text>
          <Text style={[txt.small, { textAlign: 'center', marginTop: 8 }]}>상대 정보와 궁합 결과가 바로 지워져요.{'\n'}열어 둔 {result.relationship === 'lover' ? '심층 궁합·속마음도' : '심층 궁합도'} 다시 볼 수 없어요.</Text>
          <PrimaryButton label="지우기" onPress={removeResult} style={{ marginTop: 20 }} />
          <PrimaryButton label="취소" variant="soft" onPress={() => setConfirmDelete(false)} style={{ marginTop: 8 }} />
        </BottomSheet>
      </Screen>
    );
  }

  return (
    <Screen
      largeTitle="궁합"
      subtitle="상대의 정보로 세 가지 관점의 궁합을 봐요"
      right={<PointPill attendHint quiet />}
      footer={(
        <>
          {started && missing.length ? <Text style={[txt.caption, { textAlign: 'center', marginBottom: 8 }]}>남은 칸 · {missing.join(', ')}</Text> : null}
          <PrimaryButton label={busy ? '궁합 보는 중…' : '궁합 보기'} onPress={analyze} disabled={!ok || busy} />
        </>
      )}
    >
      {/* 누구로 볼지 — 다른 콘텐츠와 같은 프로필 선택 */}
      <ProfileSwitch style={{ marginBottom: 12 }} />
      {/* 두 사람 — 나 · 마스코트 · 아직 비어 있는 상대 */}
      <LinearGradient colors={PAIR_SKY} locations={[0, 0.53, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.pairSheet}>
        <View style={s.pairTile}>
          <View style={[s.pairSeal, { backgroundColor: colors.accent }]}><Text style={[s.pairSealText, { color: colors.white }]}>{user.nickname.slice(0, 1)}</Text></View>
          <Text style={s.pairName} numberOfLines={1}>{user.nickname}</Text>
          <Text style={s.pairSub} numberOfLines={1}>{user.mbti}</Text>
        </View>
        <View style={s.pairMid}><Mascot name="friends" size={58} /></View>
        <View style={s.pairTile}>
          <View style={[s.pairSeal, s.pairEmpty]}><Text style={s.pairSealText}>{name.trim() ? name.trim().slice(0, 1) : '?'}</Text></View>
          <Text style={s.pairName} numberOfLines={1}>{name.trim() || '그 사람'}</Text>
          <Text style={s.pairSub} numberOfLines={1}>{relationship ? RELATIONSHIP_INFO[relationship].label : '정보를 채워 주세요'}</Text>
        </View>
      </LinearGradient>
      <PressableScale onPress={sendInvite} style={[s.listRow, { marginTop: 16 }]} scaleTo={0.98} accessibilityLabel="상대에게 링크로 궁합 신청 받기">
        <View style={s.rowIco}><Icon name="send" size={18} color={colors.accent} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.rowTitle}>생일을 모른다면, 링크로 신청받기</Text>
          <Text style={s.rowSub}>상대가 링크를 열면 둘의 궁합이 바로 나와요</Text>
        </View>
        <Icon name="chevronRight" size={20} color={colors.inkMute} strokeWidth={2} />
      </PressableScale>

      {fromStar ? (
        <View style={[s.listRow, { marginTop: 16 }]}>
          <View style={s.rowIco}><Text style={s.savedSealText}>緣</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={s.rowTitle} numberOfLines={1}>{fromStar}님 정보를 넣어 뒀어요</Text>
            <Text style={s.rowSub}>공개된 양력 생일로 채웠어요. 확인하고 궁합을 보세요</Text>
          </View>
        </View>
      ) : null}

      {saved.data?.length && !fromStar ? (
        <>
          <SectionHeader title="저장된 상대" caption="눌러서 자세히 보기" />
          <View style={{ gap: 8 }}>
            {saved.data.map(r => (
              <PressableScale key={r.id} onPress={() => setResult(r)} style={s.listRow} scaleTo={0.98} accessibilityLabel={`${r.target.nickname}님과 궁합 다시 보기`}>
                <View style={s.rowIco}><Text style={s.savedSealText}>{r.target.nickname.slice(0, 1)}</Text></View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={s.rowTitle} numberOfLines={1}>{r.target.nickname}</Text>
                    {birthOf(r.target) ? <Text style={s.rowBirth}>{birthOf(r.target)}</Text> : null}
                    {r.isNew ? <Text style={s.newBadge}>NEW</Text> : null}
                  </View>
                  <Text style={s.rowSub} numberOfLines={1}>
                    {RELATIONSHIP_INFO[r.relationship].label}
                    {traitsOf(r.target) ? ` · ${traitsOf(r.target)}` : ''}
                    {r.id != null && owned(`compat:${r.id}`) ? ' · 심층 궁합' : ''}
                    {r.id != null && owned(`crush:${r.id}`) ? ' · 속마음' : ''}
                  </Text>
                </View>
                <Text style={s.savedScore}>{r.total}</Text>
                <Icon name="chevronRight" size={20} color={colors.inkMute} strokeWidth={2} />
              </PressableScale>
            ))}
          </View>
        </>
      ) : null}
      <SectionHeader title="새 상대와 궁합 보기" />
      <Card style={s.form}>

        <View>
          <Label>어떤 사이인가요?</Label>
          <View style={s.relGrid}>
            {RELATIONSHIPS.map(x => {
              const on = relationship === x.k;
              return (
                <PressableScale key={x.k} onPress={() => setRelationship(x.k)} haptic scaleTo={0.96} style={[s.relCell, on && s.relOn]} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${x.l} · ${x.hint}`}>
                  <View style={[s.relIco, on && s.relIcoOn]}><RelationIcon relationship={x.k} color={colors.accent} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.relLabel} numberOfLines={1}>{x.l}</Text>
                    <Text style={s.relHint} numberOfLines={1}>{x.hint}</Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {profiles.some(p => p.profileId !== user.profileId) ? (
          <View>
            <Label>내 프로필에서 불러오기</Label>
            {/* 가로로 넘기는 사람 카드 — 이름만으로는 같은 이름(김태풍 둘)을 못 가려서 관계 · 태어난 해를 함께 */}
            <HScroll style={s.pickScroll} contentContainerStyle={s.pickRow}>
              {profiles.filter(p => p.profileId !== user.profileId).map(p => {
                const on = partnerProfileId === p.profileId;
                return (
                  <PressableScale key={p.profileId} onPress={() => fillFrom(p)} haptic scaleTo={0.96} style={[s.pickCard, on && s.pickCardOn]}
                    accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${p.nickname}, ${RELATIONSHIP_LABEL[p.relationship ?? 'other']}, ${p.birthDate.slice(0, 4)}년생 불러오기`}>
                    <View style={[s.pickSeal, on && s.pickSealOn]}><Text style={s.pickSealText}>{p.nickname.slice(0, 1)}</Text></View>
                    <View style={{ maxWidth: 96 }}>
                      <Text style={[s.pickName, on && { fontWeight: '700' }]} numberOfLines={1}>{p.nickname}</Text>
                      <Text style={s.pickSub} numberOfLines={1}>{RELATIONSHIP_LABEL[p.relationship ?? 'other']} · {p.birthDate.slice(2, 4)}년생</Text>
                    </View>
                  </PressableScale>
                );
              })}
            </HScroll>
          </View>
        ) : null}

        <View>
          <Label>상대 이름</Label>
          <TextField compact value={name} onChangeText={setName} placeholder="이름 또는 닉네임" maxLength={12} />
        </View>

        <View>
          <BirthDateField compact label={<Text style={[s.fieldLabel, { marginBottom: 0 }]}>생년월일</Text>} digits={birth} onChange={setBirth}
            calendar={calendar} onCalendar={setCalendar} leap={leap} onLeap={setLeap} />
        </View>

        <View>
          <Label>태어난 시간 (선택)</Label>
          <PressableScale onPress={() => setShowTime(v => !v)} style={[s.select, showTime && { borderColor: colors.accent }]} scaleTo={0.98} accessibilityLabel="태어난 시간 고르기">
            <Text style={[s.selectText, sijin === null && { color: colors.inkMute }]}>{sijin === null ? '모르면 비워 두세요' : sijinLabel(sijin, jasi)}</Text>
            <View style={{ transform: [{ rotate: showTime ? '180deg' : '0deg' }] }}><Icon name="chevronDown" size={20} color={colors.inkMute} strokeWidth={2} /></View>
          </PressableScale>
          {showTime && (
            <View style={{ marginTop: 8, gap: 8 }}>
              <SijinGrid sijin={sijin} jasi={jasi}
                onPick={b => { setSijin(b); if (b !== 0) { setJasi(null); setShowTime(false); } }}
                onJasi={side => { setJasi(side); setShowTime(false); }} />
              <OptionChip compact label="몰라요" selected={sijin === null} onPress={() => { setSijin(null); setJasi(null); setShowTime(false); }} />
            </View>
          )}
        </View>

        <View>
          <Label>태어난 곳 (선택)</Label>
          <PressableScale onPress={() => setShowPlace(v => !v)} style={[s.select, showPlace && { borderColor: colors.accent }]} scaleTo={0.98} accessibilityLabel="태어난 곳 고르기">
            <Text style={[s.selectText, !place && { color: colors.inkMute }]} numberOfLines={1}>{place ? placeLabel(place) : '모르면 비워 두세요 · 서울로 봐요'}</Text>
            <View style={{ transform: [{ rotate: showPlace ? '180deg' : '0deg' }] }}><Icon name="chevronDown" size={20} color={colors.inkMute} strokeWidth={2} /></View>
          </PressableScale>
          {showPlace && (
            <View style={{ marginTop: 8 }}>
              <BirthPlaceSearch compact selected={place} onPick={p => { Keyboard.dismiss(); setPlace(p); setShowPlace(false); }} />
            </View>
          )}
        </View>

        <View>
          <Label>성별</Label>
          <View style={s.row}>
            <Pick label="여성" selected={gender === 'female'} onPress={() => setGender('female')} />
            <Pick label="남성" selected={gender === 'male'} onPress={() => setGender('male')} />
          </View>
        </View>

        <View>
          <Label>MBTI (선택)</Label>
          <PressableScale onPress={() => setShowMbti(v => !v)} style={[s.select, showMbti && { borderColor: colors.accent }]} scaleTo={0.98} accessibilityLabel="MBTI 고르기">
            <Text style={[s.selectText, !mbti && { color: colors.inkMute }]}>{mbti ? `${mbti} · ${MBTI_INFO[mbti].nickname}` : '모르면 비워 두세요'}</Text>
            <View style={{ transform: [{ rotate: showMbti ? '180deg' : '0deg' }] }}><Icon name="chevronDown" size={20} color={colors.inkMute} strokeWidth={2} /></View>
          </PressableScale>
          {showMbti && (
            <View style={[s.grid, { marginTop: 8 }]}>
              {MBTI_LIST.map(t => (
                <OptionChip key={t} compact style={s.mbtiCell} label={t} sub={MBTI_INFO[t].nickname} selected={mbti === t} onPress={() => { setMbti(t); setShowMbti(false); }} />
              ))}
              <OptionChip compact style={{ width: '100%' }} label="몰라요" selected={!mbti} onPress={() => { setMbti(null); setShowMbti(false); }} />
            </View>
          )}
        </View>


        {!mbti ? <Text style={[txt.small, { marginTop: -4 }]}>모르는 정보는 빼고 사주로 봐요.</Text> : null}
      </Card>
      <Disclaimer compact />
      {inviteShareSheet}
    </Screen>
  );
}

/** 심층 궁합: 열기 전엔 가격 카드, 열면 서버가 계산한 두 사람 비교 */
function DeepSection({ u, r, id }: { u: User; r: CompatibilityResult; id: number }) {
  const item = ITEMS.compat(id, r.target.nickname, r.relationship);
  const content = usePremiumContent<DeepCompatibility>({ kind: 'compat', id });
  const { reading, retry } = useReading<CompatReading>(content);
  const fetching = useJustOpenedFetching(content);
  // 공유 링크에는 공유된 리포트만
  const shared = useSharedView();
  if (shared && shared.contentKey !== item.key) return null;
  if (!content.open) return <LockedCard item={item} />;
  return (
    <>
      <SectionHeader variant="figma" title="심층 궁합 리포트" caption="두 사람의 세 가지 관점을 하나로 엮은 풀이" />
      {content.data ? <CompatDeep u={u} r={r} D={content.data.data} reading={reading} onRetry={retry} /> : fetching ? <ReadingOpeningCard kind="compat" /> : <BodyState error={content.isError} onRetry={() => content.refetch()} />}
    </>
  );
}

/** 그 사람의 속마음 */
function CrushSection({ u, r, id }: { u: User; r: CompatibilityResult; id: number }) {
  const item = ITEMS.crush(id, r.target.nickname);
  const content = usePremiumContent<CrushReport>({ kind: 'crush', id });
  const { reading, retry } = useReading<CrushReading>(content);
  const fetching = useJustOpenedFetching(content);
  const shared = useSharedView();
  if (shared && shared.contentKey !== item.key) return null;
  if (!content.open) return <LockedCard item={item} />;
  if (!content.data) return fetching ? <ReadingOpeningCard kind="crush" /> : <BodyState error={content.isError} onRetry={() => content.refetch()} />;
  return (
    <>
      <CrushView r={r} R={content.data.data} reading={reading} onRetry={retry} shareAction={<ShareIconButton item={item} spec={crushSpec(u, r, content.data.data)} />} />
      <ShareCta item={item} spec={crushSpec(u, r, content.data.data)} />
    </>
  );
}

/** 새로 본 궁합의 결과 전 단계 (반려동물 궁합과 같은 연출) */
const LOADING_STEPS = (me: string, partner: string) => [
  { key: 'chart', label: `${me}님과 ${partner}님의 사주 펼치기`, sub: '두 사람의 원국을 세웠어요' },
  { key: 'mix', label: '두 사람의 기운 겹쳐 보기', sub: '합과 충을 살펴봤어요' },
  { key: 'score', label: '분야별 궁합 매기기', sub: '분야마다 점수를 냈어요' },
];

/** 궁합 결과 상단 카드 배경 — 관계마다 다른 그림 */
const HERO: Record<Relationship, ImageSourcePropType> = {
  lover: ART.compatHero, friend: ART.compatHeroFriend, family: ART.compatHeroFamily, work: ART.compatHeroWork,
};

const s = StyleSheet.create({
  // 카드(Card) 안쪽 여백만큼 바깥으로 넓혀 가장자리까지 넘기게
  pickScroll: { marginHorizontal: -16 },
  pickRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 16 },
  pickCard: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingLeft: 8, paddingRight: 14, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.surface },
  pickCardOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  pickSeal: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  pickSealOn: { backgroundColor: colors.surface },
  pickSealText: { fontSize: 14, fontWeight: '700', letterSpacing: -0.56, color: colors.ink },
  pickName: { fontSize: 13, fontWeight: '600', letterSpacing: -0.52, color: colors.ink },
  pickSub: { marginTop: 1, fontSize: 11, letterSpacing: -0.4, color: colors.inkMute },
  // 시작 화면
  pairSheet: { flexDirection: 'row', alignItems: 'center', height: 120, paddingHorizontal: 17, borderRadius: radius.lg },
  pairTile: { width: 96, height: 96, borderRadius: radius.lg, backgroundColor: colors.surface, alignItems: 'center', paddingTop: 11, paddingHorizontal: 6, shadowColor: '#28B2FE', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  pairSeal: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pairEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.accent, backgroundColor: colors.surface },
  pairSealText: { fontSize: 18, fontWeight: '700', letterSpacing: -0.72, color: colors.ink },
  pairName: { marginTop: 8, fontSize: 14, fontWeight: '700', letterSpacing: -0.56, color: colors.ink },
  pairSub: { fontSize: 11, lineHeight: 14, letterSpacing: -0.55, color: colors.inkMute },
  pairMid: { flex: 1, alignItems: 'center' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, borderRadius: radius.lg, backgroundColor: colors.card },
  rowIco: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { flexShrink: 1, fontSize: 14, fontWeight: '700', letterSpacing: -0.56, color: colors.ink },
  rowBirth: { fontSize: 12, letterSpacing: -0.4, color: colors.inkMute },
  rowSub: { marginTop: 4, fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: colors.ink },
  savedSealText: { fontSize: 16, fontWeight: '700', letterSpacing: -0.64, color: colors.ink },
  savedScore: { fontSize: 20, fontWeight: '600', letterSpacing: -0.8, color: colors.love, fontVariant: ['tabular-nums'] },
  form: { gap: 16, padding: 16 },
  fieldLabel: { fontSize: 14, fontWeight: '600', letterSpacing: -0.56, color: colors.ink, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  mbtiCell: { flexGrow: 1, flexBasis: '22%' },
  relGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 7, rowGap: 8 },
  relCell: { flexBasis: '45%', flexGrow: 1, height: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 10, paddingRight: 6, borderRadius: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surface },
  // 고른 칸은 하늘색 테두리 + 옅은 바탕 — 진한 채움은 '궁합 보기' 버튼에만
  relOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent, borderWidth: 1.5 },
  relIcoOn: { backgroundColor: colors.surface },
  relIco: { width: 28, height: 28, borderRadius: 6, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  relLabel: { fontSize: 13, fontWeight: '700', letterSpacing: -0.52, color: colors.ink },
  relHint: { fontSize: 11, lineHeight: 18, letterSpacing: -0.55, color: colors.inkMute },
  select: { height: 36, borderRadius: 6, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.surface, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 13, fontWeight: '500', color: colors.ink },
  pick: { flex: 1, height: 36, borderRadius: 5, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  pickOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  pickTextOn: { fontWeight: '700' },
  pickText: { fontSize: 13, fontWeight: '600', letterSpacing: -0.26, color: colors.ink },
  newBadge: { fontSize: 10, fontWeight: '800', color: colors.white, backgroundColor: colors.accent, borderRadius: 4, paddingHorizontal: 4, paddingVertical: 1, overflow: 'hidden' },
  deleteLink: { ...sansW('700'), fontSize: 12, lineHeight: 20, fontWeight: '700', letterSpacing: -0.48, color: colors.inkMute, textDecorationLine: 'underline' },
  error: { ...sansW('400'), color: colors.danger, fontSize: 12, marginTop: 6 },
  // 히어로 색은 밤하늘 그림 위라 화면 모드와 상관없이 고정
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.white },
  avatarText: { ...sansW('700'), fontSize: 14, fontWeight: '700', color: '#000000', letterSpacing: -0.7 },
  hero: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.heroBg, paddingTop: 26, paddingBottom: 18, paddingHorizontal: 24, alignItems: 'center' },
  // ImageBackground 는 크기를 안 주면 웹에서 그림 원래 크기로 그린다
  fill: { width: '100%', height: '100%' },
  heroLogo: { position: 'absolute', left: 12, top: 6 },
  halo: { width: 78, height: 78, alignItems: 'center', justifyContent: 'center', marginTop: 11, marginBottom: 19 },
  haloScore: { ...sansW('600'), fontSize: 32, lineHeight: 34, fontWeight: '600', letterSpacing: -1.6, color: colors.white, fontVariant: ['tabular-nums'] },
  haloLabel: { ...sansW('600'), fontSize: 10, fontWeight: '600', letterSpacing: -0.5, color: colors.white },
  pair: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pairNames: { ...sansW('400'), color: '#DDDDDD', fontSize: 13, lineHeight: 18, letterSpacing: -0.65, marginTop: 6 },
  heroSummary: { ...sansW('700'), color: colors.white, fontSize: 13, lineHeight: 18, fontWeight: '700', letterSpacing: -0.65, textAlign: 'center' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  barIco: { width: 38, height: 38, borderRadius: 6, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  barHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabel: { ...sansW('700'), lineHeight: 17, fontSize: 14, fontWeight: '700', letterSpacing: -0.56, color: colors.ink, fontVariant: ['tabular-nums'] },
  point: { padding: 16, borderRadius: radius.sm },
  pointTitle: { ...sansW('700'), flexShrink: 1, lineHeight: 17, fontSize: 14, fontWeight: '700', letterSpacing: -0.56, color: colors.ink },
  pointText: { ...sansW('400'), marginTop: 4, fontSize: 13, lineHeight: 18, letterSpacing: -0.65, color: colors.ink },
});
