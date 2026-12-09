import type { ContentPerson } from '../services/server/profileApi';

export type Gender = 'female' | 'male';
export type BloodType = 'A' | 'B' | 'O' | 'AB';
export type MBTI =
  | 'INTJ' | 'INTP' | 'ENTJ' | 'ENTP'
  | 'INFJ' | 'INFP' | 'ENFJ' | 'ENFP'
  | 'ISTJ' | 'ISFJ' | 'ESTJ' | 'ESFJ'
  | 'ISTP' | 'ISFP' | 'ESTP' | 'ESFP';

/** 출생지 (서버 GET /birth-places) — 태어난 시간을 해석하는 기준 (시간대·경도는 서버만 안다) */
export interface BirthPlace {
  id: number;
  /** 포항시 · 로스앤젤레스 (해외는 한글 이름이 없으면 영어) */
  name: string;
  /** 해외 도시의 영어 이름 (name이 한글일 때만) */
  englishName: string | null;
  /** 경북 · 북한 함북 · 미국 · 미 태평양 시간 (특별·광역시는 null) */
  region: string | null;
}

/** Firebase/Supabase users 테이블과 1:1 대응 */
/** 프로필을 가진 사람과의 관계 (서버 fortune_profile.relationship) */
export type ProfileRelationship = 'self' | 'lover' | 'spouse' | 'parent' | 'child' | 'sibling' | 'friend' | 'work' | 'other';

export const RELATIONSHIP_LABEL: Record<ProfileRelationship, string> = {
  self: '본인', lover: '연인', spouse: '배우자', parent: '부모님', child: '자녀', sibling: '형제자매', friend: '친구', work: '직장', other: '기타',
};

export interface User {
  /** 계정 id (게스트 포함). 프로필이 여럿이어도 같다 */
  id: string;
  /** 서버 프로필 id (대표 프로필이 아닐 수도 있다). 공유 화면의 주인 등 서버 프로필이 아니면 없음 */
  profileId?: number;
  relationship?: ProfileRelationship;
  /** 대표 프로필 (오늘의 운세 · 운알톡 기준) */
  isPrimary?: boolean;
  nickname: string;
  birthDate: string; // YYYY-MM-DD (양력)
  birthTime: string | null; // HH:mm, 모르면 null
  gender: Gender;
  mbti: MBTI;
  /** 가입 때 MBTI를 건너뛰어 사주로 추정한 값이면 true */
  mbtiUnknown?: boolean;
  /** Legacy profiles only; no longer collected. */
  bloodType: BloodType | null;
  occupation?: string;
  interests?: Interest[];
  concern?: string;
  createdAt: string;
  /** Server profile fields (the calendar the user entered the birthday in, …). */
  birthDateInput?: string;
  calendarType?: 'solar' | 'lunar';
  isLeapMonth?: boolean;
  useYajasi?: boolean;
  /** 출생지. null이면 모름 (서울로 계산) */
  birthPlace?: BirthPlace | null;
  version?: number;
  /** 원국 · 오행 · 태어난 요일 (서버 계산). */
  natal?: import('./content').Natal;
}

export type Interest = 'love' | 'money' | 'work' | 'relationship' | 'health' | 'study';

/** 운세 키워드 태그 — 각 모듈이 공통 어휘로 말해야 "공통 키워드"를 뽑을 수 있다 */
export type KeywordTag =
  | 'newMeeting' | 'change' | 'opportunity' | 'money' | 'rest'
  | 'focus' | 'expression' | 'caution' | 'harmony' | 'challenge'
  | 'intuition' | 'learning';

export interface AnalysisResult {
  source: 'saju' | 'thai' | 'mbti' | 'blood' | 'tarot';
  title: string;
  emoji: string;
  headline: string; // 한 줄 결과
  details: { label: string; value: string }[];
  description: string; // 2~3문장 해석
  tags: KeywordTag[]; // 오늘 강하게 작용하는 키워드
  scoreBias: { love: number; money: number; work: number; relationship: number }; // -10 ~ +10
  /** 점성술만: 서양 · 인도 · 태국 각각의 풀이 (예전에 저장된 운세에는 없다) */
  systems?: AstroSystemReading[];
  /** 혈액형만: 속설을 사주로 판정한 결과와 오늘의 모드 (예전에 저장된 운세에는 없다) */
  blood?: BloodReading;
  tarot?: TarotReading;
}

/** 혈액형 페이지 (server: blood-reading.ts) — 혈액형은 속설로만 다루고, 판정은 사주가 한다 */
export interface BloodReading {
  type: BloodType;
  /** "O형은 대범하다" */
  saying: string;
  verdict: '꽤 맞아요' | '반만 맞아요' | '사주는 반대예요';
  reason: string;
  /** 오늘 기운에 맞는 모드 (내 혈액형과 다를 수 있다) */
  todayMode: BloodType;
  todayEnergy: string;
  modes: { type: BloodType; mode: string; does: string }[];
}

export interface AstroSystemReading {
  system: 'western' | 'vedic' | 'thai';
  title: string;
  headline: string;
  details: { label: string; value: string }[];
  description: string;
  tags: KeywordTag[];
  scoreBias: AnalysisResult['scoreBias'];
}

