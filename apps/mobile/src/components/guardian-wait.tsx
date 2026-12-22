import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { C } from '@/theme';
import { Spinner } from './motion';
import { Head, Lead, Txt } from './txt';

const DOT = 30;

/** Mail gitti, onay bekleniyor, soru çekmeye hazır: onay beklerken nerede olunduğu. */
export function GuardianWait({ email, children }: { email: string; children?: ReactNode }) {
  const steps = [
    { title: t('guardian.step.sent'), body: email, mark: <View style={[styles.dot, styles.done]} />, quiet: false },
    { title: t('guardian.step.wait'), body: t('guardian.step.wait.body'), mark: <Spinner size={DOT} />, quiet: false },
    { title: t('guardian.step.ready'), body: t('guardian.step.ready.body'), mark: <View style={[styles.dot, styles.later]} />, quiet: true },
  ];
  return (
    <>
      <Head style={styles.title}>{t('guardian.wait.title')}</Head>
      <Lead style={styles.body}>{t('guardian.wait.body')}</Lead>
      <View style={styles.steps}>
        {steps.map(({ title, body, mark, quiet }, i) => (
          <View key={title} accessible style={styles.step}>
            {i < steps.length - 1 && <View style={styles.line} />}
            {mark}
            <View style={styles.text}>
              <Txt size={18} weight={700} color={quiet ? C.muted : C.ink}>{title}</Txt>
              <Txt size={15} leading={1.4} color={C.muted}>{body}</Txt>
            </View>
          </View>
        ))}
      </View>
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  steps: { marginTop: 32 },
  step: { flexDirection: 'row', gap: 16, minHeight: 74 },
  line: { position: 'absolute', start: DOT / 2 - 1, top: DOT, bottom: 0, width: 2, backgroundColor: C.line },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
  done: { borderColor: C.ink, backgroundColor: C.ink },
  later: { borderColor: C.faint, backgroundColor: C.white },
  text: { flex: 1, gap: 3, paddingTop: 3, paddingBottom: 14 },
});
