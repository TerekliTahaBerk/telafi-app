import { openBrowserAsync } from 'expo-web-browser';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, FAINT, FILLED, OPEN } from '@/components/circles';
import { LogoMark } from '@/components/icon';
import { WaveDots } from '@/components/motion';
import { striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { type FailCode, pageUrl } from '@/data/api';
import { useOnline } from '@/data/network';
import { sync } from '@/data/notebook';
import { useCapture } from '@/hooks/use-capture';
import { t } from '@/i18n';
import { SPOTS } from '@/lib/motion';
import { C, EDGE } from '@/theme';

const Bone = ({ width, height }: { width: number; height: number }) => <View style={[styles.bone, { width, height }]} />;
const ROWS = [[96, 12], [78, 8], [112, 8], [90, 8], [70, 3]] as const;

export function NotebookLoading() {
  return (
    <Screen tabs>
      <View style={styles.logo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <LogoMark />
        <Head size={20}>Telafi</Head>
      </View>
      <View accessible accessibilityRole="progressbar" accessibilityLabel={t('main.loading')} accessibilityLiveRegion="polite"><Head size={34} leading={1.05} style={styles.loading}>{t('main.loading')}</Head></View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.first}><Bone width={210} height={16} /></View>
        <View style={styles.tabs}>{[76, 54, 40, 50].map((w) => <Bone key={w} width={w} height={14} />)}</View>
        <Bleed style={styles.list}>
          {ROWS.map(([label, n], i) => (
            <View key={label} style={[styles.row, striped(i)]}>
              <Bone width={label} height={13} />
              <WaveDots count={n} row={i} />
            </View>
          ))}
        </Bleed>
        <View style={styles.lines}><Bone width={330} height={16} /><Bone width={250} height={16} /></View>
      </View>
    </Screen>
  );
}

const SIZE = 44;
const STEP = 52;
/** Amblemin son yuvarlağı yerinden düşmüş. */
export function NotebookFailed({ error }: { error: FailCode }) {
  const insets = useSafeAreaInsets();
  const online = useOnline();
  const ours = online && error !== 'offline';
  return (
    <Screen bleed tabs footer={<>
      <Button label={t('retry')} onPress={() => void sync()} />
      <LinkButton label={t('support')} onPress={() => void openBrowserAsync(pageUrl('support'))} />
    </>}>
      <Bleed style={[styles.band, { height: 300 + insets.top, paddingTop: insets.top }]}>
        <View style={styles.broken} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {SPOTS.map(([x, y], i) => {
            const fell = i === SPOTS.length - 1;
            return <View key={i} style={[styles.spot, fell ? { left: 182, top: 104 } : { left: SIZE + x * STEP, top: y * STEP }]}><Dot size={SIZE} border={3} tone={fell ? OPEN : FILLED} /></View>;
          })}
        </View>
      </Bleed>
      <View accessibilityLiveRegion="polite">
        <Head style={styles.failed}>{t('main.failed')}</Head>
        <Lead style={styles.failedBody}>{t(ours ? 'main.failed.body' : 'error.offline')}</Lead>
      </View>
    </Screen>
  );
}

export function NotebookEmpty({ notices }: { notices: ReactNode }) {
  const capture = useCapture();
  return (
    <>
      <Head style={styles.emptyTitle}>{t('empty.title')}</Head>
      <Lead style={styles.emptyBody}>{t('empty.body')}</Lead>
      <Bleed style={styles.emptyRows}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: 5 }, (_, i) => (
            <View key={i} style={[styles.emptyRow, striped(i)]}>{Array.from({ length: 11 }, (_, k) => <Dot key={k} size={22} tone={FAINT} />)}</View>
          ))}
        </View>
      </Bleed>
      <Button label={t('empty.start')} onPress={capture} style={styles.emptyButton} />
      <View style={styles.notices}>{notices}</View>
    </>
  );
}

const styles = StyleSheet.create({
  bone: { borderRadius: 6, backgroundColor: C.bone },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  loading: { marginTop: 8 },
  first: { marginTop: 14 },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 22, height: 44, marginTop: 10 },
  list: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  row: { height: 66, justifyContent: 'center', gap: 10, paddingHorizontal: EDGE },
  lines: { marginTop: 18, gap: 10 },
  band: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  broken: { width: 236, height: 150 },
  spot: { position: 'absolute' },
  failed: { marginTop: 30 },
  failedBody: { marginTop: 14 },
  emptyTitle: { marginTop: 20 },
  emptyBody: { marginTop: 14 },
  emptyRows: { marginTop: 28, borderTopWidth: 1, borderTopColor: C.pinkLine },
  emptyRow: { height: 54, paddingHorizontal: EDGE, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  emptyButton: { marginTop: 28 },
  notices: { marginTop: 12 },
});
