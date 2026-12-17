/**
 * 공유 카드 데이터 — 콘텐츠마다 핵심 결과 · 강조 한 줄 · 지표 · 질문으로 함축한다.
 * 생년월일 같은 개인 정보는 카드에 넣지 않는다.
 */
import { CombinedFortune, CompatibilityResult, ShareCard, User, TarotReading } from '../../types';
import { STEMS } from '../../data/sajuData';
import { dayStemIndex } from '../../data/dayStemTones';
import { RELATIONSHIP_INFO } from '../../data/relationships';
import { DayStemMbti, MbtiMatches, PastLife, Pet, SajuCharacter, StarMatchDetail, StarScore, Talisman } from '../../types/content';
import { WEEK, stageKeyOfAge } from '../premium/helpers';
import { ChildPreview, CrushReport, DaeunTable, LifeStage, LuckyDays, ManualReport, MonthReport, SajuFull, SpousePreview, ThemeCareer, ThemeLove, ThemeMoney, YearData } from '../../types/premium';
import { STEM_PERSONA } from '../premium/data';
import { parseISO, weekdayOf } from '../../utils/date';
import { getResultMascot, type MascotPose } from '../../utils/resultMascot';
import { carriedTalent, characterStrength, COMFORT, lifeRange, moneyCopy, personaCopy, PLAIN_ELEMENT, relationCopy } from './shareCopy';
import type { TalismanPaperData } from '../../components/TalismanPaper';
import { SINSAL_INFO, SINSAL_TONE_TITLE, SINSAL_TONES } from '../../content/sinsal';
import type { NatalSinsalKey } from '../../types/premium';
import type { FiveElementRow, FiveElements } from '../server/contentApi';
import { ELEMENTS_TITLE, elementTip, type ElementTip } from '../../content/fiveElements';

export interface ShareSpec {
  /** 상단 분류 (예: 미래 배우자 리포트) */
  kind: string;
  /** 도장·워터마크 한자 한 글자 */
  seal: string;
  /** 사주 캐릭터 카드: 그림을 고를 일주 한자 (예: 己丑) */
  pillar?: string;
  eyebrow: string;
  headline: string;
  sub?: string;
  /** 액자 중앙의 보조 제목과 강조 결과 (실제 콘텐츠에서 생성). */
  detail?: { label: string; value: string };
  big?: { value: string; unit?: string; label: string };
  /** [라벨, 값] 2~3개 */
  stats: [string, string][];
  /** 봉인된 이야기 — label은 보이고 내용은 가린다 */
  teaser?: string;
  /** 카드 하단 질문 */
  hook: string;
  /** 공유 메시지 */
  text: string;
  file: string;
  /** 결과 링크로 친구가 열 화면 · 친구에게 보일 결과 한 줄 */
  route: string;
  short: string;
  /** 열람한 미래 배우자 리포트에 표시된 번들 사진 */
  spousePortrait?: number;
  /** 오늘의 부적: 스토리 카드에 부적 종이를 그대로 그린다 */
  talisman?: TalismanPaperData;
  tarot?: Pick<TarotReading, 'id' | 'name' | 'orientation'>;
  /** 오늘의 운세: 칭호 · 올해 상위 % 카드로 그린다 */
  today?: TodayCardData;
  /** 사주 캐릭터: 나와 찰떡 캐릭터를 나란히 그리는 케미 카드 */
  character?: CharacterCardData;
  /** 찰떡 MBTI: 그림 칸에 내 MBTI · 종합 궁합 링 · 찰떡 MBTI를 나란히 그린다 */
  mbti?: { mine: string; partner: string; score: number };
  /** 전생: 결과와 동일한 직업·시대의 마스코트. */
  pastLife?: Pick<PastLife, 'role' | 'era'>;
  /** 내 신살 보기: 카드 제목에 나온 신살의 운알이 그림. */
  sinsal?: NatalSinsalKey;
  /** MBTI × 일간: 내 MBTI·성별·일간 마스코트와 일간 색으로 그리는 전용 카드 */
  dayStem?: DayStemCardData;
  /** 연예인 궁합: 드라마 장면 · 나와 연예인 실루엣 · 점수 고리를 그리는 전용 카드 */
  star?: StarCardData;
  /** 내 오행: 다섯 기운의 개수대로 궤도를 그리는 전용 카드 */
  elements?: { elements: Pick<FiveElementRow, 'key' | 'name' | 'count'>[]; me: Pick<FiveElements['me'], 'key' | 'name' | 'image'>; tip: ElementTip };
}

