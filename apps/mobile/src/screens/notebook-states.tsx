import { openBrowserAsync } from 'expo-web-browser';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { Dot, Spread } from '@/components/circles';
import { LogoMark } from '@/components/icon';
import { WaveDots } from '@/components/motion';
import { Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { type FailCode, pageUrl } from '@/data/api';
import { useOnline } from '@/data/network';
import { sync, useNotebook } from '@/data/notebook';
import { useCapture } from '@/hooks/use-capture';
import { t } from '@/i18n';
import { errorKey } from '@/lib/errors';
import { SPOTS } from '@/lib/motion';
import { C } from '@/theme';

const Bone = ({ width, height = 13 }: { width: number; height?: number }) => <View style={[styles.bone, { width, height, borderRadius: height / 2 }]} />;
const ROWS = [[82, 12], [68, 8], [92, 8], [86, 8], [60, 3]] as const;
const HIDDEN = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const;

export function NotebookLoading() {
  return (
    <Screen tabs>
      <View style={styles.logo} {...HIDDEN}>
        <LogoMark />
        <Head size={20}>Telafi</Head>
      </View>
      <View style={styles.tabs} {...HIDDEN}><Bone width={96} height={40} />{[56, 44, 50].map((w) => <Bone key={w} width={w} height={14} />)}</View>
      <Card style={styles.sum}>
        <View style={styles.waves} {...HIDDEN}>{[0, 1, 2].map((r) => <WaveDots key={r} count={13} row={r} size={18} spread />)}</View>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('main.loading')} accessibilityLiveRegion="polite"><Head leading={1} style={styles.loading}>{t('main.loading')}</Head></View>
        <View style={styles.lines} {...HIDDEN}><Bone width={270} /><Bone width={210} /></View>
      </Card>
      <Card style={styles.list}>
        {ROWS.map(([label, n], i) => (
          <View key={label} style={styles.row} {...HIDDEN}>
            <View style={styles.name}><Bone width={label} /></View>
            <WaveDots count={n} row={i} />
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const SIZE = 44;
const STEP = 52;
/** Amblemin son yuvarlağı yerinden düşmüş. */
export function NotebookFailed({ error }: { error: FailCode }) {
  const online = useOnline();
  const { syncing } = useNotebook();
  return (
    <Screen tabs footer={<>
      <Button label={t('retry')} busy={syncing} onPress={() => void sync()} />
      <LinkButton label={t('support')} onPress={() => void openBrowserAsync(pageUrl('support'))} />
    </>}>
      <View style={styles.area} {...HIDDEN}>
        <View style={styles.broken}>
          {SPOTS.map(([x, y], i) => {
            const fell = i === SPOTS.length - 1;
            return <View key={i} style={[styles.spot, fell ? { left: 182, top: 104 } : { left: SIZE + x * STEP, top: y * STEP }]}><Dot size={SIZE} border={3} tone={fell ? 'open' : 'text'} /></View>;
          })}
        </View>
      </View>
      <View accessibilityLiveRegion="polite">
        <Head style={styles.failed}>{t('main.failed')}</Head>
        <Lead style={styles.failedBody}>{t(error === 'offline' ? errorKey(error, online) : 'main.failed.body')}</Lead>
      </View>
    </Screen>
  );
}

export function NotebookEmpty({ notices }: { notices: ReactNode }) {
  const capture = useCapture();
  return (
    <>
      <Card style={styles.empty}>
        <View {...HIDDEN}><Spread columns={11} size={20} gap={12}>{Array.from({ length: 55 }, (_, i) => <Dot key={i} size={20} tone="open" />)}</Spread></View>
        <Head size={34} style={styles.emptyTitle}>{t('empty.title')}</Head>
        <Lead style={styles.emptyBody}>{t('empty.body')}</Lead>
        <Button label={t('empty.start')} onPress={capture} style={styles.emptyButton} />
      </Card>
      <View style={styles.notices}>{notices}</View>
    </>
  );
}

const styles = StyleSheet.create({
  bone: { backgroundColor: C.bone },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 44, marginTop: 6, marginBottom: 14 },
  sum: { paddingTop: 24, paddingHorizontal: 20, paddingBottom: 20 },
  waves: { gap: 10 },
  loading: { marginTop: 22 },
  lines: { marginTop: 16, gap: 10 },
  list: { marginTop: 12, paddingVertical: 6, paddingHorizontal: 20 },
  row: { height: 47, flexDirection: 'row', alignItems: 'center' },
  name: { width: 118 },
  area: { height: 300, alignItems: 'center', justifyContent: 'center' },
  broken: { width: 236, height: 150 },
  spot: { position: 'absolute' },
  failed: { marginTop: 20 },
  failedBody: { marginTop: 14 },
  empty: { marginTop: 14, padding: 20, paddingVertical: 26 },
  emptyTitle: { marginTop: 30 },
  emptyBody: { marginTop: 12 },
  emptyButton: { marginTop: 24 },
  notices: { marginTop: 8 },
});
