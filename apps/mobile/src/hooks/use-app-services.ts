import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
// Ekranlar ilk açıldıklarında yüklenir; çıkışı ya da defteri dinleyen dosyalar onları beklemesin diye burada yüklenir.
import '@/data/drafts';
import '@/data/files';
import '@/data/insight';
import '@/data/photos';
import '@/data/reminders';
import { failCode } from '@/data/api';
import { onReconnect } from '@/data/network';
import { sync, useNotebook } from '@/data/notebook';
import { note } from '@/data/problems';
import { startPurchases } from '@/data/purchases';
import { runQueue } from '@/data/queue';
import { refreshMe } from '@/data/session';

function refreshAll() {
  void sync();
  void runQueue(true);
  void refreshMe().catch(failCode);
}

const FAST = 2000;
const SLOW = 15_000;
const FAST_TRIES = 45;

/** Okunmayı ya da açıklamasını bekleyen soru varken defteri sık yeniler; uzun sürerse seyrekleşir. */
function usePolling(ready: boolean) {
  const { questions } = useNotebook();
  const waiting = useMemo(
    () => questions.filter((q) => q.status === 'queued' || q.status === 'reading' || (q.status === 'active' && q.explanationStatus === 'pending')).map((q) => q.id).join(),
    [questions],
  );
  useEffect(() => {
    if (!ready || !waiting) return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(async () => {
        if (AppState.currentState === 'active') await sync();
        next();
      }, tries++ < FAST_TRIES ? FAST : SLOW);
    };
    next();
    return () => clearTimeout(timer);
  }, [ready, waiting]);
}

/** Oturum açıkken arka planda çalışan işler. */
export function useAppServices(ready: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!ready) return;
    refreshAll();
    void startPurchases().catch((e) => note('purchase', e));
    const app = AppState.addEventListener('change', (s) => { if (s === 'active') refreshAll(); });
    const network = onReconnect(refreshAll);
    return () => { app.remove(); network(); };
  }, [ready]);
  usePolling(ready);

  const response = useLastNotificationResponse();
  useEffect(() => {
    if (!ready || response?.notification.request.content.data?.open !== 'due') return;
    clearLastNotificationResponse();
    router.push({ pathname: '/practice', params: { due: '1' } });
  }, [ready, response, router]);
}
