import { StyleSheet, TextInput, type TextInputProps, View } from 'react-native';
import { useDark } from '@/data/appearance';
import { C, FONT } from '@/theme';
import { Txt } from './txt';

type Props = Omit<TextInputProps, 'ref'> & { label: string; error?: string | null; height?: number };

export function Field({ label, error, height = 58, style, ...input }: Props) {
  const dark = useDark();
  return (
    <View style={styles.box}>
      <Txt weight={600}>{label}</Txt>
      <TextInput
        accessibilityLabel={label} accessibilityHint={error ?? undefined} placeholderTextColor={C.soft} selectionColor={C.focus} keyboardAppearance={dark ? 'dark' : 'light'} maxFontSizeMultiplier={2}
        {...input} style={[styles.input, { minHeight: height, borderRadius: height / 2 }, !!error && styles.wrong, style]}
      />
      <ErrorText text={error} />
    </View>
  );
}

export function ErrorText({ text }: { text?: string | null }) {
  if (!text) return null;
  return <Txt accessibilityRole="alert" accessibilityLiveRegion="assertive" size={15} leading={1.4} weight={600} color={C.wrong}>{text}</Txt>;
}

const styles = StyleSheet.create({
  box: { gap: 10 },
  input: { paddingHorizontal: 20, borderWidth: 1.5, borderColor: C.fieldLine, fontFamily: FONT[400], fontSize: 17, textAlign: 'left', color: C.text, backgroundColor: C.field },
  wrong: { borderColor: C.wrong, borderWidth: 2 },
});
