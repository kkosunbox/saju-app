/**
 * 포인트 · 열람권 · 출석 · 공유 보상 (서버) · 이달의 미션 체크(기기 저장).
 * 포인트와 열람권은 회원만 가진다. 게스트가 쓰려 하면 로그인으로 보낸다.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import BottomSheet from '../components/BottomSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import { useApp } from './AppContext';
import { Item, PACKS, Pack, fmtN, fmtP, newYearKeyOfMonth, packBonus, packDoubles, packFor, ro } from '../services/premium/catalog';
import { announceReadingDone } from '../services/readingDone';
import Icon from '../components/Icon';
import { Amount, Coin } from '../components/Amount';
import { ownedContents } from '../services/premium/owned';
import { Entitlement, MySubscription, type UnlockInput, type Wallet, pointsApi, pointsKeys } from '../services/server/pointsApi';
import { SubscriptionBadge } from '../components/premium/SubscriptionBadge';
import { CrushAskForm, crushUnlockInput } from '../components/premium/PairPlay';
import { listReadings, readingsKey } from '../services/server/premiumReadings';
import { ApiError } from '../api/client';
import { queryClient } from '../api/query';
import PrimaryButton from '../components/PrimaryButton';
import PressableScale from '../components/PressableScale';
import { router, useGlobalSearchParams, usePathname } from 'expo-router';
import { goLogin } from '../services/loginIntent';
import { shareLink, supportsRewardedShare } from '../services/share/linkShare';
import { trackLinkShare } from '../services/share/trackShare';
import { trackAction } from '../services/screenViews';
import { colors } from '../theme/colors';
import { radius, sansW, txt } from '../theme/typography';

type Sheet = { type: 'unlock'; item: Item; onDone?(): void; profileId?: number; input?: UnlockInput; returnTo: string } | null;

interface PremiumState {
  ready: boolean;
  points: number;
  /** 30일 안에 만료되는 포인트 */
  expiringSoon: number;
  attendedToday: boolean;
  /** 오늘 출석 체크로 받는 알 (구독 중이면 2배) */
  attendanceReward: number;
  attendanceDoubled: boolean;
  /** 끝나지 않은 내 구독 (없으면 null, 결제 실패 재시도 중 포함) */
  subscription: MySubscription | null;
  /** 지금 구독 혜택을 받는 중 */
  subscribed: boolean;
  /** 구독 혜택으로 무료로 열 수 있는 콘텐츠 (이번 달 월별 상세운세, 이번 달 혜택을 아직 안 씀). profileId 없으면 대표 프로필 */
  subscriptionFree(key: string, profileId?: number): boolean;
  missions: Record<string, boolean>;
  /** 그 프로필(없으면 대표 프로필)의 지금 정보로 열려 있는지 */
  owned(key: string, profileId?: number): boolean;
  /** 그해 신년운세에 포함돼 알 없이 열 수 있는 월별 상세운세 (아직 열지 않음) */
  yearCovered(key: string, profileId?: number): boolean;
  /** 그 프로필(없으면 대표 프로필)로 이 콘텐츠를 산 기록 — 지금 정보로 연 것과 고치기 전 정보로 본 것, 최근 순 */
  records(key: string, profileId?: number): Entitlement[];
  /** 모든 프로필의 열람권 (구매 기록) */
  entitlements: Entitlement[];
  ownedCount: number;
  /** profileId: 어느 프로필로 열지 (없으면 대표 프로필) */
  /** input: 속마음을 열 때 남기는 지금 상황·고민 */
  openUnlock(item: Item, onDone?: () => void, profileId?: number, input?: UnlockInput): void;
  /** returnTo: 충전을 마치면 돌아갈 화면 (없으면 내 알 화면) */
  openCharge(i: number, returnTo?: string): void;
  /** 아직 알을 충전한 적이 없어 다음 충전이 1+1 (게스트는 가입하면 받을 수 있어 true) */
  firstCharge: boolean;
  attend(): Promise<void>;
  toggleMission(key: string): void;
  /** 공유 보상: 하루 한 번 +10알 (서버가 판단). 링크를 복사만 한 경우는 요청하지 않는다 */
  rewardShare(key: string): Promise<void>;
  /** 운Pick 링크를 공유하고, 오늘 첫 공유면 +10알 */
  shareForPoints(): Promise<void>;
  shareRewardsLeft: number;
  /** onPress가 있으면 눌러서 이동할 수 있는 토스트 (끝에 › 표시) */
  toast(msg: string, onPress?: () => void): void;
  goWallet?: () => void;
  setGoWallet(fn: () => void): void;
  /** 아직 알려 주지 않은 가입 축하 알 (0이면 없음). 가입한 그 화면에서 한 번 보여 주고 지운다 */
  welcomeBonus: number;
  /** 다른 시트(열기 · 초대 안내)가 떠 있어 가입 축하 알림을 미뤄 둘 때 */
  welcomeBonusHeld: boolean;
  /** +1이면 가입 축하 알림을 미루고, -1이면 푼다 (useHoldWelcomeBonus) */
  holdWelcomeBonus(delta: 1 | -1): void;
  dismissWelcomeBonus(): void;
}

