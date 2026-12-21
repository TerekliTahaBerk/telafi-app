import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { manageSubscription } from '@/data/purchases';
import { deleteAccount, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C } from '@/theme';

/** İki adım: önce ne silineceği okunur, sonra ayrıca onaylanır. */
export function DeleteAccountScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const [sure, setSure] = useState(false);
  const { run, busy, error } = useAction();
  const plus = me?.plan === 'plus';
  return (
    <Screen footer={<>
      <ErrorText text={error} />
      {sure && <Txt weight={700} color={C.redText} accessibilityLiveRegion="assertive" style={styles.sure}>{t('delete.sure')}</Txt>}
      <Button label={t(sure ? 'delete.second' : 'delete.first')} busy={busy} style={styles.danger} onPress={() => (sure ? void run(deleteAccount) : setSure(true))} />
      <LinkButton label={t('cancel')} onPress={() => router.back()} disabled={busy} />
    </>}>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('delete.title')}</Head>
      <View style={styles.list}>
        {(['delete.1', 'delete.2', 'delete.3'] as const).map((k) => <View key={k} style={styles.item}><Txt leading={1.45}>{t(k)}</Txt></View>)}
        {plus && <View style={styles.item}><Txt leading={1.45} weight={600}>{t('delete.plus')}</Txt></View>}
      </View>
      {plus && <LinkButton label={t('delete.manage')} onPress={() => void manageSubscription()} />}
      <LinkButton label={t('data.export')} onPress={() => router.push('/data')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  list: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.line },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  sure: { marginBottom: 6 },
  danger: { backgroundColor: C.redText },
});
