/**
 * 유료 콘텐츠 결과 — 서버 엔진(/premium/contents/*)이 계산해서 보내는 구조 그대로.
 * 서버의 SajuProfile 만 앱 화면이 쓰던 SajuFull 로 바꿔서 쓴다 (services/premium/premiumApi.ts).
 */
import { CombinedFortune, KeywordTag, MBTI } from './index';
import { Element, TenGodGroup } from '../data/sajuData';
import { Pillar } from './content';

export type Cat = 'love' | 'money' | 'work' | 'relationship';
export type SrcKey = 'saju' | 'thai' | 'mbti' | 'blood' | 'tarot';
export type SinsalKey = 'gwiin' | 'munchang' | 'dohwa' | 'yeokma' | 'hwagae' | 'yangin' | 'goegang' | 'baekho';
/** 내 신살 보기 · 상세 사주(2026-12부터 처음 연 결과)에만 더 나오는 신살 */
export type ExtraSinsalKey = 'cheondeok' | 'woldeok' | 'jangseong' | 'banan' | 'geopsal' | 'mangsin' | 'wonjin' | 'gosin' | 'gwasuk' | 'hongyeom' | 'gwimun';
export type NatalSinsalKey = SinsalKey | ExtraSinsalKey;
export type StrengthLevel = '극약' | '신약' | '중화' | '신강' | '극강';
export interface SajuChart { year: Pillar; month: Pillar; day: Pillar; hour: Pillar | null }

/** 서버 SajuProfile (내 사주 원국 분석). */
export interface SajuProfile {
  chart: SajuChart;
  dayStem: number;
  dayElement: Element;
  pillars: [string, Pillar | null][];
  groupCounts: Record<TenGodGroup, number>;
  tenGodCounts: number[];
  elementCounts: Record<Element, number>;
  strength: { level: StrengthLevel; supportRatio: number };
  yongsin: { yongsin: Element; huisin: Element; gisin: Element; gusin?: Element };
  topTenGods: { index: number; count: number }[];
  sinsal: SinsalKey[];
  groupElements: Record<TenGodGroup, Element>;
  spouseGroup: TenGodGroup;
  dayStage: number;
}

/** 화면에서 쓰는 사주 요약 (짧은 이름). */
export interface SajuFull {
  ch: SajuChart; ds: number; meE: Element; pillars: [string, Pillar | null][];
  grp: Record<TenGodGroup, number>; tgc: number[]; ratio: number; strength: '신강' | '신약' | '중화';
  elc: Record<Element, number>; yong: Element; hee: Element; gi: Element;
  /** 구신: 기신을 낳는 기운 */
  gu: Element; topTG: { i: number; c: number }[];
  sinsal: SinsalKey[]; gE: Record<TenGodGroup, Element>; spouseGrp: TenGodGroup; dayStage: number;
}

export interface CrossAxis { name: string; pos: string; neg: string; v: Record<Exclude<SrcKey, 'tarot'>, number> }
export interface Daeun { age: number; p: Pillar; rel: TenGodGroup; relB: TenGodGroup; score: number }
export interface DaeunTable { fwd: boolean; start: number; list: Daeun[] }

export type StageKey = 'early' | 'mid' | 'late';
export interface LifeStage {
  key: StageKey; label: string; range: string; score: number; rel: TenGodGroup;
  headline: string; desc: string; tags: KeywordTag[]; advice: string; views: Record<SrcKey, string>;
}

export interface MonthAgg { m: number; total: number; love: number; money: number; work: number; relationship: number; kw: string[] }
export type DatedMonth = MonthAgg & { y: number };
export interface YearData {
  y: number; yp: Pillar; rel: TenGodGroup; zr: 'same' | 'clash' | 'harmony' | 'normal'; total: number; months: MonthAgg[];
  cat: Record<Cat, number>; best: MonthAgg[]; low: MonthAgg[]; kws: string[]; qs: number[];
  views: Record<SrcKey, string>; zodiac: [string, string]; animal: string; myAnimal: string;
  /** 올해의 사자성어 [한글, 한자, 뜻] (점수에 따라 서버가 고름) */
  idiom: [string, string, string];
}