const Ctx = createContext<PremiumState | null>(null);
export const SHARE_P = 10;
const CONTENT_RETURN_PARAMS = ['profileId', 'entitlementId', 'resultId', 'petId', 'childId', 'year', 'y', 'm', 'purpose', 'date'];

const UNLOCK_ERROR: Record<string, string> = {
  INSUFFICIENT_POINTS: '알이 모자라요. 충전 후 다시 열어 주세요',
  CONTENT_NOT_FOR_SALE: '지금은 열 수 없는 콘텐츠예요',
  READING_UNAVAILABLE: '지금은 AI 풀이를 쓸 수 없어 잠시 열 수 없어요. 알은 쓰이지 않았어요',
};

/** 지갑·내역·열람권을 서버에서 다시 읽는다 */
export const refreshPoints = () => queryClient.invalidateQueries({ queryKey: ['points'] });

export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const { account, user, profiles } = useApp();
  const primaryId = user?.profileId ?? null;
  const member = !!account;
  // 가입 축하 알은 지갑을 처음 만든 응답에만 실려 온다. 가입 직후엔 캐시를 비우고 다시 읽느라 그 응답이 화면까지 못 올 수 있어서,
  // 받는 즉시 기기에 적어 두고 메인이 보여 준 뒤 지운다
  const welcomeKey = account ? `onulna:welcomeBonus:${account.id}` : null;
  const [stored, setStored] = useState<{ key: string | null; value: number }>({ key: null, value: 0 });
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const wallet = useQuery({
    queryKey: [...pointsKeys.wallet, account?.id],
    queryFn: async () => {
      const w = await pointsApi.wallet();
      if (welcomeKey && w.signupBonus > 0) {
        setStored({ key: welcomeKey, value: w.signupBonus });
        AsyncStorage.setItem(welcomeKey, String(w.signupBonus)).catch(() => {});
      }
      return w;
    },
    enabled: member,
  });
  const unlocks = useQuery({ queryKey: [...pointsKeys.unlocks, account?.id], queryFn: pointsApi.unlocks, enabled: member });
  const sub = useQuery({ queryKey: [...pointsKeys.subscription, account?.id], queryFn: pointsApi.mySubscription, enabled: member });
  // AI 풀이는 서버가 백그라운드로 쓴다. 쓰는 중인 게 있으면 지켜보다가 다 쓰면 어디에 있든 알려 준다
  const readings = useQuery({
    queryKey: [...readingsKey, account?.id],
    queryFn: listReadings,
    enabled: member,
    refetchInterval: q => (q.state.data?.some(r => r.status === 'writing') ? 5000 : false),
  });
  const readingStatus = useRef<Map<string, string>>(new Map());
  const [missionState, setMissionState] = useState<{ key: string | null; value: Record<string, boolean> }>({ key: null, value: {} });
  const [sheet, setSheet] = useState<Sheet>(null);
  const [busy, setBusy] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ msg: string; onPress?: () => void } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const goWalletRef = useRef<() => void>(undefined);

  // 이달의 미션 체크는 기기에만 저장한다 (계정별)
  const missionKey = account ? `onulna:missions:${account.id}` : null;
  const missions = missionState.key === missionKey ? missionState.value : {};

  useEffect(() => {
    if (!welcomeKey) return;
    AsyncStorage.getItem(welcomeKey)
      .then(v => { if (v) setStored(w => (w.key === welcomeKey ? w : { key: welcomeKey, value: Number(v) || 0 })); })
      .catch(() => {});
  }, [welcomeKey]);
  const welcomeBonus = welcomeKey && dismissedKey !== welcomeKey && stored.key === welcomeKey ? stored.value : 0;
  const [welcomeHolds, setWelcomeHolds] = useState(0);
  const holdWelcomeBonus = useCallback((delta: 1 | -1) => setWelcomeHolds(n => Math.max(0, n + delta)), []);
  useEffect(() => {
    if (!missionKey) return;
    AsyncStorage.getItem(missionKey)
      .then(v => setMissionState({ key: missionKey, value: v ? JSON.parse(v) : {} }))
      .catch(() => setMissionState({ key: missionKey, value: {} }));
  }, [missionKey]);

  const entitlements = useMemo(() => unlocks.data ?? [], [unlocks.data]);
  /** 열람권의 프로필 (프로필이 여럿이 되기 전에 연 것은 대표 프로필) */
  const profileOf = useCallback((e: Entitlement) => e.profileId ?? primaryId, [primaryId]);
  /** 심층 궁합 · 속마음은 궁합 기록의 프로필로, 우리 아이 사주는 가족으로 정해져서 프로필을 고르지 않는다 */
  const byRecord = (key: string) => key.startsWith('compat:') || key.startsWith('crush:') || key.startsWith('child:');
  const owned = useCallback(
    (key: string, profileId?: number) => {
      const pid = profileId ?? primaryId;
      return entitlements.some(e => e.contentKey === key && e.current && (byRecord(key) || profileOf(e) === pid));
    },
    [entitlements, profileOf, primaryId],
  );
  /** 그해 신년운세로 열 수 있는데 아직 열지 않은 월별 상세운세 (잠금 해제 버튼을 누르면 알 없이 열린다) */
  const yearCovered = useCallback(
    (key: string, profileId?: number) => {
      const year = newYearKeyOfMonth(key);
      return !!year && owned(year, profileId) && !owned(key, profileId);
    },
    [owned],
  );
  const records = useCallback(
    (key: string, profileId?: number) => {
      const pid = profileId ?? primaryId;
      return entitlements.filter(e => e.contentKey === key && (byRecord(key) || profileOf(e) === pid));
    },
    [entitlements, profileOf, primaryId],
  );
  const points = wallet.data?.balance ?? 0;
  const firstCharge = member ? !!wallet.data?.firstChargeEligible : true;
  const subscription = member ? sub.data ?? null : null;
  const subscribed = !!subscription?.benefits.active;
  const subscriptionFree = useCallback(
    (key: string, profileId?: number) =>
      subscribed && key === subscription?.benefits.monthlyContentKey && !subscription?.benefits.monthlyUsed && !owned(key, profileId),
    [subscribed, subscription, owned],
  );

  const toast = useCallback((msg: string, onPress?: () => void) => {
    setToastMsg({ msg, onPress });
    clearTimeout(toastTimer.current);
    // 누를 수 있는 토스트는 누를 틈을 조금 더 준다
    toastTimer.current = setTimeout(() => setToastMsg(null), onPress ? 4000 : 2200);
  }, []);

  async function doUnlock(it: Item, onDone?: () => void, profileId?: number, input?: UnlockInput) {
    if (busy) return;
    setBusy(true);
    try {
      const r = await pointsApi.unlock(it.key, profileId, input);
      await refreshPoints();
      setSheet(null);
      toast(r.viaSubscription ? `구독 혜택으로 ${it.title}이(가) 무료로 열렸어요` : `${it.title}이(가) 열렸어요`);
      onDone?.();
    } catch (e) {
      toast((e instanceof ApiError && UNLOCK_ERROR[e.code]) || '열지 못했어요. 잠시 후 다시 시도해 주세요');
      refreshPoints();
    } finally {
      setBusy(false);
    }
  }

  /** 결제 화면은 플랫폼별로 웹 Toss / iOS App Store / Android Play를 사용한다. 상품·금액은 결제 화면이 보여 주므로 확인 시트 없이 바로 간다 */
  function doCharge(i: number, returnTo?: string) {
    router.push({ pathname: '/charge', params: { productId: PACKS[i][3], ...(returnTo ? { returnTo } : null) } });
  }

  /** 게스트가 포인트 기능을 쓰려 하면 로그인으로 보낸다. 로그인했으면 false */
  // 열려던 콘텐츠는 로그인 화면에 보여 주고, 로그인한 뒤 이 화면으로 돌아온다
  const pathname = usePathname();
  const routeParams = useGlobalSearchParams();
  function contentReturnTo(profileId?: number): string {
    const query = new URLSearchParams();
    for (const key of CONTENT_RETURN_PARAMS) {
      const value = routeParams[key];
      if (typeof value === 'string') query.set(key, value);
    }
    if (profileId != null) query.set('profileId', String(profileId));
    const search = query.toString();
    return search ? `${pathname}?${search}` : pathname;
  }

  const requireLogin = (reason: 'unlock' | 'charge' | 'attend', item?: Item): boolean => {
    if (account) return false;
    trackAction(`login_required_${reason}`);
    goLogin(item ? { kind: 'unlock', title: item.title, returnTo: contentReturnTo(), portraitPreview: item.key === 'spouse' } : undefined, reason === 'unlock' ? undefined : reason);
    return true;
  };

  async function attend() {
    if (requireLogin('attend') || wallet.data?.attendedToday) return;
    try {
      const t = await pointsApi.attend();
      toast(t.amount > 10 ? `출석 체크 +${t.amount}알 · 구독 혜택 2배` : `출석 체크 +${t.amount}알`);
    } catch (e) {
      if (!(e instanceof ApiError && e.code === 'ALREADY_CHECKED_IN')) toast('출석 체크를 하지 못했어요. 잠시 후 다시 시도해 주세요');
    }
    await refreshPoints();
  }

  async function rewardShare(key: string) {
    if (!account) return;
    try {
      const r = await pointsApi.rewardShare(`share:${key}`);
      await refreshPoints();
      if (r.granted) setTimeout(() => toast(`공유 고마워요! +${SHARE_P}알`), 400);
    } catch {
      // 서버 응답을 못 받았어도 공유는 이미 끝났다
      toast('공유 보상을 확인하지 못했어요. 잠시 후 내 알을 확인해 주세요');
    }
  }

  async function shareForPoints() {
    try {
      const r = await shareLink('운Pick에서 오늘의 운세와 사주를 볼 수 있어요.');
      trackLinkShare('app', 'app', r);
      if (r === 'shared') await rewardShare('woonpick');
    } catch {
      toast('공유를 열지 못했어요. 잠시 후 다시 시도해 주세요');
    }
  }

  useEffect(() => {
    const prev = readingStatus.current;
    const next = new Map((readings.data ?? []).map(r => [r.contentKey, r.status] as [string, string]));
    next.forEach((status, key) => {
      if (prev.get(key) === 'writing' && status === 'done') {
        queryClient.invalidateQueries({ queryKey: ['premium', key] });
        // 그 화면을 보고 있으면 알리지 않고, 백그라운드였으면 푸시가 알렸다 (readingDone.ts)
        announceReadingDone(key, toast);
      }
    });
    readingStatus.current = next;
  }, [readings.data, toast]);

  /** 열 때 '누구 것으로 여는지' (프로필이 하나뿐이면 표시하지 않는다) */
  const whoOf = (profileId?: number): string | null => {
    if (profiles.length < 2) return null;
    const p = profiles.find(x => x.profileId === (profileId ?? primaryId));
    return p ? p.nickname : null;
  };

  const value: PremiumState = {
    ready: !member || (wallet.isFetched && unlocks.isFetched),
    points, missions, owned, yearCovered, records, entitlements,
    expiringSoon: wallet.data?.expiringSoon ?? 0,
    attendedToday: !!wallet.data?.attendedToday,
    attendanceReward: wallet.data?.attendanceReward ?? 10,
    attendanceDoubled: !!wallet.data?.attendanceDoubled,
    subscription,
    subscribed,
    subscriptionFree,
    // 모든 프로필에서 연 콘텐츠 (같은 콘텐츠를 다른 프로필 · 바뀐 정보로 다시 연 것도 따로 센다, 패키지 자체는 빼고)
    // 프로필 × 콘텐츠 하나씩 (보유 콘텐츠 목록과 같은 기준)
    ownedCount: ownedContents(entitlements, primaryId).length,
    openUnlock: (item, onDone, profileId, input) => {
      if (requireLogin('unlock', item)) return;
      if (owned(item.key, profileId)) { onDone?.(); return; }
      // 신년운세에 포함된 달은 확인 시트 없이 바로 연다 (알을 쓰지 않는다)
      if (yearCovered(item.key, profileId)) { void doUnlock(item, onDone, profileId, input); return; }
      // 어느 콘텐츠의 시트인지는 함께 남는 화면 경로로 안다
      trackAction('unlock_sheet_open');
      setSheet({ type: 'unlock', item, onDone, profileId, input, returnTo: contentReturnTo(profileId) });
    },
    openCharge: (i, returnTo) => { if (!requireLogin('charge')) doCharge(i, returnTo); },
    firstCharge,
    attend,
    toggleMission: key => {
      const next = { ...missions, [key]: !missions[key] };
      setMissionState({ key: missionKey, value: next });
      if (missionKey) AsyncStorage.setItem(missionKey, JSON.stringify(next)).catch(() => {});
    },
    rewardShare,
    shareForPoints,
    shareRewardsLeft: member ? wallet.data?.shareRewardsLeft ?? 0 : 0,
    toast,
    goWallet: () => goWalletRef.current?.(),
    setGoWallet: fn => { goWalletRef.current = fn; },
    welcomeBonus,
    welcomeBonusHeld: !!sheet || welcomeHolds > 0,
    holdWelcomeBonus,
    dismissWelcomeBonus: () => {
      setDismissedKey(welcomeKey);
      if (welcomeKey) AsyncStorage.removeItem(welcomeKey).catch(() => {});
    },
  };

  return (
    <Ctx.Provider value={value}>
      {children}
      <BottomSheet visible={!!sheet} onClose={() => setSheet(null)} scrollable>
        {sheet?.type === 'unlock' ? (
          <UnlockSheet
            item={sheet.item}
            wallet={wallet.data}
            loadingWallet={wallet.isFetching}
            onRetryWallet={() => { void wallet.refetch(); }}
            free={subscriptionFree(sheet.item.key, sheet.profileId)}
            busy={busy}
            who={whoOf(sheet.profileId)}
            again={records(sheet.item.key, sheet.profileId).length > 0}
            onShare={shareForPoints}
            onCharge={pack => { setSheet(null); doCharge(PACKS.indexOf(pack), sheet.returnTo); }}
            onConfirm={() => { trackAction('unlock_sheet_confirm'); void doUnlock(sheet.item, sheet.onDone, sheet.profileId, sheet.input); }}
            onClose={() => setSheet(null)}
            onWallet={() => { trackAction('unlock_sheet_wallet'); setSheet(null); goWalletRef.current?.(); }}
            ask={sheet.item.key.startsWith('crush:')
              ? <CrushAskForm onChange={v => setSheet(sh => sh && { ...sh, input: crushUnlockInput(v) })} />
              : null}
          />
        ) : null}
      </BottomSheet>
      {toastMsg ? (
        <ToastLayer>
          <Toast msg={toastMsg.msg} onPress={toastMsg.onPress && (() => { const go = toastMsg.onPress!; setToastMsg(null); go(); })} />
        </ToastLayer>
      ) : null}
    </Ctx.Provider>
  );
}

