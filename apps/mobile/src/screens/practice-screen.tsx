import type { Letter, Question } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { Button, LinkButton, TextLink } from '@/components/buttons';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { LetterCircle } from '@/components/letter-row';
import { QuestionPhoto } from '@/components/question-photo';
import { RichText } from '@/components/rich-text';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { answer, getNotebook } from '@/data/notebook';
import { useT } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { activeOnes, dueQuestions } from '@/lib/notebook';
import { C } from '@/theme';

type Params = { due?: string; topic?: string; question?: string };

/** Tur başında seçilen liste tur boyunca değişmez; cevaplar geldikçe soru listeden düşmez. */
function pickRound({ due, topic, question }: Params): Question[] {
  const { questions } = getNotebook();
  if (question) return questions.filter((q) => q.id === question);
  if (due) return dueQuestions(questions, deviceDay());
  const list = activeOnes(questions).filter((q) => q.topicId === topic);
  const open = list.filter((q) => !q.filled);
  return open.length ? open : list;
}

export function PracticeScreen() {
  const router = useRouter();
  const { t } = useT();
  const params = useLocalSearchParams<Params>();
  const [round] = useState(() => pickRound(params).filter((q) => q.status === 'active' && q.correctAnswer));
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState<string[]>([]);
  const end = () => router.back();

  if (!round.length)
    return <Screen><StateView tone="filled" title={t('solve.none.title')} body={t('solve.none.body')} main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} /></Screen>;
  const question = round[index];
  if (!question)
    return (
      <Screen>
        <StateView
          tone={solved.length ? 'filled' : 'open'} title={solved.length ? t('solve.done.title', { n: solved.length }) : t('solve.done.none')}
          body={t(solved.length === round.length ? 'solve.done.all' : 'solve.done.body')} main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }}
        />
      </Screen>
    );

  const next = () => (round.length === 1 ? end() : setIndex(index + 1));
  return (
    <Turn
      key={question.id} question={question} count={t('solve.count', { i: index + 1, n: round.length })} last={index === round.length - 1} onEnd={end} onNext={next}
      onRight={() => setSolved((s) => (s.includes(question.id) ? s : [...s, question.id]))}
      dots={round.map((q) => solved.includes(q.id))}
    />
  );
}

function Turn({ question: q, count, last, dots, onEnd, onNext, onRight }: {
  question: Question; count: string; last: boolean; dots: boolean[]; onEnd: () => void; onNext: () => void; onRight: () => void;
}) {
  const { t } = useT();
  const [chosen, setChosen] = useState<Letter | null>(null);
  const [checked, setChecked] = useState(false);
  const right = checked && chosen === q.correctAnswer;
  const wrong = checked && !right;
  const message = right ? t('solve.right') : wrong ? t('solve.wrong.plain') : '';

  const check = () => {
    if (!chosen) return AccessibilityInfo.announceForAccessibility(t('solve.pick'));
    answer(q.id, chosen);
    setChecked(true);
    if (chosen === q.correctAnswer) onRight();
  };
  const again = () => { setChosen(null); setChecked(false); };

  return (
    <Screen footer={
      !checked ? <Button label={t('solve.check')} onPress={check} disabled={!chosen} hint={chosen ? undefined : t('solve.pick')} />
      : right ? <Button label={t(last ? 'solve.end' : 'solve.next')} onPress={onNext} />
      : <><Button label={t('solve.again')} onPress={again} /><LinkButton label={t('solve.skip')} onPress={onNext} /></>
    }>
      <View style={styles.top}>
        <TextLink label={t('solve.end')} onPress={onEnd} size={16} color={C.muted} />
        <Txt weight={600}>{count}</Txt>
      </View>
      <Bleed style={styles.band}>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {dots.map((done, i) => <Dot key={i} size={22} tone={done ? FILLED : OPEN} />)}
        </View>
      </Bleed>
      <RichText text={q.text} math={q.math} size={22} style={styles.question} />
      {q.hasFigure && q.photoUrl && <Bleed style={styles.figure}><QuestionPhoto question={q} height={180} /></Bleed>}
      <View style={styles.options} accessibilityRole="radiogroup">
        {q.options.map((o) => {
          const on = o.letter === chosen;
          const tone = on ? (wrong ? C.red : C.ink) : null;
          return (
            <Pressable key={o.letter} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: checked }} disabled={checked} onPress={() => setChosen(o.letter)} style={styles.option}>
              <LetterCircle letter={o.letter} size={36} line={tone ?? C.muted} fill={tone ?? C.white} text={tone ? C.white : C.ink} />
              <RichText text={o.text} math={q.math} size={21} leading={1.35} width={270} style={styles.optionText} />
            </Pressable>
          );
        })}
      </View>
      <View accessibilityLiveRegion="polite" style={styles.message}>
        {wrong && q.hint ? <RichText text={t('solve.wrong', { hint: q.hint })} math={q.math} size={17} leading={1.5} ui /> : message ? <Txt size={17} leading={1.5} weight={600}>{message}</Txt> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  band: { marginTop: 8, paddingVertical: 14, paddingHorizontal: 20, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  question: { marginTop: 24 },
  figure: { marginTop: 14 },
  options: { marginTop: 20, gap: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 48, direction: 'ltr' },
  optionText: { flex: 1 },
  message: { marginTop: 18, minHeight: 52 },
});
