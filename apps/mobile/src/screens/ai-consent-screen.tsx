import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { runQueue } from '@/data/queue';
import { setMe, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { captureRoute } from '@/lib/access';
import { C } from '@/theme';

export function AiConsentScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { run, busy, error } = useAction();
  const granted = !!me?.aiConsent;

  const set = (value: boolean) => void run(async () => {
    const next = await api.aiConsent(value);
    setMe(next);
    if (value) void runQueue(true);
    if (from === 'account' || !value) router.back();
    else router.replace(captureRoute(next, 0));
  });

  return (
    <Screen footer={<>
      <ErrorText text={error} />
      {granted
        ? <Button label={t('ai.revoke')} onPress={() => set(false)} busy={busy} />
        : <><Button label={t('ai.allow')} onPress={() => set(true)} busy={busy} /><LinkButton label={t('ai.later')} onPress={() => router.back()} /></>}
    </>}>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('ai.title')}</Head>
      <View style={styles.list}>
        {(['ai.what', 'ai.who', 'ai.why'] as const).map((k) => (
          <View key={k} style={styles.item}><Txt leading={1.45}><Txt weight={700}>{t(k)}</Txt> {t(`${k}.body`)}</Txt></View>
        ))}
      </View>
      <Txt leading={1.45} color={C.muted} style={styles.note}>{t(granted ? 'ai.granted' : 'ai.note')}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.line },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  note: { marginTop: 20 },
});