export interface StarCardData {
  nickname: string;
  myGender: User['gender'];
  name: string;
  gender: StarScore['gender'];
  score: number;
  /** 두 사람 사이 한 줄 (예: 서로의 매력을 끌어내는 사이) */
  bond?: string;
  /** 드라마 속 우리라면 — 그림과 장르 이름 (예전 서버에는 없다) */
  drama?: NonNullable<StarMatchDetail['drama']>;
  /** 케미 유형 (예: 설레는 케미유형) · 연애 스타일 */
  chemistry?: string;
  style?: string;
}

export interface CharacterCardData {
  nickname: string;
  /** 내 캐릭터 — 카드의 주인공. core: 한 줄 성격, element: 타고난 기운, strength: 나의 강점 */
  mine: { hanja: string; name: string; core: string; element: string; strength: string };
  friend: { hanja?: string; name: string };
  /** 어떤 사이인지 한 줄 (예: 뻗고 받쳐 주는 사이) */
  bond: string;
}

export interface TodayCardData {
  nickname: string;
  total: number;
  title: string;
  line: string;
  topPercent: number;
  /** 홈과 같은 마스코트 포즈 (null이면 기본 무지개 젤리) */
  pose: MascotPose | null;
  /** [라벨, 점수] 4개 */
  scores: [string, string][];
}

/** 받침이 있으면 a, 없으면 b (예: 훈장이에요 / 화가예요) */
export const josa = (w: string, a: string, b: string) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c <= 11171 && c % 28 ? a : b; };
const md = (iso: string) => { const p = parseISO(iso); return `${p.m}/${p.d}`; };
const mdw = (iso: string) => `${md(iso)} ${WEEK[weekdayOf(iso)]}`;
const ieyo = (w: string) => josa(w, '이에요', '예요');
const eunneun = (w: string) => josa(w, '은', '는');

/*
 * 공유 메시지는 사용자 말투로 꾸미지 않고 앱이 보내는 안내문으로 쓴다 (선물 부적 문구와 같은 결).
 * 첫 줄은 누구의 어떤 결과인지 하나만, 둘째 줄은 받은 사람이 링크로 무엇을 볼 수 있는지.
 */
const seeMine = (what: string, verb = '볼') => `생일만 넣으면 나의 ${what}도 바로 ${verb} 수 있어요.`;

/* ---------- 무료 ---------- */
export function todaySpec(u: User, f: CombinedFortune, card?: ShareCard | null): ShareSpec {
  if (card) {
    const pct = `상위 ${card.yearTopPercent}%`;
    return {
      kind: '오늘의 운세', seal: '日', eyebrow: `${u.nickname}님은 오늘`,
      headline: card.title, sub: card.line, stats: [],
      hook: '너는 오늘 상위 몇 %?',
      text: `${u.nickname}님은 오늘 '${card.title}'${ieyo(card.title)}.\n${seeMine('오늘 운세')}`, file: 'woonpick-today', route: 'Home', short: `${card.title} · ${pct}`,
      today: {
        nickname: u.nickname, total: f.totalScore, title: card.title, line: card.line, topPercent: card.yearTopPercent, pose: getResultMascot(f).pose,
        scores: [['연애', String(f.love)], ['재물', String(f.money)], ['직장', String(f.work)], ['관계', String(f.relationship)]],
      },
    };
  }
  // 칭호가 없는 예전 운세는 기본 카드로
  return {
    kind: '오늘의 운세', seal: '日', eyebrow: `${u.nickname}님의 오늘`,
    headline: f.summary, big: { value: String(f.totalScore), unit: '점', label: '오늘의 종합운' },
    stats: [['연애', String(f.love)], ['재물', String(f.money)], ['일', String(f.work)]],
    teaser: '오늘 꼭 피해야 할 한 가지',
    hook: '너의 오늘은 몇 점일까?',
    text: `${u.nickname}님의 오늘 운세는 ${f.totalScore}점이에요.\n${seeMine('오늘 운세')}`, file: 'woonpick-today', route: 'Home', short: `${f.totalScore}점 · ${f.keywords[0]}`,
  };
}

export function mbtiSpec(u: User, m: MbtiMatches): ShareSpec {
  const { best, worst } = m; const top = best[0];
  return {
    kind: '찰떡 MBTI', seal: '性', eyebrow: `${u.nickname}님의 찰떡 MBTI는`,
    headline: top.type, sub: top.together,
    // 액자 가운데: 찰떡 유형의 별명과 종합 궁합 점수 (피그마 272:2030)
    detail: { label: top.nickname, value: `종합 궁합 ${top.score}점` },
    mbti: { mine: u.mbti, partner: top.type, score: top.score },
    stats: [['2위', best[1].type], ['3위', best[2].type], ['조심', worst.type]],
    teaser: `${top.type}와 잘 맞는 진짜 이유`,
    hook: '너의 찰떡 MBTI는 뭘까?',
    text: `${u.nickname}님의 찰떡 MBTI는 ${top.type}(${top.nickname})예요.\n${seeMine('찰떡 MBTI')}`, file: 'woonpick-mbti', route: 'MbtiMatch', short: `${top.type}(${top.nickname})`,
  };
}

