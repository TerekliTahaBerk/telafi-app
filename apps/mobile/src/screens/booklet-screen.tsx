import type { PdfJob } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, OPEN } from '@/components/circles';
import { ErrorText } from '@/components/field';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Lead, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { openPdf } from '@/data/files';
import { useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C } from '@/theme';

export function BookletScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { id, n } = useLocalSearchParams<{ id: string; n: string }>();
  const [job, setJob] = useState<PdfJob | null>(null);
  const { run, busy, error } = useAction();

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    const look = async () => {
      const next = await api.pdf(id).catch(() => null);
      if (stopped) return;
      if (next) setJob(next);
      // Kitapçık hazır olduktan sonra mailin gittiğini görmek için birkaç kez daha bakılır.
      const waiting = !next || next.status === 'queued' || (next.status === 'done' && !next.emailedAt && tries < 20);
      if (waiting && tries++ < 90) timer = setTimeout(() => void look(), 2000);
    };
    void look();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id]);

  const home = () => router.dismissTo('/');
  if (job?.status === 'failed')
    return <Screen><StateView title={t('booklet.failed')} body={t('booklet.failed.body')} main={{ label: t('retry'), onPress: () => router.back() }} others={[{ label: t('to.notebook'), onPress: home }]} /></Screen>;

  const count = job?.count ?? Number(n);
  const email = me?.email ?? '';
  const state = job?.status !== 'done' ? 'preparing' : job.emailedAt ? 'sent' : 'ready';
  const open = () => void run(async () => {
    const fresh = await api.pdf(id);
    setJob(fresh);
    if (fresh.url) await openPdf(fresh.url);
  });
  return (
    <Screen bleed footer={<>
      <ErrorText text={error} />
      {state === 'preparing' ? <ActivityIndicator color={C.ink} style={styles.busy} accessibilityLabel={t('loading')} /> : <Button label={t('booklet.open')} onPress={open} busy={busy} />}
      <LinkButton label={t('to.notebook')} onPress={home} />
    </>}>
      <Paper />
      <Head style={styles.title} accessibilityLiveRegion="polite">{t(`booklet.${state}`, { n: count })}</Head>
      <Lead style={styles.body}>{t(`booklet.${state}.body`, { email })}</Lead>
    </Screen>
  );
}

/** Kitapçığın ilk sayfasının çizimi. */
function Paper() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  return (
    <Bleed style={[styles.top, { paddingTop: insets.top + 24 }]}>
      <View style={styles.paper} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Txt size={17} weight={700} maxFontSizeMultiplier={1.2}>{t('booklet.name')}</Txt>
        <View style={styles.blocks}>
          {Array.from({ length: 6 }, (_, i) => (
            <View key={i} style={styles.block}>
              <View style={styles.line} /><View style={styles.line} /><View style={[styles.line, styles.short]} />
              <View style={styles.dots}>{Array.from({ length: 5 }, (_, k) => <Dot key={k} size={10} border={1.5} tone={OPEN} />)}</View>
            </View>
          ))}
        </View>
      </View>
    </Bleed>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', justifyContent: 'flex-end', backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  paper: { width: 236, height: 300, paddingVertical: 22, paddingHorizontal: 20, backgroundColor: C.white, borderWidth: 1, borderBottomWidth: 0, borderColor: C.pinkLine, overflow: 'hidden' },
  blocks: { marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 24 },
  block: { width: 88, gap: 5 },
  line: { height: 5, backgroundColor: C.ink, opacity: 0.7 },
  short: { width: '70%' },
  dots: { flexDirection: 'row', gap: 5, marginTop: 4 },
  title: { marginTop: 32 },
  body: { marginTop: 14 },
  busy: { minHeight: 56 },
});
