import { STEMS } from './sajuData';

/** 일간별 색 — 히어로 바탕(위→아래)·구름 테두리빛·태그, 본문 포인트(점·번호·아이콘).
 * 피그마(경금)처럼 짙은 보석색 바탕에 구름은 테두리만 은은하게 빛나도록.
 * MBTI × 일간 결과 화면과 공유 카드가 같은 색을 쓴다. */
export type DayStemTone = { top: string; bottom: string; cloud: string; tag: string; accent: string };
export const DAY_STEM_TONES: DayStemTone[] = [
  { top: '#001A12', bottom: '#00281B', cloud: '#23855C', tag: '#D8F6E3', accent: '#2E9A60' }, // 갑목
  { top: '#0B1A04', bottom: '#142A07', cloud: '#5F9230', tag: '#E7F5D3', accent: '#5B9430' }, // 을목
  { top: '#280606', bottom: '#3B0D08', cloud: '#C44A2C', tag: '#FFE1D8', accent: '#DE5536' }, // 병화
  { top: '#24041A', bottom: '#370827', cloud: '#C13F76', tag: '#FFDFEA', accent: '#D24C78' }, // 정화
  { top: '#221403', bottom: '#332006', cloud: '#B47D2A', tag: '#FBEBCD', accent: '#B07A26' }, // 무토
  { top: '#1D1208', bottom: '#2B1B0D', cloud: '#A0774A', tag: '#F5E6D5', accent: '#A47648' }, // 기토
  { top: '#000B30', bottom: '#001444', cloud: '#55307E', tag: '#FEE0F6', accent: '#735CB2' }, // 경금 (피그마 원본)
  { top: '#0D0A2A', bottom: '#17123F', cloud: '#6E58B8', tag: '#EAE3FF', accent: '#7F66C6' }, // 신금
  { top: '#000E2E', bottom: '#001A48', cloud: '#2A62B4', tag: '#DBE8FF', accent: '#2D6BCB' }, // 임수
  { top: '#001A22', bottom: '#002934', cloud: '#20879C', tag: '#D5F2F6', accent: '#1A8DA2' }, // 계수
];

/**
 * 공유 카드용 구름 — 화면은 흰 구름(day-stem/clouds)에 tintColor를 입히지만,
 * 웹 캡처(html2canvas)는 tintColor(필터)를 그리지 못해 일간 색을 미리 입힌 그림을 쓴다 (800px, 구름 테두리빛 = tone.cloud).
 */
export const DAY_STEM_SHARE_CLOUDS: number[] = [
  require('../../assets/figma/day-stem/share/gap.webp'),
  require('../../assets/figma/day-stem/share/eul.webp'),
  require('../../assets/figma/day-stem/share/byeong.webp'),
  require('../../assets/figma/day-stem/share/jeong.webp'),
  require('../../assets/figma/day-stem/share/mu.webp'),
  require('../../assets/figma/day-stem/share/gi.webp'),
  require('../../assets/figma/day-stem/share/gyeong.webp'),
  require('../../assets/figma/day-stem/share/sin.webp'),
  require('../../assets/figma/day-stem/share/im.webp'),
  require('../../assets/figma/day-stem/share/gye.webp'),
];

/** 일간 한자(예: 戊土)의 첫 글자로 갑~계 순서(0~9)를 찾는다 — 모르면 갑목 */
export function dayStemIndex(hanja: string) {
  return Math.max(0, STEMS.findIndex(x => x.hanja === hanja[0]));
}
