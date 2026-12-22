import { type ConfirmInput, findTopic, type Question } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton, TextLink } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { LetterCircle } from '@/components/letter-row';
import { WaitDots } from '@/components/motion';
import { QuestionPhoto } from '@/components/question-photo';
import { RichText } from '@/components/rich-text';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { api } from '@/data/api';
import { dropQuestion, putQuestions, useNotebook } from '@/data/notebook';
import { useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { guardianBlocks } from '@/lib/access';
import { C } from '@/theme';

export function QuestionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const question = useNotebook().questions.find((q) => q.id === id);
  if (!question || question.status !== 'active')
    return <Screen><StateView title={t('read.gone.title')} body={t('read.gone.body')} tone="faint" main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} /></Screen>;
  return <Detail question={question} />;
}

function Detail({ question: q }: { question: Question }) {
  const router = useRouter();
  const [tab, setTab] = useState<'text' | 'photo'>('text');
  const { run, busy, error } = useAction();
  const reason = q.reason ? t(`reason.${q.reason}`) : t('review.none');

  const remove = () => Alert.alert(t('question.delete.title'), t('question.delete.body'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('question.delete.yes'), style: 'destructive', onPress: () => void run(async () => {
      await api.deleteQuestion(q.id);
      router.back();
      dropQuestion(q.id);
    }) },
  ]);
  const edit = () => router.push({ pathname: '/capture/[id]', params: { id: q.id } });

  return (
    <Screen footer={<>
      <ErrorText text={error} />
      <Button label={t('question.solve')} onPress={() => router.push({ pathname: '/practice', params: { question: q.id } })} />
      <View style={styles.links}>
        <LinkButton label={t('question.edit')} onPress={edit} disabled={busy} />
        <LinkButton label={t('question.delete')} onPress={remove} disabled={busy} color={C.redText} />
      </View>
    </>}>
      <BackLink label={findTopic(q.topicId)?.topic.name} onPress={() => (q.topicId ? router.dismissTo({ pathname: '/topic/[id]', params: { id: q.topicId } }) : router.back())} />
      {q.photoUrl && <View style={styles.tabs} accessibilityRole="tablist">
        {(['text', 'photo'] as const).map((k) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)} style={[styles.tab, tab === k && styles.tabOn]}>
            <Txt weight={600}>{t(`question.${k}`)}</Txt>
          </Pressable>
        ))}
      </View>}
      {q.photoUrl && tab === 'photo' ? <Bleed style={styles.top}><QuestionPhoto question={q} height={260} /></Bleed> : (
        <View style={styles.top}>
          <RichText text={q.text} math={q.math} size={20} />
          {q.hasFigure && q.photoUrl && <Bleed style={styles.figure}><QuestionPhoto question={q} height={180} /></Bleed>}
        </View>
      )}
      <View style={styles.options}>
        {q.options.map((o) => {
          const yours = o.letter === q.yourAnswer;
          const right = o.letter === q.correctAnswer;
          return (
            <View key={o.letter} style={styles.option}>
              <LetterCircle letter={o.letter} size={30} line={yours ? C.red : right ? C.ink : C.muted} fill={right ? C.ink : C.white} text={yours ? C.redText : right ? C.white : C.ink} />
              <RichText text={o.text} math={q.math} size={19} leading={1.35} width={200} style={styles.optionText} />
              {(yours || right) && <Txt size={14} weight={600} color={yours ? C.redText : C.ink}>{t(yours ? 'question.yours' : 'question.correct')}</Txt>}
            </View>
          );
        })}
      </View>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('question.what')}</Txt>
      <Explanation question={q} onEdit={edit} />
      {q.note ? <Txt leading={1.45} style={styles.note}><Txt weight={700}>{t('question.note')}: </Txt>{q.note}</Txt> : null}
      <Txt size={15} leading={1.45} color={C.muted} style={styles.note}>
        {!q.dueOn ? t('question.finished', { reason }) : phrases.daysTo(q.dueOn) <= 0 ? t('question.next.now', { reason }) : t('question.next', { reason, when: phrases.when(q.dueOn) })}
      </Txt>
    </Screen>
  );
}

function Explanation({ question: q, onEdit }: { question: Question; onEdit: () => void }) {
  const me = useMe();
  const { run, busy, error } = useAction();
  // Açıklama, soru yeniden kaydedilince yazılır.
  const ask = () => void run(async () => {
    const input = { exam: q.exam, topicId: q.topicId, text: q.text, options: q.options, yourAnswer: q.yourAnswer, correctAnswer: q.correctAnswer, reason: q.reason, note: q.note } as ConfirmInput;
    putQuestions([await api.confirm(q.id, input)]);
  });
  if (q.explanation) return <RichText text={q.explanation} math={q.math} size={17} leading={1.55} ui marked />;
  if (q.explanationStatus === 'pending') return <View style={styles.pending}><WaitDots color={C.ink} size={9} gap={6} /><Txt size={17} color={C.muted}>{t('question.pending')}</Txt></View>;
  if (q.explanationStatus === 'mismatch')
    return <View><Txt size={17} leading={1.5} weight={500}>{t('question.mismatch')}</Txt><TextLink label={t('question.mismatch.action')} onPress={onEdit} size={16} /></View>;
  const allowed = !!me && me.aiConsent && !guardianBlocks(me);
  return (
    <View>
      <Txt size={17} leading={1.5} color={C.muted}>{t(q.explanationStatus === 'failed' ? 'question.failed' : 'question.none')}</Txt>
      {allowed && (busy ? <View accessible accessibilityRole="progressbar" accessibilityLabel={t('question.pending')} style={styles.busy}><WaitDots color={C.ink} size={9} gap={6} /></View> : <TextLink label={t('question.ask')} onPress={ask} size={16} />)}
      <ErrorText text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 22, marginTop: 4, borderBottomWidth: 1, borderBottomColor: C.line },
  tab: { minHeight: 44, justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: C.ink },
  top: { marginTop: 16 },
  figure: { marginTop: 12 },
  options: { marginTop: 12, gap: 2 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40, paddingVertical: 4 },
  optionText: { flex: 1 },
  heading: { marginTop: 20, marginBottom: 8 },
  note: { marginTop: 14 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  busy: { alignSelf: 'flex-start', marginVertical: 12 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
});
