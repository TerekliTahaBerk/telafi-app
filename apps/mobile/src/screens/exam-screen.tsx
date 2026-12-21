import { EXAMS, type Exam, TRACKS } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { ChoiceRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C } from '@/theme';

export function ExamScreen({ onboarding }: { onboarding?: boolean }) {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const [exam, setExam] = useState<Exam | null>(me?.exam ?? null);
  const [track, setTrack] = useState<string | null>(me?.track ?? null);
  const { run, busy, error } = useAction();

  const choose = (e: Exam) => { if (e !== exam) { setExam(e); setTrack(null); } };
  const save = () => void run(async () => {
    // Kayıtta sınav seçilince kök düzen defteri açar.
    setMe(await api.updateMe({ exam: exam!, track }));
    if (!onboarding) router.back();
  });

  return (
    <Screen footer={<><ErrorText text={error} /><Button label={t('continue')} onPress={save} busy={busy} disabled={!exam || !track} /></>}>
      <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/onboarding/birth-year'))} />
      <Head size={34} style={styles.title}>{t('exam.title')}</Head>
      <Bleed style={styles.list}>
        <View accessibilityRole="radiogroup">
          {EXAMS.map((e, i) => (
            <ChoiceRow key={e} index={i} height={84} selected={e === exam} onPress={() => choose(e)} label={`${e}, ${t(`exam.${e}`)}`}>
              <Head size={28} accessibilityRole="text" style={styles.name}>{e}</Head>
              <Txt color={C.muted} style={styles.shrink}>{t(`exam.${e}`)}</Txt>
            </ChoiceRow>
          ))}
        </View>
      </Bleed>
      {exam && (
        <>
          <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t(`track.of.${exam}`)}</Txt>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {TRACKS[exam].map((k) => {
              const on = k === track;
              return (
                <Pressable key={k} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => setTrack(k)} style={[styles.chip, on && styles.chipOn]}>
                  <Txt weight={600} color={on ? C.white : C.ink}>{t(`track.${k}`)}</Txt>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.pinkLine },
  name: { minWidth: 82 },
  shrink: { flexShrink: 1 },
  heading: { marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderWidth: 2, borderColor: C.border, borderRadius: 22 },
  chipOn: { borderColor: C.ink, backgroundColor: C.ink },
});
