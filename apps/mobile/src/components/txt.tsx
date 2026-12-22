import { type ColorValue, StyleSheet, Text, type TextProps } from 'react-native';
import { C, FONT, type Weight } from '@/theme';

export type TxtProps = TextProps & {
  size?: number;
  weight?: Weight;
  color?: ColorValue;
  /** Satır yüksekliği, yazı boyunun katı olarak. */
  leading?: number;
  center?: boolean;
};

export function Txt({ size = 16, weight = 400, color = C.text, leading, center, style, ...rest }: TxtProps) {
  return <Text maxFontSizeMultiplier={2} {...rest} style={[styles.text, { fontFamily: FONT[weight], fontSize: size, color }, leading ? { lineHeight: size * leading } : null, center && styles.center, style]} />;
}

/** Satır aralığı dar olduğu için ilk satırdaki İ, Ö, Ü noktaları kutunun üstünde kalıp kesilir; pay yazıyı kaydırmadan yer açar. */
export function Head({ size = 36, color = C.text, leading = 1.08, center, style, ...rest }: TxtProps) {
  const room = Math.ceil(size * 0.15);
  const top = StyleSheet.flatten(style)?.marginTop;
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} {...rest} style={[styles.text, styles.head, { letterSpacing: size * -0.02, fontSize: size, lineHeight: size * leading, color }, center && styles.center, style, { paddingTop: room, marginTop: (typeof top === 'number' ? top : 0) - room }]} />;
}

export const Lead = (p: TxtProps) => <Txt size={17} leading={1.45} color={C.soft} {...p} />;

/** Kartın dışındaki bölüm başlığı. */
export const Title = ({ style, ...p }: TxtProps) => <Txt size={17} weight={700} accessibilityRole="header" {...p} style={[styles.title, style]} />;

const styles = StyleSheet.create({
  /** Hizalama yazılmazsa iOS telefonun diline bakar ve Arapça telefonda Türkçe yazıyı sağa yaslar. */
  text: { textAlign: 'left' },
  head: { fontFamily: FONT.head },
  center: { textAlign: 'center' },
  title: { marginTop: 26, marginBottom: 10 },
});
