import { Platform } from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

/** 두 열로 나눴을 때 한 열이 휴대폰 카드 폭(327)보다 좁아지는 화면 폭 — 펼친 iPhone Duo 세로(669)가 여기 든다 */
const ROOMY_WIDTH = 800;

/**
 * 넓은 배치(아이패드 · 펼친 iPhone Duo)를 쓸지, 쓴다면 두 열이 좁은지(compact).
 * 창 크기(useWindowDimensions)는 회전 · 접고 펴기 직후 예전 값일 수 있어, 실제로 놓인 앱 영역의 크기를 쓴다.
 */
export function useIOSLayout(): { width: number; wide: boolean; compact: boolean } {
  const { width, height } = useSafeAreaFrame();
  const wide = Platform.OS === 'ios' && (Platform.isPad ? width >= 700 : Math.min(width, height) >= 600);
  return { width, wide, compact: wide && width < ROOMY_WIDTH };
}

/** Use the wide layout on iPad and on a phone's unfolded display. */
export function useWideIOSLayout() {
  return useIOSLayout().wide;
}
