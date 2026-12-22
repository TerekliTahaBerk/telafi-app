import { INTERVALS } from '@telafi/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { Drop, Enter, Halo } from '@/components/motion';
import { RichText } from '@/components/rich-text';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { canAskReminder } from '@/data/reminders';
import { refreshMe, useMe } from '@/data/session';
import { useCapture } from '@/hooks/use-capture';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { topicSummaries } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

/** Bir satıra sığan 22'lik yuvarlak. Yeni sorununki hep görünsün diye fazlası sayıyla yazılır. */
const ROW = 12;
const NEW = { line: C.red, fill: C.yellow };
const LATER = { line: C.faint, fill: C.white };

export function AddedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { questions } = useNotebook();
  const question = questions.find((q) => q.id === id);
  const topic = useMemo(() => topicSummaries(questions).find((k) => k.path.topic.id === question?.topicId), [questions, question?.topicId]);
  const capture = useCapture('dismissTo');

  useEffect(() => { void refreshMe().catch(() => {}); }, []);
  if (!question || !topic || !me) return <Redirect href="/" />;

  const enough = () => void canAskReminder().catch(() => false).then((ask) => (ask ? router.replace({ pathname: '/reminder', params: { from: 'added' } }) : router.dismissTo('/')));
  const { questionLimit: limit, questions: used } = me.usage;
  const old = topic.filled + topic.open - 1;
  const filled = Math.min(topic.filled, ROW);
  const open = Math.min(topic.open - 1, ROW - filled);
  const hidden = old - filled - open;
  return (
    <Screen bleed footer={<>
      <Txt size={15} color={C.muted} center style={styles.usage}>{t(me.plan === 'plus' ? 'added.usage.plus' : 'added.usage.free', { limit, used: phrases.partObject(used) })}</Txt>
      <Button label={t('read.next')} onPress={capture} />
      <LinkButton label={t('added.enough')} onPress={enough} />
    </>}>
      <Bleed style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Enter y={-40} scale={1.25} style={styles.card}>
          <View style={styles.clip}><RichText text={question.text} math={question.math} size={13.5} leading={1.45} width={202} /></View>
          <View style={styles.letters}>
            {question.options.map((o) => <Dot key={o.letter} size={15} tone={o.letter === question.correctAnswer ? FILLED : o.letter === question.yourAnswer ? OPEN : { line: C.muted, fill: C.white }} />)}
          </View>
        </Enter>
        <View>
          <View style={styles.row}>
            <Txt size={18} weight={700} style={styles.shrink}>{topic.path.topic.name}</Txt>
            <Txt size={18} weight={700} color={C.redText}>{t('main.open', { n: topic.open })}</Txt>
          </View>
          <View accessible accessibilityLabel={t('circles.label', { filled: topic.filled, open: topic.open })} style={styles.dots}>
            {hidden > 0 && <Txt size={14} weight={600} color={C.muted}>{hidden}+</Txt>}
            {Array.from({ length: filled }, (_, i) => <Dot key={`f${i}`} size={22} tone={FILLED} />)}
            {Array.from({ length: open }, (_, i) => <Dot key={`o${i}`} size={22} tone={OPEN} />)}
            <View>
              <Drop from={150} delay={250}><Dot size={22} tone={NEW} /></Drop>
              <Halo size={22} color={C.red} delay={850} />
            </View>
          </View>
        </View>
      </Bleed>
      <Head size={38} style={styles.title}>{t('added.title')}</Head>
      <Lead style={styles.body}>{t('added.body')}</Lead>
      <View style={styles.plan}>
        {INTERVALS.map((day, i) => (
          <View key={day} style={styles.step}>
            {i < INTERVALS.length - 1 && <View style={styles.line} />}
            <Dot size={26} tone={i ? LATER : NEW} />
            <Txt size={14} weight={i ? 500 : 700} color={i ? C.muted : C.ink} center>{i ? t('added.day', { n: day }) : phrases.inDays(1, true)}</Txt>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { minHeight: 336, paddingHorizontal: EDGE, paddingBottom: 26, justifyContent: 'flex-end', gap: 26, backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  card: { alignSelf: 'center', width: 236, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 14, backgroundColor: C.white, borderWidth: 1, borderColor: C.pinkLine, borderRadius: 4, boxShadow: '0 14px 30px rgba(22,32,74,0.12)' },
  clip: { maxHeight: 100, overflow: 'hidden' },
  letters: { flexDirection: 'row', gap: 7, marginTop: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  shrink: { flexShrink: 1 },
  title: { marginTop: 26 },
  body: { marginTop: 10 },
  plan: { flexDirection: 'row', marginTop: 26, marginHorizontal: -14 },
  step: { flex: 1, alignItems: 'center', gap: 8 },
  line: { position: 'absolute', start: '50%', end: '-50%', top: 12, height: 2, backgroundColor: C.line },
  usage: { marginBottom: 10 },
});
