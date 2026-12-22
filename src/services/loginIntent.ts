/**
 * 로그인하려던 이유 — 게스트가 막힌 순간 하려던 일을 기억했다가, 로그인 화면에 보여 주고 로그인한 뒤 이어서 한다.
 * - consult: 운알톡에 보내려던 질문. 로그인 뒤 입력창에 적어 두고, 보내기는 직접 누른다 (chatId가 있으면 그 대화로 돌아간다).
 *   알이 모자라 충전하러 갈 때도 같은 자리에 적어 둔다 (keepConsultAsk).
 * - unlock: 가입 뒤 이어 볼 콘텐츠와 배우자 이미지 미리보기 여부.
 * 웹 소셜 로그인은 다른 사이트에 갔다 오며 페이지가 새로 뜨므로 sessionStorage(같은 탭)에도 둔다.
 * 30분이 지나면 잊는다 (나중에 다시 와서 엉뚱한 질문이 적혀 있지 않게).
 */
import { Platform } from 'react-native';
import { router } from 'expo-router';
import type { ConsultCat } from './content/consult';
import type { ChatSource } from './server/consultApi';

/** 못 보낸 운알톡 질문 — chatId: 이어 말하던 대화, source: 새 대화면 말을 꺼낸 화면 */
export interface ConsultAsk { worry: string; topic?: ConsultCat; source?: ChatSource; chatId?: number }
type UnlockIntent = { kind: 'unlock'; title: string; returnTo?: string; portraitPreview?: boolean };

export type LoginIntent = NewIntent & { at: number };

const KEY = 'onulna:login-intent';
const TTL_MS = 30 * 60 * 1000;
let mem: LoginIntent | null = null;

function session(): Storage | null {
  if (Platform.OS !== 'web') return null;
  try { return window.sessionStorage; } catch { return null; }
}

type NewIntent =
  | ({ kind: 'consult' } & ConsultAsk)
  | UnlockIntent;

export function setLoginIntent(intent: NewIntent) {
  mem = { ...intent, at: Date.now() };
  try { session()?.setItem(KEY, JSON.stringify(mem)); } catch { /* 저장 못 해도 이번 화면에서는 기억한다 */ }
}

export function peekLoginIntent(): LoginIntent | null {
  if (!mem) {
    try {
      const v = session()?.getItem(KEY);
      mem = v ? (JSON.parse(v) as LoginIntent) : null;
    } catch { mem = null; }
  }
  if (mem && Date.now() - mem.at > TTL_MS) clearLoginIntent();
  return mem;
}

export function clearLoginIntent() {
  mem = null;
  try { session()?.removeItem(KEY); } catch { /* 무시 */ }
}

/** 못 보낸 질문의 화면 — 그 대화, 없으면 운알톡 탭 */
export const consultPath = (chatId?: number) => (chatId ? `/consult/${chatId}` : '/consult');

/** 알을 충전하러 가기 전에 질문을 적어 둔다. 충전 뒤 돌아올 주소를 돌려준다 */
export function keepConsultAsk(ask: ConsultAsk): string {
  setLoginIntent({ kind: 'consult', ...ask });
  return consultPath(ask.chatId);
}

/** 이 화면(대화 chatId · 없으면 운알톡 탭)에 적어 둔 질문을 꺼내고 지운다 (한 번만 입력창에 채운다) */
export function takeConsultIntent(chatId?: number): Extract<LoginIntent, { kind: 'consult' }> | null {
  const i = peekLoginIntent();
  if (i?.kind !== 'consult' || i.chatId !== chatId) return null;
  clearLoginIntent();
  return i;
}

/** 로그인한 뒤 갈 곳 — 질문이 있으면 그 대화나 상담 탭(입력창에 적혀 있다), 콘텐츠면 그 화면 */
export function loginIntentReturnTo(): string | undefined {
  const i = peekLoginIntent();
  if (i?.kind === 'consult') return consultPath(i.chatId);
  if (i?.kind === 'unlock') return i.returnTo;
  return undefined;
}

/** 막힌 순간 띄우는 가입 안내 시트(LoginPromptHost)에 넘기는 내용 */
export type LoginPrompt = { intent?: NewIntent; reason?: 'charge' | 'attend' };
let promptListener: ((p: LoginPrompt) => void) | null = null;

/** 가입 안내 시트가 앱에 붙어 있을 때 goLogin이 시트를 띄우게 한다. 해제 함수를 돌려준다 */
export function subscribeLoginPrompt(listener: (p: LoginPrompt) => void) {
  promptListener = listener;
  return () => { if (promptListener === listener) promptListener = null; };
}

/** 하려던 일을 기억하고 가입 안내 시트를 띄운다 (시트가 없으면 로그인 화면으로). reason은 시트 문구에만 쓴다 */
export function goLogin(intent?: NewIntent, reason?: LoginPrompt['reason']) {
  if (intent) setLoginIntent(intent);
  else clearLoginIntent();
  if (promptListener) promptListener({ intent, reason });
  else router.push('/login');
}
