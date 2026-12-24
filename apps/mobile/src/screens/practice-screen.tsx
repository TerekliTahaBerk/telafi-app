import type { Letter, Question } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { type Key, t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { activeOnes, dueQuestions, inCell } from '@/lib/notebook';
import { TIME } from '@/lib/motion';
import { addAnswer, type Answers, type Mark, passQuestion, resumeOrder, roundMarks } from '@/lib/round';
import { C, EDGE, SHADE } from '@/theme';
import { RoundDone } from './round-done';

type Params = { due?: string; topic?: string; question?: string; subject?: string; reason?: string };

/** Tur başında seçilen liste tur boyunca değişmez; cevaplar geldikçe soru listeden düşmez. */
function pickRound({ due, topic, question, subject, reason }: Params): Question[] {
  const { questions } = getNotebook();
  if (question) return questions.filter((q) => q.id === question);
  if (due) return dueQuestions(questions, deviceDay(), subject);
  if (subject && reason) return inCell(questions, subject, reason);
  const list = activeOnes(questions).filter((q) => q.topicId === topic);
  const open = list.filter((q) => !q.filled);
  return open.length ? open : list;
}
const usable = (list: Question[]) => list.filter((q) => q.status === 'active' && q.correctAnswer);

const begin = (round: Question[]) => ({ round, order: round.map((q) => q.id), index: 0 });

export function PracticeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<Params>();
  const [tour, setTour] = useState(() => begin(usable(pickRound(params))));
  const [answers, setAnswers] = useState<Answers>(new Map());
  const [ended, setEnded] = useState(false);
  // Doğru şık tur sürerken düzeltilebilir; sorunun hep son hali gösterilir.
  const { questions } = useNotebook();
  const round = tour.round.map((q) => questions.find((x) => x.id === q.id) ?? q);
  const { order, index } = tour;

  if (!round.length)
    return <Screen><StateView tone="made" title={t('solve.none.title')} body={t('solve.none.body')} main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} /></Screen>;
  const question = round.find((q) => q.id === order[index]);
  if (!question || ended) {
    const again = (ids: string[]) => { setTour(begin(usable(getNotebook().questions.filter((q) => ids.includes(q.id))))); setAnswers(new Map()); setEnded(false); };
    const resume = () => { setTour({ ...tour, order: resumeOrder(order, index, answers), index: 0 }); setEnded(false); };
    return <RoundDone round={round} answers={answers} due={!!params.due} onAgain={again} onResume={resume} />;
  }

  const alone = round.length === 1;
  // Tek soruluk çözümde ve hiç cevap verilmeden çıkınca özet gösterilmez.
  const end = () => (!alone && answers.size ? setEnded(true) : router.back());
  const next = () => (alone ? router.back() : setTour({ ...tour, index: index + 1 }));
  const pass = () => {
    const longer = passQuestion(order, index);
    if (index + 1 === longer.length) return end();
    setTour({ ...tour, order: longer, index: index + 1 });
  };
  return (
    <Turn
      key={index} question={question} count={t('solve.count', { i: round.indexOf(question) + 1, n: round.length })} last={index === order.length - 1}
      passed={order.indexOf(question.id) < index} onEnd={end} onNext={next} onPass={alone ? undefined : pass}
      onAnswer={(letter) => setAnswers((a) => addAnswer(a, question.id, letter))}
      marks={roundMarks(round, order, index, answers)} now={round.indexOf(question)}
    />
  );
}

function Turn({ question: q, count, last, passed, marks, now, onEnd, onNext, onPass, onAnswer }: {
  question: Question; count: string; last: boolean; passed: boolean; marks: Mark[]; now: number;
  onEnd: () => void; onNext: () => void; onPass?: () => void; onAnswer: (letter: Letter | null) => void;
}) {
  const { width } = useWindowDimensions();
  const [chosen, setChosen] = useState<Letter | null>(null);
  const [checked, setChecked] = useState(false);
  const [shown, setShown] = useState(false);
  const [sheet, setSheet] = useState(0);
  const [asked, setAsked] = useState(false);
  // Şekilli soruda fotoğraf hep görünür; ötekilerde isteyen bakar, metin yanlış okunmuş olabilir.
  const photo = asked || q.hasFigure || q.options.some((o) => !o.text);
  const right = checked && chosen === q.correctAnswer;
  const wrong = checked && !right;

  const give = (letter: Letter | null) => {
    answer(q.id, letter);
    setChecked(true);
    onAnswer(letter);
    if (letter === q.correctAnswer) buzz.success();
  };
  const check = () => (chosen ? give(chosen) : AccessibilityInfo.announceForAccessibility(t('solve.pick')));
  const unknown = () => { setChosen(null); setShown(true); give(null); };
  const again = () => { setChosen(null); setChecked(false); };

  return (
    <View style={styles.fill}>
      <Screen footer={checked ? <View style={{ height: sheet }} /> : <>
        <Button label={t('solve.check')} onPress={check} disabled={!chosen} hint={chosen ? undefined : t('solve.pick')} />
        <View style={styles.links}>
          {onPass && <LinkButton label={t('solve.pass')} onPress={onPass} />}
          <LinkButton label={t('solve.unknown')} onPress={unknown} />
        </View>
      </>}>
        <View style={styles.top}>
          <View style={styles.side}><TextLink label={t('solve.end')} onPress={onEnd} size={16} color={C.soft} /></View>
          <Progress marks={marks} now={now} />
          <Txt weight={600} color={C.soft} style={[styles.side, styles.count]}>{count}</Txt>
        </View>
        {passed && <Txt size={15} color={C.soft} style={styles.passed}>{t('solve.passed')}</Txt>}
        <RichText text={q.text} math={q.math} size={22} style={passed ? styles.figure : styles.question} />
        {q.photoUrl && (photo
          ? <View style={styles.figure}><QuestionPhoto question={q} height={180} /></View>
          : <View style={styles.photo}><TextLink label={t('solve.photo')} onPress={() => setAsked(true)} /></View>)}
        <View style={[styles.options, !!q.photoUrl && !photo && styles.close]} accessibilityRole="radiogroup">
          {q.options.map((o) => {
            const on = o.letter === chosen;
            const answerShown = shown && checked && o.letter === q.correctAnswer;
            return (
              <Pressable key={o.letter} accessibilityRole="radio" accessibilityState={{ selected: on, disabled: checked }} disabled={checked} onPress={() => setChosen(o.letter)} style={[styles.option, (on || answerShown) && styles.optionOn]}>
                <LetterCircle letter={o.letter} size={32} tone={answerShown || (on && right) ? 'right' : !on ? 'plain' : wrong ? 'wrong' : 'picked'} />
                {o.text ? <RichText text={o.text} math={q.math} size={21} leading={1.35} width={width - EDGE * 2 - 70} style={styles.optionText} /> : <Txt color={C.soft} style={styles.optionText}>{q.photoUrl ? t('solve.option.photo') : ''}</Txt>}
              </Pressable>
            );
          })}
        </View>
      </Screen>
      {checked && <Result question={q} right={right} shown={shown} last={last} onAgain={again} onShow={() => setShown(true)} onNext={onNext} onHeight={setSheet} />}
    </View>
  );
}

