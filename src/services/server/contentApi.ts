/**
 * Free contents from the server (guests included), for the profile picked on the screen (the
 * primary one by default). The server keeps each profile's result as first drawn, with who it was
 * drawn for; the screen is drawn with that person.
 */
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, call, requestData } from '../../api/client';
import { useApp } from '../../context/AppContext';
import { useContentScope } from '../../context/ContentScopeContext';
import { ContentPerson } from './profileApi';
import { DayStemMbti, MbtiMatches, PastLife, SajuCharacter, Talisman } from '../../types/content';
import type { NatalSinsalKey, SajuChart } from '../../types/premium';
import type { ElementLevel } from '../../content/fiveElements';
import type { Element } from '../../data/sajuData';

/** 신살을 만든 글자 — 기둥과 천간·지지 (day.stem · hour.branch) */
export type SinsalMark = `${'year' | 'month' | 'day' | 'hour'}.${'stem' | 'branch'}`;
export interface SinsalReason {
  key: NatalSinsalKey; reason: string; marks: SinsalMark[];
  /** 기준이 된 글자(from)와 신살이 붙은 글자(to). 예전 서버는 주지 않는다 */
  from?: SinsalMark[]; to?: SinsalMark[];
}

interface NatalSinsal {
  sinsal: NatalSinsalKey[];
  hasBirthTime: boolean;
  /** 원국 네 기둥 — 예전 서버는 주지 않는다 */
  chart?: SajuChart;
  /** 신살마다 나온 이유 (sinsal과 같은 순서) — 예전 서버는 주지 않는다 */
  reasons?: SinsalReason[];
}

/** 원국 신살은 뽑은 기록을 남기지 않고, 고른 프로필의 현재 생년월일시로 본다. */
export function useNatalSinsal() {
  const { user } = useApp();
  const profileId = useContentScope()?.profileId ?? user?.profileId;
  return useQuery({
    queryKey: ['free', 'sinsal', user?.id, profileId, user?.version],
    enabled: !!user,
    queryFn: () => requestData<NatalSinsal>(profileId == null
      ? '/v1/contents/sinsal'
      : `/v1/contents/sinsal?profileId=${profileId}`),
    staleTime: 10 * 60_000,
  });
}

/** 다섯 기운 한 줄 — name 나무 · label 목(木) · keyword 성장과 시작 · line 그 개수일 때 드러나는 모습 */
export interface FiveElementRow { key: Element; name: string; label: string; keyword: string; count: number; level: ElementLevel; line: string }
/** 내 오행 보기 (server: fortune-engine five-elements) */
export interface FiveElements {
  /** 불이 많고 물이 없는 사주 */
  title: string;
  hasBirthTime: boolean;
  chart: SajuChart;
  /** 일간 — name 갑목(甲木) · image 큰 나무 · core 곧게 위로 뻗는 추진력 */
  me: { key: Element; name: string; image: string; core: string };
  /** 상생 순서 (목 → 화 → 토 → 금 → 수) */
  elements: FiveElementRow[];
  /** 세 개 이상인 기운, 많은 순. 비어 있으면 even이 있다 */
  strong: { key: Element; title: string; shines: string; over: string }[];
  missing: { key: Element; title: string; shows: string; bright: string }[];
  even: { title: string; shines: string; over: string } | null;
}

/** 내 오행도 신살처럼 뽑은 기록을 남기지 않고, 고른 프로필의 현재 생년월일시로 본다 */
export function useFiveElements() {
  const { user } = useApp();
  const profileId = useContentScope()?.profileId ?? user?.profileId;
  return useQuery({
    queryKey: ['free', 'elements', user?.id, profileId, user?.version],
    enabled: !!user,
    queryFn: async () => (await requestData<{ data: FiveElements }>(profileId == null
      ? '/v1/contents/elements'
      : `/v1/contents/elements?profileId=${profileId}`)).data,
    staleTime: 10 * 60_000,
  });
}

type FreeKind = 'mbti-match' | 'character' | 'talisman' | 'past-life' | 'day-stem';
interface FreeData {
  'mbti-match': MbtiMatches;
  character: SajuCharacter;
  talisman: Talisman;
  'past-life': PastLife;
  'day-stem': DayStemMbti;
}

const PATHS = {
  'mbti-match': '/v1/contents/mbti-match',
  character: '/v1/contents/character',
  talisman: '/v1/contents/talisman',
  'past-life': '/v1/contents/past-life',
  'day-stem': '/v1/contents/day-stem',
} as const;

export function useFreeContent<K extends FreeKind>(kind: K) {
  const { user, today } = useApp();
  const scope = useContentScope();
  const profileId = scope?.profileId ?? undefined;
  const version = scope?.profile?.version ?? user?.version;
  const day = scope?.realToday ?? today;
  const q = useQuery({
    queryKey: ['free', kind, user?.id, profileId ?? '', version, kind === 'talisman' ? day : null],
    enabled: !!user,
    // the four paths share one response shape; the generic index loses that for TypeScript
    queryFn: async () => {
      const r = await call<{ data: FreeData[K]; person?: ContentPerson }>(
        api.GET(PATHS[kind] as '/v1/contents/character', { params: { query: { profileId } } }),
      );
      return { data: r.data, person: r.person ?? null };
    },
  });
  // 뽑은 결과는 뽑은 때의 사람으로 그린다 (그 뒤 프로필을 고쳐도 같은 이름 · 같은 MBTI)
  const person = q.data?.person ?? null;
  const scopeKey = scope?.scopeKey(`free:${kind}`);
  useEffect(() => {
    if (scope && scopeKey && person) scope.reportOpened(scopeKey, person, null);
  }, [scope, scopeKey, person]);
  return { ...q, data: q.data?.data };
}
