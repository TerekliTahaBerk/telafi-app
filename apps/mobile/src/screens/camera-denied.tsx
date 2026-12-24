import { Linking, StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { t } from '@/i18n';
import { C } from '@/theme';

const CORNERS = [{ left: 0, top: 0, borderLeftWidth: 5, borderTopWidth: 5 }, { right: 0, top: 0, borderRightWidth: 5, borderTopWidth: 5 }, { left: 0, bottom: 0, borderLeftWidth: 5, borderBottomWidth: 5 }, { right: 0, bottom: 0, borderRightWidth: 5, borderBottomWidth: 5 }];

export function CameraDenied({ onBack, onPick, onWrite }: { onBack: () => void; onPick: () => void; onWrite?: () => void }) {
  return (
    <Screen footer={<>
      <Button label={t('camera.settings')} onPress={() => void Linking.openSettings()} />
      <LinkButton label={t('camera.pick')} onPress={onPick} />
      {onWrite && <LinkButton label={t('read.manual')} onPress={onWrite} />}
    </>}>
      <BackLink onPress={onBack} />
      <View style={styles.area} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.box}>
          {CORNERS.map((c, i) => <View key={i} style={[styles.corner, c]} />)}
          <Icon name="cameraOff" size={92} width={1.6} color={C.body} />
        </View>
      </View>
      <Head style={styles.title}>{t('camera.denied.title')}</Head>
      <Lead style={styles.body}>{t('camera.denied.body')}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  area: { height: 256, alignItems: 'center', justifyContent: 'center' },
  box: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: C.frame },
  title: { marginTop: 20 },
  body: { marginTop: 14 },
});