export interface DayEntry { iso: string; d: number; total: number; c: CombinedFortune }
export interface MonthReport {
  y: number; m: number; n: number; days: DayEntry[]; cat: Record<Cat, number>; best: DayEntry[]; low: DayEntry[];
  kws: string[]; missions: string[]; avg: number; first: number;
  /** 월운과 나의 관계 */
  rel: TenGodGroup;
  /** 이달 한 줄 (점수·키워드에 따라 서버가 고름) — 결제 전후 같은 문장 */
  line: { headline: string; sub: string };
}

export type PurposeKey = 'move' | 'contract' | 'confess' | 'interview' | 'travel' | 'start';
export interface LuckyDay { iso: string; s: number; c: CombinedFortune; hit: string[]; dp: Pillar; gw: boolean; clash: boolean; tg: number; st: number }
export interface LuckyDays { P: [string, string, string, Cat[], KeywordTag[]]; list: LuckyDay[]; bad: LuckyDay[] }

export interface MoneyType { name: string; emoji: string; desc: string; str: string; watch: string; tip: string }
export interface ThemeLove { st: string; blood: string; types: string[]; yrs: { yy: number; why: string }[]; ms: DatedMonth[]; views: Record<SrcKey, string> }
export interface ThemeMoney { t: MoneyType; cnt: number; wealthEl: Element; ms: DatedMonth[]; views: Record<SrcKey, string> }
export interface ThemeCareer { jobs: string[]; temp: 'NT' | 'NF' | 'SJ' | 'SP'; ups: Daeun[]; style: string[]; views: Record<SrcKey, string> }
/** 테마 운세 응답: 테마 결과 + 10년 대운 */
export type ThemeContent<K extends 'love' | 'money' | 'career'> = (K extends 'love' ? ThemeLove : K extends 'money' ? ThemeMoney : ThemeCareer) & { daeun: DaeunTable };

export interface SpouseYear { yy: number; v: number; why: string[] }
export interface SpouseReport {
  headline: string; spouseEl: Element; look: string; personality: string[];
  persona: { img: string; hanja: string; core: string; str: string[]; watch: string };
  loveStyle: string; moneyStyle: string; jobs: string[]; signs: string[];
  star: { n: number; text: string; type: string[] | null };
  seatNote: string[]; stage: [string, string];
  mbti: MBTI[]; mbtiWhy: string; avoidMbti: MBTI; animals: string[]; avoidAnimals: string[];
  ageGap: string; ageWhy: string; yearIdx: SpouseYear[]; bestYear: SpouseYear;
  years: { yy: number; why: string }[]; months: DatedMonth[]; daeLove: Daeun[];
  places: string[]; meetWay: string; first: string; home: [string, string]; blind: string[]; advice: string[];
  views: Record<SrcKey, string>;
  /** spouse-v14부터: 이 사람이 그려진 이유 (그 전에 연 리포트에는 없다) */
  why?: SpouseWhy;
}

/** 미래 배우자가 그려진 이유: 배우자의 기운이 정해지는 길 · 배우자 자리 · 나와의 균형 · 별이 놓인 자리 */
export interface SpouseWhy {
  chain: { title: string; text: string };
  seat: { title: string; word: string; text: string };
  fit: { title: string; text: string };
  stars: { at: { pillar: string; part: string; char: string; tenGod: string }[]; text: string };
}

export interface CrushReport {
  /** chance: 연인으로 발전할 가능성 — 단정처럼 읽혀 화면에서 뺐다 (예전 앱이 읽어서 서버는 계속 보낸다) */
  temp: number; chance: number; tg: string; feel: string; relLine: string; pull: string;
  signals: string[]; pace: string[]; caution: string; flow: { label: string; v: number }[];
  contact: { iso: string; label: string }[]; confess: { label: string; time: string; place: string };
  topics: string[]; messages: string[]; dos: string[]; donts: string[]; oneLine: string; today: number;
  /* crush-v15부터 (그 전에 연 리포트에는 없다) */
  /** 그 사람 머릿속 비율 — 큰 것부터, 합 100 */
  mind?: { key: 'curious' | 'flutter' | 'comfort' | 'hesitate'; label: string; pct: number }[];
  mindLine?: string;
  /** 관계 단계: steps 중 step번째 — crush-v15에만 (단정할 수 없어 뺐다, 그때 연 리포트는 그대로 보여 준다) */
  stage?: { step: number; steps: string[]; line: string };
  /** 호감 신호 체크리스트 — 체크한 weight만큼 체감 온도가 오른다 */
  checks?: { text: string; weight: number }[];
  /** crush-v16부터: 열 때 남긴 지금 상황·고민 (안 남겼으면 null, 그 전에 연 리포트에는 없다) */
  asked?: CrushAsked | null;
}

