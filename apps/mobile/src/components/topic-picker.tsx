import { EXAMS, type Exam, findTopic, type Subject, subjectLabel, subjectsOf } from '@telafi/shared';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@/i18n';
import { C, EDGE } from '@/theme';
import { TextLink } from './buttons';
import { Field } from './field';
import { striped } from './rows';
import { Head, Txt } from './txt';

export type Level = 'exam' | 'subject' | 'topic';
type Item = { id: string; name: string; detail?: string; go: () => void };
type Props = { level: Level; exam: Exam; topicId: string | null; onExam: (e: Exam) => void; onTopic: (id: string) => void; onClose: () => void };

const fold = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');

export function TopicPicker(props: Props) {
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <SafeAreaProvider><Picker {...props} /></SafeAreaProvider>
    </Modal>
  );
}

/** Sınav, ders, konu sırasıyla ilerler. Arama, sınavın bütün konularında çalışır. */
function Picker({ level: start, exam, topicId, onExam, onTopic, onClose }: Props) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const [level, setLevel] = useState(start);
  const [chosenExam, setExam] = useState(exam);
  const [subject, setSubject] = useState<Subject | null>(findTopic(topicId)?.subject ?? null);
  const [query, setQuery] = useState('');
  const shown = level === 'topic' && !subject ? 'subject' : level;

  const items = useMemo((): Item[] => {
    if (shown === 'exam') return EXAMS.map((e) => ({ id: e, name: e, detail: t(`exam.${e}`), go: () => { setExam(e); setSubject(null); setLevel('subject'); if (e !== exam) onExam(e); } }));
    const all = subjectsOf(chosenExam);
    const q = fold(query.trim());
    if (q) return all.flatMap(({ section, subject: s }) => s.topics.filter((k) => fold(k.name).includes(q)).map((k) => ({ id: k.id, name: k.name, detail: subjectLabel({ exam: chosenExam, section, subject: s }), go: () => onTopic(k.id) })));
    if (shown === 'subject') return all.map(({ section, subject: s }) => ({ id: s.id, name: subjectLabel({ exam: chosenExam, section, subject: s }), go: () => { setSubject(s); setLevel('topic'); } }));
    return subject!.topics.map((k) => ({ id: k.id, name: k.name, go: () => onTopic(k.id) }));
  }, [shown, chosenExam, subject, query, exam, onExam, onTopic, t]);

  const current = shown === 'exam' ? chosenExam : shown === 'subject' ? subject?.id : topicId;
  return (
    <View style={styles.fill}>
      <View style={styles.head}>
        <View style={styles.links}>
          {shown === 'topic' ? <TextLink label={t('review.subject')} onPress={() => setLevel('subject')} /> : <View />}
          <TextLink label={t('close')} onPress={onClose} />
        </View>
        <Head size={28}>{t(`pick.${shown}`)}</Head>
        {shown !== 'exam' && <Field label={t('pick.search')} value={query} onChangeText={setQuery} height={48} autoCorrect={false} autoCapitalize="none" clearButtonMode="while-editing" returnKeyType="search" />}
      </View>
      <FlatList
        data={items} keyExtractor={(i) => i.id} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 20 }} style={styles.list}
        ListEmptyComponent={<Txt color={C.muted} style={styles.empty}>{t('pick.empty', { q: query.trim() })}</Txt>}
        renderItem={({ item, index }) => (
          <Pressable accessibilityRole="button" accessibilityState={{ selected: item.id === current }} onPress={item.go} style={({ pressed }) => [styles.row, striped(index), pressed && styles.pressed]}>
            <Txt size={17} weight={item.id === current ? 700 : 500}>{item.name}</Txt>
            {item.detail ? <Txt size={14} color={C.muted}>{item.detail}</Txt> : null}
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.white },
  head: { paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 16, gap: 10 },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
  list: { borderTopWidth: 1, borderTopColor: C.pinkLine },
  row: { minHeight: 54, justifyContent: 'center', gap: 2, paddingHorizontal: EDGE, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  empty: { padding: EDGE },
  pressed: { opacity: 0.7 },
});