export function usePremium() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePremium must be used within PremiumProvider');
  return v;
}

/* ---------- 시트 내용 · 토스트 ---------- */
/** value 가 숫자면 [마스코트]숫자로 보여 준다 (sign: '−' 등) */
/** was: 할인 전 값 — 값 앞에 취소선으로 긋는다 */
function SumRow({ label, value, color, sign, was }: { label: string; value: string | number; color?: string; sign?: string; was?: string }) {
  const val = typeof value === 'number'
    ? <Amount value={value} sign={sign} size={15} style={[s.sumVal, color ? { color } : null]} />
    : <Text style={[s.sumVal, color ? { color } : null]}>{value}</Text>;
  return (
    <View style={s.sumRow}>
      <Text style={txt.small}>{label}</Text>
      {was ? (
        <View style={s.sumValWrap}>
          <Text style={s.sumWas}>{was}</Text>
          {val}
        </View>
      ) : val}
    </View>
  );
}

interface UnlockSheetProps {
  item: Item;
  wallet?: Wallet;
  loadingWallet: boolean;
  free: boolean;
  busy: boolean;
  who: string | null;
  again: boolean;
  onRetryWallet(): void;
  onShare(): Promise<void>;
  onCharge(pack: Pack): void;
  onConfirm(): void;
  onClose(): void;
  onWallet(): void;
  /** 열기 전에 묻는 입력 (속마음의 지금 상황·고민) — 바로 열 수 있을 때만 보인다 */
  ask?: React.ReactNode;
}

