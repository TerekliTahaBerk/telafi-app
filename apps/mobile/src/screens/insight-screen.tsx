import { type Insight, INSIGHT_MIN_QUESTIONS } from '@telafi/shared';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/card';
import { Dot } from '@/components/circles';
import { Locked } from '@/components/insight-locked';
import { Reasons } from '@/components/insight-reasons';
import { Topics } from '@/components/insight-topics';
import { Trend } from '@/components/insight-trend';
import { Segments } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Loading, StateView } from '@/components/state-view';
import { Head, Lead } from '@/components/txt';
import { api, failCode, type FailCode } from '@/data/api';
import { putInsight, useInsight } from '@/data/insight';
import { useNotebook } from '@/data/notebook';
import { isOnline } from '@/data/network';
import { getMe, useMe } from '@/data/session';
import { t } from '@/i18n';
import { errorKey } from '@/lib/errors';
import { activeOnes } from '@/lib/notebook';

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
  return (
    <Screen tabs>
      <Head size={24} leading={1.2} style={styles.top}>{t('tab.insight')}</Head>
      <Segments items={PARTS.map((id) => ({ id, label: t(`insight.${id}`) }))} value={part} onChange={(p) => router.setParams({ part: p })} />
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
  if (!insight || !charts) return failed ? <StateView title={t('insight.failed')} body={t(errorKey(failed, isOnline()))} main={{ label: t('retry'), onPress: onRetry }} /> : <Loading />;
  const have = charts.weeks.reduce((n, w) => n + w.added, 0);
  return have < INSIGHT_MIN_QUESTIONS ? <Few have={have} /> : <Trend insight={insight} charts={charts} />;
}

const Few = ({ have }: { have: number }) => (
  <>
    <Head size={30} style={styles.fewTitle}>{t('insight.few.title')}</Head>
    <Card style={styles.few}>
      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: INSIGHT_MIN_QUESTIONS }, (_, i) => <Dot key={i} size={30} tone={i < have ? 'used' : 'later'} />)}
      </View>
    </Card>
    <Lead style={styles.fewBody}>{t('insight.few.body', { n: INSIGHT_MIN_QUESTIONS - have })}</Lead>
  </>
);

const styles = StyleSheet.create({
  top: { minHeight: 44, paddingTop: 8, marginBottom: 6 },
  fewTitle: { marginTop: 20 },
  few: { marginTop: 24, padding: 20 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 },
  fewBody: { marginTop: 18 },
});