export function characterSpec(u: User, c: SajuCharacter): ShareSpec {
  const strength = characterStrength(c.hanja, c.core);
  return {
    kind: '사주 캐릭터', seal: c.hanja.slice(0, 1), pillar: c.hanja, eyebrow: `60가지 캐릭터 중 ${u.nickname}님은`,
    headline: c.name, sub: c.core,
    // 찰떡 캐릭터와 어떤 사이인지 액자 중앙에 보여 준다 (예: 나와 '노란 돼지'는 / 뻗고 받쳐 주는 사이)
    detail: c.bestFriendBasis
      ? { label: `나와 '${c.bestFriend}'${eunneun(c.bestFriend)}`, value: c.bestFriendBasis }
      : { label: '60가지 사주 캐릭터 중 하나', value: `${PLAIN_ELEMENT[c.element]}의 기운` },
    stats: [['찰떡 친구', c.bestFriend], ['타고난 기운', PLAIN_ELEMENT[c.element]], ['나의 강점', strength]],
    teaser: `나와 찰떡인 캐릭터는 '${c.bestFriend.split(' ')[0]} ··'`,
    hook: '너는 어떤 캐릭터일까?',
    text: c.bestFriendBasis
      ? `60가지 사주 캐릭터 중 ${u.nickname}님은 '${c.name}', 찰떡 캐릭터는 '${c.bestFriend}'${ieyo(c.bestFriend)}.\n${seeMine('캐릭터', '찾을')}`
      : `60가지 사주 캐릭터 중 ${u.nickname}님은 '${c.name}'${ieyo(c.name)}.\n${seeMine('캐릭터')}`,
    file: 'woonpick-character', route: 'Character', short: c.name,
    // 찰떡 근거가 오는 서버에서만 케미 카드로 그린다
    character: c.bestFriendBasis
      ? { nickname: u.nickname, mine: { hanja: c.hanja, name: c.name, core: c.core, element: PLAIN_ELEMENT[c.element], strength }, friend: { hanja: c.bestFriendHanja, name: c.bestFriend }, bond: c.bestFriendBasis }
      : undefined,
  };
}

/** 연예인 궁합 — '오늘의 천생연분'보다 '이 연예인과 나의 궁합'으로. 사진 없이 이름으로 고정된 실루엣과 점수, 풀이가 있으면 드라마 장면·케미까지 */
export function starSpec(u: User, star: StarScore | StarMatchDetail, me: { character: string }): ShareSpec {
  const d = 'bond' in star ? star : null;
  return {
    kind: '연예인 궁합', seal: '緣', eyebrow: '우리 둘의 궁합',
    headline: `${u.nickname} ♥ ${star.name}`, sub: d?.bond ?? `${me.character} × ${star.character}`,
    big: { value: String(star.score), unit: '점', label: '궁합 점수' },
    stats: [['궁합 점수', `${star.score}점`], ['케미 유형', d?.chemistry?.title.replace(/ ?케미유형$/, '') ?? star.character], ['연애 스타일', d?.lover?.style ?? me.character]],
    hook: '나와 연예인의 궁합은?',
    text: `${u.nickname}님과 ${star.name}님의 궁합은 ${star.score}점이에요.\n${seeMine('연예인 궁합')}`,
    file: 'woonpick-star', route: 'StarMatch', short: `${star.name}님과의 궁합 · ${star.score}점`,
    star: {
      nickname: u.nickname, myGender: u.gender, name: star.name, gender: star.gender, score: star.score,
      bond: d?.bond, drama: d?.drama, chemistry: d?.chemistry?.title, style: d?.lover?.style,
    },
  };
}

export function talismanSpec(u: User, t: Talisman): ShareSpec {
  return {
    kind: '오늘의 부적', seal: t.hanja, eyebrow: `${u.nickname}님에게 온 오늘의 부적`,
    headline: t.mantra, sub: `${t.hanja} · ${t.keyword}`,
    stats: [['행운의 색', t.color], ['숫자', String(t.number)], ['시간', t.time]],
    hook: '오늘 너에게 온 부적은?',
    text: `${u.nickname}님이 받은 오늘의 부적은 '${t.keyword}'${ieyo(t.keyword)}.\n"${t.mantra}"\n나의 오늘 부적도 받아 보세요.`, file: 'woonpick-talisman', route: 'Talisman', short: `${t.hanja} · ${t.keyword}`,
    talisman: { hanja: t.hanja, mantra: t.mantra, keyword: t.keyword, nickname: u.nickname },
  };
}

