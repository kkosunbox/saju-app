/**
 * 화면 A/B 실험 — 기기마다 처음 한 번 그룹을 정해 저장하고 계속 쓴다.
 * 게스트는 앱이 user id를 모르므로 계정이 아니라 기기 기준으로 나눈다 (게스트가 가입해도 같은 기기면 같은 그룹).
 * 어느 그룹이 어떤 화면을 봤는지는 화면에서 trackAction(`<실험>_<그룹>`)으로 남기고, 분석은 그 기록으로 한다.
 */
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deviceKey } from './storage/storageService';

/** 진행 중인 실험과 그룹. 실험을 끝내면 여기와 화면 분기를 함께 지운다 */
const EXPERIMENTS = {
  /**
   * 미래 배우자 결제 전 화면 (2026-12-06 시작)
   * a: 요약 → 열기 패널 → 왜 이런 사람일까 · 리포트에 담긴 것
   * b: 12-04 이전 화면 — 요약 → 흐린 본문 위 열기 패널
   */
  spouse_preview: ['a', 'b'],
} as const;

export type ExperimentName = keyof typeof EXPERIMENTS;
export type Variant<E extends ExperimentName> = (typeof EXPERIMENTS)[E][number];

/** 이번 실행 동안 정해진 그룹 (화면마다 저장소를 다시 읽지 않는다) */
const cache = new Map<ExperimentName, string>();
const pending = new Map<ExperimentName, Promise<string>>();

function assign<E extends ExperimentName>(name: E): Promise<Variant<E>> {
  const ready = pending.get(name);
  if (ready) return ready as Promise<Variant<E>>;
  const groups = EXPERIMENTS[name] as readonly string[];
  const key = deviceKey(`exp:${name}`);
  const p = AsyncStorage.getItem(key)
    .catch(() => null)
    .then(saved => {
      if (saved && groups.includes(saved)) return saved;
      const picked = groups[Math.floor(Math.random() * groups.length)];
      AsyncStorage.setItem(key, picked).catch(() => {});
      return picked;
    })
    .then(v => { cache.set(name, v); return v; });
  pending.set(name, p);
  return p as Promise<Variant<E>>;
}

/** 이 기기의 실험 그룹. 저장소를 읽는 동안(첫 화면 한 번, 아주 짧다)은 null */
export function useExperiment<E extends ExperimentName>(name: E): Variant<E> | null {
  const [v, setV] = useState<Variant<E> | null>(() => (cache.get(name) as Variant<E> | undefined) ?? null);
  useEffect(() => {
    if (v) return;
    let alive = true;
    void assign(name).then(x => { if (alive) setV(x); });
    return () => { alive = false; };
  }, [name, v]);
  return v;
}
