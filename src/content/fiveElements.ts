import type { Element } from '../data/sajuData';

export const ELEMENTS_TITLE = '내 오행 보기';
export const ELEMENTS_CAPTION = '불이 많을까, 물이 많을까?';
/** 상생 순서로 둥글게 놓은 다섯 구슬 */
export const ELEMENTS_ART = require('../../assets/elements/orbs.webp');

/** 없음 · 적음 · 알맞음 · 많음 · 아주 많음 (서버 five-elements 와 같은 구분) */
export type ElementLevel = 'none' | 'few' | 'fit' | 'many' | 'lots';
export const ELEMENT_LEVEL_LABEL: Record<ElementLevel, string> = { none: '없음', few: '적음', fit: '알맞음', many: '많음', lots: '아주 많음' };

/** 구슬 · 막대 · 강조 글자 색 — 흰 글자를 얹고, 흰 바탕 글자로도 쓴다 */
export const ELEMENT_COLOR: Record<Element, string> = {
  wood: '#2C9C77', fire: '#E5583A', earth: '#C4841A', metal: '#7B869B', water: '#3A76DA',
};

/** 고른 기운이 다른 두 기운에 주는 영향을 평소 모습으로 — helps: 좋은 영향을 받는 기운(상생), blocks: 안 좋은 영향을 받는 기운(상극). 두 줄로 끊는다 */
export const ELEMENT_BOND: Record<Element, { helps: string; blocks: string }> = {
  wood: { helps: '의욕이 생기면\n표현도 많아져요', blocks: '새 일을 벌이면\n안정이 흔들려요' },
  fire: { helps: '열정을 쏟으면\n내 자리가 생겨요', blocks: '감정이 앞서면\n결단이 흐려져요' },
  earth: { helps: '마음이 안정되면\n결정이 쉬워요', blocks: '안정만 찾다 보면\n유연함이 줄어요' },
  metal: { helps: '정리를 끝내면\n생각이 깊어져요', blocks: '마무리만 챙기면\n시작이 늦어져요' },
  water: { helps: '깊이 생각하면\n시작할 힘이 나요', blocks: '생각이 많아지면\n열정이 식어요' },
};

/**
 * 공유 카드 제목 — 필요한 것과 피할 것을 기운 이름이 아니라 행동으로 말한다.
 * 어떤 기운이 필요한지(용신)는 유료 상세 사주의 내용이고, 없는 기운이 꼭 필요한 기운인 것도 아니라서 여기서 말하지 않는다.
 * 내용은 서버 five-elements 의 strong.over · missing.shows 설명 안에서만 쓴다.
 */
export interface ElementTip { need: string; avoid: string }
/** 없는 기운이 있을 때 — need: 서툰 일을 해 보기, avoid: 많은 기운이 하나도 없을 때만 쓴다 */
const MISSING_TIP: Record<Element, ElementTip> = {
  wood: { need: '일단 시작해 보기', avoid: '더 알아보기만 하기' },
  fire: { need: '좋으면 좋다고 말하기', avoid: '서운한 마음 숨기기' },
  earth: { need: '한곳에 머물러 보기', avoid: '계획 자꾸 바꾸기' },
  metal: { need: '미련 없이 정리하기', avoid: '끝난 인연 붙잡기' },
  water: { need: '아무것도 안 하고 쉬기', avoid: '지칠 때까지 달리기' },
};
/** 많은 기운이 있을 때 — avoid: 지나치기 쉬운 일, need: 빠진 기운이 하나도 없을 때만 쓴다 */
const STRONG_TIP: Record<Element, ElementTip> = {
  wood: { need: '하나씩 끝내기', avoid: '또 새로운 일 벌이기' },
  fire: { need: '한 박자 쉬고 말하기', avoid: '기분대로 결정하기' },
  earth: { need: '힘들면 힘들다고 하기', avoid: '괜찮은 척 참기' },
  metal: { need: '적당히 넘어가 주기', avoid: '나를 너무 몰아붙이기' },
  water: { need: '일단 몸부터 움직이기', avoid: '밤새 고민만 하기' },
};
export function elementTip(strong?: Element, missing?: Element): ElementTip {
  return {
    need: missing ? MISSING_TIP[missing].need : strong ? STRONG_TIP[strong].need : '내 색깔 하나 정하기',
    avoid: strong ? STRONG_TIP[strong].avoid : missing ? MISSING_TIP[missing].avoid : '모두에게 맞춰 주기',
  };
}
