import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { C } from '@/theme';
import { Icon } from './icon';
import { Txt } from './txt';

export const OfflinePill = () => (
  <View accessible accessibilityLiveRegion="polite" style={styles.pill}>
    <Icon name="offline" size={20} />
    <Txt size={15} weight={600}>{t('offline')}</Txt>
  </View>
);

const styles = StyleSheet.create({
  pill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingStart: 14, paddingEnd: 18, borderRadius: 22, backgroundColor: C.chosen },
});