/** 속마음을 열 때 고르는 지금 상황·고민 — 서버 crush-situation.ts와 같은 키 */
export const CRUSH_SITUATIONS = {
  crush: '혼자 좋아하는 중',
  some: '썸 타는 중',
  dating: '연애 중',
  apart: '헤어진 뒤',
} as const;
export const CRUSH_CONCERNS = {
  heart: '그 사람 마음을 모르겠어요',
  contact: '연락이 뜸해졌어요',
  confess: '마음을 전할지 고민돼요',
  closer: '더 가까워지고 싶어요',
  fight: '다툰 뒤 어색해요',
  again: '다시 잘 지내고 싶어요',
} as const;
export const CRUSH_MEMO_MAX = 100;
export interface CrushAsked {
  situation: keyof typeof CRUSH_SITUATIONS | null;
  concern: keyof typeof CRUSH_CONCERNS | null;
  memo: string | null;
}

/** 심층 궁합의 근거 데이터 (서버 DeepCompatibility). */
export interface DeepCompatibility {
  me: SajuProfile; partner: SajuProfile | null;
  stemHap: boolean; dayHap: boolean; daySamhap: boolean; dayClash: boolean;
  /** 일지 원진 · 귀문 (2026-12-22 전에 연 리포트에는 없다) */
  dayWonjin?: boolean; dayGwimun?: boolean;
  zodiac: 'same' | 'clash' | 'harmony' | 'normal'; zodiacWonjin: boolean;
  tenGodMeToPartner: number; tenGodPartnerToMe: number;
  partnerFillsMe: Element[]; meFillsPartner: Element[];
  partnerHasMyYongsin: boolean; meHasPartnerYongsin: boolean;
  sameAxes: number[]; differentAxes: number[];
  goodDays: { iso: string; d: number; s: number }[];
  /** 케미 타입과 "누가 더?" (그 전에 연 리포트에는 없다) */
  play?: PairPlay;
  /** 두 사람의 5년 — 가까워지는 해 · 고비의 해 (그 전에 연 리포트에는 없다) */
  years?: PairYear[];
}

/** 두 사람이 함께 보내는 한 해 (서버 pair-years) */
export interface PairYear {
  year: number; score: number;
  /** close: 가까워지는 해 · test: 고비의 해 */
  mark: 'close' | 'test' | null;
  reasons: string[];
}

/** 심층 궁합의 재미 요소 (서버 pair-play) */
export interface PairPlay {
  /** elements: 나·상대의 일간 오행 (비공개 상대면 null) */
  chemi: { name: string; line: string; elements: [Element, Element] | null };
  /** me: 나의 몫 0~100. why: 앞선 사람의 이유 (비슷하거나 비공개 상대가 앞서면 null) */
  versus: { key: string; question: string; me: number; winner: 'me' | 'partner' | 'even'; why: string | null }[];
}

