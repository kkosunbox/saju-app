import { RefObject } from 'react';
import { type ViewInstance } from 'react-native';
import { useApp } from '../../context/AppContext';
import { usePremium } from '../../context/PremiumContext';
import { ShareSpec } from './shareSpecs';
import { resultUrl, shareLink, supportsRewardedShare } from './linkShare';
import { shareContentOf, trackLinkShare, trackShare } from './trackShare';
import { WebCard, shareCardImage, shareFileName } from '../shareService';

/** 링크 대신 이미지로 보낼 결과 (예: 오늘의 부적) — prepared는 웹에서 미리 그려 둔 이미지 */
export interface ShareImage { ref: RefObject<ViewInstance | null>; aspectRatio?: number; prepared?: () => WebCard | null }

/** 웹에서 복사만 가능한 환경에는 공유 보상을 표시하지 않는다. */
export function useShareRewardAvailable() {
  const { shareRewardsLeft } = usePremium();
  return shareRewardsLeft > 0 && supportsRewardedShare();
}

/**
 * 공유 동작 모음 — 링크에는 내 결과 한 줄을 담아 친구가 열면 나란히 비교되게 하고,
 * 공유가 끝나면 공유 보상(+10알)을 준다.
 */
export function useShare() {
  const { user } = useApp();
  const { rewardShare, toast } = usePremium();
  const urlOf = (spec: ShareSpec) => resultUrl({ c: spec.route, k: spec.kind, n: user?.nickname ?? '친구', h: spec.short });
  const sendLink = async (spec: ShareSpec) => {
    const r = await shareLink(spec.text, urlOf(spec));
    trackLinkShare(shareContentOf(spec.file), 'link', r);
    if (r === 'cancelled') return r;
    if (r === 'copied') {
      // 복사만으로는 보냈는지 알 수 없어 공유 보상을 주지 않는다
      toast('링크를 복사했어요.');
      return r;
    }
    void rewardShare(spec.file);
    return r;
  };
  /** 이미지에 문구·링크를 붙여 보낸다. 이미지 공유가 안 되는 브라우저(데스크톱 등)는 링크로 보낸다. */
  const sendImage = async (spec: ShareSpec, image: ShareImage) => {
    const r = await shareCardImage(image.ref, { file: shareFileName(user?.nickname ?? '', spec.kind), text: spec.text, url: urlOf(spec), mode: 'share', fallback: 'none', aspectRatio: image.aspectRatio, prepared: image.prepared?.() });
    if (r === 'unsupported') return sendLink(spec);
    if (r === 'shared') {
      trackShare(shareContentOf(spec.file), 'card', 'send');
      void rewardShare(spec.file);
    } else if (r === 'saved') trackShare(shareContentOf(spec.file), 'card', 'save'); // 저장으로 끝난 경우는 보상 없음
    return r;
  };
  return { sendLink, sendImage, urlOf };
}