function UnlockSheet({ item: it, wallet, loadingWallet, free, busy, who, again, onRetryWallet, onShare, onCharge, onConfirm, onClose, onWallet, ask }: UnlockSheetProps) {
  const [sharing, setSharing] = useState(false);
  const share = async () => {
    if (sharing) return;
    setSharing(true);
    try { await onShare(); } finally { setSharing(false); }
  };
  // 위쪽(제목 · 설명)은 왼쪽 정렬. 제목 오른쪽에 누구 것인지 이름 칩 (다른 화면의 프로필 칩과 같은 모양)
  const titleRow = (marginTop: number) => (
    <View style={[s.titleRow, { marginTop }]}>
      <Text style={[txt.h2, { flexShrink: 1 }]}>{it.title}</Text>
      {who ? <View style={s.whoChip}><Text style={s.whoChipText} numberOfLines={1}>{who}님</Text></View> : null}
    </View>
  );
  // 바뀐 정보로 다시 열 때만 한 줄을 더한다
  const againLine = again ? <Text style={[txt.caption, { marginTop: 6 }]}>바뀐 정보로 다시 열어요 · 예전 풀이도 남아요</Text> : null;
  if (!wallet) {
    return (
      <View>
        {titleRow(0)}
        {loadingWallet ? (
          <View style={s.sumBox}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[txt.small, s.center]}>보유 알을 확인하고 있어요</Text>
          </View>
        ) : <PrimaryButton label="보유 알 다시 확인" onPress={onRetryWallet} style={{ marginTop: 16 }} />}
      </View>
    );
  }
  const { balance: points, firstChargeEligible: firstCharge } = wallet;
  if (free) {
    // 구독 혜택: 알을 쓰지 않는다는 것과 그게 구독 덕분이라는 걸 함께 보여 준다
    return (
      <View>
        <SubscriptionBadge style={{ alignSelf: 'flex-start' }} />
        {titleRow(8)}
        {againLine}
        {ask}
        <View style={s.sumBox}>
          <SumRow label="원래 가격" value={it.cost} />
          <SumRow label="구독 혜택" value="이번 달 무료" color={colors.purple} />
          <View style={s.hr} />
          <SumRow label="보유 알" value={`${fmtP(points)} 그대로`} />
        </View>
        <Text style={[txt.caption, s.center, { marginBottom: 14 }]}>한 달에 한 번, 고른 프로필로 열려요 · 구독이 끝나도 계속 볼 수 있어요</Text>
        <PrimaryButton label={busy ? '여는 중…' : '구독 혜택으로 무료 열기'} onPress={onConfirm} disabled={busy} />
        <PrimaryButton label="취소" variant="soft" onPress={onClose} style={{ marginTop: 8 }} />
      </View>
    );
  }
  const enough = points >= it.cost;
  return (
    <View>
      {titleRow(0)}
      {againLine}
      {/* 알이 모자라면 충전이 먼저라 묻지 않는다 */}
      {enough ? ask : null}
      <View style={s.sumBox}>
        {it.event && it.orig ? <SumRow label={it.key === 'spouse' ? '이벤트 할인' : '할인'} was={fmtP(it.orig)} value={fmtP(it.credited ?? it.cost)} color={colors.purple} /> : null}
        {it.credited ? <SumRow label="이미 연 달 빼기" was={fmtP(it.credited)} value={fmtP(it.cost)} color={colors.purple} /> : null}
        <SumRow label="보유 알" value={points} />
        <SumRow label="사용할 알" value={it.cost} sign="−" color={colors.love} />
        <View style={s.hr} />
        <SumRow label={enough ? '사용 후 잔액' : '부족한 알'} value={enough ? points - it.cost : it.cost - points} color={enough ? colors.purple : colors.danger} />
      </View>
      <Text style={[txt.caption, s.center, { marginBottom: 14 }]}>{it.scope}</Text>
      {!enough ? (
        <ChargeOptions shortfall={it.cost - points} firstCharge={firstCharge} track="unlock" onCharge={onCharge} onWallet={onWallet} disabled={sharing} />
      ) : <PrimaryButton label={busy ? '여는 중…' : `${it.cost}${ro(it.cost)} 열기`} icon={busy ? undefined : <Coin size={18} />} onPress={onConfirm} disabled={busy} />}
      {!enough ? (
        <EarnOptions attended={wallet.attendedToday} attendanceReward={wallet.attendanceReward} attendDetail="상점에서 매일 받기" onAttend={onWallet}
          shareRewardsLeft={wallet.shareRewardsLeft} sharing={sharing} onShare={() => { void share(); }} />
      ) : <PrimaryButton label="취소" variant="soft" onPress={onClose} style={{ marginTop: 8 }} />}
    </View>
  );
}

