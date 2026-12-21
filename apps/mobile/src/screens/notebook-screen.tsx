import type { Insight } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, TextLink } from '@/components/buttons';
import { Circles, Dot, FAINT } from '@/components/circles';
import { LogoMark } from '@/components/icon';
import { NoticeRow, striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Loading, StateView } from '@/components/state-view';
import { Marked } from '@/components/marked';
import { Head, Lead, Txt } from '@/components/txt';
import { kv } from '@/data/db';
import { useOnline } from '@/data/network';
import { sync, useNotebook } from '@/data/notebook';
import { useQueue } from '@/data/queue';
import { useMe } from '@/data/session';
import { useCapture } from '@/hooks/use-capture';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { errorKey } from '@/lib/errors';
import { dueQuestions, type SubjectSummary, subjectHint, subjectSummaries, unfinished } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

export function NotebookScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { questions, loaded, error } = useNotebook();
  const waiting = useQueue().length + unfinished(questions).length;
  const online = useOnline();
  const phrases = usePhrases();
  const subjects = useMemo(() => subjectSummaries(questions), [questions]);
  const due = useMemo(() => dueQuestions(questions, deviceDay()).length, [questions]);
  const [chosen, setChosen] = useState<string | null>(null);
  const subject = subjects.find((s) => s.id === chosen) ?? subjects[0];

  const notices = (
    <>
      {!online && <NoticeRow text={t('main.offline')} />}
      {due > 0 && <NoticeRow text={t('main.due', { n: due })} action={t('main.due.action')} onPress={() => router.push({ pathname: '/practice', params: { due: '1' } })} />}
      {waiting > 0 && <NoticeRow text={t('main.review', { n: waiting })} action={t('main.review.action')} onPress={() => router.push('/queue')} />}
    </>
  );

  return (
    <Screen tabs>
      {(subject || !loaded) && <View style={styles.top}>
        <View style={styles.logo} accessible accessibilityLabel="Telafi">
          <LogoMark />
          <Head size={20} accessibilityRole="text" style={styles.brand}>Telafi</Head>
        </View>
        {me?.exam && <TextLink label={phrases.exam(me)} onPress={() => router.push('/exam')} />}
      </View>}
      {subject ? <Subject subject={subject} subjects={subjects} onChoose={setChosen} notices={notices} />
        : loaded ? <Empty notices={notices} />
        : error ? <StateView title={t('main.failed')} body={t(errorKey(error))} main={{ label: t('retry'), onPress: () => void sync() }} />
        : <Loading />}
    </Screen>
  );
}

function Subject({ subject, subjects, onChoose, notices }: { subject: SubjectSummary; subjects: SubjectSummary[]; onChoose: (id: string) => void; notices: React.ReactNode }) {
  const router = useRouter();
  const { t } = useT();
  const { part } = usePhrases();
  const saved = useMemo(() => kv.get('insight') as Insight | null, []);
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
      <Txt size={14} leading={1.4} color={C.muted} style={styles.legend}>{t('main.legend')}</Txt>
      {sentence ? (
        <Pressable accessibilityRole="button" onPress={() => router.navigate('/insight')} style={styles.hint}>
          <Marked leading={1.5} weight={600}>{sentence}</Marked>
        </Pressable>
      ) : null}
      <View style={styles.notices}>{notices}</View>
    </>
  );
}

function Empty({ notices }: { notices: React.ReactNode }) {
  const { t } = useT();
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
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { lineHeight: 26 },
  title: { marginTop: 10 },
  tabs: { gap: 22, paddingHorizontal: EDGE, paddingTop: 12 },
  tab: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.ink },
  topics: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  topic: { justifyContent: 'center', gap: 8, minHeight: 66, paddingHorizontal: EDGE, paddingVertical: 10 },
  topicTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  shrink: { flexShrink: 1 },
  legend: { marginTop: 10 },
  hint: { marginTop: 12 },
  notices: { marginTop: 12 },
  pressed: { opacity: 0.7 },
  emptyTitle: { marginTop: 20 },
  emptyBody: { marginTop: 14 },
  emptyRows: { marginTop: 28, borderTopWidth: 1, borderTopColor: C.pinkLine },
  emptyRow: { height: 58, paddingHorizontal: EDGE, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden', borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  emptyButton: { marginTop: 28 },
});
