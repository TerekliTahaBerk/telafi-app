import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { manageSubscription } from '@/data/purchases';
import { deleteAccount, useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { t } from '@/i18n';
import { C, EDGE } from '@/theme';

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
      {sure && <Txt weight={700} color={C.redText} accessibilityLiveRegion="assertive" style={styles.sure}>{t('delete.sure')}</Txt>}
      <Button kind="red" label={t(sure ? 'delete.second' : 'delete.first')} busy={busy} onPress={() => (sure ? void run(deleteAccount) : setSure(true))} />
      <LinkButton label={t('cancel')} onPress={() => router.back()} disabled={busy} />
    </>}>
      <BackLink label={t('tab.account')} onPress={() => router.back()} />
      <Head style={styles.title}>{t('delete.title')}</Head>
      <Lead style={styles.body}>{t('delete.body')}</Lead>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('delete.what')}</Txt>
      {gone.map((text) => <View key={text} style={styles.item}><Txt leading={1.45}>{text}</Txt></View>)}
      {plus && (
        <Bleed style={styles.plus}>
          <Txt leading={1.45}><Txt weight={700}>{t('delete.plus.title')}</Txt> {t('delete.plus.body')}</Txt>
        </Bleed>
      )}
      {plus && <LinkButton label={t('delete.manage')} onPress={() => void manageSubscription()} style={styles.link} />}
      {questions.length > 0 && <LinkButton label={t('delete.pdf')} onPress={() => router.dismissTo('/pdf')} style={plus ? undefined : styles.link} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  heading: { marginTop: 28, marginBottom: 4 },
  item: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  plus: { marginTop: 20, paddingVertical: 16, paddingHorizontal: EDGE, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  link: { marginTop: 12 },
  sure: { marginBottom: 6 },
});
