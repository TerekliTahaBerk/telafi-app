import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { cropRect, photoPart, type Rect, type Size } from '@/lib/crop';
import { onSignOut } from './session';

const MAX_EDGE = 2200;
/** Kesilmemiş fotoğraf ve kesilen yeri; okunurken "Kadrajı düzelt" buradan açılır. */
export type FullPhoto = { uri: string; size: Size; part: Rect };

/** Çerçevenin içini kesip gönderilecek boyuta indirir. Yön bilgisi önce resme işlenir, yoksa yan çekilen fotoğrafta yanlış yer kesilir. */
export async function cropPhoto(uri: string, view: Size, frame: Rect, fit: 'cover' | 'contain'): Promise<{ uri: string; full: FullPhoto }> {
  const upright = await ImageManipulator.manipulate(uri).renderAsync();
  const size = { w: upright.width, h: upright.height };
  const area = cropRect(view, frame, size, fit);
  const context = ImageManipulator.manipulate(upright).crop(area);
  const long = Math.max(area.width, area.height);
  if (long > MAX_EDGE) context.resize(area.width >= area.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.88 });
  return { uri: saved.uri, full: { uri, size, part: photoPart(view, frame, size, fit) } };
}

/** Kesilmemiş fotoğraflar yalnızca geçici klasörde ve az sayıda tutulur; uygulama kapanınca kadraj artık düzeltilemez. */
const KEEP = 6;
const full = new Map<string, FullPhoto>();
export const fullPhoto = (clientId: string) => full.get(clientId);
export function keepFull(clientId: string, photo: FullPhoto) {
  full.set(clientId, photo);
  for (const [id, old] of [...full].slice(0, -KEEP)) {
    full.delete(id);
    if (![...full.values()].some((f) => f.uri === old.uri)) discard(old.uri);
  }
}

/** Kameranın ve galerinin bıraktığı ara dosya; yalnızca uygulamanın kendi geçici klasöründeyse silinir. */
export function discard(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  const f = new File(uri);
  if (f.exists) f.delete();
}

function clearFolders(names: string[]) {
  for (const name of names) {
    const folder = new Directory(Paths.cache, name);
    if (folder.exists) folder.delete();
  }
}
// Önceki açılıştan kalan çekimler.
try { clearFolders(['Camera']); } catch { /* klasör boş yere yer tutar, zararı yok */ }

onSignOut(async () => {
  full.clear();
  clearFolders(['Camera', 'ImagePicker', 'ImageManipulator']);
  await Image.clearMemoryCache();
  await Image.clearDiskCache();
});
