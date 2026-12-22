import type { Question } from '@telafi/shared';

/** Okumanın bitmiş adımları: fotoğraf yüklendi, metin geldi, şıklar geldi, konu bulundu. Yalnızca sunucudan gelen bilgiye bakar. */
export function stepsDone(q: Pick<Question, 'status' | 'text' | 'options'> | undefined): number {
  if (!q) return 0;
  if (q.status !== 'queued' && q.status !== 'reading') return 4;
  return q.options.length ? 3 : q.text ? 2 : 1;
}

/** Adres kısa ömürlü imza taşır; resim imzasız yoluyla saklanır. Fotoğraf değişince yol da değişir. */
export const photoSource = (q: Pick<Question, 'photoUrl'>) => (q.photoUrl ? { uri: q.photoUrl, cacheKey: `foto-${q.photoUrl.split('?')[0]!.split('/').at(-1)}` } : null);

/** ["C", "D", "E"] -> "C, D ve E" */
export const letterList = (letters: readonly string[]) => (letters.length < 2 ? letters.join('') : `${letters.slice(0, -1).join(', ')} ve ${letters.at(-1)}`);
