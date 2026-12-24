import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { lightDelay } from '@/lib/motion';
import { C, layer } from '@/theme';
import { Glow } from './glow';
import { Light } from './motion';
import { Txt } from './txt';

const TONES = {
  open: { borderColor: C.openRing, backgroundColor: C.open },
  made: { borderColor: C.made, backgroundColor: C.made },
  /** Metin renginde: amblem, zaman çizgisinin ilk durağı. */
  text: { borderColor: C.text, backgroundColor: C.text },
  fresh: { borderColor: C.openRing, backgroundColor: C.fresh, boxShadow: [layer(C.freshGap, { spread: 2 }), layer(C.freshHalo, { spread: 4 })] },
  used: { borderColor: C.used, backgroundColor: C.used },
  next: { borderColor: C.nextRing, backgroundColor: C.next },
  later: { borderColor: C.later, backgroundColor: C.later },
  wrong: { borderColor: C.wrong, backgroundColor: C.wrong },
  passed: { borderColor: C.passed, backgroundColor: C.passed },
};
export type Tone = keyof typeof TONES;

type DotProps = { size: number; tone: Tone; border?: number; glow?: boolean; /** Bu kadar beklendikten sonra yuvarlak açıktan doluya geçer. */ light?: number };
export function Dot({ size, tone, border = 2, glow = true, light }: DotProps) {
  const box = { width: size, height: size };
  const face = <View style={[box, { borderRadius: size / 2, borderWidth: border }, TONES[tone]]} />;
  if (tone !== 'made') return face;
  const lit = <>{glow && <Glow size={size} />}{face}</>;
  if (light === undefined) return <View style={box}>{lit}</View>;
  return <View style={box}><Dot size={size} tone="open" border={border} /><Light delay={light} style={StyleSheet.absoluteFill}>{lit}</Light></View>;
}

type CirclesProps = { filled: number; open: number; size?: number; gap?: number; max?: number; /** Verilirse yuvarlaklar bu kadar sütuna yayılır. */ columns?: number; light?: boolean };
/** Bir yuvarlak bir soru: önce dolular, sonra açıklar. Çok uzun konularda kalan sayı yazılır. */
export function Circles({ filled, open, size = 10, gap = 4, max = 26, columns, light }: CirclesProps) {
  const total = filled + open;
  // Sınır aşılınca dolu ve açık oranı korunur.
  const shown = Math.min(total, max);
  const shownFilled = total > max ? Math.round((filled / total) * max) : filled;
  const dots = Array.from({ length: shown }, (_, i) => <Dot key={i} size={size} tone={i < shownFilled ? 'made' : 'open'} light={light ? lightDelay(i) : undefined} />);
  const more = total > max && <Txt size={14} weight={600} color={C.soft}>+{total - max}</Txt>;
  return (
    <View accessible accessibilityLabel={t('circles.label', { filled, open })} style={columns ? { gap } : [styles.row, { gap }]}>
      {columns ? <Spread columns={columns} size={size} gap={gap}>{dots}</Spread> : dots}
      {more}
    </View>
  );
}

/** Yuvarlakları eşit aralıklı sütunlara dizer; eksik kalan son satır da sütunlara uyar. */
export function Spread({ columns, size, gap, children }: { columns: number; size: number; gap: number; children: ReactNode[] }) {
  return (
    <View style={{ gap }}>
      {Array.from({ length: Math.ceil(children.length / columns) }, (_, r) => {
        const row = children.slice(r * columns, (r + 1) * columns);
        return <View key={r} style={styles.spread}>{row}{Array.from({ length: columns - row.length }, (_, i) => <View key={`bos${i}`} style={{ width: size }} />)}</View>;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  spread: { flexDirection: 'row', justifyContent: 'space-between' },
});
