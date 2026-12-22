import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { C, EDGE } from '@/theme';
import { Icon } from './icon';
import { Txt } from './txt';

/** Bağlantı yokken sayfanın üstünde duran bant; durum çubuğunun altını da boyar. */
export function OfflineBand() {
  const insets = useSafeAreaInsets();
  return (
    <View accessible accessibilityLiveRegion="polite" style={[styles.band, { paddingTop: insets.top + 11 }]}>
      <Icon name="offline" size={22} color={C.white} />
      <Txt weight={600} color={C.white}>{t('offline')}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  band: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 14, paddingHorizontal: EDGE, backgroundColor: C.ink },
});
