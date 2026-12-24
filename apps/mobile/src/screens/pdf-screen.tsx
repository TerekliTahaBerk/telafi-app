import { PDF_MAX_QUESTIONS } from '@telafi/shared';
import { useIsFocused, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, TextLink } from '@/components/buttons';
import { Card, Rows } from '@/components/card';
import { ErrorText } from '@/components/field';
import { PickRow, SettingRow, SwitchRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Txt } from '@/components/txt';
import { api, failCode } from '@/data/api';
import { kv } from '@/data/db';
import { useNotebook } from '@/data/notebook';
import { refreshMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useCapture } from '@/hooks/use-capture';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { keptBooklet } from '@/lib/booklet';
import { subjectSummaries } from '@/lib/notebook';
import { C } from '@/theme';

export function PdfScreen() {
  const router = useRouter();
  const me = useMe();
  const { questions } = useNotebook();
  // Kitapçığa yalnızca telafi bekleyen sorular girer.
  const subjects = useMemo(() => subjectSummaries(questions).filter((s) => s.open > 0).map((s) => ({ ...s, topics: s.topics.filter((k) => k.open > 0) })), [questions]);
  const topics = subjects.flatMap((s) => s.topics);
  const [chosen, setChosen] = useState<string[]>([]);
  const [answerKey, setAnswerKey] = useState(true);
  const [workSpace, setWorkSpace] = useState(true);
  const { run, busy, error } = useAction();
  const capture = useCapture();
  // Kitapçık ekranından dönünce son istenen görünür.
  useIsFocused();
  const last = keptBooklet(kv.get('booklet'), new Date());

  const picked = topics.filter((k) => chosen.includes(k.path.topic.id));
  const n = picked.reduce((a, k) => a + k.open, 0);
  const tooMany = n > PDF_MAX_QUESTIONS;
  const send = () => void run(async () => {
    const job = await api.createPdf({ topicIds: picked.map((k) => k.path.topic.id), answerKey, workSpace });
    kv.set('booklet', { id: job.id, count: job.count, createdAt: job.createdAt });
    void refreshMe().catch(failCode);
    router.push({ pathname: '/booklet/[id]', params: { id: job.id, n: job.count } });
  }, (code) => {
    if (code !== 'quota_pdf') return false;
    router.push({ pathname: '/limit', params: { kind: 'pdf' } });
    return true;
  });

  const reopen = last && (() => router.push({ pathname: '/booklet/[id]', params: { id: last.id, n: last.count, from: 'pdf' } }));
  if (!topics.length)
    return <Screen tabs><StateView title={t('pdf.empty.title')} body={t('pdf.empty.body')} tone="later" main={{ label: t('read.next'), onPress: capture }} others={reopen ? [{ label: t('pdf.last'), onPress: reopen }] : []} /></Screen>;
  const all = topics.every((k) => chosen.includes(k.path.topic.id));
  /** Hepsi seçiliyse seçimi kaldırır, değilse kalanları da seçer. */
  const choose = (list: typeof topics, off: boolean) => {
    const ids = list.map((k) => k.path.topic.id);
    setChosen([...chosen.filter((id) => !ids.includes(id)), ...(off ? [] : ids)]);
  };
  return (
    <Screen tabs footer={<>
      <ErrorText text={tooMany ? t('pdf.max', { n: PDF_MAX_QUESTIONS }) : error} />
      <Txt size={15} color={C.soft} style={styles.to}>{t('pdf.to', { email: me?.email ?? '' })}</Txt>
      <Button label={n ? t('pdf.send', { n }) : t('pdf.choose')} onPress={send} busy={busy} disabled={!n || tooMany} />
    </>}>
      <Head size={32} style={styles.title}>{t('pdf.title')}</Head>
      {last && reopen && <Rows style={styles.last}><SettingRow label={t('pdf.last')} value={t('pdf.last.value', { n: last.count, date: phrases.full(last.createdAt) })} onPress={reopen} /></Rows>}
      <View style={styles.head}>
        <Txt size={15} color={C.soft} style={styles.fill}>{t('pdf.count', { topics: topics.length, n: topics.reduce((a, k) => a + k.open, 0) })}</Txt>
        <TextLink label={t(all ? 'pdf.none' : 'pdf.all')} onPress={() => choose(topics, all)} />
      </View>
      {subjects.map((s) => {
        const whole = s.topics.every((k) => chosen.includes(k.path.topic.id));
        return (
          <Card key={s.id} style={styles.list}>
            {subjects.length > 1 && (
              <View style={styles.subject}>
                <Txt weight={700} accessibilityRole="header" style={styles.fill}>{s.label}</Txt>
                {s.topics.length > 1 && <TextLink label={t(whole ? 'pdf.none' : 'pdf.all')} about={s.label} onPress={() => choose(s.topics, whole)} />}
              </View>
            )}
            {s.topics.map(({ path, open }) => {
              const id = path.topic.id;
              const on = chosen.includes(id);
              return (
                <PickRow key={id} height={50} radio={false} selected={on} onPress={() => setChosen(on ? chosen.filter((x) => x !== id) : [...chosen, id])} label={`${path.topic.name}, ${t('pdf.questions', { n: open })}`}>
                  <Txt size={17} weight={600} style={styles.fill}>{path.topic.name}</Txt>
                  <Txt size={15} color={C.soft}>{t('pdf.questions', { n: open })}</Txt>
                </PickRow>
              );
            })}
          </Card>
        );
      })}
      <Rows>
        <SwitchRow label={t('pdf.key')} value={answerKey} onChange={setAnswerKey} />
        <SwitchRow label={t('pdf.space')} value={workSpace} onChange={setWorkSpace} />
      </Rows>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 7 },
  last: { marginTop: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12, marginHorizontal: 4 },
  list: { marginBottom: 12, paddingVertical: 6, paddingHorizontal: 20 },
  subject: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  fill: { flex: 1 },
  to: { marginHorizontal: 4, marginBottom: 6 },
});