export function compatSpec(u: User, r: CompatibilityResult): ShareSpec {
  return {
    kind: '궁합', seal: '和', eyebrow: `${u.nickname} × ${r.target.nickname}`,
    headline: r.summary, big: { value: String(r.total), unit: '점', label: '우리 둘의 궁합' },
    stats: [[RELATIONSHIP_INFO[r.relationship].bars.love.replace(/ 궁합$/, ''), String(r.love)], ['대화', String(r.conversation)], [RELATIONSHIP_INFO[r.relationship].bars.money.replace(/ 궁합$/, ''), String(r.money)]],
    teaser: '둘이 가장 부딪히기 쉬운 순간',
    hook: '우리 궁합은 몇 점일까?',
    text: `${u.nickname} × ${r.target.nickname} 궁합은 ${r.total}점이에요.\n생일만 넣으면 누구와의 궁합이든 바로 볼 수 있어요.`, file: 'woonpick-compat', route: 'Compatibility', short: `궁합 ${r.total}점`,
  };
}

export function pastLifeSpec(u: User, P: PastLife): ShareSpec {
  return {
    pastLife: { role: P.role, era: P.era },
    kind: '전생 테스트', seal: '前', eyebrow: `${u.nickname}님의 전생은`,
    headline: P.title, sub: P.scene,
    detail: { label: '타고난 재능은?', value: P.carried },
    stats: [['시대', P.era.split('의 ')[0]], ['타고난 재능', carriedTalent(P.carried)], ['전생 인연', P.bond]],
    teaser: '이번 생에 풀어야 할 숙제',
    hook: '너는 전생에 누구였을까?',
    text: `${u.nickname}님의 전생은 '${P.title}'${ieyo(P.title)}.\n${seeMine('전생')}`, file: 'woonpick-pastlife', route: 'PastLife', short: P.title,
  };
}

/** MBTI × 일간 카드 — 마스코트는 MBTI·성별·일간(갑~계 0~9)으로 고르고, 색은 일간을 따른다 */
export interface DayStemCardData {
  mbti: DayStemMbti['mbti'];
  gender: 'male' | 'female';
  stem: number;
  /** 예: 양의 토 · 큰 산 */
  line: string;
  tags: string[];
}

/** MBTI × 일간 — 조합 라벨과 일간 상징만 싣는다 (생일은 넣지 않는다) */
export function dayStemSpec(u: User, d: DayStemMbti): ShareSpec {
  return {
    dayStem: {
      mbti: d.mbti, gender: d.label.endsWith('남') ? 'male' : 'female', stem: dayStemIndex(d.hanja),
      line: `${d.isYang ? '양' : '음'}의 ${d.stemName.slice(1)} · ${d.image}`, tags: d.tags,
    },
    kind: 'MBTI × 일간', seal: d.hanja.slice(0, 1), eyebrow: `${u.nickname}님은`,
    headline: d.title, sub: d.tags.join(' '),
    detail: { label: '타고난 기운', value: `${d.image}의 ${d.stemName}` },
    stats: [['MBTI', d.mbti], ['일간', d.stemName], ['상징', d.image]],
    teaser: '연애할 때의 나',
    hook: '너는 무슨 조합이야?',
    text: `${u.nickname}님은 '${d.title}'${ieyo(d.title)}.\n${seeMine('MBTI × 일간')}`, file: 'woonpick-daystem', route: 'DayStem', short: d.title,
  };
}

