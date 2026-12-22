import { type Rect, type Size, viewPart } from './crop';

/** Cihazdaki metin okuyucunun verdiği satır. Yerler görüntünün oranı olarak, sol üstten. */
export type TextLine = { text: string; x: number; y: number; w: number; h: number };
export type Seen = { rect: Rect; words: string[] };

/** Önizleme görüntünün kenarlarını kırpar: satırlar ekranda görünen alana göre yazılır, dışarıda kalanlar 0 ile 1'in dışına düşer. */
export const toScreen = (lines: TextLine[], image: Size, view: Size): TextLine[] => lines.map((l) => {
  const r = viewPart(view, l, image, 'cover');
  return { text: l.text, x: r.x / view.w, y: r.y / view.h, w: r.w / view.w, h: r.h / view.h };
});

const NUMBER = /^\s*\d{1,3}\s*[.)](?!\d)/;
const LABELS = /(?:^|\s)\(?([A-E])\s*[.)]/g;
/** Soru görüntünün kenarına bundan yakınsa bir kısmı dışarıda olabilir. */
const MARGIN = 0.012;
/** Kısa satırlı soru tam ortaya gelmeyebilir. */
const SLACK = 0.15;
const CENTER: Rect = { x: 0.5, y: 0.5, w: 0, h: 0 };
const right = (l: TextLine) => l.x + l.w;
const bottom = (l: TextLine) => l.y + l.h;
const middle = (l: TextLine) => l.y + l.h / 2;

/** Aynı satırdakiler soldan sağa, satırlar yukarıdan aşağıya. */
const reading = (a: TextLine, b: TextLine) => (Math.abs(middle(a) - middle(b)) < Math.min(a.h, b.h) * 0.6 ? a.x - b.x : middle(a) - middle(b));
const labelsOf = (l: TextLine) => [...l.text.matchAll(LABELS)].map((m) => m[1]!);

/**
 * Numarası, metni ve son şıkkı görünen soruyu bulur. Emin değilse null döner: yanlış çerçeve, hiç çerçeve olmamasından kötüdür.
 * `options` sınavın şık sayısı. Son şık okunamadıysa çerçeve onu kesebilir, o yüzden bulunmuş sayılmaz.
 * `guide` ekranda duran çerçeve: kullanıcı ona göre nişan alır, ekranın ortasına göre değil.
 */
export function findQuestion(lines: TextLine[], options: 4 | 5, guide: Rect = CENTER): Seen | null {
  const starts = lines.filter((l) => NUMBER.test(l.text) && labelsOf(l).length === 0);
  const found = starts.flatMap((s) => { const q = questionAt(s, starts, lines, options); return q ? [{ s, q }] : []; });
  // Görüntüde başka soru yoksa çerçevede durması şart değil; varsa çerçevedeki seçilir.
  if (starts.length === 1) return found[0]?.q ?? null;
  const [cx, cy] = [guide.x + guide.w / 2, guide.y + guide.h / 2];
  const near = found.filter(({ q: { rect: r } }) => r.x <= cx + SLACK && r.x + r.w >= cx - SLACK);
  const across = near.filter(({ q: { rect: r } }) => r.y <= cy && r.y + r.h >= cy);
  if (across.length) return across.length === 1 ? across[0]!.q : null;
  // Kısa soru çerçevenin orta çizgisine değmeyebilir. Çerçevede başka bir soru daha başlıyorsa hangisi istendiği belli değildir.
  const within = (y: number) => y >= guide.y && y <= guide.y + guide.h;
  const inside = near.filter(({ q: { rect: r } }) => within(r.y + r.h / 2));
  return inside.length === 1 && starts.every((o) => o === inside[0]!.s || !within(middle(o))) ? inside[0]!.q : null;
}

