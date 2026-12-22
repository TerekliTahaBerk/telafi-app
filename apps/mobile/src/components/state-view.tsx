import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { Button, LinkButton } from './buttons';
import { Dot, type Tone } from './circles';
import { LogoDots } from './motion';
import { Head, Lead } from './txt';

type Action = { label: string; onPress: () => void; busy?: boolean };

/** Boş, hata ve bekleme durumları tek kalıpta: bir satır yuvarlak, ne olduğu, ne yapılacağı. */
export function StateView({ title, body, tone = 'open', main, others = [], children }: {
  title: string; body?: string; tone?: Tone; main?: Action; others?: Action[]; children?: ReactNode;
}) {
  return (
    <View style={styles.fill}>
      <View accessibilityLiveRegion="polite" style={styles.body}>
        <View style={styles.dots} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {Array.from({ length: 5 }, (_, i) => <Dot key={i} size={22} tone={tone} />)}
        </View>
        <Head size={34}>{title}</Head>
        {body ? <Lead>{body}</Lead> : null}
        {children}
      </View>
      <View style={styles.actions}>
        {main && <Button label={main.label} onPress={main.onPress} busy={main.busy} />}
        {others.map((a) => <LinkButton key={a.label} label={a.label} onPress={a.onPress} disabled={a.busy} />)}
      </View>
    </View>
  );
}

export function Loading() {
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={styles.center}><LogoDots /></View>;
}

const styles = StyleSheet.create({
  fill: { flexGrow: 1, justifyContent: 'space-between' },
  body: { gap: 14, paddingTop: 48 },
  dots: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  actions: { paddingTop: 28, gap: 6 },
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', minHeight: 240 },
});
