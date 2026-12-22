import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { cropRect, type Rect } from '@/lib/crop';
import { onSignOut } from './session';

const MAX_EDGE = 2200;
type View = { w: number; h: number };

/** Çerçevenin içini kesip gönderilecek boyuta indirir. Yön bilgisi önce resme işlenir, yoksa yan çekilen fotoğrafta yanlış yer kesilir. */
export async function cropPhoto(uri: string, view: View, frame: Rect, fit: 'cover' | 'contain'): Promise<string> {
  const upright = await ImageManipulator.manipulate(uri).renderAsync();
  const area = cropRect(view, frame, { w: upright.width, h: upright.height }, fit);
  const context = ImageManipulator.manipulate(upright).crop(area);
  const long = Math.max(area.width, area.height);
  if (long > MAX_EDGE) context.resize(area.width >= area.height ? { width: MAX_EDGE } : { height: MAX_EDGE });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.88 });
  discard(uri);
  return saved.uri;
}

/** Kameranın ve galerinin bıraktığı ara dosya; yalnızca uygulamanın kendi geçici klasöründeyse silinir. */
export function discard(uri: string) {
  if (!uri.startsWith(Paths.cache.uri)) return;
  const f = new File(uri);
  if (f.exists) f.delete();
}

onSignOut(async () => {
  for (const name of ['Camera', 'ImagePicker', 'ImageManipulator']) {
    const folder = new Directory(Paths.cache, name);
    if (folder.exists) folder.delete();
  }
  await Image.clearMemoryCache();
  await Image.clearDiskCache();
});
