import { addDays, findTopic, type Insight, INSIGHT_MIN_QUESTIONS, REASONS, subjectLabel, subjectsOf, EXAMS } from '@telafi/shared';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { NoticeRow, striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Loading, StateView } from '@/components/state-view';
import { Marked } from '@/components/marked';
import { Head, Lead, Txt } from '@/components/txt';
import { api, failCode, type FailCode } from '@/data/api';
import { kv } from '@/data/db';
import { getMe, useMe } from '@/data/session';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { errorKey } from '@/lib/errors';
import { C } from '@/theme';

/** Cümle ilk istekten sonra yazılır; hazır değilse şablon gösterilir ve birkaç kez daha sorulur. */
const ASK_AGAIN = [4000, 8000];

export function InsightScreen() {
  const { t } = useT();
  const [insight, setInsight] = useState<Insight | null>(() => kv.get('insight'));
  const [failed, setFailed] = useState<FailCode | null>(null);

  const load = useCallback(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ask = async (i: number) => {
      try {
        const r = await api.insight();
        if (stopped || !getMe()) return;
        kv.set('insight', r);
        setInsight(r);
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

  return (
    <Screen tabs>
      {insight ? (insight.enough ? <Week insight={insight} /> : <Few insight={insight} />)
        : failed ? <StateView title={t('insight.failed')} body={t(errorKey(failed))} main={{ label: t('retry'), onPress: () => void load() }} />
        : <Loading />}
    </Screen>
  );
}

/** Bu haftanın pazartesisi. */
function thisMonday() {
  const today = deviceDay();
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, -((day + 6) % 7));
}

function Week({ insight }: { insight: Insight }) {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { part } = usePhrases();
  const { stats } = insight;
  const reasons = [...REASONS].sort((a, b) => stats.reasons[b] - stats.reasons[a]);
  const top = reasons[0]!;
  const sentence = insight.sentence ?? t(`insight.${top}`, { total: stats.total, part: part(stats.reasons[top]) });
  return (
    <>
      <View style={styles.week}><Txt weight={600} color={C.muted}>{t(insight.weekStart < thisMonday() ? 'insight.lastWeek' : 'insight.week', { n: stats.total })}</Txt></View>
      <Marked head size={29} leading={1.32} style={styles.sentence}>{sentence}</Marked>
      <Bleed style={styles.reasons}>
        {reasons.map((r, i) => (
          <View key={r} accessible accessibilityLabel={`${t(`reason.${r}`)}: ${stats.reasons[r]}`} style={[styles.reason, striped(i)]}>
            <Txt weight={600} style={styles.reasonName}>{t(`reason.${r}`)}</Txt>
            <View style={styles.dots}>{Array.from({ length: Math.min(stats.reasons[r], 20) }, (_, k) => <Dot key={k} size={16} tone={OPEN} />)}</View>
            <Txt weight={600}>{stats.reasons[r]}</Txt>
          </View>
        ))}
      </Bleed>
      <First insight={insight} />
      {stats.recovered && findTopic(stats.recovered.topicId) && (
        <Txt leading={1.45} style={styles.recovered}>
          <Txt weight={700}>{t('insight.recovered', { topic: findTopic(stats.recovered.topicId)!.topic.name })} </Txt>
          {t('insight.recovered.body', { total: stats.recovered.total, part: part(stats.recovered.filled) })}
        </Txt>
      )}
      <Subjects insight={insight} />
      {me?.plan === 'free' && <View style={styles.plus}><NoticeRow text={t('insight.plus')} action={t('limit.see')} onPress={() => router.push('/plus')} /></View>}
    </>
  );
}

function First({ insight }: { insight: Insight }) {
  const router = useRouter();
  const { t } = useT();
  const topics = insight.stats.topics.filter((k) => k.open > 0 && findTopic(k.topicId)).slice(0, 3);
  if (!topics.length) return null;
  return (
    <>
      <Txt size={19} weight={700} accessibilityRole="header" style={styles.heading}>{t('insight.first')}</Txt>
      {topics.map((k, i) => (
        <Pressable key={k.topicId} accessibilityRole="button" onPress={() => router.push({ pathname: '/topic/[id]', params: { id: k.topicId } })} style={({ pressed }) => [styles.topic, pressed && styles.pressed]}>
          <Head size={20} leading={1.3} accessibilityRole="text" color={C.blue} style={styles.number}>{i + 1}</Head>
          <Txt size={17} weight={600} style={styles.fill}>{findTopic(k.topicId)!.topic.name}</Txt>
          <Txt size={15} color={C.muted}>{t('insight.open', { n: k.open })}</Txt>
        </Pressable>
      ))}
    </>
  );
}

function Subjects({ insight }: { insight: Insight }) {
  const { t } = useT();
  const names = useMemo(() => new Map(EXAMS.flatMap((exam) => subjectsOf(exam).map((s) => [s.subject.id, subjectLabel({ exam, ...s })] as const))), []);
  if (!insight.subjects.length) return null;
  return (
    <>
      <Txt size={19} weight={700} accessibilityRole="header" style={styles.heading}>{t('insight.subjects')}</Txt>
      {insight.subjects.map((s) => (
        <View key={s.subjectId} style={styles.subject}>
          <Txt weight={700}>{names.get(s.subjectId)}</Txt>
          <Txt leading={1.45}>{s.sentence}</Txt>
        </View>
      ))}
    </>
  );
}

function Few({ insight }: { insight: Insight }) {
  const { t } = useT();
  const have = Math.min(insight.stats.total, INSIGHT_MIN_QUESTIONS);
  return (
    <>
      <View style={styles.week}><Txt weight={600} color={C.muted}>{t('insight.week', { n: insight.stats.total })}</Txt></View>
      <Head size={32} style={styles.sentence}>{t('insight.few.title')}</Head>
      <Bleed style={styles.few}>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: INSIGHT_MIN_QUESTIONS }, (_, i) => <Dot key={i} size={44} border={2.5} tone={i < have ? FILLED : OPEN} />)}
        </View>
      </Bleed>
      <Lead style={styles.recovered}>{t('insight.few.body', { n: INSIGHT_MIN_QUESTIONS - have })}</Lead>
      <First insight={insight} />
    </>
  );
}

const styles = StyleSheet.create({
  week: { minHeight: 44, justifyContent: 'center' },
  sentence: { marginTop: 4 },
  reasons: { marginTop: 22, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingVertical: 8, paddingHorizontal: 20 },
  // En uzun tek sözcük (Almanca "Aufmerksamkeit") ortadan bölünmeden sığar.
  reasonName: { width: 132 },
  dots: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  heading: { marginTop: 24, marginBottom: 4 },
  topic: { flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  number: { width: 20 },
  fill: { flex: 1 },
  recovered: { marginTop: 18 },
  subject: { gap: 4, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  plus: { marginTop: 12 },
  few: { marginTop: 24, padding: 20, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  pressed: { opacity: 0.7 },
});