/** 내 신살 보기 — 찾은 신살 이름과 묶음별 개수만 싣는다 (어느 글자에 붙었는지 · 생일은 넣지 않는다) */
export function sinsalSpec(u: User, signs: NatalSinsalKey[]): ShareSpec {
  const names = signs.map(k => SINSAL_INFO[k].name);
  const primary = signs[0];
  const first = primary ? SINSAL_INFO[primary] : null;
  const short = names.length ? names.slice(0, 3).join(' · ') + (names.length > 3 ? ` 외 ${names.length - 3}` : '') : '신살 없는 담백한 사주';
  return {
    kind: '내 신살 보기', seal: '神', eyebrow: `${u.nickname}님의 사주에 깃든 신살`, sinsal: primary,
    headline: first ? first.name : '담백한 사주', sub: first ? first.keyword : '두드러진 신살 없이 노력한 만큼 돌아오는 사주',
    detail: { label: `찾은 신살 ${names.length}가지`, value: names.length > 1 ? names.slice(1, 4).join(' · ') + (names.length > 4 ? ` 외 ${names.length - 4}` : '') : first ? '단 하나의 신살' : '없음' },
    stats: SINSAL_TONES.map(tone => [SINSAL_TONE_TITLE[tone], `${signs.filter(k => SINSAL_INFO[k].tone === tone).length}개`]),
    teaser: '이 신살이 내 사주에 붙은 이유',
    hook: '너의 사주엔 어떤 신살이 숨어 있을까?',
    text: names.length
      ? `${u.nickname}님의 사주에는 ${names.length > 3 ? `${names.slice(0, 3).join(' · ')} 외 ${names.length - 3}가지가` : `${names.join(' · ')}${josa(names[names.length - 1], '이', '가')}`} 깃들어 있어요.\n${seeMine('신살')}`
      : `${u.nickname}님의 사주는 두드러진 신살이 없는 담백한 사주예요.\n${seeMine('신살')}`,
    file: 'woonpick-sinsal', route: 'Sinsal', short,
  };
}

/** 내 오행 보기 — 필요한 것과 피할 것 · 다섯 기운 개수 · 일간 상징만 싣는다 (생일 · 원국은 넣지 않는다) */
export function elementsSpec(u: User, d: FiveElements): ShareSpec {
  const name = (key: FiveElements['me']['key']) => d.elements.find(e => e.key === key)!.name;
  const tip = elementTip(d.strong[0]?.key, d.missing[0]?.key);
  return {
    kind: ELEMENTS_TITLE, seal: '行', eyebrow: `${u.nickname}님의 오행`,
    headline: tip.need,
    elements: { elements: d.elements.map(({ key, name, count }) => ({ key, name, count })), me: { key: d.me.key, name: d.me.name, image: d.me.image }, tip },
    stats: [
      ['많은 기운', d.strong.map(x => name(x.key)).join('·') || '고르게'],
      ['없는 기운', d.missing.map(x => name(x.key)).join('·') || '없음'],
      ['나의 상징', d.me.image],
    ],
    teaser: '내게 가장 필요한 기운',
    hook: '너에게는 뭐가 필요할까?',
    text: `${u.nickname}님에게 필요한 건 '${tip.need}', 피할 건 '${tip.avoid}'예요.\n${seeMine('오행')}`,
    file: 'woonpick-elements', route: 'Elements', short: d.title,
  };
}

/** 반려동물 궁합 — 아이 이름과 궁합 유형만 싣는다 (생일은 넣지 않는다) */
export function petSpec(u: User, p: Pet): ShareSpec {
  const R = p.result;
  return {
    kind: '반려동물 궁합', seal: '伴', eyebrow: `${u.nickname} × ${p.name}`,
    headline: R.type.name, sub: R.type.line,
    big: { value: String(R.score), unit: '점', label: `${p.name}${josa(p.name, '과', '와')}의 궁합` },
    stats: [['우리 아이는', R.pet.keywords[0]], ['타고난 기운', `${R.pet.stem.ko}${R.pet.elementKo}`], ['아이의 띠', `${R.pet.animal}띠`]],
    teaser: `${p.name}${josa(p.name, '이', '')}가 좋아할 놀이`,
    hook: '우리 집 댕냥이와 나는 어떤 사이?',
    text: `${u.nickname}님과 ${p.name}의 궁합은 '${R.type.name}'${ieyo(R.type.name)}.\n${seeMine('반려동물 궁합')}`, file: 'woonpick-pet', route: 'Pet', short: `${p.name} · ${R.type.name}`,
  };
}

/* ---------- 프리미엄 ---------- */
/** 배우자 리포트는 첫 화면(미리보기) 내용만 싣는다 */
export function spouseSpec(u: User, R: SpousePreview, spousePortrait?: number): ShareSpec {
  return {
    kind: '미래 배우자 리포트', seal: '緣', eyebrow: `${u.nickname}님의 미래 배우자는`,
    headline: R.headline, sub: `${R.ageGap} 상대`,
    big: { value: String(R.bestYear), unit: '년', label: '인연이 가장 강한 해' },
    stats: [['상대 MBTI', R.mbti], ['상대 띠', `${R.animal}띠`], ['올해 만남운', `${R.thisYear}점`]],
    teaser: '그 사람을 처음 만나는 곳',
    hook: '내 미래 배우자는 누구일까?',
    spousePortrait,
    text: `${u.nickname}님의 미래 배우자는 '${R.headline}'${ieyo(R.headline)}.\n${seeMine('미래 배우자')}`, file: 'woonpick-spouse', route: 'Spouse', short: R.headline,
  };
}

