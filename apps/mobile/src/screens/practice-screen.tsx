import type { Letter, Question } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton, TextLink } from '@/components/buttons';
import { Dot } from '@/components/circles';
import { LetterCircle } from '@/components/letter-row';
import { buzz, Enter } from '@/components/motion';
import { QuestionPhoto } from '@/components/question-photo';
import { RichText } from '@/components/rich-text';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Txt } from '@/components/txt';
import { answer, getNotebook, useNotebook } from '@/data/notebook';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { activeOnes, dueQuestions, inCell } from '@/lib/notebook';
import { TIME } from '@/lib/motion';
import { type Answers, roundResult } from '@/lib/round';
import { C, EDGE, SHADE } from '@/theme';
import { RoundDone } from './round-done';

type Params = { due?: string; topic?: string; question?: string; subject?: string; reason?: string };

/** Tur başında seçilen liste tur boyunca değişmez; cevaplar geldikçe soru listeden düşmez. */
function pickRound({ due, topic, question, subject, reason }: Params): Question[] {
  const { questions } = getNotebook();
  if (question) return questions.filter((q) => q.id === question);
  if (due) return dueQuestions(questions, deviceDay());
  if (subject && reason) return inCell(questions, subject, reason);
  const list = activeOnes(questions).filter((q) => q.topicId === topic);
  const open = list.filter((q) => !q.filled);
  return open.length ? open : list;
}
const usable = (list: Question[]) => list.filter((q) => q.status === 'active' && q.correctAnswer);

export function PracticeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const [round, setRound] = useState(() => usable(pickRound(params)));
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>(new Map());
  const [ended, setEnded] = useState(false);

  if (!round.length)
    return <Screen><StateView tone="made" title={t('solve.none.title')} body={t('solve.none.body')} main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} /></Screen>;
  const question = round[index];
  if (!question || ended) {
    const again = (ids: string[]) => { setRound(usable(getNotebook().questions.filter((q) => ids.includes(q.id)))); setIndex(0); setAnswers(new Map()); setEnded(false); };
    return <RoundDone round={round} answers={answers} onAgain={again} />;
  }

  // Tek soruluk çözümde ve hiç cevap verilmeden çıkınca özet gösterilmez.
  const end = () => (round.length > 1 && answers.size ? setEnded(true) : router.back());
  const next = () => (round.length === 1 ? router.back() : setIndex(index + 1));
  const { solved } = roundResult(round, answers);
  return (
    <Turn
      key={question.id} question={question} count={t('solve.count', { i: index + 1, n: round.length })} last={index === round.length - 1} onEnd={end} onNext={next}
      onAnswer={(right) => setAnswers((a) => new Map(a).set(question.id, right))}
      dots={round.map((q) => ({ done: solved.includes(q.id), now: q.id === question.id }))}
    />
  );
}

function Turn({ question: q, count, last, dots, onEnd, onNext, onAnswer }: {
  question: Question; count: string; last: boolean; dots: { done: boolean; now: boolean }[]; onEnd: () => void; onNext: () => void; onAnswer: (right: boolean) => void;
}) {
  const { width } = useWindowDimensions();
  const [chosen, setChosen] = useState<Letter | null>(null);
  const [checked, setChecked] = useState(false);
  const [sheet, setSheet] = useState(0);
  const right = checked && chosen === q.correctAnswer;
  const wrong = checked && !right;

  const check = () => {
    if (!chosen) return AccessibilityInfo.announceForAccessibility(t('solve.pick'));
    const ok = chosen === q.correctAnswer;
    answer(q.id, chosen);
    setChecked(true);
    onAnswer(ok);
    if (ok) buzz.success();
  };
  const again = () => { setChosen(null); setChecked(false); };

  return (
    <View style={styles.fill}>
      <Screen footer={checked ? <View style={{ height: sheet }} /> : <Button label={t('solve.check')} onPress={check} disabled={!chosen} hint={chosen ? undefined : t('solve.pick')} />}>
        <View style={styles.top}>
          <View style={styles.side}><TextLink label={t('solve.end')} onPress={onEnd} size={16} color={C.soft} /></View>
          <Progress dots={dots} />
          <Txt weight={600} color={C.soft} style={[styles.side, styles.count]}>{count}</Txt>
        </View>
        <RichText text={q.text} math={q.math} size={22} style={styles.question} />
        {q.hasFigure && q.photoUrl && <View style={styles.figure}><QuestionPhoto question={q} height={180} /></View>}
        <View style={styles.options} accessibilityRole="radiogroup">
          {q.options.map((o) => {
            const on = o.letter === chosen;
            return (
              <Pressable key={o.letter} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: checked }} disabled={checked} onPress={() => setChosen(o.letter)} style={[styles.option, on && styles.optionOn]}>
                <LetterCircle letter={o.letter} size={32} tone={!on ? 'plain' : wrong ? 'wrong' : right ? 'right' : 'picked'} />
                <RichText text={o.text} math={q.math} size={21} leading={1.35} width={width - EDGE * 2 - 70} style={styles.optionText} />
              </Pressable>
            );
          })}
        </View>
      </Screen>
      {checked && <Result question={q} right={right} last={last} onAgain={again} onNext={onNext} onHeight={setSheet} />}
    </View>
  );
}

