import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useNotebook } from '@/data/notebook';
import { useQueue } from '@/data/queue';
import { useMe } from '@/data/session';
import { captureRoute } from '@/lib/access';

/** Kamerayı ya da önünde duran izin ve sınır ekranını açar. `dismissTo` açık duran kameraya döner, yoksa bu ekranın yerine geçer. */
export function useCapture(mode: 'push' | 'dismissTo' = 'push') {
  const router = useRouter();
  const me = useMe();
  const waiting = useQueue().length + useNotebook().questions.filter((q) => q.status === 'queued' || q.status === 'reading').length;
  return useCallback(() => {
    if (me) router[mode](captureRoute(me, waiting));
  }, [router, me, waiting, mode]);
}
