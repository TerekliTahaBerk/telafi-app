import type { Box } from '@telafi/shared';
import sharp from 'sharp';
import { ApiFail } from './errors.ts';

/** Uzun kenar 1600 px: iki modelde de küçültülmeden okunur ve görsel bedeli sınırlı kalır. */
export const PHOTO_EDGE = 1600;

/** SVG gibi çizim dosyaları fotoğraf değildir; çözücüye hiç verilmez. */
const PHOTO_FORMATS: (string | undefined)[] = ['jpeg', 'png', 'webp', 'heif'];

/** Fotoğrafı yeniden kodlar. EXIF, konum ve küçük resim çıktıya hiç taşınmaz. */
export async function normalizePhoto(input: Buffer) {
  try {
    const image = sharp(input, { limitInputPixels: 60_000_000, failOn: 'error' });
    if (!PHOTO_FORMATS.includes((await image.metadata()).format)) throw new Error('biçim');
    const { data, info } = await image
      .rotate()
      .resize(PHOTO_EDGE, PHOTO_EDGE, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });
    if (Math.min(info.width, info.height) < 80) throw new Error('küçük');
    return { body: data, width: info.width, height: info.height };
  } catch {
    throw new ApiFail('photo_invalid');
  }
}

/** PDF için: gri ton, eşitsiz ışığı giderilmiş, zemini beyazlatılmış kopya. İstenirse yalnızca şekil bölgesi. */
export async function cleanPhoto(input: Buffer, box?: Box | null): Promise<Buffer> {
  let img = sharp(input);
  const meta = await img.metadata();
  let { width: w = 0, height: h = 0 } = meta;
  if (box) {
    const pad = 0.015;
    const left = Math.max(0, Math.floor((box.x - pad) * w)), top = Math.max(0, Math.floor((box.y - pad) * h));
    const width = Math.min(w - left, Math.ceil((box.w + 2 * pad) * w)), height = Math.min(h - top, Math.ceil((box.h + 2 * pad) * h));
    if (width >= 40 && height >= 40) { img = img.extract({ left, top, width, height }); w = width; h = height; }
  }
  const gray = await img.greyscale().raw().toBuffer();
  // Kâğıdın ışığı: geniş bulanıklık. Pikseli ona bölmek gölgeyi siler, yazıyı bırakır.
  const light = await sharp(gray, { raw: { width: w, height: h, channels: 1 } }).blur(Math.max(8, Math.min(w, h) / 12)).raw().toBuffer();
  const step = light.length / (w * h);
  const out = Buffer.alloc(w * h);
  for (let i = 0; i < out.length; i++) {
    const v = Math.min(1, gray[i]! / Math.max(1, light[i * step]!));
    out[i] = Math.max(0, Math.min(255, Math.round((v - 0.35) * (255 / 0.55))));
  }
  return sharp(out, { raw: { width: w, height: h, channels: 1 } }).png({ compressionLevel: 9, palette: true, colours: 16 }).toBuffer();
}
