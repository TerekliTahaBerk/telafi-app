import { PDF_MAX_QUESTIONS } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Icon } from '@/components/icon';
import { ChoiceRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { useNotebook } from '@/data/notebook';
import { refreshMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useCapture } from '@/hooks/use-capture';
import { useT } from '@/i18n';
import { topicSummaries } from '@/lib/notebook';
import { C } from '@/theme';

export function PdfScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { questions } = useNotebook();
  // Kitapçığa yalnızca telafi bekleyen sorular girer.
  const topics = useMemo(() => topicSummaries(questions).filter((k) => k.open > 0), [questions]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [answerKey, setAnswerKey] = useState(true);
  const [workSpace, setWorkSpace] = useState(true);
  const { run, busy, error } = useAction();
  const capture = useCapture();

  const picked = topics.filter((k) => chosen.includes(k.path.topic.id));
  const n = picked.reduce((a, k) => a + k.open, 0);
  const tooMany = n > PDF_MAX_QUESTIONS;
  const send = () => void run(async () => {
    const job = await api.createPdf({ topicIds: picked.map((k) => k.path.topic.id), answerKey, workSpace });
    void refreshMe().catch(() => {});
    router.push({ pathname: '/booklet/[id]', params: { id: job.id, n: job.count } });
  }, (code) => {
    if (code !== 'quota_pdf') return false;
    router.push({ pathname: '/limit', params: { kind: 'pdf' } });
    return true;
  });

  if (!topics.length)
    return <Screen tabs><StateView title={t('pdf.empty.title')} body={t('pdf.empty.body')} tone="faint" main={{ label: t('read.next'), onPress: capture }} /></Screen>;
  return (
    <Screen tabs footer={<>
      <ErrorText text={tooMany ? t('pdf.max', { n: PDF_MAX_QUESTIONS }) : error} />
      <Txt size={15} color={C.muted} style={styles.to}>{t('pdf.to', { email: me?.email ?? '' })}</Txt>
      <Button label={n ? t('pdf.send', { n }) : t('pdf.choose')} onPress={send} busy={busy} disabled={!n || tooMany} />
    </>}>
      <Head size={32} style={styles.title}>{t('pdf.title')}</Head>
      <Bleed style={styles.list}>
        {topics.map(({ path, open }, i) => {
          const id = path.topic.id;
          const on = chosen.includes(id);
          return (
            <ChoiceRow key={id} index={i} height={56} dot={24} radio={false} selected={on} onPress={() => setChosen(on ? chosen.filter((x) => x !== id) : [...chosen, id])} label={`${path.topic.name}, ${t('pdf.questions', { n: open })}`}>
              <Txt size={17} weight={600} style={styles.fill}>{path.topic.name}</Txt>
              <Txt size={15} color={C.muted}>{t('pdf.questions', { n: open })}</Txt>
            </ChoiceRow>
          );
        })}
      </Bleed>
      <View style={styles.toggles}>
        <Check label={t('pdf.key')} value={answerKey} onChange={setAnswerKey} />
        <Check label={t('pdf.space')} value={workSpace} onChange={setWorkSpace} />
      </View>
    </Screen>
  );
}

function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.check}>
      <Txt weight={600} style={styles.fill}>{label}</Txt>
      <View style={[styles.box, value && styles.boxOn]}>{value && <Icon name="check" size={18} width={3} color={C.white} />}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 7 },
  list: { marginTop: 20, borderTopWidth: 1, borderTopColor: C.pinkLine },
  fill: { flex: 1 },
  toggles: { marginTop: 14 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  box: { width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.blue, borderColor: C.blue },
  to: { marginBottom: 6 },
});
