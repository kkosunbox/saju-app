/**
 * 화면 이동·행동 기록 — 화면을 열 때마다, 그리고 trackAction 으로 남긴 행동마다 서버에 보낸다.
 * 입력한 글 같은 내용은 보내지 않는다. 기록 실패는 화면에 아무 영향을 주지 않는다.
 *
 * 계정이 생기기 전(랜딩·온보딩·프로필 입력): 이 기기에 저장한 익명 id 로 보낸다 (로그인 없이 받는 주소).
 * 계정이 생긴 뒤(게스트·회원): 계정으로 보낸다. 서버는 게스트가 된 뒤 24시간, 회원으로 가입한 뒤 24시간만 저장한다.
 * 익명으로 남긴 기록이 있으면 계정으로 보내는 첫 기록에 익명 id 를 실어 그 계정에 잇는다 (어드민에서 랜딩부터 이어 보인다).
 * 서버가 tracking: false 를 돌려주면 이번 실행 동안 그 계정(또는 익명)으로는 더 보내지 않는다.
 */
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestData } from '@/api/client';
import { deviceKey } from './storage/storageService';

const PLATFORM = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

/** 계정이 아직 없는 기기의 기록 키 */
export const VISITOR_KEY = 'visitor';
const ID_KEY = deviceKey('visitorId');
/** 익명으로 남긴 기록이 아직 계정에 이어지지 않았다는 표시 (웹은 소셜 로그인 때 새로고침되므로 저장해 둔다) */
const PENDING_KEY = deviceKey('visitorPending');

/** 기록을 그만 보내는 계정 (회원 id · 'guest' · 'visitor', 이번 실행 동안) */
const finished = new Set<string>();
/** 지금 기록 중인 계정과 화면 — 부팅 중에는 null */
let current: { key: string; path: string } | null = null;

function newId(): string {
  const made = globalThis.crypto?.randomUUID?.();
  if (made) return made;
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r % 4) + 8).toString(16);
  });
}

/** 이 기기의 익명 id 와, 계정에 이을 익명 기록이 남아 있는지. 저장소를 못 쓰면 이번 실행 동안만 쓰는 id */
let visitor: Promise<{ id: string; pending: boolean }> | null = null;
function loadVisitor() {
  visitor ??= AsyncStorage.multiGet([ID_KEY, PENDING_KEY])
    .then(([[, saved], [, pending]]) => {
      if (saved) return { id: saved, pending: pending === '1' };
      const id = newId();
      AsyncStorage.setItem(ID_KEY, id).catch(() => {});
      return { id, pending: false };
    })
    .catch(() => ({ id: newId(), pending: false }));
  return visitor;
}

async function send(key: string, path: string, action?: string) {
  if (finished.has(key)) return;
  const v = await loadVisitor();
  try {
    if (key === VISITOR_KEY) {
      if (!v.pending) {
        v.pending = true;
        AsyncStorage.setItem(PENDING_KEY, '1').catch(() => {});
      }
      const { tracking } = await requestData<{ tracking: boolean }>('/v1/screen-views/visitor', { visitorId: v.id, path, action, platform: PLATFORM });
      if (!tracking) finished.add(key);
      return;
    }
    const link = v.pending;
    const { tracking } = await requestData<{ tracking: boolean }>('/v1/screen-views', { path, action, platform: PLATFORM, visitorId: link ? v.id : undefined });
    if (link) {
      v.pending = false;
      AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
    }
    if (!tracking) finished.add(key);
  } catch {
    // 다음 기록 때 다시 시도한다
  }
}

/**
 * 행동 하나를 지금 화면에서 한 것으로 남긴다 (예: 'consult_ask_login_required').
 * 이름은 영문 소문자·숫자·밑줄, 어드민 lib/format.ts 의 ACTION_TITLE 에 한글 이름을 같이 넣는다.
 */
export function trackAction(action: string) {
  if (current) void send(current.key, current.path, action);
}

/** accountKey: 회원 id, 게스트면 'guest', 계정이 아직 없으면 VISITOR_KEY, 부팅 중이면 undefined */
export function useFirstDayScreenViews(accountKey: string | undefined) {
  const pathname = usePathname().replace(/^\/(invite|p|r)\/[^/]+\/?$/, '/$1/[token]');
  const last = useRef<string | null>(null);
  useEffect(() => {
    current = accountKey ? { key: accountKey, path: pathname } : null;
    if (!accountKey) return;
    const key = `${accountKey}:${pathname}`;
    if (last.current === key) return;
    last.current = key;
    void send(accountKey, pathname);
  }, [accountKey, pathname]);
}
