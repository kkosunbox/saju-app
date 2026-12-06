/**
 * AI readings of paid contents (server: premium_reading). The server writes them in parts in the
 * background; a screen shows the parts already written and polls until all are done.
 */
export type ReadingStatus = 'writing' | 'done' | 'failed' | 'unavailable';

export interface ReadingView<P = Record<string, unknown>> {
  status: ReadingStatus;
  done: number;
  total: number;
  parts: Partial<P>;
  completedAt: string | null;
}

export interface Titled { title: string; text: string }
export interface FieldText { headline: string; text: string; tip: string }
export interface Period { title: string; text: string }

/** 상세 사주 해석 (server: saju.reading.ts). */
export interface SajuReading {
  core: {
    headline: string; summary: string; outer: string; inner: string; dayPillar: string;
    strengths: Titled[]; cautions: Titled[]; closing: string;
  };
  structure: {
    elements: { text: string; balance: string[] };
    strength: string;
    tenGods: { text: string; talents: Titled[] };
    sinsal: { key: string; text: string }[];
    crossView: string;
  };
  fields: Record<'love' | 'money' | 'work' | 'people' | 'health', FieldText>;
  flow: {
    /** 일주를 뺀 기둥마다 그 자리의 이야기 (saju-v24부터). 이전 풀이에는 없다 */
    pillars?: { position: string; title: string; text: string }[];
    /** saju-v23까지만 있다. 지금은 대운을 평생운이 맡는다 */
    daeunNow?: Period | null;
    daeunNext?: Period | null;
    luck: { text: string; habits: string[]; people: string };
  };
}

/** 평생운의 영역별 흐름 하나 (재물 · 일과 자리 · 사람과 인연) */
export interface LifeFlow { title: string; text: string; peaks: { ages: string; text: string }[] }

/** 평생운 · 10년 대운 (server: life.reading.ts). */
export interface LifeReading {
  overview: {
    headline: string; summary: string;
    stages: { title: string; text: string; advice: string }[];
    golden: Titled; rest: Titled;
    /** 용신이 들어오는 대운 = 인생의 전환점 (life-v22부터, 없으면 null) */
    turning?: Titled | null;
    lifeAdvice: string[]; closing: string;
  };
  daeun: {
    periods: Titled[]; now: { text: string; focus: string[] } | null;
    /** 지금 대운에서 다음 대운으로 넘어가는 길목 (life-v22부터, 없으면 null) */
    shift?: Titled | null;
  };
  years: { years: Titled[] };
  /** 인생 시간표(대운마다 한 줄) · 재물·일·인연의 평생 흐름 (life-v23부터). 이전 풀이에는 없다 */
  flows?: { timeline: string[]; money: LifeFlow; work: LifeFlow; people: LifeFlow };
}

/** 신년운세 (server: year.reading.ts). */
export interface YearReading {
  overview: {
    headline: string; summary: string; energy: string; flags: string[]; cautions: string[];
    luck: { text: string; actions: string[] }; closing: string;
  };
  fields: Record<'money' | 'work' | 'love' | 'health' | 'people' | 'study', { headline: string; text: string; strategy: string }>;
  months: { months: Titled[]; quarters: Titled[] };
  /** 10년 대운 속의 올해 · 올해 나를 돕는 사람 (newyear-v14부터). 이전 풀이에는 없다 */
  context?: {
    daeun: { headline: string; text: string; turn: string };
    people: { headline: string; arrives: string; gwiin: string; good: string; careful: string };
  };
}

/** 월별 상세운세 (server: month.reading.ts). */
export interface MonthReading {
  overview: {
    headline: string; summary: string; energy: string;
    fields: Record<'love' | 'money' | 'work' | 'relationship', FieldText>;
    missions: string[]; closing: string;
  };
  days: { weeks: Titled[]; bestDays: string[]; lowDays: string[] };
}

/** 테마 운세 공통 시기 파트 (server: theme.reading.ts). */
export interface ThemeTiming { years: Titled[]; months: string[]; periods: string[]; now: string; luck?: string; move?: string }
export interface ThemeLoveReading {
  core: { headline: string; summary: string; pattern: Titled[]; charms: string[]; cautions: string[]; closing: string };
  match: { match: Titled[]; clash: Titled; signals: string[] };
  timing: ThemeTiming;
}
export interface ThemeMoneyReading {
  core: {
    headline: string; summary: string;
    earn: { text: string; ways: Titled[] }; spend: { text: string; leaks: string[] }; manage: { text: string; habits: string[] };
    closing: string;
  };
  timing: ThemeTiming;
}
export interface ThemeCareerReading {
  core: {
    headline: string; summary: string; type: string; jobs: Titled[]; style: string; leadership: string; environment: string;
    strengths: string[]; weaknesses: string[]; closing: string;
  };
  timing: ThemeTiming;
}
export type ThemeReading = Partial<ThemeLoveReading & ThemeMoneyReading & ThemeCareerReading>;