/** AI(또는 규칙 엔진)가 반드시 반환해야 하는 JSON 구조 */
export interface CombinedFortune {
  viewpointImpacts?: Record<'saju' | 'thai' | 'mbti' | 'tarot', Record<'love' | 'money' | 'work' | 'relationship', number>>;
  totalScore: number;
  summary: string;
  keywords: string[];
  commonKeywords: string[];
  love: number;
  money: number;
  work: number;
  relationship: number;
  categoryTexts: { love: string; money: string; work: string; relationship: string };
  /** 홈 카드용 두 문장 요약 */
  storyBrief: string;
  /** 종합 풀이 문단 (오늘의 흐름 · 다른 관점에서 · 오늘의 중심) */
  storySections: { title: string; body: string }[];
  /** storySections 본문을 빈 줄로 이은 전문 */
  combinedStory: string;
  goodActions: string[];
  avoidActions: string[];
  luckyColor: string;
  luckyColorHex: string;
  luckyNumber: number;
  luckyTime: string;
  /**
   * 행운 색 · 숫자 · 시간을 고른 이유 (쉬운 말 한 문장씩). 예전에 저장된 운세에는 없음.
   * basis는 그 명리 근거 (용신 火, 병진(丙辰)시 · 子辰합) — 더 예전 운세에는 없음
   */
  luckyReasons?: { color: string; number: string; time: string; basis?: { color: string; number: string; time: string } };
  /** 역술가가 오늘을 두고 하는 직언. 한신인 날과 예전에 뽑은 운세에는 없다 */
  saying?: string;
}

export interface TarotReading {
  id: number; key: string; name: string; englishName: string; keyword: string; message: string; meaning: string; action: string; caution: string; question: string; tags: KeywordTag[];
  orientation: 'upright' | 'reversed'; deckVersion: 'major-v1'; scope: 'daily' | 'relationship' | 'theme' | 'year';
}

export interface DailyFortune {
  /** 운세 id (서버) — 운알톡을 이 운세에서 시작할 때 넘긴다. 예전 서버는 주지 않는다 */
  id?: number;
  viewpointsVersion?: 'legacy' | 'tarot-v1';
  userId: string;
  date: string;
  analyses: { saju: AnalysisResult; thai: AnalysisResult; mbti: AnalysisResult; blood: AnalysisResult; tarot?: AnalysisResult };
  combined: CombinedFortune;
  engine: 'rule' | 'ai';
  /** 문장이 아직 규칙 엔진 것이고, 뽑으면 AI가 다시 쓴다 (점수·요약은 그대로). */
  textsPending?: boolean;
  /** 이미 뽑았는지 (서버 기록이라 다른 기기에서 뽑았어도 true). 예전 서버는 주지 않는다 */
  drawn?: boolean;
  /** 이 날짜에 계정 전체에서 운세를 뽑은 프로필이 하나라도 있는지. */
  hasDrawnOnDate?: boolean;
  /** 그날의 일진 (서버 만세력). */
  dayPillar?: { stem: number; branch: number };
  /** 전날 점수 (같은 프로필로 계산). 기능 전에 만든 운세는 null */
  yesterdayScores?: { totalScore: number; love: number; money: number; work: number; relationship: number } | null;
  /** 공유 카드용 칭호 · 한 줄 문구 · 올해 상위 % (뽑기 전후로 같음). 기능 전에 만든 운세는 null */
  shareCard?: ShareCard | null;
  /** 앱이 요청한 프로필 (null: 대표 프로필). 서버 값이 아니라 요청할 때 붙인다 */
  forProfile: number | null;
  /** 이 운세를 만든 프로필 id (서버) */
  profileId?: number | null;
  /** 누구의 운세인지 (만든 때의 프로필 정보). 예전 서버는 주지 않는다 */
  person?: ContentPerson;
  /** 지금 뽑으면 드는 알 (하루 첫 뽑기 · 이미 뽑음 · 열람권 있음 · AI 꺼짐이면 0). 예전 서버는 주지 않는다 */
  drawCost?: number;
}

/** 오늘의 운세 공유 카드 문구 */
export interface ShareCard {
  title: string;
  line: string;
  /** 올해 나의 날 중 상위 N% (1~100) */
  yearTopPercent: number;
}

/** 궁합 상대와의 관계 */
export type Relationship = 'lover' | 'friend' | 'family' | 'work';

export interface PartnerInput {
  nickname: string;
  birthDate: string;
  birthTime: string | null;
  /** 모르면 null (서울로 계산) */
  birthPlace?: BirthPlace | null;
  gender: Gender;
  /** 모르면 null (궁합에서 빠진다) */
  mbti: MBTI | null;
  bloodType: BloodType | null;
}

export interface CompatibilityResult {
  tarot?: TarotReading;
  /** Server record id (궁합 기록). */
  id?: number;
  /** 나로 본 내 프로필 (서버 기록) */
  profileId?: number;
  /** 계산한 때의 내 프로필 이름 (예전 기록은 없음) */
  myNickname?: string | null;
  /** invite: made from an invite link — no partner details. */
  source?: 'manual' | 'invite';
  /** invite 기록에서 나의 쪽 — inviter: 내 링크를 상대가 열어 생김 · friend: 내가 상대 링크를 열어 봄 */
  inviteRole?: 'inviter' | 'friend' | null;
  /** 내 링크로 상대가 본 궁합을 아직 열어 보지 않음 */
  isNew?: boolean;
  relationship: Relationship;
  userId: string;
  target: PartnerInput;
  total: number;
  love: number;
  personality: number;
  conversation: number;
  money: number;
  summary: string;
  /** kind: 풀이의 근거 (상대 MBTI·혈액형을 모르면 zodiac(띠)이 대신하거나 빠진다) */
  points: { title: string; text: string; kind?: 'saju' | 'thai' | 'zodiac' | 'mbti' | 'blood' | 'tarot' }[];
  createdAt: string;
}

export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface PeriodFortune {
  period: Period;
  label: string;
  score: number;
  summary: string;
  flow: { label: string; score: number }[];
  focus: string;
  /** 분야별 운세 — 점수 · 풀이 · 가장 좋은 때(요일·주차·달) */
  cats: Record<'love' | 'money' | 'work' | 'relationship', { score: number; text: string; best: string }>;
}