/** 내 설명서는 표지(무료로 보이는 부분) 내용만 싣는다 */
export function manualSpec(u: User, R: ManualReport): ShareSpec {
  return {
    kind: '내 설명서', seal: '書', eyebrow: `${u.nickname}님 설명서`,
    headline: R.name, sub: `${R.model.pillar}일주 · ${R.model.mbti}`,
    big: { value: String(R.selfCharge), unit: '%', label: '스스로 채우는 힘' },
    // 칸 이름은 결과에 담긴 것을 쓴다 — 예전에 연 설명서는 칸 구성이 달라도 그대로 실린다
    stats: R.specs.slice(0, 2).map(x => [x.label, x.value] as [string, string]),
    teaser: '이것만은 피해 주세요 두 가지',
    hook: '나는 어떻게 대해야 하는 사람일까?',
    text: `${u.nickname}님 설명서의 첫 줄은 '${R.name}'${ieyo(R.name)}.\n${seeMine('설명서')}`, file: 'woonpick-manual', route: 'Manual', short: R.name,
  };
}

/** 우리 아이 사주는 첫 화면(미리보기) 내용만 싣는다 — 생일 등 아이의 정보는 넣지 않는다 */
export function childSpec(R: ChildPreview): ShareSpec {
  const name = R.child.nickname;
  const bond = R.parents[0];
  return {
    kind: '우리 아이 사주', seal: '童', eyebrow: `우리 ${name}${josa(name, '은', '는')}`,
    headline: R.child.headline, sub: R.child.title,
    stats: [
      R.child.temperament.name ? ['기질 유형', R.child.temperament.name] : ['아이의 띠', `${R.child.animal}띠`],
      ['타고난 재능', R.talents[0]?.name ?? ''],
      bond ? [`${bond.title}${josa(bond.title, '과', '와')}`, bond.type.name] : ['타고난 기운', `${R.child.stem.ko}${R.child.elementKo}`],
    ],
    teaser: '이 아이를 혼낼 때 잘 통하는 말',
    hook: '우리 아이는 어떤 사람으로 자랄까?',
    text: `우리 ${name}${josa(name, '은', '는')} '${R.child.headline}'${ieyo(R.child.headline)}.\n아이 생일만 넣으면 우리 아이 사주도 바로 볼 수 있어요.`, file: 'woonpick-child', route: 'Child', short: R.child.headline,
  };
}

export function crushSpec(u: User, r: CompatibilityResult, R: CrushReport): ShareSpec {
  return {
    kind: '그 사람의 속마음', seal: '心', eyebrow: '그 사람이 나를 생각하는 마음',
    headline: R.oneLine, big: { value: String(R.temp), unit: '℃', label: '마음 온도' },
    // 발전 가능성(%)은 단정처럼 읽혀 뺐다 — 머릿속 비율이 없는 예전 리포트는 두 칸만
    stats: [...(R.mind?.[0] ? [['그 사람 머릿속', `${R.mind[0].label}이 가장 커요`] as [string, string]] : []), ['나는 그에게', relationCopy(R.tg, R.feel)], ['연락하기 좋은 날', md(R.contact[0].iso)]],
    teaser: '마음을 표현하기 가장 좋은 날',
    hook: '그 사람의 마음은 어떨까?',
    text: `${u.nickname}님을 향한 그 사람의 마음 온도는 ${R.temp}℃예요.\n생일만 넣으면 궁금한 그 사람의 마음도 바로 볼 수 있어요.`, file: 'woonpick-crush', route: 'Compatibility', short: `마음 온도 ${R.temp}℃`,
  };
}

export function lifeSpec(u: User, st: LifeStage[], dae: DaeunTable, now: number): ShareSpec {
  const cur = st.find(x => x.key === stageKeyOfAge(now)) ?? st[0];
  const gold = [...dae.list].sort((a, b) => b.score - a.score)[0];
  return {
    kind: '평생운', seal: '圖', eyebrow: `${u.nickname}님의 인생 지도`,
    headline: cur.headline, sub: cur.desc.split(/(?<=[.!?。])\s/)[0],
    detail: { label: `지금은 ${lifeRange(cur.range)}`, value: `${gold.age}~${gold.age + 9}세가 정점` },
    big: { value: `${gold.age}`, unit: '세~', label: '인생 최고의 10년' },
    stats: st.map(x => [lifeRange(x.range), `${x.score}점`] as [string, string]),
    teaser: '인생에서 가장 조심해야 할 10년',
    hook: '내 인생의 황금기는 언제?',
    text: `${u.nickname}님의 인생 최고의 10년은 ${gold.age}세부터예요.\n${seeMine('황금기')}`, file: 'woonpick-life', route: 'Life', short: `최고의 10년 ${gold.age}세~`,
  };
}

