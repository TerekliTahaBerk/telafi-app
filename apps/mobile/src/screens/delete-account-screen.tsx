import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { Rows } from '@/components/card';
import { ErrorText } from '@/components/field';
import { Screen } from '@/components/screen';
import { Head, Lead, Title, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { manageSubscription } from '@/data/purchases';
import { deleteAccount, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { C } from '@/theme';

/** İki adım: önce ne silineceği okunur, sonra ayrıca onaylanır. */
export function DeleteAccountScreen() {
  const router = useRouter();
  const plus = useMe()?.plan === 'plus';
  const { questions } = useNotebook();
  const [sure, setSure] = useState(false);
  const { run, busy, error } = useAction();
  const gone = [...(questions.length ? [t('delete.1', { n: questions.length })] : []), t('delete.2'), t('delete.3'), t('delete.4')];
  return (
    <Screen footer={<>
      <ErrorText text={error} />
      {sure && <Txt weight={700} color={C.dangerText} accessibilityLiveRegion="assertive" style={styles.sure}>{t('delete.sure')}</Txt>}
      <Button kind="danger" label={t(sure ? 'delete.second' : 'delete.first')} busy={busy} onPress={() => (sure ? void run(deleteAccount) : setSure(true))} />
      <LinkButton label={t('cancel')} onPress={() => router.back()} disabled={busy} />
    </>}>
      <BackLink label={t('tab.account')} onPress={() => router.back()} />
      <Head style={styles.title}>{t('delete.title')}</Head>
      <Lead style={styles.body}>{t('delete.body')}</Lead>
      <Title>{t('delete.what')}</Title>
      <Rows>{gone.map((text) => <Txt key={text} leading={1.45} color={C.body} style={styles.item}>{text}</Txt>)}</Rows>
      {plus && (
        <Txt leading={1.45} color={C.dangerBody} style={styles.plus}><Txt weight={700} color={C.dangerText}>{t('delete.plus.title')}</Txt> {t('delete.plus.body')}</Txt>
      )}
      {plus && <LinkButton label={t('delete.manage')} onPress={() => void manageSubscription()} style={styles.link} />}
      {questions.length > 0 && <LinkButton label={t('delete.pdf')} onPress={() => router.dismissTo('/pdf')} style={plus ? undefined : styles.link} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  item: { paddingVertical: 14 },
  plus: { marginTop: 12, paddingVertical: 16, paddingHorizontal: 20, borderRadius: 28, overflow: 'hidden', backgroundColor: C.dangerCard },
  link: { marginTop: 8 },
  sure: { marginBottom: 6 },
});
