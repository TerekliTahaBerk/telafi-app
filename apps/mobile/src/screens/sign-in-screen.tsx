import { zEmail } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText, Field } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { api, pageUrl } from '@/data/api';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C } from '@/theme';

export function SignInScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const [email, setEmail] = useState('');
  const [invalid, setInvalid] = useState(false);
  const { run, busy, error } = useAction();

  const send = () => {
    const parsed = zEmail.safeParse(email);
    setInvalid(!parsed.success);
    if (!parsed.success) return;
    void run(async () => {
      await api.sendCode(parsed.data, locale);
      router.push({ pathname: '/code', params: { email: parsed.data } });
    });
  };

  const link = (page: 'terms' | 'notice') => (
    <Text key={page} accessibilityRole="link" style={styles.link} onPress={() => void openBrowserAsync(pageUrl(page, locale))}>{t(`signin.legal.${page}`)}</Text>
  );
  const legal = t('signin.legal').split(/(\{terms\}|\{notice\})/).map((p) => (p === '{terms}' ? link('terms') : p === '{notice}' ? link('notice') : p));

  return (
    <Screen footer={<Button label={t('signin.send')} onPress={send} busy={busy} />}>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('signin.title')}</Head>
      <Lead style={styles.body}>{t('signin.body')}</Lead>
      <Field
        label={t('signin.label')} placeholder={t('signin.placeholder')} value={email} onChangeText={(v) => { setEmail(v); setInvalid(false); }}
        error={invalid ? t('signin.invalid') : null} keyboardType="email-address" textContentType="emailAddress" autoComplete="email" autoCapitalize="none" autoCorrect={false}
        returnKeyType="send" onSubmitEditing={send} autoFocus
      />
      <Txt size={14} leading={1.5} color={C.muted} style={styles.legal}>{legal}</Txt>
      <ErrorText text={error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14, marginBottom: 28 },
  legal: { marginTop: 16, marginBottom: 12 },
  link: { textDecorationLine: 'underline', color: C.blue },
});