function questionAt(s: TextLine, starts: TextLine[], lines: TextLine[], options: number): Seen | null {
  // Yan sütun ve alttaki soru kendi numarasıyla başlar.
  const side = Math.min(...starts.filter((o) => o.x > s.x + 0.25).map((o) => o.x), 1);
  const below = Math.min(...starts.filter((o) => Math.abs(o.x - s.x) < 0.08 && o.y > s.y + s.h).map((o) => o.y), 1);
  const own = lines.filter((l) => l.x >= s.x - 0.03 && l.x < side - 0.01 && middle(l) > s.y && middle(l) < below).sort(reading);

  const labels = own.flatMap((l) => labelsOf(l).map((letter) => ({ letter, line: l })));
  const order = labels.map((k) => k.letter.charCodeAt(0) - 65);
  const ascending = order.every((n, i) => i === 0 || n > order[i - 1]!);
  // Üstüne kalem gelen tek şık okunamayabilir; sonuncusu mutlaka görünmeli.
  if (!ascending || order.length < options - 1 || order[order.length - 1] !== options - 1) return null;

  const last = labels[labels.length - 1]!.line;
  const inside = own.filter((l) => middle(l) <= bottom(last) || (l.x > last.x + 0.01 && l.y - bottom(last) < last.h * 0.9 && bottom(l) - bottom(last) < last.h * 2.2));
  const x0 = Math.min(...inside.map((l) => l.x));
  const y0 = Math.min(...inside.map((l) => l.y));
  const x1 = Math.max(...inside.map(right));
  const y1 = Math.max(...inside.map(bottom));
  if (x0 < MARGIN || y0 < MARGIN || x1 > 1 - MARGIN || y1 > 1 - MARGIN) return null;
  return { rect: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, words: wordsOf(inside) };
}

/** Sorunun kimliği: okuyucu Türkçe harfleri şaşırdığı için yalnızca sade harfli sözcükler ve sayılar. */
const wordsOf = (lines: TextLine[]) => [...new Set(lines.flatMap((l) => l.text.toLowerCase().match(/[a-z]{4,}|\d+/g) ?? []))];
const common = (a: string[], b: string[]) => a.filter((w) => b.includes(w)).length / Math.max(1, Math.min(a.length, b.length));

/** Çerçeve bu kadar süre yerinde kalınca çekilir. */
export const HOLD = 1400;
/** Bu kadar süre görünmeyen soru kaybolmuş sayılır; tek bir bulanık kare süreyi bozmaz. */
const LOST = 450;
const STILL = 0.8;

function overlap(a: Rect, b: Rect): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  const both = Math.max(0, w) * Math.max(0, h);
  return both / (a.w * a.h + b.w * b.h - both);
}

export type Watch = {
  found: Seen | null;
  /** Çerçevenin yerleştiği an. */
  since: number | null;
  seenAt: number;
  /** En son çekilen sorunun sözcükleri; aynı soru ikinci kez hak harcamasın. */
  shot: string[] | null;
  /** Görünen soru zaten çekildi. */
  taken: boolean;
  shoot: boolean;
};
export const start: Watch = { found: null, since: null, seenAt: 0, shot: null, taken: false, shoot: false };

/** Her karede bir adım. `shoot` yalnızca çekilecek karede açılır; `auto` kapalıysa hiç açılmaz. */
export function step(s: Watch, seen: Seen | null, now: number, auto = true): Watch {
  if (!seen) return s.found && now - s.seenAt <= LOST ? { ...s, shoot: false } : { ...s, found: null, since: null, taken: false, shoot: false };
  const still = s.found && s.since !== null && overlap(s.found.rect, seen.rect) >= STILL && common(s.found.words, seen.words) >= 0.5;
  const since = still ? s.since! : now;
  const taken = !!s.shot && common(s.shot, seen.words) >= 0.6;
  const shoot = auto && !taken && now - since >= HOLD;
  // Yerinde duran çerçeve titremesin: ilk yeri korunur.
  return { found: still ? { ...seen, rect: s.found!.rect } : seen, since, seenAt: now, taken: taken || shoot, shot: shoot ? seen.words : s.shot, shoot };
}

/** Elle çekilen soru da otomatik çekilmiş gibi sayılır. */
export const markTaken = (s: Watch): Watch => ({ ...s, shot: s.found?.words ?? s.shot, taken: !!s.found, shoot: false });
