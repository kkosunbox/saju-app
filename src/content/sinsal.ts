import type { NatalSinsalKey } from '../types/premium';

export const SINSAL_TITLE = '내 신살 보기';

/** good: 길신 · mix: 양면 · care: 주의 */
export type SinsalTone = 'good' | 'mix' | 'care';

export interface SinsalInfo {
  name: string;
  h: string;
  tone: SinsalTone;
  /** 이름 아래 한 줄 */
  keyword: string;
  meaning: string;
}

/**
 * 원국에서 찾는 신살 19가지 (서버 natal-sinsal.ts와 같은 이름·분류) — 명리에서 널리 쓰는 것만.
 * 앞의 8가지는 예전 유료 풀이도 쓰던 신살이고, 나머지는 내 신살 보기와 상세 사주(2026-12부터 처음 연 결과)에만 나온다
 */
export const SINSAL_INFO: Record<NatalSinsalKey, SinsalInfo> = {
  gwiin: { name: '천을귀인', h: '天乙貴人', tone: 'good', keyword: '도움이 되는 인연', meaning: '어려운 순간에 조언이나 도움을 건네는 인연을 뜻해요. 주변 사람과 도움을 주고받는 관계로 풀이해요.' },
  munchang: { name: '문창귀인', h: '文昌貴人', tone: 'good', keyword: '배움과 표현', meaning: '배운 것을 내 말과 글로 풀어내는 재능을 뜻해요. 공부, 글쓰기, 기획처럼 생각을 정리하는 일과 연결해 봐요.' },
  dohwa: { name: '도화살', h: '桃花殺', tone: 'mix', keyword: '시선을 끄는 매력', meaning: '사람들의 관심을 끄는 분위기와 표현력을 뜻해요. 새로운 사람을 만나거나 자신의 개성을 보여주는 자리에서 드러날 수 있어요.' },
  yeokma: { name: '역마살', h: '驛馬殺', tone: 'mix', keyword: '이동과 변화', meaning: '익숙한 곳을 벗어나 새 환경을 경험하는 기질을 뜻해요. 여행, 이사, 새로운 일처럼 움직임이 있는 상황과 연결해 봐요.' },
  hwagae: { name: '화개살', h: '華蓋殺', tone: 'mix', keyword: '몰입과 사색', meaning: '혼자 생각을 깊이 파고드는 기질을 뜻해요. 창작이나 연구처럼 내 속도로 몰입하는 일과 잘 어울리는 표지로 봐요.' },
  yangin: { name: '양인살', h: '羊刃殺', tone: 'care', keyword: '추진력과 승부욕', meaning: '목표가 생기면 힘 있게 밀고 나가는 기질을 뜻해요. 빠른 실행이 필요한 자리에서 드러날 수 있어요.' },
  goegang: { name: '괴강살', h: '魁罡殺', tone: 'care', keyword: '결단력과 소신', meaning: '자기 기준으로 판단하고 결정을 내리는 기질을 뜻해요. 방향을 정하거나 책임을 맡는 상황에서 드러날 수 있어요.' },
  baekho: { name: '백호살', h: '白虎殺', tone: 'care', keyword: '집중력과 끈기', meaning: '한번 시작한 일을 끝까지 붙드는 힘을 뜻해요. 어려운 과제를 오래 다루는 끈기로 풀이해요.' },
  cheondeok: { name: '천덕귀인', h: '天德貴人', tone: 'good', keyword: '하늘이 돕는 덕', meaning: '큰 어려움이 와도 피해가 덜하도록 지켜 주는 덕을 뜻해요. 베푼 만큼 돌아오는 흐름으로 풀이해요.' },
  woldeok: { name: '월덕귀인', h: '月德貴人', tone: 'good', keyword: '조용히 쌓이는 복', meaning: '주변과 원만하게 지내며 차곡차곡 복을 쌓는 기운을 뜻해요. 위기 때 뜻밖의 도움으로 이어질 수 있어요.' },
  jangseong: { name: '장성살', h: '將星殺', tone: 'good', keyword: '앞장서는 힘', meaning: '무리를 이끄는 장수의 별이에요. 책임을 맡거나 사람들 앞에 설 때 힘이 드러나요.' },
  banan: { name: '반안살', h: '攀鞍殺', tone: 'good', keyword: '안정과 인정', meaning: '말안장에 오르는 별로, 안정된 자리와 인정받는 흐름을 뜻해요. 차근차근 올라가는 일과 잘 맞아요.' },
  gosin: { name: '고신살', h: '孤辰殺', tone: 'mix', keyword: '혼자서도 단단한', meaning: '혼자 있는 시간에 힘을 얻는 독립적인 기질을 뜻해요. 내 공간과 속도를 지켜 주면 더 편안해요.' },
  gwasuk: { name: '과숙살', h: '寡宿殺', tone: 'mix', keyword: '나만의 거리', meaning: '관계에서도 적당한 거리를 두는 기질을 뜻해요. 서로의 영역을 존중하는 관계에서 더 오래가요.' },
  wonjin: { name: '원진살', h: '怨嗔殺', tone: 'care', keyword: '미묘한 엇갈림', meaning: '가까운 사이에서 마음이 엇갈리기 쉬운 기운을 뜻해요. 서운함을 바로 말로 풀면 오히려 단단해져요.' },
  geopsal: { name: '겁살', h: '劫殺', tone: 'care', keyword: '과감한 승부', meaning: '빼앗고 빼앗기는 기운이라 불렸지만, 요즘은 과감하게 기회를 잡는 힘으로 봐요. 큰 결정 앞에선 한 번 더 확인해요.' },
  mangsin: { name: '망신살', h: '亡身殺', tone: 'care', keyword: '드러나는 나', meaning: '숨겨 둔 것이 드러나는 기운을 뜻해요. 솔직함이 매력이 되지만, 말과 행동은 한 번 더 다듬으면 좋아요.' },
  hongyeom: { name: '홍염살', h: '紅艶殺', tone: 'mix', keyword: '은근히 끌리는 매력', meaning: '가까이서 볼수록 은근히 마음을 끄는 매력을 뜻해요. 여러 사람의 눈에 띄는 도화살과 달리, 한 사람의 마음에 오래 남는 분위기로 풀이해요.' },
  gwimun: { name: '귀문관살', h: '鬼門關殺', tone: 'care', keyword: '예민한 감각과 직감', meaning: '남이 놓치는 것을 먼저 알아채는 감각과 직감을 뜻해요. 생각이 꼬리를 물 때는 잠깐 내려놓고 쉬어 가면 좋아요.' },
};

/** 서버가 앱보다 새 신살을 먼저 보내도 화면이 깨지지 않게 아는 것만 */
export const isKnownSinsal = (key: string): key is NatalSinsalKey => key in SINSAL_INFO;

/** 묶음 이름 — 상세 사주 카드의 표시(길신 · 양면 · 주의)와 같게 */
export const SINSAL_TONE_TITLE: Record<SinsalTone, string> = { good: '길신', mix: '양면', care: '주의' };
export const SINSAL_TONES: SinsalTone[] = ['good', 'mix', 'care'];
