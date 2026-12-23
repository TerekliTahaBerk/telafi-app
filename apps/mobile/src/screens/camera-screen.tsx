import { useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useFocusEffect, useIsFocused, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RoundButton } from '@/components/buttons';
import { CropFrame, FoundFrame } from '@/components/crop-frame';
import { Cropper } from '@/components/cropper';
import { Icon } from '@/components/icon';
import { LiveCamera, type LiveCameraRef } from '@/components/live-camera';
import { buzz, Enter, useMotion, WaitDots } from '@/components/motion';
import { Shutter } from '@/components/shutter';
import { Txt } from '@/components/txt';
import { useDark } from '@/data/appearance';
import { kv } from '@/data/db';
import { useNotebook } from '@/data/notebook';
import { cropPhoto, discard, keepFull } from '@/data/photos';
import { addPhoto, queueFile, recrop, useQueue } from '@/data/queue';
import { getMe } from '@/data/session';
import { t } from '@/i18n';
import type { Rect, Size } from '@/lib/crop';
import { findQuestion, markTaken, start, step, type TextLine, toScreen, type Watch } from '@/lib/find-question';
import { unfinished } from '@/lib/notebook';
import { photoSource } from '@/lib/reading';
import { C, EDGE } from '@/theme';
import { CameraDenied } from './camera-denied';

type Picked = Size & { uri: string };
const INSET = 22;
/** Bulunan yazının çevresinde bırakılan pay. */
const AROUND = 12;

/** Soru bulunamayınca duran beyaz çerçeve: genişliğin tamamı, ortanın biraz üstünde. */
const startFrame = ({ w, h }: Size): Rect => ({ x: INSET, y: h * 0.34, w: w - INSET * 2, h: Math.min(206, h * 0.4) });
const around = (r: Rect, { w, h }: Size): Rect => {
  const [x, y] = [Math.max(6, r.x * w - AROUND), Math.max(6, r.y * h - AROUND)];
  return { x, y, w: Math.min(w - 6, (r.x + r.w) * w + AROUND) - x, h: Math.min(h - 6, (r.y + r.h) * h + AROUND) - y };
};
/** LGS dört, diğer sınavlar beş şıklı. Son şık görünmeden soru bulunmuş sayılmaz. */
const optionCount = () => (getMe()?.exam === 'LGS' ? 4 : 5);

