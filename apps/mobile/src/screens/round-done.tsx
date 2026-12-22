import type { Question } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { Icon } from '@/components/icon';
import { Pop } from '@/components/motion';
import { striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { deviceDay } from '@/lib/dates';
import { type Answers, nextReviews, roundResult } from '@/lib/round';
import { C, EDGE } from '@/theme';

const PER_ROW = 5;
const SHOWN = 20;
const MAX_DOTS = 6;

export function RoundDone({ round, answers, onAgain }: { round: Question[]; answers: Answers; onAgain: (ids: string[]) => void }) {
  const router = useRouter();
  const { answered, solved, missed } = roundResult(round, answers);
  const ids = new Set(round.filter((q) => answers.has(q.id)).map((q) => q.id));
  const next = nextReviews(useNotebook().questions.filter((q) => ids.has(q.id)), deviceDay()).slice(0, 4);
  const circles = [...solved.map(() => true), ...missed.map(() => false)];
  const rows = Array.from({ length: Math.ceil(Math.min(circles.length, SHOWN) / PER_ROW) }, (_, r) => circles.slice(r * PER_ROW, Math.min((r + 1) * PER_ROW, SHOWN)));
  const home = () => router.dismissTo('/');
  return (
    <Screen footer={<>
      <Button label={t('to.notebook')} onPress={home} />
      {missed.length > 0 && <LinkButton label={t('solve.done.wrong', { n: missed.length })} onPress={() => onAgain(missed)} />}
    </>}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={home} style={styles.close}><Icon name="close" /></Pressable>
      <View accessible accessibilityLabel={t('circles.label', { filled: solved.length, open: missed.length })} style={styles.circles}>
        {rows.map((row, r) => (
          <View key={r} style={[styles.row, row.length === PER_ROW ? styles.full : styles.part]}>
            {row.map((done, i) => <Pop key={i} duration={400} delay={(r * PER_ROW + i) * 60}><Dot size={54} border={3} tone={done ? FILLED : OPEN} /></Pop>)}
          </View>
        ))}
        {circles.length > SHOWN && <Txt size={17} weight={600} color={C.muted}>+{circles.length - SHOWN}</Txt>}
      </View>
      <Head size={38} style={styles.title}>{solved.length ? t('solve.done.title', { n: answered, part: phrases.partObject(solved.length) }) : t('solve.done.none')}</Head>
      <Lead style={styles.body}>{!missed.length ? t('solve.done.all') : solved.length ? t('solve.done.some', { n: missed.length }) : t('solve.done.body')}</Lead>
      {next.length > 0 && (
        <>
          <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('solve.done.next')}</Txt>
          <Bleed style={styles.list}>
            {next.map(({ days, n }, i) => (
              <View key={days} accessible accessibilityLabel={`${phrases.inDays(days, true)}: ${t('pdf.questions', { n })}`} style={[styles.item, striped(i)]}>
                <Txt weight={600} style={styles.day}>{phrases.inDays(days, true)}</Txt>
                <View style={styles.dots}>{Array.from({ length: Math.min(n, MAX_DOTS) }, (_, k) => <Dot key={k} size={18} tone={OPEN} />)}</View>
                <Txt weight={500} color={C.muted}>{t('pdf.questions', { n })}</Txt>
              </View>
            ))}
          </Bleed>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  close: { width: 44, height: 44, marginStart: -10, alignItems: 'center', justifyContent: 'center' },
  circles: { marginTop: 14, gap: 16 },
  row: { flexDirection: 'row' },
  full: { justifyContent: 'space-between' },
  part: { gap: 20 },
  title: { marginTop: 30 },
  body: { marginTop: 12 },
  heading: { marginTop: 26, marginBottom: 10 },
  list: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: EDGE, paddingVertical: 8 },
  day: { width: 116 },
  dots: { flex: 1, flexDirection: 'row', gap: 6 },
});