/**
 * 모자란 알을 채우는 충전 버튼들 (열기 시트 · 운알톡 알 시트). track: 기록 이름 앞부분 (예: 'unlock' → unlock_charge_pack)
 */
export function ChargeOptions({ shortfall, firstCharge, track, onCharge, onWallet, disabled }: {
  shortfall: number; firstCharge: boolean; track: string; onCharge(pack: Pack): void; onWallet(): void; disabled?: boolean;
}) {
  // 모자라면 한 번에 채우는 가장 작은 충전 상품을 권한다 (첫 충전이면 1+1로 계산)
  const pack = packFor(shortfall, firstCharge);
  // 첫 충전인데 모자란 만큼만 채우는 상품이 1+1이 없는 작은 상품(900원)이면, 1+1이 붙는 가장 작은 상품을 위에 함께 권한다.
  // 첫 결제 화면에서 1+1이 있다는 걸 알리고, 작은 상품은 아래에 남겨 둔다
  const firstPack = firstCharge && !packDoubles(pack) ? PACKS.find(packDoubles) ?? null : null;
  // 위에 크게 권하는 상품: 1+1 상품이 따로 있으면 그것, 아니면 모자란 만큼 채우는 상품
  const mainPack = firstPack ?? pack;
  const mainDoubled = firstCharge && packDoubles(mainPack);
  // 1+1이 붙으면 "300+300알"처럼 상품 알과 보너스 알을 나눠 쓴다
  const chargeLabel = (p: Pack, { only = false, plus = false } = {}) => {
    const extra = packBonus(p, firstCharge);
    return `${plus ? `${fmtN(p[1])}+${fmtP(extra)}` : fmtP(p[1] + extra)}${only ? '만' : ''} 충전하기${Platform.OS === 'web' ? ` · ${p[0].toLocaleString('ko-KR')}원` : ''}`;
  };
  return (
    <>
      <PrimaryButton
        label={chargeLabel(mainPack, { plus: mainDoubled })}
        icon={mainDoubled ? <PlusTag /> : undefined}
        onPress={() => { trackAction(firstPack ? `${track}_charge_first_pack` : `${track}_charge_pack`); onCharge(mainPack); }}
        disabled={disabled}
      />
      {firstPack ? (
        <PrimaryButton
          label={chargeLabel(pack, { only: true })}
          variant="outline"
          onPress={() => { trackAction(`${track}_charge_small_pack`); onCharge(pack); }}
          disabled={disabled}
          style={{ marginTop: 8 }}
        />
      ) : null}
      <PrimaryButton label="다른 충전 상품 보기" variant="text" small onPress={onWallet} disabled={disabled} />
    </>
  );
}

