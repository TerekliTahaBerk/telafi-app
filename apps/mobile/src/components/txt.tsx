import type { Locale } from '@telafi/shared';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { useT } from '@/i18n';
import { C, FONT, type Weight } from '@/theme';

type Props = TextProps & {
  size?: number;
  weight?: Weight;
  color?: string;
  /** Satır yüksekliği, yazı boyunun katı olarak. */
  leading?: number;
  center?: boolean;
};

/** Figtree ile Bricolage'da Arap ve Kiril harfleri yok; o dillerde telefonun kendi yazı tipi kullanılır. */
const systemFont = (locale: Locale) => locale === 'ar' || locale === 'ru';

export function Txt({ size = 16, weight = 400, color = C.ink, leading, center, style, ...rest }: Props) {
  const { locale } = useT();
  const font: TextStyle = systemFont(locale) ? { fontWeight: `${weight}` } : { fontFamily: FONT[weight] };
  return <Text maxFontSizeMultiplier={2} {...rest} style={[font, { fontSize: size, color }, leading ? { lineHeight: size * leading } : null, center && styles.center, style]} />;
}

/** Satır aralığı dar olduğu için ilk satırdaki İ, Ö, Ü noktaları kutunun üstünde kalıp kesilir; pay yazıyı kaydırmadan yer açar. */
export function Head({ size = 36, color = C.ink, leading = 1.08, center, style, ...rest }: Props) {
  const { locale } = useT();
  const font: TextStyle = systemFont(locale) ? { fontWeight: '700' } : { fontFamily: FONT.head, letterSpacing: size * -0.02 };
  const line = size * (locale === 'ar' ? Math.max(leading, 1.35) : leading);
  const room = Math.ceil(size * 0.15);
  const top = StyleSheet.flatten(style)?.marginTop;
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} {...rest} style={[font, { fontSize: size, lineHeight: line, color }, center && styles.center, style, { paddingTop: room, marginTop: (typeof top === 'number' ? top : 0) - room }]} />;
}

export const Lead = (p: Props) => <Txt size={17} leading={1.45} color={C.muted} {...p} />;

/** Sarı fosforlu kalemle çizilmiş cümle. */
export const Marked = ({ children }: { children: React.ReactNode }) => <Text style={styles.marked}>{children}</Text>;

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  marked: { backgroundColor: C.yellow },
});
