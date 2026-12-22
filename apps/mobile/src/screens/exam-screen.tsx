import { EXAMS, type Exam, TRACKS } from '@telafi/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Chip, Choice } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Head, Title, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { C } from '@/theme';

export function ExamScreen({ onDone, onBack }: { onDone?: () => void; onBack: () => void }) {
  const me = useMe();
  const [exam, setExam] = useState<Exam | null>(me?.exam ?? null);
  const [track, setTrack] = useState<string | null>(me?.track ?? null);
  const { run, busy, error } = useAction();

  const choose = (e: Exam) => { if (e !== exam) { setExam(e); setTrack(null); } };
  const save = () => void run(async () => {
    setMe(await api.updateMe({ exam: exam!, track }));
    onDone?.();
  });

  return (
    <Screen footer={<><ErrorText text={error} /><Button label={t('continue')} onPress={save} busy={busy} disabled={!exam || !track} /></>}>
      <BackLink onPress={onBack} />
      <Head size={34} style={styles.title}>{t('exam.title')}</Head>
      <View style={styles.list} accessibilityRole="radiogroup">
        {EXAMS.map((e) => (
          <Choice key={e} height={74} selected={e === exam} onPress={() => choose(e)} label={`${e}, ${t(`exam.${e}`)}`}>
            <Head size={27} accessibilityRole="text" style={styles.name}>{e}</Head>
            <Txt color={C.soft} style={styles.shrink}>{t(`exam.${e}`)}</Txt>
          </Choice>
        ))}
      </View>
      {exam && (
        <>
          <Title style={styles.heading}>{t(`track.of.${exam}`)}</Title>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {TRACKS[exam].map((k) => <Chip key={k} label={t(`track.${k}`)} on={k === track} onPress={() => setTrack(k)} />)}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 24, gap: 8 },
  name: { minWidth: 82 },
  shrink: { flexShrink: 1 },
  heading: { marginHorizontal: 4, marginBottom: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