/** 무료로 알 모으기 — 출석 체크 · 오늘 첫 공유 (열기 시트 · 운알톡 알 시트) */
export function EarnOptions({ attended, attendanceReward, attendDetail, onAttend, attending = false, shareRewardsLeft, sharing, onShare }: {
  attended: boolean; attendanceReward: number; attendDetail: string; onAttend(): void; attending?: boolean;
  shareRewardsLeft: number; sharing: boolean; onShare(): void;
}) {
  const sharedToday = shareRewardsLeft === 0;
  const canShare = supportsRewardedShare();
  const busy = attending || sharing;
  return (
    <View style={s.earnSection}>
      <Text accessibilityRole="header" style={s.earnHeading}>무료로 알 모으기</Text>
      <View style={s.earnBox}>
        <RewardRow
          icon="calendar"
          title="출석 체크"
          detail={attended ? '내일 다시 받을 수 있어요' : attendDetail}
          reward={attendanceReward}
          done={attended}
          loading={attending}
          onPress={attended || busy ? undefined : onAttend}
        />
        <View style={s.earnDivider} />
        <RewardRow
          icon="share"
          title="오늘 첫 공유"
          detail={sharedToday ? '내일 다시 받을 수 있어요' : canShare ? '매일 아무 컨텐츠 공유하기' : '공유를 지원하는 브라우저나 앱에서 받기'}
          reward={SHARE_P}
          done={sharedToday}
          loading={sharing}
          onPress={sharedToday || busy || !canShare ? undefined : onShare}
        />
      </View>
    </View>
  );
}

