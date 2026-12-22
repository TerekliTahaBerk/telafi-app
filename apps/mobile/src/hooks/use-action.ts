import { useCallback, useRef, useState } from 'react';
import { failCode, type FailCode } from '@/data/api';
import { isOnline } from '@/data/network';
import { t } from '@/i18n';
import { errorKey } from '@/lib/errors';

/** Düğmeye bağlı bir istek: sürerken ikinci kez basılmaz, hata kullanıcının diliyle döner. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<FailCode | null>(null);
  const running = useRef(false);
  const run = useCallback(async (fn: () => Promise<void>, onFail?: (code: FailCode) => boolean | void) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setCode(null);
    try {
      await fn();
    } catch (e) {
      const c = failCode(e);
      if (onFail?.(c) !== true) setCode(c);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { run, busy, code, error: code && t(errorKey(code, isOnline())), clear: useCallback(() => setCode(null), []) };
}