export function CameraScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  /** Yeniden çekilen soru. Yeni fotoğraf onun yerine geçer; çekilmeden dönülürse soru olduğu gibi kalır. */
  const { again } = useLocalSearchParams<{ again?: string }>();
  const camera = useRef<LiveCameraRef>(null);
  const [permission, ask] = useCameraPermissions();
  const navigation = useNavigation();
  const dark = useDark();
  const [area, setArea] = useState<Size | null>(null);
  const [frame, setFrame] = useState<Rect | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  // Beğenilmeyen kare hemen bir daha çekilmesin: yeniden çekerken düğmeye kullanıcı basar.
  const [auto, setAuto] = useState(() => !again && (kv.get('autoShoot') ?? true));
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [shots, setShots] = useState(0);
  const watch = useRef<Watch>(start);
  const [seen, setSeen] = useState<Watch>(start);
  const look = (next: Watch) => {
    const old = watch.current;
    watch.current = next;
    if (old.since !== next.since || old.taken !== next.taken || old.found?.rect !== next.found?.rect) setSeen(next);
  };

  useEffect(() => { if (permission && !permission.granted && permission.canAskAgain) void ask(); }, [permission, ask]);
  // Kamera hep koyudur; izin yokken görünen sayfa temaya uyar, durum çubuğu da onunla.
  const denied = !!permission && !permission.granted && !permission.canAskAgain;
  useEffect(() => navigation.setOptions({ statusBarStyle: denied && !picked && !dark ? 'dark' : 'light' }), [navigation, denied, picked, dark]);
  // Ekrandan çıkınca bulunan soru unutulur; çekilmiş sorunun kendisi değil, yoksa dönünce bir daha çekilirdi.
  useFocusEffect(useCallback(() => () => { watch.current = { ...start, shot: watch.current.shot }; setSeen(watch.current); }, []));

  const pick = async () => {
    const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, exif: false }).catch(() => null);
    const a = r?.assets?.[0];
    if (!a) return;
    setFailed(false);
    setPicked({ uri: a.uri, w: a.width, h: a.height });
  };
  /** Fotoğrafı keser, sıraya koyar ve okunuşunu gösterir. Okuma sürerken geri dönüp sıradaki çekilebilir. */
  const use = async (photo: () => Promise<string>, view: Size, rect: Rect, fit: 'cover' | 'contain') => {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const cut = await cropPhoto(await photo(), view, rect, fit);
      if (again) {
        await recrop(again, cut.uri);
        keepFull(again, cut.full);
        return router.back();
      }
      const id = await addPhoto(cut.uri);
      keepFull(id, cut.full);
      router.push({ pathname: '/capture/[id]', params: { id } });
      setPicked(null);
      setFrame(area && startFrame(area));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };
  const shoot = () => {
    if (!area || !frame || busy) return;
    const rect = watch.current.found ? around(watch.current.found.rect, area) : frame;
    look(markTaken(watch.current));
    setShots(shots + 1);
    buzz.light();
    void use(() => camera.current!.take(), area, rect, 'cover');
  };
  const onLines = (lines: TextLine[], image: Size) => {
    if (!area || busy) return;
    const next = step(watch.current, findQuestion(toScreen(lines, image, area), optionCount(), frame ? { x: frame.x / area.w, y: frame.y / area.h, w: frame.w / area.w, h: frame.h / area.h } : undefined), Date.now(), auto);
    // Çekilecek karede soru henüz çekilmiş sayılmaz; onu `shoot` yapar.
    if (next.shoot) shoot();
    else look(next);
  };
  const toggle = () => { kv.set('autoShoot', !auto); setAuto(!auto); };

  const problem = again ? 'camera.again.failed' : 'camera.failed';
  if (picked)
    return (
      <Cropper
        uri={picked.uri} size={picked} busy={busy} error={failed ? t(problem) : null} onBack={() => { discard(picked.uri); setPicked(null); }}
        onUse={(view, rect) => void use(async () => picked.uri, view, rect, 'contain')}
      />
    );
  if (denied) return <CameraDenied onBack={() => router.back()} onPick={() => void pick()} />;

  const found = area && seen.found ? around(seen.found.rect, area) : null;
  const shown = found ?? frame;
  const status = failed ? problem : !found ? 'camera.hint' : seen.taken ? 'camera.found.taken' : auto ? 'camera.found.hold' : 'camera.found.press';
  return (
    <View style={styles.fill}>
      <View style={styles.fill} onLayout={({ nativeEvent: { layout } }) => { const size = { w: layout.width, h: layout.height }; setArea(size); setFrame(startFrame(size)); }}>
        {permission?.granted && <LiveCamera ref={camera} active={focused} reading={focused && !busy} flash={flash} onLines={onLines} onFail={() => setFailed(true)} />}
        {found ? <FoundFrame rect={found} /> : frame && area && <CropFrame kind="guide" rect={frame} bounds={{ x: 8, y: insets.top + 60, w: area.w - 16, h: area.h - insets.top - 120 }} onChange={setFrame} />}
        {shown && area && !busy && (
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.status, { top: Math.min(shown.y + shown.h + 24, area.h - 60) }]}>
            <Enter key={found && !failed ? 'var' : 'yok'} y={10} duration={350} delay={found ? 450 : 0} style={[styles.pill, found && !failed ? styles.pillFound : styles.pillIdle]}>
              <Txt weight={found && !failed ? 700 : 600} color={found && !failed ? C.onMarker : C.onCamera} center>{t(status)}</Txt>
            </Enter>
          </View>
        )}
        <View style={[styles.top, { top: insets.top + 3 }]}>
          <RoundButton label={t('close')} onPress={() => router.back()}><Icon name="close" color={C.onCamera} /></RoundButton>
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: auto }} accessibilityLabel={t('camera.auto.on')} onPress={toggle} style={({ pressed }) => [styles.auto, pressed && styles.pressed]}>
            <View style={[styles.dot, auto && styles.dotOn]} />
            <Txt size={15} weight={600} color={C.onCamera} style={styles.shrink}>{t(auto ? 'camera.auto.on' : 'camera.auto.off')}</Txt>
          </Pressable>
          <RoundButton label={t(flash ? 'camera.flash.off' : 'camera.flash.on')} selected={flash} onPress={() => setFlash(!flash)}><Icon name="flash" color={flash ? C.marker : C.onCamera} /></RoundButton>
        </View>
      </View>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('camera.pick')} onPress={() => void pick()} style={({ pressed }) => [styles.side, styles.start, pressed && styles.pressed]}>
          <Sheet />
          <Txt size={14} weight={600} color={C.onCamera} maxFontSizeMultiplier={1.3}>{t('camera.gallery')}</Txt>
        </Pressable>
        <Shutter label={t('camera.shoot')} busy={busy} filling={auto && !!found && !seen.taken && !busy} onPress={shoot}>{busy && <WaitDots color={C.camera} size={8} gap={5} />}</Shutter>
        {again ? <View style={styles.side} /> : <Waiting onPress={() => router.push('/queue')} />}
      </View>
      {shots > 0 && <Flash key={shots} />}
    </View>
  );
}

