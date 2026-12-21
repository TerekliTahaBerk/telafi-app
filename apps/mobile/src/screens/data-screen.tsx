import { useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { SettingRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { pageUrl } from '@/data/api';
import { exportMyData } from '@/data/files';
import { useAction } from '@/hooks/use-action';
import { useT } from '@/i18n';
import { C } from '@/theme';

export function DataScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const { run, busy, error } = useAction();
  return (
    <Screen footer={<>
      <Txt size={15} leading={1.4} color={C.muted} style={styles.note}>{t(busy ? 'data.export.busy' : 'data.export.body')}</Txt>
      <ErrorText text={error} />
      <Button label={t('data.export')} busy={busy} onPress={() => void run(exportMyData)} />
    </>}>
      <BackLink onPress={() => router.back()} />
      <Head size={32} style={styles.title}>{t('data.title')}</Head>
      <View style={styles.rows}>
        {(['notice', 'privacy', 'terms'] as const).map((p) => <SettingRow key={p} label={t(`data.${p}`)} onPress={() => void openBrowserAsync(pageUrl(p, locale))} />)}
        <SettingRow label={t('account.delete')} danger onPress={() => router.push('/delete-account')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ title: { marginTop: 4 }, rows: { marginTop: 20 }, note: { marginBottom: 6 } });