/** Turdaki sorular. Uzun turda yuvarlaklar küçülür; sığmazsa yalnızca sayı kalır. */
function Progress({ marks, now }: { marks: Mark[]; now: number }) {
  const { width } = useWindowDimensions();
  const gap = marks.length > 10 ? 3 : 8;
  const size = Math.min(13, Math.floor((width - EDGE * 2 - 130 - (marks.length - 1) * gap) / marks.length));
  if (size < 4) return null;
  return (
    <View style={[styles.dots, { gap }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {marks.map((mark, i) => <Dot key={i} size={size} border={size < 8 ? 1 : 2} tone={mark} light={mark === 'made' && i === now ? TIME.lightWait : undefined} />)}
    </View>
  );
}

/** Cevap gösterilince ipucunun yerini alan yazı. */
const EXPLANATION: Record<Question['explanationStatus'], Key> = { ready: 'solve.answer.none', none: 'solve.answer.none', failed: 'question.failed', pending: 'question.pending', mismatch: 'question.mismatch' };

/** Cevabın sonucu alttan gelen kartta. */
function Result({ question: q, right, shown, last, onAgain, onShow, onNext, onHeight }: {
  question: Question; right: boolean; shown: boolean; last: boolean; onAgain: () => void; onShow: () => void; onNext: () => void; onHeight: (h: number) => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const due = useNotebook().questions.find((x) => x.id === q.id)?.dueOn;
  const when = due ? t('solve.right.body', { when: phrases.inDays(phrases.daysTo(due), true) }) : t('solve.right.last');
  const written = right ? null : shown ? q.explanation : q.hint;
  const title = right ? t('solve.right.title') : shown ? t('solve.answer.title', { letter: q.correctAnswer! }) : t('solve.wrong.title');
  const body = written ?? (right ? when : t(shown ? EXPLANATION[q.explanationStatus] : 'solve.wrong.plain'));
  useEffect(() => { AccessibilityInfo.announceForAccessibility(`${title}. ${body}`); }, [title, body]);
  const next = { label: t(last ? 'solve.end' : 'solve.next'), onPress: onNext };
  return (
    <Enter y={360} fade={false} duration={350} style={styles.sheet}>
      <View onLayout={(e) => onHeight(e.nativeEvent.layout.height)} style={[styles.card, { paddingBottom: Math.max(insets.bottom - 8, 18) }]}>
        <Head size={27} leading={1.1}>{title}</Head>
        <ScrollView style={[styles.body, { maxHeight: height * 0.36 }]} alwaysBounceVertical={false}>
          {written ? <RichText text={written} math={q.math} size={16} leading={1.4} color={C.body} width={width - 64} ui /> : <Txt leading={1.4} color={C.body}>{body}</Txt>}
          {shown && !right && <Txt size={15} color={C.soft} style={styles.when}>{when}</Txt>}
        </ScrollView>
        {right || shown ? <Button {...next} /> : <Button label={t('solve.again')} onPress={onAgain} />}
        {!right && (
          <View style={styles.links}>
            {shown ? <LinkButton label={t('solve.answer.edit')} onPress={() => router.push({ pathname: '/capture/[id]', params: { id: q.id } })} />
              : <><LinkButton label={t('solve.show')} onPress={onShow} /><LinkButton {...next} /></>}
          </View>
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
  passed: { marginTop: 16 },
  figure: { marginTop: 14 },
  photo: { marginTop: 6, alignItems: 'flex-start' },
  options: { marginTop: 24, gap: 8 },
  close: { marginTop: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 27, backgroundColor: C.card },
  optionOn: { backgroundColor: C.chosen },
  optionText: { flex: 1 },
  sheet: { position: 'absolute', left: 12, right: 12, bottom: 12 },
  card: { paddingTop: 22, paddingHorizontal: 20, borderRadius: 34, backgroundColor: C.sheet, boxShadow: SHADE.sheet },
  body: { flexGrow: 0, marginTop: 6, marginBottom: 16 },
  when: { marginTop: 10 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 },
});
