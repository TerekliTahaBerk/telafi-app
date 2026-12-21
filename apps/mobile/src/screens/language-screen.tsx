import { LOCALES } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { BackLink } from '@/components/buttons';
import { ChoiceRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { refreshMe } from '@/data/session';
import { setLocale, useT } from '@/i18n';
import { LANGUAGE_NAMES } from '@/lib/languages';
import { C } from '@/theme';

export function LanguageScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('language.title')}</Head>
      <Lead style={styles.body}>{t('language.body')}</Lead>
      <Bleed style={styles.list}>
        <View accessibilityRole="radiogroup">
          {LOCALES.map((l, i) => (
            <ChoiceRow key={l} index={i} height={64} selected={l === locale} label={LANGUAGE_NAMES[l]} onPress={() => { if (l !== locale) void setLocale(l).then(refreshMe).catch(() => {}); }}>
              <Txt size={18} weight={600}>{LANGUAGE_NAMES[l]}</Txt>
            </ChoiceRow>
          ))}
        </View>
      </Bleed>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  list: { marginTop: 26, borderTopWidth: 1, borderTopColor: C.pinkLine },
});