/** 미래 배우자 리포트 (server: spouse.reading.ts). */
export interface SpouseReading {
  portrait: {
    headline: string; summary: string; traits: Titled[]; look: string; love: string; money: string; work: string;
    signs: string[]; match: string;
  };
  mine: { star: string; seat: string; married: Titled; conflict: string; blind: string[] };
  timing: { years: Titled[]; months: string[]; periods: string[]; meet: { text: string; places: Titled[] }; advice: string[]; closing: string };
}

/** 심층 궁합 (server: pair.reading.ts). */
export interface CompatReading {
  /** views: compat-v16까지 (MBTI·점성술 관점) · zodiac: compat-v17부터 (띠로 본 두 사람) */
  bond: { headline: string; summary: string; bond: string; partnerToMe: string; meToPartner: string; attraction: string; views?: string; zodiac?: string };
  /** compat-v17부터: 오행과 용신·기신으로 본 두 사람 */
  energy?: { headline: string; meaning: string; give: string; tire: string; tip: string };
  fields: Record<'love' | 'life' | 'talk' | 'money', FieldText>;
  together: {
    frictions: { title: string; text: string; say: string }[];
    forMe: string; forPartner: string; lasting: string[]; dateIdeas: string[]; closing: string;
  };
  /** compat-v16부터 (그 전에 쓴 풀이에는 없다) */
  scenes?: { scenes: { title: string; text: string }[] };
}

/** 그 사람의 속마음 (server: pair.reading.ts). */
export interface CrushReading {
  /** signals: crush-v14까지 · diary: crush-v15에만 (상상으로 써 본 그 사람의 일기) */
  heart: { headline: string; summary: string; feel: string; pull: string; hesitate: string; signals?: string[]; diary?: string };
  /** crush-v16부터, 열 때 상황·고민을 남겼을 때만: 고민에 대한 답 */
  answer?: { headline: string; read: string; steps: { title: string; why: string }[] };
  approach: {
    pace: string; misunderstand: string; flow: string[]; contact: string;
    dos: string[]; donts: string[]; topics: string[]; messages: string[]; closing: string;
  };
}

/** 길일 찾기 (server: lucky.reading.ts). */
export interface LuckyReading {
  days: { intro: string; best: { why: string; tip: string }[]; avoid: string[]; tips: string[] };
}

/** 반려동물 궁합 (server: pet.reading.ts). */
export interface PetReading {
  portrait: {
    headline: string; story: string;
    charms: Titled[];
    feelings: { scene: string; text: string }[];
    /** pet-v3부터 (그 전에 쓴 풀이에는 없다) */
    manual?: { likes: string[]; dislikes: string[]; happy: string[]; stressed: string[]; praise: string };
  };
  bond: {
    summary: string; owner: string; forPet: string; fit: string;
    friction: { title: string; text: string; tip: string };
    letter: string;
  };
  days: {
    routine: { time: '아침' | '낮' | '저녁'; text: string }[];
    play: Titled[];
    seasons: { season: '봄' | '여름' | '가을' | '겨울'; text: string }[];
    color: string; closing: string;
  };
}

/** 우리 아이 사주 (server: child.reading.ts). */
export interface ChildReading {
  portrait: {
    headline: string; story: string; need: string;
    /** 사주에 거의 없는 힘이 없으면 null */
    lightSide: string | null;
    charms: Titled[];
    feelings: { scene: string; text: string }[];
    manual: { likes: string[]; dislikes: string[] };
  };
  talent: {
    talents: { title: string; text: string; grow: string }[];
    fields: string[]; fieldsNote: string;
    learning: { summary: string; tips: string[]; environment: string; praise: string };
  };
  parenting: {
    discipline: { summary: string; steps: string[]; avoid: string };
    friends: { summary: string; tip: string };
    emotion: { summary: string; comfort: string; signal: string };
  };
  family: {
    bonds: { title: string; summary: string; seat: string; parenting: string; fit: string; friction: { title: string; text: string; tip: string }; ritual: string }[];
    together: string;
  };
  growth: {
    stages: { label: string; text: string; parent: string }[];
    /** 성인 자녀면 null */
    puberty: string | null;
    milestones: { label: string; text: string }[];
    thisYear: string; needs: string; closing: string;
  };
}
