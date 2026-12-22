import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, TextLink } from '@/components/buttons';
import { Circles } from '@/components/circles';
import { LogoMark } from '@/components/icon';
import { Marked } from '@/components/marked';
import { OfflineBand } from '@/components/offline-band';
import { NoticeRow, striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { useInsight } from '@/data/insight';
import { useOnline } from '@/data/network';
import { useNotebook } from '@/data/notebook';
import { useQueue } from '@/data/queue';
import { useMe } from '@/data/session';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { dueQuestions, type SubjectSummary, subjectHint, subjectSummaries, unfinished } from '@/lib/notebook';
import { C, EDGE } from '@/theme';
import { NotebookEmpty, NotebookFailed, NotebookLoading } from './notebook-states';

export function NotebookScreen() {
  const router = useRouter();
  const me = useMe();
  const { questions, loaded, error } = useNotebook();
  const waiting = useQueue().length + unfinished(questions).length;
  const online = useOnline();
  const subjects = useMemo(() => subjectSummaries(questions), [questions]);
  const due = useMemo(() => dueQuestions(questions, deviceDay()).length, [questions]);
  const [chosen, setChosen] = useState<string | null>(null);
  const subject = subjects.find((s) => s.id === chosen) ?? subjects[0];

  if (!subject && !loaded) return error ? <NotebookFailed error={error} /> : <NotebookLoading />;

  const notices = (
    <>
      {!online && <NoticeRow text={t('main.offline')} />}
      {waiting > 0 && <NoticeRow text={t('main.review', { n: waiting })} action={t('main.review.action')} onPress={() => router.push('/queue')} />}
    </>
  );
  return (
    <Screen tabs band={online ? undefined : <OfflineBand />}>
      <View style={styles.top}>
        <View style={styles.logo} accessible accessibilityLabel="Telafi">
          <LogoMark />
          <Head size={20} accessibilityRole="text" style={styles.brand}>Telafi</Head>
        </View>
        {me?.exam && <TextLink label={phrases.exam(me)} onPress={() => router.push('/exam')} />}
      </View>
      {subject ? <Subject subject={subject} subjects={subjects} onChoose={setChosen} due={due} notices={notices} /> : <NotebookEmpty notices={notices} />}
    </Screen>
  );
}

function Subject({ subject, subjects, onChoose, due, notices }: { subject: SubjectSummary; subjects: SubjectSummary[]; onChoose: (id: string) => void; due: number; notices: React.ReactNode }) {
  const router = useRouter();
  const { part } = phrases;
  const saved = useInsight();
  const written = saved?.subjects.find((s) => s.subjectId === subject.id)?.sentence;
  const hint = written ? null : subjectHint(subject);
  const sentence = written ?? (hint && t(`main.hint.${hint.reason}`, { topic: hint.topic, total: hint.total, part: part(hint.n) }));
  return (
    <>
      <Head size={34} leading={1.05} style={styles.title}>{subject.open ? t('main.waiting', { subject: subject.label, n: subject.open }) : t('main.none', { subject: subject.label })}</Head>
      <Bleed>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
          {subjects.map((s) => {
            const on = s.id === subject.id;
            return (
              <Pressable key={s.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChoose(s.id)} style={[styles.tab, on && styles.tabOn]}>
                <Txt weight={600} color={on ? C.ink : C.muted}>{s.label}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </Bleed>
      <Bleed style={styles.topics}>
        {subject.topics.map((k, i) => (
          <Pressable
            key={k.path.topic.id} accessibilityRole="button" accessibilityLabel={`${k.path.topic.name}. ${t('circles.label', { filled: k.filled, open: k.open })}`}
            onPress={() => router.push({ pathname: '/topic/[id]', params: { id: k.path.topic.id } })} style={({ pressed }) => [styles.topic, striped(i), pressed && styles.pressed]}
          >
            <View style={styles.topicTop}>
              <Txt weight={600} style={styles.shrink}>{k.path.topic.name}</Txt>
              <Txt weight={600} color={k.open ? C.redText : C.muted}>{t('main.open', { n: k.open })}</Txt>
            </View>
            <Circles filled={k.filled} open={k.open} />
          </Pressable>
        ))}
      </Bleed>
      {sentence ? (
        <Pressable accessibilityRole="button" onPress={() => router.navigate({ pathname: '/insight', params: { part: 'reasons' } })} style={styles.hint}>
          <Marked size={16} leading={1.5} weight={600}>{sentence}</Marked>
        </Pressable>
      ) : null}
      {due > 0 && <Button label={t('main.solve', { n: due })} onPress={() => router.push({ pathname: '/practice', params: { due: '1' } })} style={styles.solve} />}
      <View style={styles.notices}>{notices}</View>
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { lineHeight: 26 },
  title: { marginTop: 8 },
  tabs: { gap: 22, paddingHorizontal: EDGE, paddingTop: 10 },
  tab: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.ink },
  topics: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  topic: { justifyContent: 'center', gap: 8, minHeight: 66, paddingHorizontal: EDGE, paddingVertical: 10 },
  topicTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  shrink: { flexShrink: 1 },
  hint: { marginTop: 16 },
  solve: { marginTop: 14, minHeight: 52 },
  notices: { marginTop: 12 },
  pressed: { opacity: 0.7 },
});
