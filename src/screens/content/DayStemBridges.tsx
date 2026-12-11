/**
 * MBTI × 일간 풀이 중간에 끼우는 것 중 이 화면에만 있는 것 — 여덟 글자 중 한 글자(원국표 → 상세 사주).
 * 상황별 이어 보기 · 운알이 질문 카드는 components/ContentHooks 를 쓴다. 노출·클릭은 day_stem 화면으로 남긴다.
 */
import React from 'react';
import NatalTeaser from '../../components/NatalTeaser';
import type { Promo } from '../../services/promo/promos';
import { josa } from '../../services/share/shareSpecs';

/** 일간 풀이 바로 아래 — 원국표에서 일간 한 칸만 밝히고, 나머지 글자의 이야기는 상세 사주로 */
function DayStemNatalTeaser({ stemName, promo, color }: { stemName: string; promo: Promo; color: string }) {
  return (
    <NatalTeaser screen="day_stem" promo={promo} color={color} lit="stem"
      title={rest => `${stemName} 말고도, 내 사주엔 ${rest} 글자가 더 있어요`}
      body={`이 글자들이 ${stemName}${josa(stemName, '을', '를')} 돕는지 누르는지에 따라, 같은 ${stemName}${josa(stemName, '이라도', '라도')} 전혀 다른 사람이 돼요.`} />
  );
}
export { DayStemNatalTeaser as NatalTeaser };
