import type { Question } from '@telafi/shared';

/** Okumanın bitmiş adımları: fotoğraf yüklendi, metin geldi, şıklar geldi, konu bulundu. Yalnızca sunucudan gelen bilgiye bakar. */
export function stepsDone(q: Pick<Question, 'status' | 'text' | 'options'> | undefined): number {
  if (!q) return 0;
  if (q.status !== 'queued' && q.status !== 'reading') return 4;
  return q.options.length ? 3 : q.text ? 2 : 1;
}
