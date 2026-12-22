import { Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { t } from '@/i18n';
import { C, EDGE } from '@/theme';

const CORNERS = [{ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5 }, { right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5 }, { left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5 }, { right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5 }];

export function CameraDenied({ onBack, onPick }: { onBack: () => void; onPick: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Screen bleed footer={<>
      <Button label={t('camera.settings')} onPress={() => void Linking.openSettings()} />
      <LinkButton label={t('camera.pick')} onPress={onPick} />
    </>}>
      <Bleed style={[styles.band, { height: 300 + insets.top, paddingTop: insets.top }]}>
        <View style={[styles.back, { top: insets.top + 5 }]}><BackLink onPress={onBack} /></View>
        <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {CORNERS.map((c, i) => <View key={i} style={[styles.corner, c]} />)}
          <Icon name="camera" size={74} />
        </View>
      </Bleed>
      <Head style={styles.title}>{t('camera.denied.title')}</Head>
      <Lead style={styles.body}>{t('camera.denied.body')}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  band: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  back: { position: 'absolute', start: EDGE, zIndex: 1 },
  box: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: C.red },
  title: { marginTop: 30 },
  body: { marginTop: 14 },
});