/* ---------- 미리보기 (열기 전 무료 상단) ---------- */
/* 미리보기 hints: 리포트에서 풀어 줄 것의 제목만 (풀이 문장은 열어야 보인다). 이 필드가 생기기 전 서버에는 없다 */
export interface SajuPreview {
  strength: StrengthLevel; yongsin: Element;
  /** talent "식신 · 여유·재능·전문성" · elements "화(火) 많음 · 수(水) 없음" · sinsal "도화살 · 역마살"(없으면 '') */
  hints?: { talent: string; elements: string; sinsal: string };
}
export interface LifePreview {
  strength: StrengthLevel; chart: { a: number; v: number }[];
  /** now "33~42세 · 갑오(甲午) 대운"(첫 대운 전이면 없음) · golden "53~62세 · 73~82세" · rest "63~72세" */
  hints?: { now?: string; golden: string; rest: string };
}
export type YearPreview = Pick<YearData, 'y' | 'yp' | 'rel' | 'total' | 'kws' | 'animal' | 'myAnimal' | 'idiom'> & {
  /** energy "편재 · 정관 · 제왕" · special "도화가 들어오는 해" · field "재물운 84점"(좋은 달·조심할 달은 열어야 보인다) */
  hints?: { energy: string; special: string; field: string };
};
export type MonthPreview = Pick<MonthReport, 'y' | 'm' | 'n' | 'avg' | 'kws' | 'line'> & {
  /** energy "편관 · 정인 · 목욕" · special "도화월 · 귀인월"(없으면 '') · field "연애운 83점"(좋은 날·조심할 날은 열어야 보인다) */
  hints?: { energy: string; special: string; field: string };
};
/** 테마 미리보기 hints: 원국에서 계산한 유형만 (좋은 해·달·대운은 열어야 보인다) */
export type ThemeHints =
  | { kind: 'love'; partner: string; animals: string }
  | { kind: 'money'; wealth: string }
  | { kind: 'career'; type: string; leadership: string };
export type ThemePreview = (
  | { kind: 'love'; st: string; blood: string }
  | { kind: 'money'; t: MoneyType }
  | { kind: 'career'; jobs: string[] }
) & { hints?: ThemeHints };
/** 길일 미리보기: TOP 5 중 마지막 날만 날짜·근거를 공개하고, 나머지는 순위별 점수만 (1위는 열람 후) */
export interface LuckyPreview {
  pick?: { rank: number; iso: string; s: number; dp: Pillar; gw: boolean; harmony: boolean; tg: number; st: number; hit: string[]; luckyTime: string };
  /** TOP 5 점수, 1위부터 */
  scores?: number[];
  avoid?: number;
}
export interface SpousePreview {
  spouseEl: Element; headline: string; mbti: MBTI; animal: string; ageGap: string; thisYear: number; bestYear: number;
  /** "왜 이런 사람일까"의 제목만 (풀이 문장은 열어야 보인다). 이 필드가 생기기 전 서버에는 없다 */
  why?: { chain: string; seat: string; seatWord: string; fit: string };
}

/* ---------- 내 설명서 (server: fortune-engine manual-report) ---------- */
/** 표지의 한 칸: 상황(label) · 그때 고를 쪽(value) · 그 이유 한 줄(note) */
export interface ManualSpec { key: 'rest' | 'comfort' | 'praise' | 'ask'; label: string; value: string; note: string }
/**
 * 내 설명서의 표지 — 결제 전 미리보기와 연 뒤의 결과가 같은 구조다 (본문은 AI 풀이).
 * v: 결과 구조의 판. 이미 연 결과는 다시 만들지 않으니, 구조가 바뀌면 이 값으로 예전 화면을 그린다
 */
export interface ManualReport {
  v: 1 | 2;
  /** 이 사람을 한 줄로 (예: 생각이 세 바퀴 도는 큰 산) */
  name: string;
  /** 이름 아래 한마디 (v2부터. 그 전에 연 설명서에는 없다) */
  line?: string;
  /** 일주 · MBTI */
  model: { pillar: string; mbti: string };
  element: Element;
  image: string;
  /** 스스로 채우는 힘 (%) */
  selfCharge: number;
  specs: ManualSpec[];
  caution: { title: string; text: string };
}

