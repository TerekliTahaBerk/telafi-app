import type { ErrorBoundaryProps } from 'expo-router';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { note } from '@/data/problems';
import { t } from '@/i18n';
import { Screen } from './screen';
import { StateView } from './state-view';

/** Çizilemeyen ekranın yerine geçer; uygulama kapanmaz. */
export function Broken({ error, retry }: ErrorBoundaryProps) {
  const router = useRouter();
  useEffect(() => {
    note('render', error);
    // Hata açılışta çıktıysa iOS'un açılış görüntüsü hâlâ üsttedir.
    void SplashScreen.hideAsync();
  }, [error]);
  const home = () => {
    router.dismissTo('/');
    void retry();
  };
  return <Screen><StateView title={t('broken.title')} body={t('broken.body')} main={{ label: t('retry'), onPress: () => void retry() }} others={[{ label: t('broken.home'), onPress: home }]} /></Screen>;
}
