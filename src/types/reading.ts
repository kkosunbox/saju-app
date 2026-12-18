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
/** 쓴소리 전용 칸 (server: reading-bitter.ts, 2026-12 bitter 버전부터). 예전 풀이에는 없다 */
export interface Bitter {
  headline: string;
  /** next: 본문에 이어 붙는 맺는 문장 — 그 버릇 때문에 놓치는 것 */
  items: (Titled & { next?: string })[];
}

/**
 * 신강약과 용신 글 (saju-v29~v33): 용신 채우는 법 3 · 희신 활용법 · 기신 조심할 때 2.
 * 역할마다 머리에 놓는 역술가식 직언 한 줄은 saju-v30부터 있다
 */
export interface StrengthGuide {
  text: string;
  yongsinSaying?: string; yongsin: string[];
  huisinSaying?: string; huisin: string;
  gisinSaying?: string; gisin: string[];
}

/** 직언 한 줄과 그 아래 이 사람의 생활로 옮긴 글 */
export interface RoleAdvice<R extends string> { role: R; saying: string; text: string }

/** 신강약과 용신 글 (saju-v34부터): 병 → 해라(용신·희신) → 하지 마라(기신·구신) */
export interface StrengthRemedy {
  text: string;
  dos: RoleAdvice<'용신' | '희신'>[];
  donts: RoleAdvice<'기신' | '구신'>[];
}

/** 상세 사주 해석 (server: saju.reading.ts). */
export interface SajuReading {
  core: {
    headline: string; summary: string; outer: string; inner: string; dayPillar: string;
    strengths: Titled[]; cautions: Titled[]; closing: string;
    bitter?: Bitter;
  };
  structure: {
    elements: { text: string; balance: string[] };
    /** saju-v28까지는 글 한 편(문자열), v29~v33은 용신·희신·기신으로, v34부터 병 → 해라 / 하지 마라 */
    strength: string | StrengthGuide | StrengthRemedy;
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
    bitter?: Bitter;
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
    bitter?: Bitter;
  };
  days: { weeks: Titled[]; bestDays: string[]; lowDays: string[] };
}

/** 테마 운세 공통 시기 파트 (server: theme.reading.ts). */
/** cautionMonths: 재물의 돈이 새기 쉬운 달 (theme-money-v13부터) */
export interface ThemeTiming { years: Titled[]; months: string[]; periods: string[]; now: string; luck?: string; move?: string; cautionMonths?: string[] }
export interface ThemeLoveReading {
  /** pattern[].tip: 그 단계에서 해 볼 것 (theme-love-v24부터. 그 전 풀이에는 없다) */
  core: { headline: string; summary: string; pattern: (Titled & { tip?: string })[]; charms: string[]; cautions: string[]; closing: string; bitter?: Bitter };
  match: { match: Titled[]; clash: Titled; signals: string[] };
  timing: ThemeTiming;
  /** 결혼운 · 상황별 조언 · 인연이 닿는 곳 (theme-love-v14부터. 그 전 풀이에는 없다) */
  next: {
    marriage: { text: string; years: string[]; ready: string };
    single: string; dating: string; meet: string;
  };
}
/**
 * theme-money-v13부터: core에 재물 그릇(vessel)이 생기고 spend·manage는 habit 파트로 옮겼으며, life(인생의 재물 흐름 · 돈과 사람)가 생겼다.
 * 그 전 풀이는 core에 spend·manage가 있고 habit·life가 없다.
 */
export interface ThemeMoneyReading {
  core: {
    headline: string; summary: string; vessel?: Titled;
    earn: { text: string; ways: Titled[] }; spend?: { text: string; leaks: string[] }; manage?: { text: string; habits: string[] };
    closing: string;
    bitter?: Bitter;
  };
  habit?: { spend: { text: string; leaks: string[] }; manage: { text: string; habits: string[] } };
  life?: { flow: string; people: string };
  timing: ThemeTiming;
}
/**
 * theme-career-v19부터: style·leadership·environment는 work 파트로 옮겼고, work에 사람(people)·덜 맞는 일(avoid)·실력 쌓기(growth)가 생겼다.
 * 그 전 풀이는 core에 style·leadership·environment가 있고 work가 없다.
 */
export interface ThemeCareerReading {
  core: {
    headline: string; summary: string; type: string; jobs: Titled[]; style?: string; leadership?: string; environment?: string;
    strengths: string[]; weaknesses: string[]; closing: string;
    bitter?: Bitter;
  };
  work?: { style: string; leadership: string; environment: string; people: string; avoid: Titled[]; growth: string };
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

/**
 * 내 설명서의 상황 한 칸: 어느 쪽인지 한 줄 · 그때의 속 · 해 줄 일 · 피할 일 · 말하는 법
 * how: manual-v2부터 (말하는 법 설명) · say: manual-v1까지 (건넬 말 한마디)
 */
export interface ManualMoment { verdict: string; inside: string; do: string; dont: string; how?: string; say?: string }
/** 내 설명서의 사이 한 줄 (manual-v2부터): 특성 하나 · 그래서 해 달라는 부탁 */
export interface ManualTrait { trait: string; ask: string }
/** 연인 사이의 한 대목: 특성 · 부탁 한 줄 · 짧은 글 */
export interface ManualChapter extends ManualTrait { story: string }
/** 내 설명서의 사이 한 칸 (manual-v1까지): 그 사이에서의 모습 · 해 주면 좋은 것 · 하기 쉬운 실수 */
export interface ManualRelation { line: string; dos: string[]; dont: string }
/** 내 설명서 (server: manual.reading.ts) — 나를 대하는 법을 상황별 · 사이별로. */
export interface ManualReading {
  know: {
    headline: string; intro: string;
    /** manual-v2부터: 이 말의 속뜻 (자주 하는 말 · 속마음 · 들었을 때 할 일). 그 전에 쓴 풀이에는 없다 */
    phrases?: { says: string; means: string; tip: string }[];
    misreads: { seen: string; truth: string }[];
    triggers: { title: string; text: string; instead: string }[];
  };
  daily: Record<'contact' | 'plan' | 'together' | 'decide' | 'praise' | 'ask' | 'feedback', ManualMoment>;
  heart: Record<'tired' | 'upset' | 'worry' | 'sorry' | 'love', ManualMoment>;
  /** manual-v2부터: 연인 사이 */
  love?: Record<'express' | 'loved' | 'date' | 'space' | 'fight' | 'future', ManualChapter> & { headline: string; intro: string; remember: string };
  /** v2는 사이마다 특성 2개(연인은 love로 옮겼다), v1은 연인까지 네 사이가 한 칸씩 */
  people: (Record<'friend' | 'coworker' | 'family', ManualTrait[]> | Record<'partner' | 'friend' | 'coworker' | 'family', ManualRelation>) & { closing: string };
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
    bitter?: Bitter;
  };
  /** compat-v16부터 (그 전에 쓴 풀이에는 없다) */
  scenes?: { scenes: { title: string; text: string }[] };
  /** compat-v26부터: 두 사람의 5년 (결론 한 단락 + 해마다) */
  years?: { pick: string; years: { title: string; text: string }[] };
}

/** 그 사람의 속마음 (server: pair.reading.ts). */
export interface CrushReading {
  /** signals: crush-v14까지 · diary: crush-v15에만 (상상으로 써 본 그 사람의 일기) */
  heart: { headline: string; summary: string; feel: string; pull: string; hesitate: string; signals?: string[]; diary?: string; bitter?: Bitter };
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