/** Kâğıt simgesi: birkaç yazı satırı. */
const Sheet = () => <View style={styles.paper}>{[0, 1, 2, 3].map((i) => <View key={i} style={[styles.ink, i === 3 && styles.short]} />)}</View>;

/** Çekilip deftere girmemiş sorular: en son çekilenin küçük resmi ve sayısı. */
function Waiting({ onPress }: { onPress: () => void }) {
  const queue = useQueue();
  const open = unfinished(useNotebook().questions);
  const n = queue.length + open.length;
  if (!n) return <View style={styles.side} />;
  const last = queue.at(-1);
  const newest = open.reduce<(typeof open)[number] | undefined>((a, b) => (a && a.createdAt > b.createdAt ? a : b), undefined);
  const image = last ? { uri: queueFile(last).uri } : newest ? photoSource(newest) : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('camera.queue', { n })} onPress={onPress} style={({ pressed }) => [styles.side, styles.end, pressed && styles.pressed]}>
      <View>
        <View style={[styles.paper, styles.under]} />
        {image ? <Image source={image} style={[styles.paper, styles.thumb]} contentFit="cover" cachePolicy="disk" /> : <Sheet />}
        <View style={styles.count}><Txt size={14} weight={700} color={C.onMarker} maxFontSizeMultiplier={1.2}>{n}</Txt></View>
      </View>
      <Txt size={14} weight={600} color={C.onCamera} maxFontSizeMultiplier={1.3}>{t('camera.queue.short')}</Txt>
    </Pressable>
  );
}

const FADE = { '0%': { opacity: 1 }, '100%': { opacity: 0 } };
function Flash() {
  const motion = useMotion();
  if (!motion) return null;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.onCamera, animationName: FADE, animationDuration: 450, animationTimingFunction: 'ease-out', animationFillMode: 'forwards' }]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.camera },
  top: { position: 'absolute', left: EDGE, right: EDGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  auto: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, flexShrink: 1, paddingStart: 14, paddingEnd: 18, borderRadius: 23, backgroundColor: C.glass },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.marker },
  dotOn: { backgroundColor: C.marker },
  shrink: { flexShrink: 1 },
  status: { position: 'absolute', left: EDGE, right: EDGE, alignItems: 'center' },
  pill: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 22 },
  pillFound: { backgroundColor: C.marker },
  pillIdle: { backgroundColor: C.camera },
  bar: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 36, paddingHorizontal: 28, backgroundColor: C.camera },
  side: { flex: 1, gap: 8 },
  start: { alignItems: 'flex-start' },
  end: { alignItems: 'flex-end' },
  paper: { width: 52, height: 52, justifyContent: 'center', gap: 4, padding: 8, borderRadius: 10, backgroundColor: C.paper },
  ink: { height: 3, backgroundColor: C.scrawl },
  short: { width: '60%' },
  under: { position: 'absolute', opacity: 0.6, transform: [{ rotate: '9deg' }] },
  thumb: { padding: 0 },
  count: { position: 'absolute', end: -9, top: -9, minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.marker },
  pressed: { opacity: 0.7 },
});
