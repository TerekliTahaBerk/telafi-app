import { type ConfirmInput, findTopic, type Question } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BackLink, Button, LinkButton, TextLink } from '@/components/buttons';
import { Card } from '@/components/card';
import { ErrorText } from '@/components/field';
import { LetterCircle } from '@/components/letter-row';
import { WaitDots } from '@/components/motion';
import { QuestionPhoto } from '@/components/question-photo';
import { RichText } from '@/components/rich-text';
import { Segments } from '@/components/rows';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { api } from '@/data/api';
import { dropQuestion, putQuestions, useNotebook } from '@/data/notebook';
import { useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { guardianBlocks } from '@/lib/access';
import { C, EDGE } from '@/theme';

export function QuestionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const question = useNotebook().questions.find((q) => q.id === id);
  if (!question || question.status !== 'active')
    return <Screen><StateView title={t('read.gone.title')} body={t('read.gone.body')} tone="later" main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} /></Screen>;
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
        <LinkButton label={t('question.delete')} onPress={remove} disabled={busy} color={C.wrong} />
      </View>
    </>}>
      <BackLink label={findTopic(q.topicId)?.topic.name} onPress={() => (q.topicId ? router.dismissTo({ pathname: '/topic/[id]', params: { id: q.topicId } }) : router.back())} />
      {q.photoUrl && <Segments items={(['text', 'photo'] as const).map((id) => ({ id, label: t(`question.${id}`) }))} value={tab} onChange={setTab} />}
      {q.photoUrl && tab === 'photo' ? <View style={styles.top}><QuestionPhoto question={q} height={260} /></View> : (
        <View style={styles.top}>
          <RichText text={q.text} math={q.math} size={20} />
          {q.hasFigure && q.photoUrl && <View style={styles.figure}><QuestionPhoto question={q} height={180} /></View>}
        </View>
      )}
      <View style={styles.options}>
        {q.options.map((o) => {
          const yours = o.letter === q.yourAnswer;
          const right = o.letter === q.correctAnswer;
          return (
            <View key={o.letter} style={styles.option}>
              <LetterCircle letter={o.letter} size={30} tone={yours ? 'wrong' : right ? 'right' : 'plain'} />
              <RichText text={o.text} math={q.math} size={20} leading={1.35} width={200} style={styles.optionText} />
              {(yours || right) && <Txt size={14} weight={600} color={yours ? C.wrong : C.made}>{t(yours ? 'question.yours' : 'question.correct')}</Txt>}
            </View>
          );
        })}
      </View>
      <Card style={styles.what}>
        <Txt weight={700} accessibilityRole="header">{t('question.what')}</Txt>
        <Explanation question={q} onEdit={edit} />
      </Card>
      {q.note ? <Txt size={15} leading={1.4} style={styles.note}><Txt weight={700}>{t('question.note')}: </Txt>{q.note}</Txt> : null}
      <Txt size={15} leading={1.4} color={C.soft} style={styles.note}>
        {!q.dueOn ? t('question.finished', { reason }) : phrases.daysTo(q.dueOn) <= 0 ? t('question.next.now', { reason }) : t('question.next', { reason, when: phrases.when(q.dueOn) })}
      </Txt>
    </Screen>
  );
}

function Explanation({ question: q, onEdit }: { question: Question; onEdit: () => void }) {
  const me = useMe();
  const { width } = useWindowDimensions();
  const { run, busy, error } = useAction();
  // Açıklama, soru yeniden kaydedilince yazılır.
  const ask = () => void run(async () => {
    const input = { exam: q.exam, topicId: q.topicId, text: q.text, options: q.options, yourAnswer: q.yourAnswer, correctAnswer: q.correctAnswer, reason: q.reason, note: q.note } as ConfirmInput;
    putQuestions([await api.confirm(q.id, input)]);
  });
  if (q.explanation) return <RichText text={q.explanation} math={q.math} size={16} leading={1.45} color={C.body} width={width - EDGE * 4} ui />;
  if (q.explanationStatus === 'pending') return <View style={styles.pending}><WaitDots color={C.text} size={9} gap={6} /><Txt color={C.soft}>{t('question.pending')}</Txt></View>;
  if (q.explanationStatus === 'mismatch')
    return <View><Txt leading={1.45} weight={500}>{t('question.mismatch')}</Txt><TextLink label={t('question.mismatch.action')} onPress={onEdit} size={16} /></View>;
  const allowed = !!me && me.aiConsent && !guardianBlocks(me);
  return (
    <View>
      <Txt leading={1.45} color={C.soft}>{t(q.explanationStatus === 'failed' ? 'question.failed' : 'question.none')}</Txt>
      {allowed && (busy ? <View accessible accessibilityRole="progressbar" accessibilityLabel={t('question.pending')} style={styles.busy}><WaitDots color={C.text} size={9} gap={6} /></View> : <TextLink label={t('question.ask')} onPress={ask} size={16} />)}
      <ErrorText text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 18 },
  figure: { marginTop: 12 },
  options: { marginTop: 12 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 42, paddingVertical: 4 },
  optionText: { flex: 1 },
  what: { marginTop: 14, paddingVertical: 16, paddingHorizontal: 20, gap: 6 },
  note: { marginTop: 12, marginHorizontal: 4 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  busy: { alignSelf: 'flex-start', marginVertical: 12 },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 16 },
});
