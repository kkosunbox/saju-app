/**
 * React Navigation → Expo Router 호환 계층.
 * 프로토타입 화면들이 쓰던 useNavigation().navigate('화면이름', params) / useRoute() 를 그대로 쓰게 하고,
 * 실제 이동은 Expo Router 경로(URL)로 한다. 웹에서는 화면마다 주소가 생긴다.
 * - 경로 세그먼트([category] 등)는 params에서 채운다.
 * - 객체 params(공유 카드 spec, 궁합 상대)는 개인정보가 URL에 남지 않도록 메모리에 두고 id만 넘긴다.
 *   웹은 최근 것을 기기(localStorage)에도 적어 두어 새로고침해도 이어지지만, 지워졌을 수 있으니 화면은 params가 없을 때도 동작해야 한다.
 */
import { useMemo } from 'react';
import { router, useLocalSearchParams, type Href } from 'expo-router';

export { useFocusEffect } from 'expo-router';

/** 화면 이름 → 경로. 탭 화면은 (tabs) 그룹이라 경로에 그룹 이름이 없다. */
export const ROUTES: Record<string, string> = {
  // 첫 화면(홈). 운알톡은 Consult, 오늘의 운세 대화는 Today
  Home: '/',
  Today: '/today',
  FortuneHistory: '/fortune-history/[id]',
  Talks: '/talks',
  Fortune: '/fortune',
  ConsultChat: '/consult/[id]',
  ConsultHistory: '/consult/history',
  Content: '/content',
  Compatibility: '/compatibility',
  MyPage: '/my',
  Onboarding: '/onboarding',
  Login: '/login',
  EmailLogin: '/login/email',
  SignUp: '/signup',
  SocialTerms: '/signup-terms',
  FindPassword: '/find-password',
  SocialLogin: '/login/social/[provider]',
  ProfileSetup: '/profile-setup',
  CategoryDetail: '/category/[category]',
  AnalysisDetail: '/analysis/[source]',
  CombinedAnalysis: '/combined',
  Share: '/share',
  Wallet: '/wallet',
  OwnedContent: '/premium/owned',
  SajuDeep: '/premium/saju',
  Life: '/premium/life',
  NewYear: '/premium/new-year',
  Monthly: '/premium/monthly',
  Theme: '/premium/theme/[kind]',
  Lucky: '/premium/lucky',
  MbtiMatch: '/mbti-match',
  Character: '/character',
  Talisman: '/talisman',
  Spouse: '/spouse',
  Manual: '/manual',
  Consult: '/consult',
  PastLife: '/past-life',
  DayStem: '/day-stem',
  Sinsal: '/sinsal',
  Elements: '/elements',
  StarMatch: '/star',
  StarMatchDetail: '/star/[id]',
  Pet: '/pet',
  Child: '/child',
  Legal: '/legal/[doc]',
  Inquiry: '/inquiry',
  Withdraw: '/withdraw',
};

/** 숫자로 되돌릴 쿼리 파라미터 */
const NUMERIC_PARAMS = new Set(['year', 'y', 'm']);
const OBJECT_PREFIX = '@obj:';
const objectParams = new Map<string, unknown>();
let objectSeq = 0;
/**
 * 웹은 객체 params를 기기에도 적어 둔다 — 새로고침하거나 탭을 다시 열어도 같은 화면이 나오게
 * (공유 화면이 spec을 잃고 오늘의 운세 카드로 바뀌던 문제). 최근 것만 남긴다.
 */
const STORED_PARAMS = 'onulna:navParams';
const STORED_MAX = 10;
const storage = () => (typeof window !== 'undefined' ? window.localStorage : null);
function readStored(): [string, unknown][] {
  try { return JSON.parse(storage()?.getItem(STORED_PARAMS) ?? '[]'); } catch { return []; }
}
function storeObject(id: string, value: unknown) {
  try { storage()?.setItem(STORED_PARAMS, JSON.stringify([...readStored().filter(([k]) => k !== id), [id, value]].slice(-STORED_MAX))); } catch { /* 저장 못 하면 메모리로만 */ }
}
function objectParam(id: string) {
  return objectParams.has(id) ? objectParams.get(id) : readStored().find(([k]) => k === id)?.[1];
}

type Params = Record<string, unknown> | undefined;

/** 화면 이름과 params로 경로를 만든다. 'Tabs'는 { screen, params }를 풀어서 해당 탭으로. */
export function toHref(name: string, params?: Params): Href {
  if (name === 'Tabs') {
    const tab = params as { screen?: string; params?: Params } | undefined;
    return toHref(tab?.screen ?? 'Home', tab?.params);
  }
  const pattern = ROUTES[name];
  if (!pattern) throw new Error(`Unknown screen: ${name}`);
  let path = pattern;
  const query: string[] = [];
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (path.includes(`[${key}]`)) {
      path = path.replace(`[${key}]`, encodeURIComponent(String(value)));
    } else if (typeof value === 'object') {
      // 새로고침하면 순번이 처음부터라 전에 적어 둔 것과 겹치지 않게 시각을 붙인다
      const id = `${Date.now().toString(36)}${++objectSeq}`;
      objectParams.set(id, value);
      storeObject(id, value);
      query.push(`${key}=${encodeURIComponent(OBJECT_PREFIX + id)}`);
    } else {
      query.push(`${key}=${encodeURIComponent(String(value))}`);
    }
  });
  return (query.length ? `${path}?${query.join('&')}` : path) as Href;
}

/** 프로토타입 화면들이 쓰는 네비게이션 객체 */
export interface AppNavigation {
  navigate(name: string, params?: Params): void;
  push(name: string, params?: Params): void;
  replace(name: string, params?: Params): void;
  goBack(): void;
  canGoBack(): boolean;
}

const navigation: AppNavigation = {
  navigate: (name, params) => router.navigate(toHref(name, params)),
  push: (name, params) => router.push(toHref(name, params)),
  replace: (name, params) => router.replace(toHref(name, params)),
  goBack: () => (router.canGoBack() ? router.back() : router.replace('/')),
  canGoBack: () => router.canGoBack(),
};

/** useNavigation() — 타입 인자는 호환을 위해 받기만 한다 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useNavigation<T = AppNavigation>(): AppNavigation {
  return navigation;
}

/** useRoute() — 경로·쿼리 params를 원래 타입(숫자·객체)으로 되돌려 준다 */
export function useRoute<T extends { params?: unknown } = { params: Record<string, unknown> }>(): T {
  const raw = useLocalSearchParams();
  return useMemo(() => {
    const params: Record<string, unknown> = {};
    Object.entries(raw).forEach(([key, value]) => {
      const text = Array.isArray(value) ? value[0] : value;
      if (text === undefined) return;
      if (text.startsWith(OBJECT_PREFIX)) params[key] = objectParam(text.slice(OBJECT_PREFIX.length));
      else if (NUMERIC_PARAMS.has(key) && /^\d+$/.test(text)) params[key] = Number(text);
      else params[key] = text;
    });
    return { params } as unknown as T;
  }, [raw]);
}

/** React Navigation 타입 호환 */
export type RouteProp<L extends Record<string, unknown>, K extends keyof L> = { params: L[K] };
export type NavigationProp<_L = unknown> = AppNavigation;
export type NativeStackNavigationProp<_L = unknown> = AppNavigation;
export type ParamListBase = Record<string, unknown>;
export type NavigatorScreenParams<L> = { screen?: keyof L; params?: unknown };
