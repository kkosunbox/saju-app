/**
 * 공유 기록 — 공유·복사·저장을 마칠 때마다 무엇을 어떻게 공유했는지 서버에 남긴다 (어드민 '공유 현황').
 * 공유 보상(하루 한 번)과는 별개로 매번 남기고, 취소하면 남기지 않는다. 공유한 글이나 받는 사람은 보내지 않는다.
 * 안드로이드는 공유 시트를 닫아도 알 수 없어서 시트를 연 것까지 send로 남는다.
 */
import { Platform } from 'react-native';
import { requestData } from '@/api/client';

/** card 이미지 카드 · link 결과 링크 · full_link 전체 풀이 링크 · invite 궁합 초대 · profile_request 생년월일 요청 · app 앱 소개 */
export type ShareKind = 'card' | 'link' | 'full_link' | 'invite' | 'profile_request' | 'app';
/** send 공유 시트로 보냄 · copy 복사 · save 이미지 저장 · pdf PDF 저장 화면 열기 */
export type ShareAction = 'send' | 'copy' | 'save' | 'pdf';

/**
 * 공유 카드의 file(예: 'woonpick-daystem')에서 콘텐츠 이름만 뽑는다. 해 · 달 · 목적이 붙는 것은 하나로 모은다.
 * 새 이름이 생기면 어드민 lib/format.ts 의 SHARE_CONTENT 에 한글 이름을 같이 넣는다.
 */
export function shareContentOf(file: string): string {
  const name = file.replace(/^woonpick-/, '');
  if (/^\d{4}$/.test(name)) return 'newyear';
  if (/^\d{4}-\d{1,2}$/.test(name)) return 'monthly';
  if (name.startsWith('lucky-')) return 'lucky';
  return name;
}

/** 기록 실패는 공유에 아무 영향을 주지 않는다. */
export function trackShare(content: string, kind: ShareKind, action: ShareAction) {
  const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
  requestData('/v1/share-events', { content, kind, action, platform }).catch(() => {});
}

/** 링크 공유 결과를 남긴다 (취소 · 실패는 남기지 않는다). */
export function trackLinkShare(content: string, kind: ShareKind, result: 'shared' | 'copied' | 'cancelled' | 'failed') {
  if (result === 'shared') trackShare(content, kind, 'send');
  else if (result === 'copied') trackShare(content, kind, 'copy');
}
