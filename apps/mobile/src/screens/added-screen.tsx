import { INTERVALS } from '@telafi/shared';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { Dot } from '@/components/circles';
import { Drop, Enter } from '@/components/motion';
import { RichText } from '@/components/rich-text';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { failCode } from '@/data/api';
import { useNotebook } from '@/data/notebook';
import { canAskReminder } from '@/data/reminders';
import { refreshMe, useMe } from '@/data/session';
import { useCapture } from '@/hooks/use-capture';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { topicSummaries } from '@/lib/notebook';
import { C, layer, SHADE } from '@/theme';

/** Bir satıra sığan yuvarlak. Yeni sorununki hep görünsün diye fazlası sayıyla yazılır. */
const ROW = 12;

export function AddedScreen() {
  const router = useRouter();
  const me = useMe();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { questions } = useNotebook();
  const question = questions.find((q) => q.id === id);
  const topic = useMemo(() => topicSummaries(questions).find((k) => k.path.topic.id === question?.topicId), [questions, question?.topicId]);
  const capture = useCapture('dismissTo');

  useEffect(() => { void refreshMe().catch(failCode); }, []);
  if (!question || !topic || !me) return <Redirect href="/" />;

  const enough = () => void canAskReminder().catch(() => false).then((ask) => (ask ? router.replace({ pathname: '/reminder', params: { from: 'added' } }) : router.dismissTo('/')));
  const { questionLimit: limit, questions: used } = me.usage;
  const old = topic.filled + topic.open - 1;
  const filled = Math.min(topic.filled, ROW);
  const open = Math.min(topic.open - 1, ROW - filled);
  const hidden = old - filled - open;
  return (
    <Screen footer={<>
      <Txt size={15} color={C.soft} center style={styles.usage}>{t(me.plan === 'plus' ? 'added.usage.plus' : 'added.usage.free', { limit, used: phrases.partObject(used) })}</Txt>
      <Button label={t('read.next')} onPress={capture} />
      <LinkButton label={t('added.enough')} onPress={enough} />
    </>}>
      <View style={styles.area} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Enter y={-30} scale={1.2} fade={false} style={styles.paper}>
          <View style={styles.clip}><RichText text={question.text} math={question.math} size={13.5} leading={1.45} color={C.ink} width={200} /></View>
        </Enter>
      </View>
      <Card style={styles.card}>
        <View style={styles.row}>
          <Txt size={18} weight={700} style={styles.shrink}>{topic.path.topic.name}</Txt>
          <Txt size={18} weight={700} color={C.soft}>{t('main.open', { n: topic.open })}</Txt>
        </View>
        <View accessible accessibilityLabel={t('circles.label', { filled: topic.filled, open: topic.open })} style={[styles.dots, filled + open + 1 > 8 && styles.spread]}>
          {hidden > 0 && <Txt size={14} weight={600} color={C.soft}>{hidden}+</Txt>}
          {Array.from({ length: filled }, (_, i) => <Dot key={`f${i}`} size={19} tone="made" />)}
          {Array.from({ length: open }, (_, i) => <Dot key={`o${i}`} size={19} tone="open" />)}
          <Drop from={120} delay={250}><Dot size={19} tone="fresh" /></Drop>
        </View>
      </Card>
      <Head size={38} style={styles.title}>{t('added.title')}</Head>
      <Lead style={styles.body}>{t('added.body')}</Lead>
      <View style={styles.plan}>
        {INTERVALS.map((day, i) => (
          <View key={day} style={styles.step}>
            {i < INTERVALS.length - 1 && <View style={styles.line} />}
            <View style={!i && styles.now}><Dot size={24} tone={i ? 'later' : 'text'} /></View>
            <Txt size={14} weight={i ? 500 : 700} color={i ? C.soft : C.text} center>{i ? t('added.day', { n: day }) : phrases.inDays(1, true)}</Txt>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  area: { height: 206, alignItems: 'center', justifyContent: 'center' },
  paper: { width: 236, paddingTop: 18, paddingHorizontal: 18, paddingBottom: 16, backgroundColor: C.paper, borderRadius: 22, boxShadow: SHADE.paper },
  clip: { maxHeight: 120, overflow: 'hidden' },
  card: { paddingTop: 18, paddingHorizontal: 20, paddingBottom: 22 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  spread: { gap: 0, justifyContent: 'space-between' },
  now: { borderRadius: 12, boxShadow: [layer(C.halo, { spread: 5 })] },
  shrink: { flexShrink: 1 },
  title: { marginTop: 28 },
  body: { marginTop: 10 },
  plan: { flexDirection: 'row', marginTop: 26, marginHorizontal: -14 },
  step: { flex: 1, alignItems: 'center', gap: 10 },
  line: { position: 'absolute', start: '50%', end: '-50%', top: 11, height: 2, backgroundColor: C.step },
  usage: { marginBottom: 10 },
});