/** 첫 충전 1+1이 붙는 충전 버튼의 글자 앞 "1+1" 딱지 */
function PlusTag() {
  return (
    <View style={s.plusTag}>
      <Text style={s.plusTagText}>1+1</Text>
    </View>
  );
}

/** 알 모으기 한 줄 — 출석 체크 · 오늘 첫 공유 (열기 시트 · 운알톡 알 안내 카드) */
export function RewardRow({ icon, title, detail, reward, done, loading, onPress }: {
  icon: 'calendar' | 'share'; title: string; detail: string; reward: number; done: boolean; loading?: boolean; onPress?(): void;
}) {
  const status = done ? '완료' : loading ? '확인 중' : `+${fmtP(reward)}`;
  return (
    <PressableScale
      style={s.earnRow}
      onPress={onPress}
      disabled={!onPress}
      scaleTo={0.98}
      accessibilityLabel={`${title}, ${status}, ${detail}`}
      accessibilityState={{ disabled: !onPress, busy: !!loading }}
    >
      <View style={[s.earnIcon, onPress && s.earnIconActive]}>
        <Icon name={icon} size={17} color={onPress ? colors.purple : colors.inkMute} strokeWidth={1.8} />
      </View>
      <View style={s.earnCopy}>
        <Text style={s.earnTitle}>{title}</Text>
        <Text style={txt.caption}>{detail}</Text>
      </View>
      <View style={s.earnStatus}>
        <Text style={[s.earnValue, onPress && s.earnValueActive]}>{status}</Text>
        <View style={s.earnIndicator}>
          {done ? <Icon name="check" size={14} color={colors.inkMute} strokeWidth={2.2} />
            : loading ? <ActivityIndicator size="small" color={colors.purple} />
            : onPress ? <Icon name="chevronRight" size={15} color={colors.inkMute} /> : null}
        </View>
      </View>
    </PressableScale>
  );
}

