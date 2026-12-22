import { expect, it } from 'vitest';
import { errorKey } from './errors';

it('telefon bağlıyken ulaşılamayan sunucuya "bağlantı yok" denmez', () => {
  expect(errorKey('offline', false)).toBe('error.offline');
  expect(errorKey('offline', true)).toBe('error.unreachable');
});
it('tanınmayan hata genel metni alır', () => expect(errorKey('server', true)).toBe('error.server'));
