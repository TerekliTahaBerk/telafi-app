import { expect, it } from 'vitest';
import { queueOrder } from './queue-order';

const list = [
  { id: 'bekleyen', at: '2026-12-22T13:00:00Z', ready: false },
  { id: 'hazır', at: '2026-12-22T09:00:00Z', ready: true },
  { id: 'eski bekleyen', at: '2026-12-22T08:00:00Z', ready: false },
];
const ids = (away: boolean) => queueOrder(list, away).map((e) => e.id);

it('bağlıyken kontrol bekleyen soru başta durur', () => expect(ids(false)).toEqual(['hazır', 'eski bekleyen', 'bekleyen']));
it('bağlantı yokken başlıkta sayılan fotoğraflar başta durur', () => expect(ids(true)).toEqual(['eski bekleyen', 'bekleyen', 'hazır']));
