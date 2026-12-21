import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Circles } from '@/components/circles';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { askReminderPermission } from '@/data/reminders';
import { refreshMe, useMe } from '@/data/session';
import { useCapture } from '@/hooks/use-capture';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { topicSummaries } from '@/lib/notebook';
import { C } from '@/theme';

export function AddedScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const phrases = usePhrases();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { questions } = useNotebook();
  const question = questions.find((q) => q.id === id);
  const topic = useMemo(() => topicSummaries(questions).find((k) => k.path.topic.id === question?.topicId), [questions, question?.topicId]);
  const capture = useCapture('dismissTo');

  useEffect(() => {
    void refreshMe().catch(() => {});
    const timer = setTimeout(() => void askReminderPermission().catch(() => {}), 900);
    return () => clearTimeout(timer);
  }, []);
  if (!question || !topic || !me) return <Redirect href="/" />;

  const { questionLimit: limit, questions: used } = me.usage;
  return (
    <Screen footer={<>
      <Txt size={15} color={C.muted} center style={styles.usage}>{t(me.plan === 'plus' ? 'added.usage.plus' : 'added.usage.free', { limit, used: phrases.partObject(used) })}</Txt>
      <Button label={t('read.next')} onPress={capture} />
      <LinkButton label={t('to.notebook')} onPress={() => router.dismissTo('/')} />
    </>}>
      <Head size={40} style={styles.title}>{t('added.title')}</Head>
      <Bleed style={styles.band}>
        <View style={styles.row}>
          <Txt size={18} weight={700} style={styles.shrink}>{topic.path.topic.name}</Txt>
          <Txt size={18} weight={700} color={C.redText}>{t('main.open', { n: topic.open })}</Txt>
        </View>
        <Circles filled={topic.filled} open={topic.open} size={22} gap={7} />
      </Bleed>
      {question.dueOn && <Lead style={styles.body}>{t('added.body', { when: phrases.when(question.dueOn) })}</Lead>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 72 },
  band: { marginTop: 32, padding: 20, gap: 14, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  shrink: { flexShrink: 1 },
  body: { marginTop: 20 },
  usage: { marginBottom: 10 },
});
