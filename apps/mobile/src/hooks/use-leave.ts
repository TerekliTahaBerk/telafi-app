import { useIsFocused, useNavigation, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { t } from '@/i18n';

/** Kaydedilmemiş değişiklik varken ekran sorulmadan kapanmaz; kenardan kaydırma da o sırada kapanır. Geri düğmesinin işini döndürür. */
export function useLeave(changed: boolean) {
  const router = useRouter();
  const navigation = useNavigation();
  const focused = useIsFocused();
  useEffect(() => { if (focused) navigation.setOptions({ gestureEnabled: !changed }); }, [navigation, focused, changed]);
  return () => {
    if (!changed) return router.back();
    Alert.alert(t('review.leave.title'), t('review.leave.body'), [
      { text: t('review.leave.no'), style: 'cancel' },
      { text: t('review.leave.yes'), style: 'destructive', onPress: () => router.back() },
    ]);
  };
}
