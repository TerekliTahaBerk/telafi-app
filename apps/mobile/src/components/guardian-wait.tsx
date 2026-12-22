import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { C } from '@/theme';
import { Card } from './card';
import { Icon } from './icon';
import { Spinner } from './motion';
import { Head, Lead, Txt } from './txt';

const DOT = 30;

/** Mail gitti, onay bekleniyor, soru çekmeye hazır: onay beklerken nerede olunduğu. */
export function GuardianWait({ email, children }: { email: string; children?: ReactNode }) {
  const steps = [
    { title: t('guardian.step.sent'), body: email, mark: <View style={[styles.dot, styles.done]}><Icon name="check" size={18} width={3} color={C.onText} /></View>, quiet: false },
    { title: t('guardian.step.wait'), body: t('guardian.step.wait.body'), mark: <Spinner size={DOT} />, quiet: false },
    { title: t('guardian.step.ready'), body: t('guardian.step.ready.body'), mark: <View style={[styles.dot, styles.later]} />, quiet: true },
  ];
  return (
    <>
      <Head style={styles.title}>{t('guardian.wait.title')}</Head>
      <Lead style={styles.body}>{t('guardian.wait.body')}</Lead>
      <Card style={styles.steps}>
        {steps.map(({ title, body, mark, quiet }, i) => (
          <View key={title} accessible style={[styles.step, i === steps.length - 1 && styles.last]}>
            {i < steps.length - 1 && <View style={styles.line} />}
            {mark}
            <View style={styles.text}>
              <Txt size={18} weight={700} color={quiet ? C.soft : C.text}>{title}</Txt>
              <Txt size={15} leading={1.4} color={C.soft}>{body}</Txt>
            </View>
          </View>
        ))}
      </Card>
      {children}
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  steps: { marginTop: 28, paddingVertical: 24, paddingHorizontal: 20 },
  step: { flexDirection: 'row', gap: 16, minHeight: 76 },
  last: { minHeight: 40 },
  line: { position: 'absolute', start: DOT / 2 - 1, top: DOT + 6, bottom: 6, width: 2, backgroundColor: C.step },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: C.text },
  later: { backgroundColor: C.later },
  text: { flex: 1, gap: 3, paddingTop: 3, paddingBottom: 6 },
});
