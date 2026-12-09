import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { isDark } from '../theme/colors';

export const SINSAL_MASCOT = require('../../assets/figma/home/popular-sinsal.webp');
export const SINSAL_SKY_BASE = isDark ? '#29243C' : '#F1E8FA';

export default function SinsalSky() {
  return (
    <Image
      source={require('../../assets/figma/home/popular-sinsal-sky.webp')}
      style={[StyleSheet.absoluteFill, isDark && s.dim]}
      contentFit="cover"
      contentPosition="right center"
      accessible={false}
    />
  );
}

const s = StyleSheet.create({
  dim: { opacity: 0.26 },
});
