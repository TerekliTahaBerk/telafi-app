import { findTopic } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { Circles } from '@/components/circles';
import { QuestionLine } from '@/components/rich-text';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { reasonCounts, topicSummaries } from '@/lib/notebook';
import { C } from '@/theme';

export function TopicScreen() {
  const router = useRouter();
  const { t } = useT();
  const phrases = usePhrases();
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
      <Head style={styles.title}>{path?.topic.name}</Head>
      {topic ? (
        <>
          <Bleed style={styles.band}>
            <Circles filled={topic.filled} open={topic.open} size={22} gap={7} max={60} />
            <Txt weight={600}>{t('topic.count', { open: topic.open, filled: topic.filled })}</Txt>
          </Bleed>
          {reasons.length > 0 && (
            <>
              <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('topic.why')}</Txt>
              <View style={styles.bars}>
                {reasons.map(({ reason, n }) => (
                  <View key={reason} accessible accessibilityLabel={`${t(`reason.${reason}`)}: ${n}`} style={styles.bar}>
                    <Txt size={15} weight={600} style={styles.barLabel}>{t(`reason.${reason}`)}</Txt>
                    <View style={styles.track}><View style={[styles.fill, { width: `${(n / most) * 100}%` }]} /></View>
                    <Txt size={15} weight={600} style={styles.barCount}>{n}</Txt>
                  </View>
                ))}
              </View>
            </>
          )}
          <View style={styles.list}>
            {list.map((q) => (
              <Pressable key={q.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/question/[id]', params: { id: q.id } })} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
                <QuestionLine text={q.text} />
                <Txt size={14} color={C.muted}>{phrases.added(q)}</Txt>
              </Pressable>
            ))}
          </View>
        </>
      ) : <Lead style={styles.empty}>{t('topic.empty')}</Lead>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  band: { marginTop: 16, paddingVertical: 16, paddingHorizontal: 20, gap: 12, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  heading: { marginTop: 20, marginBottom: 12 },
  bars: { gap: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  barLabel: { width: 100 },
  barCount: { minWidth: 20, textAlign: 'right' },
  track: { flex: 1 },
  fill: { height: 14, borderRadius: 7, backgroundColor: C.red },
  list: { marginTop: 16, borderTopWidth: 1, borderTopColor: C.line },
  item: { minHeight: 70, justifyContent: 'center', gap: 4, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  empty: { marginTop: 14 },
  pressed: { opacity: 0.7 },
});