export function newYearSpec(u: User, D: YearData): ShareSpec {
  const y = D.y; const idiom = D.idiom;
  return {
    kind: `${y} 신년운세`, seal: '年', eyebrow: `${u.nickname}님의 ${y}년은`,
    headline: `${idiom[0]}의 해`, sub: `${idiom[1]} · ${idiom[2]}`.length > 18 ? idiom[2] : `${idiom[1]} · ${idiom[2]}`,
    big: { value: String(D.total), unit: '점', label: `${y}년 총운` },
    stats: [['좋은 달', D.best.map(b => b.m).sort((a, b) => a - b).join('·') + '월'], ['연애', String(D.cat.love)], ['재물', String(D.cat.money)]],
    teaser: `${y}년에 조심해야 할 달`,
    hook: `${y}년은 어떤 해일까?`,
    text: `${u.nickname}님의 ${y}년은 '${idiom[0]}'의 해예요.\n${seeMine(`${y}년 운세`)}`, file: `woonpick-${y}`, route: 'NewYear', short: `${idiom[0]}의 해`,
  };
}

/** 화면 맨 위와 같은 한 줄 (R.line) */
export function monthlySpec(u: User, R: MonthReport): ShareSpec {
  const { y, m } = R; const line = [R.line.headline, R.line.sub] as const;
  return {
    kind: `${m}월 운세`, seal: '月', eyebrow: `${u.nickname}님의 ${y}년 ${m}월`,
    headline: line[0], sub: line[1].split('.')[0],
    big: { value: String(R.avg), unit: '점', label: `${m}월 평균` },
    stats: [['행운의 날', R.best.map(b => b.d).sort((a, b) => a - b).join('·') + '일'], ['이달의 테마', R.kws[0]], ['연애', String(R.cat.love)]],
    teaser: `${m}월에 피해야 할 날`,
    hook: '이번 달 나의 행운의 날은?',
    text: `${u.nickname}님의 ${m}월 행운의 날은 ${R.best.map(b => b.d).sort((a, b) => a - b).join('·')}일이에요.\n${seeMine(`${m}월 행운의 날`)}`, file: `woonpick-${y}-${m}`, route: 'Monthly', short: line[0],
  };
}

export function sajuDeepSpec(u: User, F: SajuFull): ShareSpec {
  const per = STEM_PERSONA[F.ds];
  const name = `${per.img} 같은 사람`;
  const { strength } = personaCopy(F.ds);
  return {
    kind: '상세 사주 해석', seal: STEMS[F.ds].hanja, eyebrow: `${u.nickname}님의 타고난 성격`,
    headline: name, sub: per.str[0],
    detail: { label: '내 사주를 한마디로', value: per.core },
    stats: [['나의 강점', strength], ['편안한 환경', COMFORT[F.yong]], ['잘 맞는 역할', per.work.split(' · ')[0]]],
    teaser: '타고난 재물 그릇의 크기',
    hook: '내 사주에 숨겨진 본성은?',
    text: `${u.nickname}님은 '${name}'${ieyo(name)}.\n${seeMine('타고난 성격')}`, file: 'woonpick-saju', route: 'SajuDeep', short: name,
  };
}

