import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { useT } from '@/i18n';
import { textStart } from '@/lib/direction';
import { C, FONT } from '@/theme';
import { Txt } from './txt';

type Props = Omit<TextInputProps, 'ref'> & { label: string; error?: string | null; height?: number };

export function Field({ label, error, height = 56, style, ...input }: Props) {
  const { locale } = useT();
  return (
    <View style={styles.box}>
      <Txt weight={600}>{label}</Txt>
      <TextInput
        accessibilityLabel={label} accessibilityHint={error ?? undefined} placeholderTextColor={C.muted} maxFontSizeMultiplier={2}
        {...input} style={[styles.input, textStart(locale), { minHeight: height }, !!error && styles.wrong, style]}
      />
      <ErrorText text={error} />
    </View>
  );
}

export function ErrorText({ text }: { text?: string | null }) {
  if (!text) return null;
  return <Txt accessibilityRole="alert" accessibilityLiveRegion="assertive" size={15} leading={1.4} weight={600} color={C.redText}>{text}</Txt>;
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  input: { paddingHorizontal: 14, borderWidth: 1, borderColor: C.border, borderRadius: 6, fontFamily: FONT[400], fontSize: 17, color: C.ink, backgroundColor: C.white },
  wrong: { borderColor: C.red, borderWidth: 2 },
});
