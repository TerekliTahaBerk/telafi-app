import type { ProblemReport } from '@telafi/shared';
import { expect, it } from 'vitest';
import { addProblem, dropSent, toProblem } from './problems';

const at = '2026-12-25T10:00:00.000Z';
const one = (patch: Partial<ProblemReport> = {}): ProblemReport => ({ kind: 'action', place: 'camera', message: 'x', stack: '', at, n: 1, ...patch });

it('hatanın türü ve kod satırları kalır; adres ve soru metni telefondan çıkmaz', () => {
  const e = new TypeError(`kisi@ornek.test "${'uzun soru metni '.repeat(5)}"`);
  e.stack = `${e}\n    at kaydet (main.jsbundle:1:42)`;
  expect(toProblem('action', 'reason/[id]', e, new Date(at))).toEqual(one({ place: 'reason/[id]', message: 'TypeError: … "…"', stack: 'at kaydet (main.jsbundle:1:42)' }));
  expect(toProblem('purchase', '(tabs)', 'purchase_invalid', new Date(at))).toMatchObject({ message: 'purchase_invalid', stack: '' });
  expect(toProblem('error', '', undefined, new Date(at)).message).toBe('undefined');
});

it('tekrarlayan hata tek kayıtta sayılır, en yenisi sonda durur', () => {
  const later = '2026-12-25T11:00:00.000Z';
  const list = [one(), one({ message: 'y' })];
  expect(addProblem(list, one({ at: later }))).toEqual([one({ message: 'y' }), one({ at: later, n: 2 })]);
});

it('telefonda en çok 20 kayıt durur, en eskisi düşer', () => {
  let list: ProblemReport[] = [];
  for (let i = 0; i < 25; i++) list = addProblem(list, one({ message: String(i) }));
  expect([list.length, list[0]!.message, list.at(-1)!.message]).toEqual([20, '5', '24']);
});

it('gönderilirken yeniden çıkan hatanın yalnızca yeni kısmı bekler', () => {
  const sent = [one({ n: 2 }), one({ message: 'y' })];
  const now = [one({ message: 'y' }), one({ n: 3 }), one({ message: 'z' })];
  expect(dropSent(now, sent)).toEqual([one({ n: 1 }), one({ message: 'z' })]);
});
