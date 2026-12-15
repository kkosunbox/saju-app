import { Platform, useWindowDimensions } from 'react-native';

/** A narrow Split View uses the same layout as a phone. */
export function useWideIPad() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'ios' && Platform.isPad && width >= 700;
}
