import { findTopic } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { Card, Rows } from '@/components/card';
import { Circles } from '@/components/circles';
import { Grow } from '@/components/motion';
import { QuestionLine } from '@/components/rich-text';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { reasonCounts, topicSummaries } from '@/lib/notebook';
import { C } from '@/theme';

export function TopicScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { questions } = useNotebook();
  const topic = useMemo(() => topicSummaries(questions).find((k) => k.path.topic.id === id), [questions, id]);
  const path = findTopic(id);
  const reasons = reasonCounts(topic?.questions.filter((q) => !q.filled) ?? []).filter((r) => r.n > 0);
  const most = reasons[0]?.n ?? 1;
  // Açık sorular önce, her grupta yeni olan üstte.
  const list = [...(topic?.questions ?? [])].reverse().sort((a, b) => Number(a.filled) - Number(b.filled) || b.createdAt.localeCompare(a.createdAt));

  return (
    <Screen footer={topic && (
      <Button label={topic.open ? t('topic.solve', { n: topic.open }) : t('topic.solve.all')} onPress={() => router.push({ pathname: '/practice', params: { topic: id } })} />
    )}>
      <BackLink label={path?.subject.name} onPress={() => router.back()} />
      {topic ? (
        <>
          <Card style={styles.sum}>
            <Circles filled={topic.filled} open={topic.open} size={18} gap={10} columns={13} max={65} />
            <Head size={34} leading={1} style={styles.title}>{path?.topic.name}</Head>
            <Txt color={C.soft} style={styles.count}>{t('topic.count', { open: topic.open, filled: topic.filled })}</Txt>
          </Card>
          {reasons.length > 0 && (
            <Card style={styles.why}>
              <Txt weight={700} accessibilityRole="header" style={styles.heading}>{t('topic.why')}</Txt>
              {reasons.map(({ reason, n }, i) => (
                <View key={reason} accessible accessibilityLabel={`${t(`reason.${reason}`)}: ${n}`} style={styles.bar}>
                  <Txt size={15} weight={600} style={styles.barLabel}>{t(`reason.${reason}`)}</Txt>
                  <View style={styles.track}><Grow axis="x" duration={600} style={[styles.fill, i > 0 && styles.rest, { width: `${(n / most) * 100}%` }]} /></View>
                  <Txt size={15} weight={600} color={C.soft} style={styles.barCount}>{n}</Txt>
                </View>
              ))}
            </Card>
          )}
          <Rows style={styles.list}>
            {list.map((q) => (
              <Pressable key={q.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/question/[id]', params: { id: q.id } })} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <QuestionLine text={q.text} />
                <Txt size={14} color={C.soft}>{phrases.added(q)}</Txt>
              </Pressable>
            ))}
          </Rows>
        </>
      ) : (
        <>
          <Head size={34} style={styles.alone}>{path?.topic.name}</Head>
          <Lead style={styles.empty}>{t('topic.empty')}</Lead>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sum: { marginTop: 4, paddingTop: 22, paddingHorizontal: 20, paddingBottom: 18 },
  title: { marginTop: 20 },
  count: { marginTop: 8 },
  why: { marginTop: 12, paddingTop: 16, paddingHorizontal: 20, paddingBottom: 12 },
  heading: { marginBottom: 6 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 28 },
  barLabel: { width: 98 },
  barCount: { minWidth: 18, textAlign: 'right' },
  track: { flex: 1 },
  fill: { height: 12, borderRadius: 6, backgroundColor: C.bar },
  rest: { backgroundColor: C.barRest },
  list: { marginTop: 12 },
  item: { minHeight: 60, justifyContent: 'center', gap: 3, paddingVertical: 8 },
  alone: { marginTop: 4 },
  empty: { marginTop: 14 },
  pressed: { opacity: 0.7 },
});
