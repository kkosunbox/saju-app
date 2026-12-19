/**
 * 유료 풀이를 다 보고 나가면 별점을 묻는다 (열람권마다 한 번, 서버가 기억한다).
 * 풀이가 다 나온 화면을 잠깐이라도 읽고 나간 경우에만 — 열자마자 나가거나 쓰는 중에 나가면 묻지 않는다.
 * 묻는 창은 앱 맨 위의 ContentFeedbackHost 하나가 띄운다.
 */
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from 'expo-router';

/**
 * 별점을 물을지. 2026-12-18부터 꺼 두었다 — 창이 뜨지 않는다.
 * 다시 켤 때는 서버의 CONTENT_FEEDBACK_ENABLED(content-feedback.service.ts)와 어드민 안내(feedback/page.tsx)도 함께 바꾼다.
 */
export const CONTENT_FEEDBACK_ENABLED: boolean = false;

export interface FeedbackRequest { entitlementId: number; contentKey: string }

/** 풀이가 다 나온 화면을 이만큼은 보고 나가야 묻는다 */
export const FEEDBACK_MIN_VIEW_MS = 20_000;
/** 한 번 물으면 이 시간 동안은 다른 콘텐츠를 다 보고 나가도 묻지 않는다 */
export const FEEDBACK_COOLDOWN_MS = 24 * 60 * 60_000;

let listener: ((request: FeedbackRequest) => void) | null = null;

/** ContentFeedbackHost가 듣는다 */
export function onFeedbackRequest(fn: (request: FeedbackRequest) => void) {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

/**
 * 풀이 화면(useReading)이 부른다. 화면이 앞에 있고 앱이 켜져 있고 풀이가 다 나온 동안의 시간을 열람권마다 재고,
 * 화면을 나갈 때 가장 오래 본 열람권이 기준을 넘으면 별점을 물어 달라고 한다.
 */
export function useFeedbackOnLeave(contentKey: string, entitlementId: number | null | undefined, done: boolean) {
  const focused = useIsFocused();
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => sub.remove();
  }, []);
  const viewed = useRef(new Map<number, { contentKey: string; ms: number }>());
  const viewing = focused && active && done && !!entitlementId;
  useEffect(() => {
    if (!viewing || !entitlementId) return;
    const map = viewed.current;
    const start = Date.now();
    return () => {
      const seen = map.get(entitlementId) ?? { contentKey, ms: 0 };
      seen.ms += Date.now() - start;
      map.set(entitlementId, seen);
    };
  }, [viewing, entitlementId, contentKey]);
  // 위 effect의 정리(마지막으로 본 시간 더하기)가 먼저 돈 뒤에 고른다 — 정리는 선언한 순서대로 돈다
  useEffect(() => {
    const map = viewed.current;
    return () => {
      let best: (FeedbackRequest & { ms: number }) | null = null;
      for (const [id, seen] of map) {
        if (seen.ms >= FEEDBACK_MIN_VIEW_MS && (!best || seen.ms > best.ms)) best = { entitlementId: id, ...seen };
      }
      map.clear();
      if (CONTENT_FEEDBACK_ENABLED && best) listener?.({ entitlementId: best.entitlementId, contentKey: best.contentKey });
    };
  }, []);
}
