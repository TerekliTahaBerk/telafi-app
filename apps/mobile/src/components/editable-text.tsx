import { hasMath, type MathSvg, plainText } from '@telafi/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useT } from '@/i18n';
import { C, FONT } from '@/theme';
import { RichText } from './rich-text';
import { Txt } from './txt';

type Props = { label: string; value: string; math: Record<string, MathSvg>; size: number; placeholder: string; width?: number; onChange: (v: string) => void; onDone: () => void };

/** Çizilmiş metin; dokununca ham hali açılır. Bitince formüller yeniden çizilir. */
export function EditableText({ label, value, math, size, placeholder, width, onChange, onDone }: Props) {
  const { t } = useT();
  const [editing, setEditing] = useState(false);
  if (editing)
    return (
      <View style={styles.box}>
        <TextInput
          accessibilityLabel={label} value={value} onChangeText={onChange} onBlur={() => { setEditing(false); onDone(); }} autoFocus multiline scrollEnabled={false}
          autoCapitalize="none" autoCorrect={false} spellCheck={false} smartInsertDelete={false} maxFontSizeMultiplier={2} placeholder={placeholder} placeholderTextColor={C.muted}
          style={[styles.input, { fontSize: size, lineHeight: size * 1.42 }]}
        />
        {hasMath(value) && <Txt size={14} color={C.muted}>{t('review.math.hint')}</Txt>}
      </View>
    );
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}. ${plainText(value) || placeholder}`} accessibilityHint={t('review.text.hint')} onPress={() => setEditing(true)} style={styles.shown}>
      <View pointerEvents="none">
        {value.trim() ? <RichText text={value} math={math} size={size} leading={1.42} width={width} /> : <Txt size={size} color={C.redText}>{placeholder}</Txt>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { gap: 4 },
  input: { fontFamily: FONT.question, color: C.ink, textAlign: 'left', writingDirection: 'ltr', padding: 8, marginHorizontal: -9, borderWidth: 1, borderColor: C.border, borderRadius: 6, minHeight: 44 },
  shown: { minHeight: 40, justifyContent: 'center' },
});
