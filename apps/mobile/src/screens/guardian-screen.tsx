import { zEmail } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { Field } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { nextStep } from '@/lib/access';
import { C } from '@/theme';

const SEES = ['guardian.sees.1', 'guardian.sees.2', 'guardian.sees.3'] as const;

export function GuardianScreen({ onboarding }: { onboarding?: boolean }) {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const [email, setEmail] = useState(me?.guardian.email ?? '');
  const [invalid, setInvalid] = useState(false);
  const { run, busy, error } = useAction();

  const send = () => {
    const parsed = zEmail.safeParse(email);
    setInvalid(!parsed.success);
    if (!parsed.success) return;
    void run(async () => {
      const next = await api.guardian(parsed.data);
      setMe(next);
      if (onboarding) router.push(nextStep(next) ?? '/onboarding/exam');
      else router.back();
    });
  };

  return (
    <Screen footer={<Button label={t('guardian.send')} onPress={send} busy={busy} />}>
      <BackLink onPress={() => (router.canGoBack() ? router.back() : router.replace('/onboarding/birth-year'))} />
      <Head style={styles.title}>{t('guardian.title')}</Head>
      <Lead style={styles.body}>{t('guardian.body')}</Lead>
      <Field
        label={t('guardian.label')} placeholder={t('guardian.placeholder')} value={email} onChangeText={(v) => { setEmail(v); setInvalid(false); }}
        error={invalid ? t('signin.invalid') : error} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="off" returnKeyType="send" onSubmitEditing={send}
      />
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('guardian.sees')}</Txt>
      {SEES.map((k) => <View key={k} style={styles.item}><Txt leading={1.45}>{t(k)}</Txt></View>)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14, marginBottom: 28 },
  heading: { marginTop: 32, marginBottom: 4 },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
});
