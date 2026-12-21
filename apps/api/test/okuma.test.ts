import { findTopic, lettersFor } from '@telafi/shared';
import { expect, it } from 'vitest';
import { canon, similarity } from '../scripts/okuma/puan.ts';
import { ITEMS } from '../scripts/okuma/sorular.ts';

it('ölçüm soruları sınavın kurallarına uyar ve en az 30 tanedir', () => {
  expect(ITEMS.length).toBeGreaterThanOrEqual(30);
  for (const q of ITEMS) {
    expect([q.text, q.options.length]).toEqual([q.text, lettersFor(q.exam).length]);
    expect(new Set(q.options).size).toBe(q.options.length);
    expect(lettersFor(q.exam)).toContain(q.correct);
    for (const t of q.topics) expect([t, findTopic(t)?.exam]).toEqual([t, q.exam]);
  }
});
it('puanlama yazım biçimini hoş görür, rakam ve işaret farkını görmez değildir', () => {
  expect(canon('$\\dfrac{3}{4}$ katı “x”')).toBe(canon('$\\frac34$ katı "x"'));
  expect(canon('$x-1$')).not.toBe(canon('$x+1$'));
  expect(canon('$2^{5}$')).not.toBe(canon('$2^{6}$'));
  expect(similarity('12 elma', '13 elma')).toBeLessThan(1);
  expect(similarity('aynı', 'aynı')).toBe(1);
});
