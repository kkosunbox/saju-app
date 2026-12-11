import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import PrimaryButton from './PrimaryButton';
import { APP_STORE_LIVE, type InstallDevice } from '../services/webInstall';
import { colors } from '../theme/colors';

const STORES = {
  ios: {
    label: 'App Store',
    url: 'https://apps.apple.com/kr/app/id6827429370',
    logo: require('../../assets/store-badges/app-store.svg'),
  },
  android: {
    label: 'Google Play',
    url: 'https://play.google.com/store/apps/details?id=com.woonpick.android',
    logo: require('../../assets/store-badges/google-play.svg'),
  },
} as const;

export default function StoreInstallButtons({ device, variant = 'solid', horizontal = false, onOpenStore }: {
  device: InstallDevice;
  variant?: 'solid' | 'outline';
  horizontal?: boolean;
  onOpenStore?(): void;
}) {
  // App Store 출시 전에는 iOS 버튼을 아예 보이지 않는다 (누를 수 없는 버튼은 막다른 길이라서)
  const platforms = (device === 'desktop' ? (['ios', 'android'] as const) : [device])
    .filter(platform => platform !== 'ios' || APP_STORE_LIVE);
  if (platforms.length === 0) return null;
  const inline = horizontal && device === 'desktop' && platforms.length > 1;
  return (
    <View style={[s.buttons, inline && s.horizontal]}>
      {platforms.map(platform => {
        const store = STORES[platform];
        return (
          <PrimaryButton
            key={platform}
            label={`${store.label}에서 받기`}
            externalHref={store.url}
            onPress={onOpenStore}
            variant={variant}
            style={inline ? s.inlineButton : undefined}
            icon={<Image source={store.logo} tintColor={platform === 'ios' ? (variant === 'solid' ? colors.white : colors.ink) : undefined} style={s.logo} contentFit="contain" accessible={false} />}
          />
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  buttons: { gap: 8 },
  horizontal: { flexDirection: 'row', flexWrap: 'wrap' },
  inlineButton: { flexGrow: 1, flexBasis: 160, minWidth: 160 },
  logo: { width: 20, height: 20 },
});
