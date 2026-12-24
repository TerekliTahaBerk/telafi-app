import { useRouter } from 'expo-router';
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, TextLink } from '@/components/buttons';
import { Card } from '@/components/card';
import { Circles } from '@/components/circles';
import { Icon, LogoMark } from '@/components/icon';
import { OfflinePill } from '@/components/offline-pill';
import { NoticeRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { useInsight } from '@/data/insight';
import { useOnline } from '@/data/network';
import { useNotebook } from '@/data/notebook';
import { useWaiting } from '@/data/queue';
import { useMe } from '@/data/session';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { busiest, dueQuestions, type SubjectSummary, subjectHint, subjectSummaries } from '@/lib/notebook';
import { C, EDGE } from '@/theme';
import { NotebookEmpty, NotebookFailed, NotebookLoading } from './notebook-states';

export function NotebookScreen() {
  const router = useRouter();
  const me = useMe();
  const { questions, loaded, error } = useNotebook();
  const { items, open } = useWaiting();
  const waiting = items.length + open.length;
  const online = useOnline();
  const subjects = useMemo(() => subjectSummaries(questions), [questions]);
  const [chosen, setChosen] = useState<string | null>(null);
  /** Açılışta seçili gelen ders. Sorular çözüldükçe başka derse atlamaz. */
  const [opened, setOpened] = useState<string | null>(null);
  const subject = subjects.find((s) => s.id === (chosen ?? opened)) ?? busiest(subjects);
  if (subject && !opened) setOpened(subject.id);
  const due = useMemo(() => dueQuestions(questions, deviceDay()).length, [questions]);
  const here = useMemo(() => (subject ? dueQuestions(questions, deviceDay(), subject.id).length : 0), [questions, subject]);

  if (!subject && !loaded) return error ? <NotebookFailed error={error} /> : <NotebookLoading />;

  const notices = (
    <>
      {!online && <NoticeRow text={t('main.offline')} />}
      {waiting > 0 && <NoticeRow text={t('main.review', { n: waiting })} action={t('main.review.action')} onPress={() => router.push('/queue')} />}
    </>
  );
  return (
    <Screen tabs>
      {!online && <OfflinePill />}
      <View style={styles.top}>
        <View style={styles.logo} accessible accessibilityLabel="Telafi">
          <LogoMark />
          <Head size={20} accessibilityRole="text" style={styles.brand}>Telafi</Head>
        </View>
        <View style={styles.right}>
          {me?.exam && <TextLink label={phrases.exam(me)} color={C.soft} onPress={() => router.push('/exam')} />}
          {subject && <Pressable accessibilityRole="button" accessibilityLabel={t('search.title')} onPress={() => router.push('/search')} style={({ pressed }) => [styles.search, pressed && styles.pressed]}><Icon name="search" size={22} color={C.soft} /></Pressable>}
        </View>
      </View>
      {subject ? <Subject subject={subject} subjects={subjects} first={chosen === null} onChoose={setChosen} due={due} here={here} notices={notices} /> : <NotebookEmpty notices={notices} />}
    </Screen>
  );
}

const COLUMNS = 13;
const NAME = 118;
const DOT = 10;
const GAP = 4;

type SubjectProps = { subject: SubjectSummary; subjects: SubjectSummary[]; /** Ekran yeni açıldı; yuvarlaklar yalnızca o zaman sırayla yanar. */ first: boolean; onChoose: (id: string) => void; /** Bugünün tekrarları: bütün dersler ve yalnızca bu ders. */ due: number; here: number; notices: ReactNode };
function Subject({ subject, subjects, first, onChoose, due, here, notices }: SubjectProps) {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  // Büyük yazıda konu adı dar sütuna sığmaz, kelime ortasından bölünür; o zaman yuvarlaklar adın altına iner.
  const stacked = fontScale > 1.3;
  const tabs = useRef<ScrollViewInstance>(null);
  const saved = useInsight();
  const written = saved?.subjects.find((s) => s.subjectId === subject.id)?.sentence;
  const hint = written ? null : subjectHint(subject);
  const sentence = written ?? (hint && t(`main.hint.${hint.reason}`, { topic: hint.topic, total: hint.total, part: phrases.part(hint.n) }));
  const title = subject.open ? t('main.waiting', { n: subject.open }) : t('main.none');
  // Satıra sığan yuvarlak; sığmayanın yerine kalan sayı yazılır.
  const room = Math.floor((width - EDGE * 4 - (stacked ? 24 * fontScale : NAME + 24) + GAP) / (DOT + GAP));
  return (
    <>
      <Bleed>
        <ScrollView ref={tabs} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityRole="tablist">
          {subjects.map((s) => {
            const on = s.id === subject.id;
            return (
              <Pressable
                key={s.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChoose(s.id)} style={[styles.tab, on && styles.tabOn]}
                // Açılışta seçili ders ekranın dışında kalmasın.
                onLayout={on && first ? (e) => tabs.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - EDGE * 2), animated: false }) : undefined}
              >
                <Txt weight={600} color={on ? C.text : C.soft}>{s.label}</Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      </Bleed>
      <Card style={styles.sum}>
        <Circles filled={subject.filled} open={subject.open} size={18} gap={10} columns={COLUMNS} max={COLUMNS * 4} light={first} />
        <Head leading={1} accessibilityLabel={`${subject.label}: ${title}`} style={styles.title}>{title}</Head>
        {sentence ? (
          <Pressable accessibilityRole="button" onPress={() => router.navigate({ pathname: '/insight', params: { part: 'reasons' } })} style={({ pressed }) => [styles.hint, pressed && styles.pressed]}>
            <Txt leading={1.45} color={C.soft}>{sentence}</Txt>
          </Pressable>
        ) : null}
      </Card>
      <Card style={styles.topics}>
        {subject.topics.map((k) => (
          <Pressable
            key={k.path.topic.id} accessibilityRole="button" accessibilityLabel={`${k.path.topic.name}. ${t('circles.label', { filled: k.filled, open: k.open })}`}
            onPress={() => router.push({ pathname: '/topic/[id]', params: { id: k.path.topic.id } })} style={({ pressed }) => [styles.topic, pressed && styles.pressed]}
          >
            <View style={stacked ? styles.stacked : styles.line}>
              <Txt weight={600} style={!stacked && styles.name}>{k.path.topic.name}</Txt>
              <View style={!stacked && styles.dots}><Circles filled={k.filled} open={k.open} size={DOT} gap={GAP} max={k.filled + k.open > room ? room - 2 : room} light={first} /></View>
            </View>
            <Txt weight={600} color={C.soft} style={styles.count}>{k.open}</Txt>
          </Pressable>
        ))}
      </Card>
      {due > 0 && <Button label={t('main.solve', { n: due })} onPress={() => router.push({ pathname: '/practice', params: { due: '1' } })} style={styles.solve} />}
      {here > 0 && here < due && <Button kind="quiet" label={t('main.solve.subject', { subject: subject.label, n: here })} onPress={() => router.push({ pathname: '/practice', params: { due: '1', subject: subject.id } })} style={styles.here} />}
      <View style={styles.notices}>{notices}</View>
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { lineHeight: 26 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  search: { width: 44, height: 44, marginEnd: -10, alignItems: 'center', justifyContent: 'center' },
  tabs: { gap: 4, paddingHorizontal: EDGE - 6, paddingTop: 6, paddingBottom: 14 },
  tab: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 15, borderRadius: 22 },
  tabOn: { backgroundColor: C.chosen },
  sum: { paddingTop: 24, paddingHorizontal: 20, paddingBottom: 20 },
  title: { marginTop: 22 },
  hint: { marginTop: 10 },
  topics: { marginTop: 12, paddingVertical: 6, paddingHorizontal: 20 },
  topic: { flexDirection: 'row', alignItems: 'center', minHeight: 47, paddingVertical: 4 },
  line: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stacked: { flex: 1, gap: 6, paddingVertical: 6 },
  name: { width: NAME, paddingEnd: 6 },
  dots: { flex: 1 },
  count: { fontVariant: ['tabular-nums'] },
  solve: { marginTop: 12 },
  here: { marginTop: 8 },
  notices: { marginTop: 8 },
  pressed: { opacity: 0.7 },
});