/**
 * iOS는 공유 화면처럼 네이티브 모달(page sheet)로 뜬 화면이 앱 루트 위를 덮어서, 루트에 그린 토스트가 모달 아래에 가려진다.
 * 모달보다 위 창(FullWindowOverlay)에 그린다 — 토스트 밖 빈 곳의 터치는 아래 화면으로 그대로 넘어간다.
 */
function ToastLayer({ children }: { children: React.ReactNode }) {
  return Platform.OS === 'ios' ? <FullWindowOverlay>{children}</FullWindowOverlay> : <>{children}</>;
}

/** 알림 토스트. onPress가 있으면 눌러서 이동할 수 있고, 끝에 › 를 붙여 누를 수 있다는 걸 보여 준다 */
function Toast({ msg, onPress }: { msg: string; onPress?: () => void }) {
  const insets = useSafeAreaInsets();
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(a, { toValue: 1, duration: 220, useNativeDriver: true }).start(); }, [msg]);
  return (
    <Animated.View pointerEvents={onPress ? 'auto' : 'none'} style={[s.toast, onPress && s.toastPressable, { top: insets.top + 60, opacity: a }]} accessibilityLiveRegion="polite">
      {onPress ? (
        <Pressable onPress={onPress} style={({ pressed }) => [s.toastRow, pressed && { opacity: 0.7 }]} hitSlop={8} accessibilityRole="button" accessibilityHint="눌러서 바로 확인해요">
          <Text style={s.toastText}>{msg}</Text>
          <Icon name="chevronRight" size={16} strokeWidth={2.4} color={colors.white} />
        </Pressable>
      ) : (
        <Text style={s.toastText} accessibilityRole="alert">{msg}</Text>
      )}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  whoChip: { flexShrink: 0, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.cream, maxWidth: 120 }, // 시트 바탕(card) 위라 흰 칩
  whoChipText: { ...txt.caption, fontSize: 12, color: colors.purpleSoft },
  center: { textAlign: 'center' },
  sumBox: { backgroundColor: colors.cream, borderRadius: radius.lg, padding: 16, marginTop: 18, marginBottom: 12, gap: 10 },
  earnSection: { marginTop: 28, gap: 8 },
  earnHeading: { ...txt.bodyStrong, fontSize: 14 },
  earnBox: { borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, backgroundColor: colors.cream },
  earnRow: { minHeight: 58, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  earnDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.lineStrong, marginLeft: 56, marginRight: 12 },
  earnIcon: { width: 34, height: 34, borderRadius: radius.sm, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  earnIconActive: { backgroundColor: colors.accentSoft },
  earnCopy: { flex: 1, gap: 2 },
  earnTitle: { ...sansW('600'), fontSize: 14, color: colors.ink },
  earnStatus: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  earnValue: { ...sansW('600'), fontSize: 13, color: colors.inkMute, fontVariant: ['tabular-nums'] },
  earnValueActive: { color: colors.purple },
  earnIndicator: { width: 17, alignItems: 'center' },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumVal: { fontSize: 15, fontWeight: '700', color: colors.ink },
  sumValWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sumWas: { fontSize: 13, fontWeight: '500', color: colors.inkMute, textDecorationLine: 'line-through' },
  hr: { height: 1, backgroundColor: colors.lineStrong },
  // 버튼 문구가 길어도 딱지는 줄어들지 않는다 (줄면 안드로이드에서 "1+1"이 두 줄로 꺾인다)
  plusTag: { flexShrink: 0, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.xs, backgroundColor: colors.accent },
  // 안드로이드는 음수 자간 + ExtraBold에서 글자 폭을 실제보다 좁게 재서 "1+1"이 꺾이거나 …로 잘린다 — 자간을 빼고 폭을 넉넉히 잡는다
  plusTagText: { ...sansW('800'), fontSize: 12, lineHeight: 15, color: '#FFFFFF', minWidth: 26, textAlign: 'center' },
  toast: { position: 'absolute', alignSelf: 'center', backgroundColor: colors.heroBg, paddingHorizontal: 18, paddingVertical: 12, borderRadius: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 15, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  // 누를 수 있는 토스트는 여백까지 누를 수 있게 안쪽(Pressable)에 여백을 둔다
  toastPressable: { paddingHorizontal: 0, paddingVertical: 0 },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 18, paddingRight: 14, paddingVertical: 12 },
  toastText: { color: colors.white, fontSize: 14, fontWeight: '600' },
});