export function themeSpec(u: User, kind: 'love' | 'money' | 'career', data: ThemeLove | ThemeMoney | ThemeCareer): ShareSpec {
  if (kind === 'love') {
    const L = data as ThemeLove;
    return {
      kind: '연애·결혼운', seal: '緣', eyebrow: `${u.nickname}님의 연애 스타일`,
      headline: L.st, sub: '사주와 MBTI로 읽는 나의 관계 스타일',
      detail: { label: '연애운이 좋은 달', value: L.ms.slice(0, 2).map(x => `${x.y}년 ${x.m}월`).join(' · ') || '—' },
      stats: [['연애운 강한 달', L.ms.map(x => x.m).sort((a, b) => a - b).join('·') + '월'], ['잘 맞는 MBTI', L.types[0]], ['인연의 해', L.yrs[0] ? `${L.yrs[0].yy}` : '—']],
      teaser: '결혼 흐름이 들어오는 시기',
      hook: '나는 어떤 연애를 할까?',
      text: `${u.nickname}님의 연애 스타일은 '${L.st}'${ieyo(L.st)}.\n${seeMine('연애 스타일')}`, file: 'woonpick-love', route: 'Theme', short: L.st,
    };
  }
  if (kind === 'money') {
    const M = data as ThemeMoney;
    const copy = moneyCopy(M.t);
    return {
      kind: '재물운', seal: '財', eyebrow: `${u.nickname}님의 돈 성향은`,
      headline: M.t.name, sub: M.t.desc,
      detail: { label: '재물운이 좋은 달은?', value: M.ms[0] ? `${M.ms[0].y}년 ${M.ms[0].m}월` : '—' },
      stats: [['재물 강한 달', M.ms.map(x => x.m).sort((a, b) => a - b).join('·') + '월'], ['돈 관리 강점', copy.strength], ['지출 주의점', copy.watch]],
      teaser: '재물이 크게 모이는 10년',
      hook: '나는 어떤 부자가 될까?',
      text: `${u.nickname}님의 돈 성향은 '${M.t.name}'${ieyo(M.t.name)}.\n${seeMine('돈 성향')}`, file: 'woonpick-money', route: 'ThemeMoney', short: M.t.name,
    };
  }
  const C = data as ThemeCareer; const up = C.ups[0];
  return {
    kind: '직업·적성', seal: '業', eyebrow: `${u.nickname}님에게 맞는 일은`,
    headline: `${C.jobs[0]} · ${C.jobs[1]}`, sub: C.style[0],
    detail: { label: '내가 빛나는 일터', value: u.mbti.startsWith('E') ? '함께 협력하는 곳' : '혼자 몰입하는 곳' },
    stats: [['커리어 상승기', up ? `${up.age}세~` : '—'], ['업무 스타일', u.mbti.endsWith('J') ? '계획형' : '자율형'], ['추천 분야', C.jobs[2] ?? '—']],
    teaser: '이직·창업하기 좋은 타이밍',
    hook: '나에게 꼭 맞는 일은 뭘까?',
    text: `${u.nickname}님에게 맞는 일은 ${C.jobs[0]}·${C.jobs[1]}${ieyo(C.jobs[1])}.\n${seeMine('적성')}`, file: 'woonpick-career', route: 'ThemeCareer', short: `${C.jobs[0]} · ${C.jobs[1]}`,
  };
}

export function luckySpec(u: User, L: LuckyDays): ShareSpec {
  const { P, list } = L; const pk = P[0];
  return {
    kind: '길일 찾기', seal: P[1], eyebrow: `${u.nickname}님의 ${P[2]} 길일`,
    headline: mdw(list[0].iso), sub: list[0].c.summary,
    detail: { label: '앞으로 45일 중', value: `${P[2]}하기 좋은 날` },
    stats: [['2순위', mdw(list[1].iso)], ['3순위', mdw(list[2].iso)], ['행운의 시간', list[0].c.luckyTime]],
    teaser: `${P[2]}할 때 피해야 할 날`,
    hook: `나에게 ${P[2]}하기 좋은 날은?`,
    text: `${u.nickname}님의 ${P[2]} 길일은 ${mdw(list[0].iso)}${ieyo(mdw(list[0].iso))}.\n${seeMine(`${P[2]} 길일`, '찾을')}`, file: `woonpick-lucky-${pk}`, route: 'Lucky', short: `${P[2]} 길일 ${mdw(list[0].iso)}`,
  };
}


export function tarotSpec(nickname: string | undefined, topic: string, card: NonNullable<ShareSpec['tarot']> & { keyword: string }, summary: string, reading: string): ShareSpec {
  const direction = card.orientation === 'reversed' ? '역방향' : '정방향';
  return {
    kind: '오늘의 타로', seal: '✦', eyebrow: nickname ? `${nickname}님의 ${topic} 타로` : `${topic} 타로`,
    headline: card.name, sub: summary.split('. ')[0].replace(/\.$/, '') + '.',
    // 주제는 위 제목줄(○○님의 연애운 타로)에 있어 카드 이름 아래 칸에는 방향을 크게 보여 준다
    detail: { label: '카드 방향', value: direction },
    stats: [['카드 번호', String(card.id)], ['키워드', card.keyword]],
    hook: '마음이 가는 카드 한 장을 골라 보세요.',
    text: `${topic} 타로 · ${card.name} (${direction})\n${reading}`,
    file: 'woonpick-tarot', route: 'Tarot', short: `${topic} · ${card.name}`,
    tarot: { id: card.id, name: card.name, orientation: card.orientation },
  };
}
