import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton, RoundButton } from '@/components/buttons';
import { CropFrame } from '@/components/crop-frame';
import { Icon } from '@/components/icon';
import { Head, Lead, Txt } from '@/components/txt';
import { cropPhoto, discard } from '@/data/photos';
import { useNotebook } from '@/data/notebook';
import { addPhoto, useQueue } from '@/data/queue';
import { useT } from '@/i18n';
import { type Rect, shownRect } from '@/lib/crop';
import { unfinished } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

type Size = { w: number; h: number };
type Picked = Size & { uri: string };
const INSET = 22;
const TOP_BAR = 56;

/** Tasarımdaki çerçeve: genişliğin tamamı, ortanın biraz üstünde. */
const startFrame = ({ w, h }: Size): Rect => {
  const height = Math.min(206, h * 0.4);
  return { x: INSET, y: h * 0.34, w: w - INSET * 2, h: height };
};

export function CameraScreen() {
  const router = useRouter();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const [permission, ask] = useCameraPermissions();
  const [area, setArea] = useState<Size | null>(null);
  const [frame, setFrame] = useState<Rect | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const waiting = useQueue().length + unfinished(useNotebook().questions).length;

  useEffect(() => { if (permission && !permission.granted && permission.canAskAgain) void ask(); }, [permission, ask]);
  const denied = !!permission && !permission.granted && !permission.canAskAgain && !picked;

  const pick = async () => {
    const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false }).catch(() => null);
    const a = r?.assets?.[0];
    if (!a) return;
    const p = { uri: a.uri, w: a.width, h: a.height };
    setPicked(p);
    setFailed(false);
    if (area) setFrame(shownRect(area, p, 'contain'));
  };
  const close = () => {
    if (!picked) return router.back();
    discard(picked.uri);
    setPicked(null);
    if (area) setFrame(startFrame(area));
  };
  const take = async () => {
    if (busy || !area || !frame) return;
    setBusy(true);
    setFailed(false);
    try {
      const uri = picked ? picked.uri : (await camera.current!.takePictureAsync({ quality: 1, exif: false }))!.uri;
      const id = await addPhoto(await cropPhoto(uri, area, frame, picked ? 'contain' : 'cover'));
      router.push({ pathname: '/capture/[id]', params: { id } });
      setPicked(null);
      setFrame(startFrame(area));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (denied)
    return (
      <View style={[styles.denied, { paddingTop: insets.top + 5, paddingBottom: Math.max(insets.bottom, 20) + 4 }]}>
        <RoundButton label={t('close')} onPress={() => router.back()}><Icon name="close" color={C.white} /></RoundButton>
        <Head style={styles.deniedTitle}>{t('camera.denied.title')}</Head>
        <Lead>{t('camera.denied.body')}</Lead>
        <View style={styles.deniedActions}>
          <Button label={t('camera.settings')} onPress={() => void Linking.openSettings()} />
          <LinkButton label={t('camera.pick')} onPress={() => void pick()} />
        </View>
      </View>
    );

  const bounds = area && (picked ? shownRect(area, picked, 'contain') : { x: 8, y: insets.top + 60, w: area.w - 16, h: area.h - insets.top - 120 });
  return (
    <View style={styles.fill}>
      <View
        // Uzun fotoğrafta üst köşeler durum çubuğunun ve kapat düğmesinin altında kalmasın.
        style={[styles.fill, !!picked && { marginTop: insets.top + TOP_BAR }]}
        onLayout={({ nativeEvent: { layout } }) => {
          const size = { w: layout.width, h: layout.height };
          setArea(size);
          setFrame(picked ? shownRect(size, picked, 'contain') : startFrame(size));
        }}
      >
        {picked ? <Image source={{ uri: picked.uri }} style={StyleSheet.absoluteFill} contentFit="contain" accessibilityLabel={t('review.photo')} />
          : permission?.granted && <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" active={focused} flash={flash ? 'on' : 'off'} onMountError={() => setFailed(true)} />}
        {frame && bounds && <CropFrame rect={frame} bounds={bounds} onChange={setFrame} />}
        {frame && area && (
          <View pointerEvents="none" style={[styles.hint, { top: Math.min(frame.y + frame.h + 18, area.h - 60) }]}>
            <View style={styles.pill}><Txt weight={600} color={C.white} center>{failed ? t('camera.failed') : t(picked ? 'camera.hint.photo' : 'camera.hint')}</Txt></View>
          </View>
        )}
      </View>
      <View style={[styles.top, { top: insets.top + 1 }]}>
        <RoundButton label={t('close')} onPress={close}><Icon name="close" color={C.white} /></RoundButton>
        {!picked && <RoundButton label={t(flash ? 'camera.flash.off' : 'camera.flash.on')} selected={flash} onPress={() => setFlash(!flash)}><Icon name="flash" color={flash ? C.yellow : C.white} /></RoundButton>}
      </View>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View style={styles.side}><LinkButton label={t('camera.gallery')} color={C.white} onPress={() => void pick()} style={styles.sideButton} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel={t(picked ? 'camera.use' : 'camera.shoot')} accessibilityState={{ busy }} disabled={busy} onPress={() => void take()} style={({ pressed }) => [styles.shutter, pressed && styles.pressed]}>
          <View style={styles.shutterFill}>{busy ? <ActivityIndicator color={C.ink} /> : picked ? <Icon name="check" size={36} width={3} /> : null}</View>
        </Pressable>
        <View style={[styles.side, styles.end]}>
          {waiting > 0 && <LinkButton label={t('camera.queue', { n: waiting })} color={C.white} onPress={() => router.push('/queue')} style={styles.sideButton} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.ink },
  top: { position: 'absolute', left: EDGE, right: EDGE, flexDirection: 'row', justifyContent: 'space-between' },
  hint: { position: 'absolute', left: EDGE, right: EDGE, alignItems: 'center' },
  pill: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 22, backgroundColor: C.ink },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 20, paddingHorizontal: 16, backgroundColor: C.ink },
  side: { flex: 1, alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
  sideButton: { paddingHorizontal: 12 },
  shutter: { width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: C.white, padding: 6 },
  shutterFill: { flex: 1, borderRadius: 36, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  denied: { flex: 1, backgroundColor: C.white, paddingHorizontal: EDGE },
  deniedTitle: { marginTop: 28, marginBottom: 14 },
  deniedActions: { marginTop: 'auto', gap: 6 },
});