/* ---------- 우리 아이 사주 (server: fortune-engine child) ---------- */
export type ChildLevel = 'strong' | 'normal' | 'light';
export interface ChildTalent { group: TenGodGroup; name: string; score: number; line: string; activities: string[] }
/** 실제 대운 한 칸 — 시작 나이 · 해 · 학년 */
export interface ChildGrowthStage {
  label: string; ages: string; from: number; to: number; years: string; school: string; now: boolean;
  pillar: string; group: TenGodGroup; keyword: string; line: string;
  /** 아이의 일지와 부딪히는 시기 (변화가 큰 때) */
  shake: boolean;
}
export interface ChildBondType { key: string; relation: TenGodGroup; name: string; line: string }
/** 엄마 = 아이 사주의 인성 · 아빠 = 재성 / 아이 = 엄마 사주의 식상 · 아빠 사주의 관성 */
export interface ChildSeat { group: TenGodGroup; level: ChildLevel; name: string; line: string }
export interface ChildParentBond {
  /** 엄마 · 아빠 (성별로), 두 보호자의 성별이 같으면 이름 */
  title: string; nickname: string;
  stem: { ko: string; hanja: string }; element: Element; elementKo: string;
  type: ChildBondType;
  /** 아이 사주 속 이 부모의 자리 */
  seat: ChildSeat;
  /** 이 부모 사주 속 아이의 자리 */
  heart: ChildSeat;
  rhythm: { key: 'liuhe' | 'samhap' | 'clash' | 'wonjin' | 'plain'; name: string; line: string };
  /** 아이에게 부모는 · 부모에게 아이는 */
  parentToChild: string; childToParent: string;
  fills: Element[]; parentFills: Element[]; holdsParentNeed: boolean;
}
export interface ChildReport {
  v: number;
  child: {
    nickname: string; age: number; gender: 'male' | 'female'; birthTimeKnown: boolean;
    title: string; headline: string; stem: { ko: string; hanja: string }; element: Element; elementKo: string;
    animal: string; keywords: string[]; persona: string;
    temperament: { group: TenGodGroup; name: string; line: string; need: string };
    light: { group: TenGodGroup; name: string; line: string } | null;
    energy: { level: 'strong' | 'balanced' | 'weak'; name: string; line: string };
  };
  elements: { counts: Record<Element, number>; strongest: Element; weakest: Element; missing: Element[] };
  talents: ChildTalent[];
  learning: { key: string; name: string; line: string; environment: string; praise: string };
  parenting: {
    discipline: { group: TenGodGroup; name: string; line: string; works: string[]; avoid: string };
    friends: { key: string; name: string; line: string };
    emotion: { element: Element; name: string; line: string; lean: string };
  };
  growth: ChildGrowthStage[];
  puberty: { years: string; group: TenGodGroup; name: string; line: string; shake: boolean } | null;
  milestones: { label: string; year: number; pillar: string; group: TenGodGroup; line: string }[];
  thisYear: { year: number; pillar: string; group: TenGodGroup; keyword: string; line: string; branch: 'clash' | 'liuhe' | 'samhap' | null; branchLine: string | null };
  needs: { element: Element; elementKo: string; color: { name: string; hex: string }; activity: string; place: string };
  parents: ChildParentBond[];
}
export interface ChildPreview {
  child: Pick<ChildReport['child'], 'nickname' | 'age' | 'title' | 'headline' | 'stem' | 'element' | 'elementKo' | 'animal' | 'keywords'> & {
    temperament: Pick<ChildReport['child']['temperament'], 'group' | 'name'>;
  };
  talents: Pick<ChildTalent, 'group' | 'name'>[];
  parents: (Pick<ChildParentBond, 'title' | 'nickname' | 'type'> & { seat: Pick<ChildSeat, 'level' | 'name'> })[];
}
/** 등록한 가족의 한 사람 (등록할 때의 복사본 — 프로필을 고쳐도 바뀌지 않는다) */
export interface ChildMember {
  /** 불러왔거나 함께 저장한 프로필 (없으면 이 가족에만 있는 사람) */
  profileId: number | null;
  nickname: string; gender: 'male' | 'female'; calendarType: 'solar' | 'lunar';
  birthDate: string; isLeapMonth: boolean; birthTime: string | null;
}
/** 우리 아이 사주 가족 (서버 GET /children) — 아이 + 보호자 1~2명(등록한 순서), 고칠 수 없다 */
export interface ChildSet {
  id: number; child: ChildMember; parents: ChildMember[];
  result: ChildPreview; createdAt: string;
}
