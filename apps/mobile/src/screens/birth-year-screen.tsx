import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { ChoiceRow } from '@/components/rows';
import { Head, Lead, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, signOut, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { nextStep } from '@/lib/access';
import { C, EDGE } from '@/theme';

const NOW = new Date().getFullYear();
const YEARS = Array.from({ length: 63 }, (_, i) => NOW - 70 + i);
const ROW = 58;
/** Liste, sınava girenlerin çoğunun doğum yılını gösterecek yerden açılır. */
const FIRST_SHOWN = YEARS.indexOf(NOW - 20);

export function BirthYearScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const insets = useSafeAreaInsets();
  const [year, setYear] = useState(me?.birthYear ?? null);
  const { run, busy, code, error } = useAction();

  const save = () => void run(async () => {
    const next = await api.updateMe({ birthYear: year! });
    setMe(next);
    router.push(nextStep(next) ?? '/onboarding/exam');
  });

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 5, paddingBottom: Math.max(insets.bottom, 20) + 4 }]}>
      <View style={styles.pad}>
        <BackLink onPress={() => void signOut()} />
        <Head style={styles.title}>{t('age.title')}</Head>
        <Lead style={styles.body}>{t('age.body')}</Lead>
      </View>
      <ScrollView style={styles.list} contentOffset={{ x: 0, y: ROW * FIRST_SHOWN }} accessibilityRole="radiogroup">
        {YEARS.map((y, i) => (
          <ChoiceRow key={y} index={i} height={ROW} dot={26} selected={y === year} onPress={() => setYear(y)} label={`${y}`}>
            <Txt size={18} weight={600}>{y}</Txt>
          </ChoiceRow>
        ))}
      </ScrollView>
      <View style={[styles.pad, styles.footer]}>
        <ErrorText text={code === 'not_editable' ? t('age.locked') : error} />
        <Button label={t('continue')} onPress={save} busy={busy} disabled={year === null} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.white },
  pad: { paddingHorizontal: EDGE },
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  list: { flex: 1, marginTop: 26, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  footer: { paddingTop: 20, gap: 10 },
});
