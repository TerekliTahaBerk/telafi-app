export type Rect = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** Fotoğrafın ekranda kapladığı alan. Kamera önizlemesi alanı doldurur, galeriden seçilen resim içine sığar. */
export function shownRect(view: Size, photo: Size, fit: 'cover' | 'contain'): Rect {
  const scale = Math[fit === 'cover' ? 'max' : 'min'](view.w / photo.w, view.h / photo.h);
  const w = photo.w * scale;
  const h = photo.h * scale;
  return { x: (view.w - w) / 2, y: (view.h - h) / 2, w, h };
}

/** Ekrandaki çerçevenin fotoğraftaki karşılığı. Kenardaki harf kesilmesin diye biraz pay bırakılır. */
export function cropRect(view: Size, frame: Rect, photo: Size, fit: 'cover' | 'contain', margin = 0.03) {
  const shown = shownRect(view, photo, fit);
  const k = photo.w / shown.w;
  const m = margin * Math.max(frame.w, frame.h);
  const x0 = clamp((frame.x - m - shown.x) * k, 0, photo.w - 1);
  const y0 = clamp((frame.y - m - shown.y) * k, 0, photo.h - 1);
  const x1 = clamp((frame.x + frame.w + m - shown.x) * k, x0 + 1, photo.w);
  const y1 = clamp((frame.y + frame.h + m - shown.y) * k, y0 + 1, photo.h);
  const originX = Math.floor(x0);
  const originY = Math.floor(y0);
  return { originX, originY, width: Math.min(Math.round(x1 - x0), photo.w - originX), height: Math.min(Math.round(y1 - y0), photo.h - originY) };
}

/** Ekrandaki çerçevenin fotoğrafa oranı. Fotoğraf başka bir boyda gösterilince `viewPart` ile aynı yere konur. */
export function photoPart(view: Size, frame: Rect, photo: Size, fit: 'cover' | 'contain'): Rect {
  const s = shownRect(view, photo, fit);
  return { x: (frame.x - s.x) / s.w, y: (frame.y - s.y) / s.h, w: frame.w / s.w, h: frame.h / s.h };
}
export function viewPart(view: Size, part: Rect, photo: Size, fit: 'cover' | 'contain'): Rect {
  const s = shownRect(view, photo, fit);
  return { x: s.x + part.x * s.w, y: s.y + part.y * s.h, w: part.w * s.w, h: part.h * s.h };
}

export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export const MIN_FRAME = 96;
/** Köşeden çekince karşı köşe yerinde kalır, çerçeve sınırların dışına taşmaz. */
export function dragCorner(start: Rect, corner: Corner, dx: number, dy: number, bounds: Rect): Rect {
  let [l, t, r, b] = [start.x, start.y, start.x + start.w, start.y + start.h];
  if (corner === 'tl' || corner === 'bl') l = clamp(l + dx, bounds.x, r - MIN_FRAME);
  else r = clamp(r + dx, l + MIN_FRAME, bounds.x + bounds.w);
  if (corner === 'tl' || corner === 'tr') t = clamp(t + dy, bounds.y, b - MIN_FRAME);
  else b = clamp(b + dy, t + MIN_FRAME, bounds.y + bounds.h);
  return { x: l, y: t, w: r - l, h: b - t };
}
