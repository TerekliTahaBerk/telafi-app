import { CODE_MINUTES } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { ErrorText, Field } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { signIn } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C, FONT } from '@/theme';

const WAIT = 30;

export function CodeScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const { email } = useLocalSearchParams<{ email: string }>();
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(WAIT);
  const [resent, setResent] = useState(false);
  const verify = useAction();
  const resend = useAction();

  useEffect(() => {
    if (!wait) return;
    const id = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  // Oturum açılınca kök düzen sıradaki ekranı kendisi gösterir.
  const submit = () => { if (code.length >= 6) void verify.run(() => signIn(email, code)); };
  const again = () => void resend.run(async () => {
    await api.sendCode(email, locale);
    setCode('');
    setResent(true);
    setWait(WAIT);
    verify.clear();
  });

  return (
    <Screen footer={<Button label={t('continue')} onPress={submit} busy={verify.busy} disabled={code.length < 6} />}>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('code.title')}</Head>
      <Lead style={styles.body}>{t('code.body', { email, n: CODE_MINUTES })}</Lead>
      <Field
        label={t('code.label')} placeholder="000000" value={code} onChangeText={(v) => setCode(v.replace(/\D/g, ''))} error={verify.error}
        height={72} style={styles.input} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={12} autoFocus
        maxFontSizeMultiplier={1.2}
      />
      {wait > 0
        ? <Txt size={15} color={C.muted} center style={styles.wait}>{resent ? `${t('code.resent')} ` : ''}{t('code.wait', { n: wait })}</Txt>
        : <LinkButton label={t('code.resend')} onPress={again} disabled={resend.busy} style={styles.resend} />}
      <ErrorText text={resend.error} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14, marginBottom: 28 },
  input: { paddingHorizontal: 18, fontFamily: FONT.head, fontSize: 34, letterSpacing: 10, writingDirection: 'ltr' },
  wait: { marginTop: 26, minHeight: 34 },
  resend: { marginTop: 12 },
});
