import { Platform, useWindowDimensions } from 'react-native';

/** Use the wide layout on iPad and on a phone's unfolded display. */
export function useWideIOSLayout() {
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'ios') return false;
  return Platform.isPad ? width >= 700 : Math.min(width, height) >= 600;
}
