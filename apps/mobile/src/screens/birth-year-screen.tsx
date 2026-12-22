import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Fade } from '@/components/fade';
import { Head, Lead } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, signOut, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { C, EDGE } from '@/theme';

const NOW = new Date().getFullYear();
const YEARS = Array.from({ length: 63 }, (_, i) => NOW - 8 - i);
const ROW = 58;
/** Liste, LGS'ye girenlerin en küçüğünden başlar; daha küçükler yukarıda. */
const FIRST_SHOWN = YEARS.indexOf(NOW - 13);

export function BirthYearScreen({ onDone }: { onDone: () => void }) {
  const me = useMe();
  const insets = useSafeAreaInsets();
  const [year, setYear] = useState(me?.birthYear ?? null);
  const { run, busy, code, error } = useAction();

  const save = () => void run(async () => {
    setMe(await api.updateMe({ birthYear: year! }));
    onDone();
  });

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 5, paddingBottom: Math.max(insets.bottom, 20) + 4 }]}>
      <View style={styles.pad}>
        <BackLink onPress={() => void signOut()} />
        <Head style={styles.title}>{t('age.title')}</Head>
        <Lead style={styles.body}>{t('age.body')}</Lead>
      </View>
      <View style={styles.list}>
        <ScrollView contentOffset={{ x: 0, y: ROW * FIRST_SHOWN }} showsVerticalScrollIndicator={false} contentContainerStyle={styles.years} accessibilityRole="radiogroup">
          {YEARS.map((y) => {
            const on = y === year;
            return (
              <Pressable key={y} accessibilityRole="radio" accessibilityState={{ selected: on }} accessibilityLabel={`${y}`} onPress={() => setYear(y)} style={({ pressed }) => [styles.year, on && styles.yearOn, pressed && styles.pressed]}>
                <Head size={on ? 30 : 23} color={on ? C.text : C.soft} center accessibilityRole="text" maxFontSizeMultiplier={1.2}>{y}</Head>
              </Pressable>
            );
          })}
        </ScrollView>
        <Fade edge="top" size={52} />
        <Fade edge="bottom" size={70} />
      </View>
      <View style={[styles.pad, styles.footer]}>
        <ErrorText text={code === 'not_editable' ? t('age.locked') : error} />
        <Button label={t('continue')} onPress={save} busy={busy} disabled={year === null} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ground },
  pad: { paddingHorizontal: EDGE },
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  list: { flex: 1, marginTop: 18 },
  years: { paddingVertical: 30, paddingHorizontal: EDGE, gap: 4 },
  year: { height: ROW - 4, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  yearOn: { backgroundColor: C.chosen },
  pressed: { opacity: 0.7 },
  footer: { paddingTop: 20, gap: 10 },
});
