import type { Question } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Rows } from '@/components/card';
import { Dot, Spread } from '@/components/circles';
import { Icon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Head, Lead, Title, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { lightDelay } from '@/lib/motion';
import { dueQuestions } from '@/lib/notebook';
import { type Answers, nextReviews, roundResult } from '@/lib/round';
import { C } from '@/theme';

const SHOWN = 20;
const MAX_DOTS = 6;

type Props = { round: Question[]; answers: Answers; /** Bugünün tekrarları çözülüyordu. */ due: boolean; onAgain: (ids: string[]) => void; onResume: () => void };
export function RoundDone({ round, answers, due, onAgain, onResume }: Props) {
  const router = useRouter();
  const { questions } = useNotebook();
  const { answered, solved, second, missed, left } = roundResult(round, answers);
  const today = due ? dueQuestions(questions, deviceDay()).length : 0;
  const ids = new Set(round.filter((q) => answers.has(q.id)).map((q) => q.id));
  const next = nextReviews(questions.filter((q) => ids.has(q.id)), deviceDay()).slice(0, 4);
  const circles = [...solved.map(() => true), ...missed.map(() => false)];
  const home = () => router.dismissTo('/');
  return (
    <Screen footer={<>
      {left > 0 ? <Button label={t('solve.done.resume')} onPress={onResume} /> : <Button label={t('to.notebook')} onPress={home} />}
      {missed.length > 0 && <LinkButton label={t('solve.done.wrong', { n: missed.length })} onPress={() => onAgain(missed)} />}
      {left > 0 && <LinkButton label={t('to.notebook')} onPress={home} />}
    </>}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={home} style={styles.close}><Icon name="close" /></Pressable>
      <View accessible accessibilityLabel={t('circles.label', { filled: solved.length, open: missed.length })} style={styles.circles}>
        <Spread columns={5} size={50} gap={20}>{circles.slice(0, SHOWN).map((done, i) => <Dot key={i} size={50} tone={done ? 'made' : 'open'} light={lightDelay(i)} />)}</Spread>
        {circles.length > SHOWN && <Txt size={17} weight={600} color={C.soft}>+{circles.length - SHOWN}</Txt>}
      </View>
      <Head size={38} style={styles.title}>{solved.length ? t('solve.done.title', { n: answered, part: phrases.partObject(solved.length) }) : t('solve.done.none')}</Head>
      {(missed.length > 0 || !second.length) && <Lead style={styles.body}>{!missed.length ? t('solve.done.all') : solved.length ? t('solve.done.some', { n: missed.length }) : t('solve.done.body')}</Lead>}
      {second.length > 0 && <Lead style={styles.body}>{t('solve.done.second', { n: second.length })}</Lead>}
      {(today > 0 || (!due && left > 0)) && <Txt color={C.soft} style={styles.body}>{due ? t('solve.done.today', { n: today }) : t('solve.done.left', { n: left })}</Txt>}
      {next.length > 0 && (
        <>
          <Title>{t('solve.done.next')}</Title>
          <Rows>
            {next.map(({ days, n }) => (
              <View key={days} accessible accessibilityLabel={`${phrases.inDays(days, true)}: ${t('pdf.questions', { n })}`} style={styles.item}>
                <Txt weight={600} style={styles.day}>{phrases.inDays(days, true)}</Txt>
                <View style={styles.dots}>{Array.from({ length: Math.min(n, MAX_DOTS) }, (_, k) => <Dot key={k} size={14} tone="next" />)}</View>
                <Txt weight={500} color={C.soft}>{t('pdf.questions', { n })}</Txt>
              </View>
            ))}
          </Rows>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { width: 44, height: 44, marginStart: -10, alignItems: 'center', justifyContent: 'center' },
  circles: { marginTop: 22, gap: 16 },
  title: { marginTop: 36 },
  body: { marginTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 8 },
  day: { width: 116 },
  dots: { flex: 1, flexDirection: 'row', gap: 6 },
});
