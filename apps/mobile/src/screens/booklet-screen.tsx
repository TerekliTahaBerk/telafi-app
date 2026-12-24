import type { PdfJob } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { Button, LinkButton } from '@/components/buttons';
import { Fade } from '@/components/fade';
import { ErrorText } from '@/components/field';
import { Grow, LogoDots, useMotion } from '@/components/motion';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Lead, Txt } from '@/components/txt';
import { api, ApiFail } from '@/data/api';
import { kv } from '@/data/db';
import { openPdf } from '@/data/files';
import { useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { phrases } from '@/i18n/phrases';
import { bookletEnds } from '@/lib/booklet';
import { C, SHADE } from '@/theme';

export function BookletScreen() {
  const router = useRouter();
  const me = useMe();
  /** `from`: hazırlanırken değil, sonradan PDF sekmesinden açıldı. */
  const { id, n, from } = useLocalSearchParams<{ id: string; n: string; from?: string }>();
  const [job, setJob] = useState<PdfJob | null>(null);
  /** Kitapçık hazır ama mail bir süredir gitmiyor. */
  const [late, setLate] = useState(false);
  const { run, busy, error } = useAction();
  const motion = useMotion();

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    let mailTries = 0;
    const look = async () => {
      const next = await api.pdf(id).catch(() => null);
      if (stopped) return;
      if (next) setJob(next);
      if (next?.status === 'failed') kv.remove('booklet');
      // Kitapçık hazır olduktan sonra mailin gittiğini görmek için birkaç kez daha bakılır.
      const waiting = !next || next.status === 'queued' || (!next.emailedAt && next.status === 'done' && mailTries++ < 15);
      if (waiting && tries++ < 260) timer = setTimeout(() => void look(), next?.status === 'queued' ? 700 : 2000);
      else if (next?.status === 'done' && !next.emailedAt) setLate(true);
    };
    void look();
    return () => { stopped = true; clearTimeout(timer); };
  }, [id]);

  const home = () => router.dismissTo('/');
  if (job?.status === 'failed')
    return <Screen><StateView title={t('booklet.failed')} body={t('booklet.failed.body')} main={{ label: t('retry'), onPress: () => router.back() }} others={[{ label: t('to.notebook'), onPress: home }]} /></Screen>;

  const count = job?.count ?? Number(n);
  const email = me?.email ?? '';
  const old = from === 'pdf';
  const state = job ? (job.status !== 'done' ? 'preparing' : !job.emailedAt ? 'ready' : old ? 'saved' : 'sent') : old ? 'saved' : 'preparing';
  const open = () => void run(async () => {
    const fresh = await api.pdf(id);
    setJob(fresh);
    if (!fresh.url) throw new ApiFail('not_found');
    await openPdf(fresh.url);
  });
  const ready = job?.ready ?? 0;
  if (state === 'preparing')
    return (
      <Screen bleed footer={<LinkButton label={t('to.notebook')} onPress={home} />}>
        <Paper done={Math.floor((ready / Math.max(1, count)) * BLOCKS)} />
        <View style={styles.head}>
          <Head size={34} accessibilityLabel={t('booklet.preparing').replace('\n', ' ')} style={styles.fill}>{t('booklet.preparing')}</Head>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><LogoDots size={13} step={15} /></View>
        </View>
        {/* Son adım PDF'in basılması: bütün sorular dizilse de çubuk dolmaz. */}
        <View accessible accessibilityRole="progressbar" accessibilityLabel={t('booklet.progress.label')} accessibilityValue={{ min: 0, max: count, now: ready }} style={styles.track}>
          <Animated.View style={[styles.bar, { width: `${(ready / (count + 1)) * 100}%` }, motion && { transitionProperty: 'width', transitionDuration: 400, transitionTimingFunction: 'ease-out' }]} />
        </View>
        <Txt weight={600} style={styles.progress}>{ready ? t('booklet.progress', { n: count, part: phrases.part(ready) }) : t('booklet.progress.start', { n: count })}</Txt>
        <Txt leading={1.45} color={C.soft} style={styles.close}>{t('booklet.preparing.body', { email })}</Txt>
      </Screen>
    );
  return (
    <Screen bleed footer={<>
      <ErrorText text={error} />
      <Button label={t('booklet.open')} onPress={open} busy={busy} />
      <LinkButton label={t('to.notebook')} onPress={home} />
    </>}>
      <Paper done={BLOCKS} />
      <Head style={styles.title} accessibilityLiveRegion="polite">{t(state === 'saved' ? 'booklet.ready' : `booklet.${state}`, { n: count })}</Head>
      <Lead style={styles.body}>{state === 'saved' ? job && t('booklet.saved.body', { email, date: phrases.full(bookletEnds(job).toISOString()) }) : t(state === 'ready' && late ? 'booklet.late.body' : `booklet.${state}.body`, { email })}</Lead>
    </Screen>
  );
}

const BLOCKS = 6;
/** Kitapçığın ilk sayfasının çizimi. Dizilen soru kadar satır yazılır, kalanı soluk durur. */
function Paper({ done }: { done: number }) {
  return (
    <Bleed style={styles.top}>
      <View style={styles.paper} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Head size={19} leading={1.2} color={C.paperHead} maxFontSizeMultiplier={1.2}>{t('booklet.name')}</Head>
        <View style={styles.blocks}>
          {Array.from({ length: BLOCKS }, (_, i) => (
            <View key={i} style={styles.block}>
              {[0, 1, 2].map((k) => (i < done
                ? <Grow key={`${k}-dizildi`} axis="x" delay={k * 90} style={[styles.line, k === 2 && styles.short, styles.ink]} />
                : <View key={k} style={[styles.line, k === 2 && styles.short]} />))}
              {i < done && <View style={styles.dots}>{Array.from({ length: 5 }, (_, k) => <View key={k} style={styles.ring} />)}</View>}
            </View>
          ))}
        </View>
      </View>
      <Fade edge="bottom" size={96} />
    </Bleed>
  );
}

const styles = StyleSheet.create({
  top: { height: 430, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' },
  paper: { width: 264, height: 350, paddingVertical: 24, paddingHorizontal: 22, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: C.paper, boxShadow: SHADE.paper },
  blocks: { marginTop: 18, flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 30 },
  block: { width: 98, minHeight: 53, gap: 6 },
  line: { height: 6, borderRadius: 3, backgroundColor: C.paperLine },
  ink: { backgroundColor: C.paperHead, opacity: 0.72 },
  short: { width: '64%' as const },
  dots: { flexDirection: 'row', gap: 6, marginTop: 5 },
  ring: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: C.paperRing, backgroundColor: C.paper },
  fill: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, marginTop: 28 },
  track: { marginTop: 18, height: 12, borderRadius: 6, backgroundColor: C.later, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6, backgroundColor: C.progress },
  progress: { marginTop: 10 },
  close: { marginTop: 6 },
  title: { marginTop: 24 },
  body: { marginTop: 14 },
});
