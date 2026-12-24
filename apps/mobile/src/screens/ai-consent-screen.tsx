import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { Rows } from '@/components/card';
import { ErrorText } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { captureRoute, writeRoute } from '@/lib/access';
import { C } from '@/theme';

export function AiConsentScreen() {
  const router = useRouter();
  const me = useMe();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { run, busy, error } = useAction();
  const granted = !!me?.aiConsent;

  const set = (value: boolean) => void run(async () => {
    const next = await api.aiConsent(value);
    setMe(next);
    if (from === 'account' || !value) router.back();
    else router.replace(captureRoute(next, 0));
  });

  return (
    <Screen footer={<>
      <ErrorText text={error} />
      {granted
        ? <Button label={t('ai.revoke')} onPress={() => set(false)} busy={busy} />
        : <>
            <Button label={t('ai.allow')} onPress={() => set(true)} busy={busy} />
            {me && from !== 'account' && <LinkButton label={t('ai.write')} onPress={() => router.replace(writeRoute(me, 0))} />}
            <LinkButton label={t('ai.later')} onPress={() => router.back()} />
          </>}
    </>}>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('ai.title')}</Head>
      <Rows style={styles.list}>
        {(['ai.what', 'ai.who', 'ai.why'] as const).map((k) => (
          <Txt key={k} leading={1.45} color={C.body} style={styles.item}><Txt weight={700}>{t(k)}</Txt>{'\n'}{t(`${k}.body`)}</Txt>
        ))}
      </Rows>
      <Txt leading={1.45} color={C.soft} style={styles.note}>{t(granted ? 'ai.granted' : 'ai.note')}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 24 },
  item: { paddingVertical: 14 },
  note: { marginTop: 18, marginHorizontal: 4 },
});
