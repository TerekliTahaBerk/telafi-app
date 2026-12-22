import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { type Rect, shownRect, type Size, viewPart } from '@/lib/crop';
import { C, EDGE } from '@/theme';
import { Button, LinkButton, RoundButton } from './buttons';
import { CropFrame } from './crop-frame';
import { Icon } from './icon';
import { Txt } from './txt';

/** Çekilmiş ya da galeriden seçilmiş fotoğrafta sorunun yerini seçtirir. `part` ilk çerçeve, verilmezse fotoğrafın tamamı. */
export function Cropper({ uri, size, part, busy, error, onBack, onUse }: {
  uri: string; size: Size; part?: Rect; busy: boolean; error?: string | null; onBack: () => void; onUse: (view: Size, frame: Rect) => void;
}) {
  const insets = useSafeAreaInsets();
  const [view, setView] = useState<Size | null>(null);
  const [frame, setFrame] = useState<Rect | null>(null);
  const first = (v: Size) => (part ? viewPart(v, part, size, 'contain') : shownRect(v, size, 'contain'));
  return (
    <View style={[styles.fill, { paddingTop: insets.top + 56 }]}>
      <View style={styles.photo} onLayout={({ nativeEvent: { layout } }) => { const v = { w: layout.width, h: layout.height }; setView(v); setFrame(first(v)); }}>
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel={t('review.photo')} />
        {view && frame && <CropFrame kind="edit" rect={frame} bounds={shownRect(view, size, 'contain')} onChange={setFrame} />}
      </View>
      <View style={[styles.back, { top: insets.top + 3 }]}><RoundButton label={t('back')} onPress={onBack}><Icon name="back" color={C.onCamera} /></RoundButton></View>
      <View style={[styles.panel, { paddingBottom: Math.max(insets.bottom, 20) + 8 }]}>
        <Txt size={17} leading={1.4} weight={600} color={C.onCamera} center accessibilityLiveRegion="polite">{error ?? t('crop.hint')}</Txt>
        <Button label={t('crop.use')} busy={busy} disabled={!view || !frame} onPress={() => onUse(view!, frame!)} />
        <LinkButton label={t('crop.reset')} color={C.onCamera} disabled={busy} onPress={() => { if (view) setFrame(first(view)); }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.camera },
  photo: { flex: 1 },
  back: { position: 'absolute', start: EDGE },
  panel: { paddingTop: 20, paddingHorizontal: EDGE, gap: 12 },
});
