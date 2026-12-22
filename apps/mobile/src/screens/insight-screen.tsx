import { type Insight, INSIGHT_MIN_QUESTIONS } from '@telafi/shared';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { Locked } from '@/components/insight-locked';
import { Reasons } from '@/components/insight-reasons';
import { Topics } from '@/components/insight-topics';
import { Trend } from '@/components/insight-trend';
import { Bleed, Screen } from '@/components/screen';
import { Loading, StateView } from '@/components/state-view';
import { Head, Lead, Txt } from '@/components/txt';
import { api, failCode, type FailCode } from '@/data/api';
import { putInsight, useInsight } from '@/data/insight';
import { useNotebook } from '@/data/notebook';
import { getMe, useMe } from '@/data/session';
import { t } from '@/i18n';
import { errorKey } from '@/lib/errors';
import { activeOnes } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

/** Cümle ilk istekten sonra yazılır; hazır değilse şablon gösterilir ve birkaç kez daha sorulur. */
const ASK_AGAIN = [4000, 8000];
const PARTS = ['trend', 'reasons', 'topics'] as const;
type Part = (typeof PARTS)[number];

export function InsightScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ part?: string }>();
  const part: Part = PARTS.find((p) => p === params.part) ?? 'trend';
  const me = useMe();
  const insight = useInsight();
  const { questions, loaded } = useNotebook();
  const [failed, setFailed] = useState<FailCode | null>(null);

  const load = useCallback(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = async (i: number) => {
      try {
        const r = await api.insight();
        if (stopped || !getMe()) return;
        putInsight(r);
        setFailed(null);
        if (r.enough && !r.sentence && ASK_AGAIN[i]) timer = setTimeout(() => void ask(i + 1), ASK_AGAIN[i]);
      } catch (e) {
        if (!stopped) setFailed(failCode(e));
      }
    };
    void ask(0);
    return () => { stopped = true; clearTimeout(timer); };
  }, []);
  useFocusEffect(load);

  const locked = part !== 'trend' && me?.plan !== 'plus';
  const active = activeOnes(questions);
  const note = locked ? t('insight.locked') : part === 'trend' ? t('insight.weeks') : part === 'reasons' ? t('insight.open', { n: active.filter((q) => !q.filled).length }) : t('insight.total', { n: active.length });
  return (
    <Screen tabs>
      <View style={styles.top}>
        <Head size={22} leading={1.2} style={styles.shrink}>{t('tab.insight')}</Head>
        <Txt size={15} color={C.muted}>{note}</Txt>
      </View>
      <Bleed style={styles.tabs}>
        <View accessibilityRole="tablist" style={styles.tabRow}>
          {PARTS.map((p) => (
            <Pressable key={p} accessibilityRole="tab" accessibilityState={{ selected: p === part }} onPress={() => router.setParams({ part: p })} style={[styles.tab, p === part && styles.tabOn]}>
              <Txt weight={600} color={p === part ? C.ink : C.muted} maxFontSizeMultiplier={1.4}>{t(`insight.${p}`)}</Txt>
            </Pressable>
          ))}
        </View>
      </Bleed>
      {locked ? <Locked />
        : part === 'trend' ? <TrendPart insight={insight} failed={failed} onRetry={() => void load()} />
        : !loaded ? <Loading />
        : part === 'reasons' ? <Reasons questions={active} insight={insight} />
        : <Topics questions={active} memory={insight?.charts?.memory ?? null} />}
    </Screen>
  );
}

function TrendPart({ insight, failed, onRetry }: { insight: Insight | null; failed: FailCode | null; onRetry: () => void }) {
  const charts = insight?.charts;
  if (!insight || !charts) return failed ? <StateView title={t('insight.failed')} body={t(errorKey(failed))} main={{ label: t('retry'), onPress: onRetry }} /> : <Loading />;
  const have = charts.weeks.reduce((n, w) => n + w.added, 0);
  return have < INSIGHT_MIN_QUESTIONS ? <Few have={have} /> : <Trend insight={insight} charts={charts} />;
}

const Few = ({ have }: { have: number }) => (
  <>
    <Head size={30} style={styles.fewTitle}>{t('insight.few.title')}</Head>
    <Bleed style={styles.few}>
      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: INSIGHT_MIN_QUESTIONS }, (_, i) => <Dot key={i} size={44} border={2.5} tone={i < have ? FILLED : OPEN} />)}
      </View>
    </Bleed>
    <Lead style={styles.fewBody}>{t('insight.few.body', { n: INSIGHT_MIN_QUESTIONS - have })}</Lead>
  </>
);

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  shrink: { flexShrink: 1 },
  tabs: { marginTop: 2, borderBottomWidth: 1, borderBottomColor: C.line },
  tabRow: { flexDirection: 'row', gap: 24, paddingHorizontal: EDGE, marginBottom: -1 },
  tab: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.ink },
  fewTitle: { marginTop: 20 },
  few: { marginTop: 24, padding: 20, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  fewBody: { marginTop: 18 },
});