/** Turdaki sorular. Uzun turda yuvarlaklar küçülür; sığmazsa yalnızca sayı kalır. */
function Progress({ dots }: { dots: { done: boolean; now: boolean }[] }) {
  const { width } = useWindowDimensions();
  const gap = dots.length > 10 ? 3 : 8;
  const size = Math.min(13, Math.floor((width - EDGE * 2 - 130 - (dots.length - 1) * gap) / dots.length));
  if (size < 4) return null;
  return (
    <View style={[styles.dots, { gap }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {dots.map(({ done, now }, i) => <Dot key={i} size={size} border={size < 8 ? 1 : 2} tone={done ? 'made' : 'open'} light={done && now ? TIME.lightWait : undefined} />)}
    </View>
  );
}

/** Cevabın sonucu alttan gelen kartta. */
function Result({ question: q, right, last, onAgain, onNext, onHeight }: { question: Question; right: boolean; last: boolean; onAgain: () => void; onNext: () => void; onHeight: (h: number) => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const due = useNotebook().questions.find((x) => x.id === q.id)?.dueOn;
  const title = t(right ? 'solve.right.title' : 'solve.wrong.title');
  const body = !right ? (q.hint ?? t('solve.wrong.plain')) : due ? t('solve.right.body', { when: phrases.inDays(phrases.daysTo(due), true) }) : t('solve.right.last');
  useEffect(() => { AccessibilityInfo.announceForAccessibility(`${title}. ${body}`); }, [title, body]);
  return (
    <Enter y={360} fade={false} duration={350} style={styles.sheet}>
      <View onLayout={(e) => onHeight(e.nativeEvent.layout.height)} style={[styles.card, { paddingBottom: Math.max(insets.bottom - 8, 18) }]}>
        <Head size={27} leading={1.1}>{title}</Head>
        <View style={styles.body}>
          {!right && q.hint ? <RichText text={q.hint} math={q.math} size={16} leading={1.4} color={C.body} width={width - 64} ui /> : <Txt leading={1.4} color={C.body}>{body}</Txt>}
        </View>
        {right ? <Button label={t(last ? 'solve.end' : 'solve.next')} onPress={onNext} /> : (
          <>
            <Button label={t('solve.again')} onPress={onAgain} />
            <LinkButton label={t('solve.skip')} onPress={onNext} />
          </>
        )}
      </View>
    </Enter>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  top: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  side: { flex: 1 },
  count: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  dots: { flexDirection: 'row' },
  question: { marginTop: 26 },
  figure: { marginTop: 14 },
  options: { marginTop: 24, gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 27, backgroundColor: C.card },
  optionOn: { backgroundColor: C.chosen },
  optionText: { flex: 1 },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  card: { paddingTop: 22, paddingHorizontal: 20, borderRadius: 34, backgroundColor: C.sheet, boxShadow: SHADE.sheet },
  body: { marginTop: 6, marginBottom: 16 },
});
