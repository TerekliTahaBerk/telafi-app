// Hatalar en baştan yakalansın diye her şeyden önce yüklenir.
import { atPlace } from '@/data/problems';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { STIXTwoText_400Regular } from '@expo-google-fonts/stix-two-text/400Regular';
import { STIXTwoText_700Bold } from '@expo-google-fonts/stix-two-text/700Bold';
import { useFonts } from 'expo-font';
import { Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { Opening } from '@/components/opening';
import { useDark } from '@/data/appearance';
import { useMe } from '@/data/session';
import { useAppServices } from '@/hooks/use-app-services';
import { signedUp } from '@/lib/access';
import { C } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export { Broken as ErrorBoundary } from '@/components/broken';

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    BricolageGrotesque_700Bold, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, STIXTwoText_400Regular, STIXTwoText_700Bold,
  });
  // Yeni ekran çizilirken çıkan hata da kendi ekranına yazılsın diye etkide değil burada verilir.
  atPlace(useSegments().join('/'));
  const me = useMe();
  const dark = useDark();
  const ready = !!me && signedUp(me);
  /** Oturum ya da kayıt durumu değişince kapanan ekranların yerine açılacak ekran. */
  const start = ready ? '(tabs)' : me ? 'onboarding' : 'welcome';
  const show = loaded || !!failed;
  const [opening, setOpening] = useState(true);
  const opened = useCallback(() => setOpening(false), []);
  useAppServices(ready && show);
  // CSS animasyonları ilk kareyi son hâliyle çizer. iOS'un açılış görüntüsü o kare geçene kadar üstte kalır.
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => void SplashScreen.hideAsync(), 80);
    return () => clearTimeout(id);
  }, [show]);
  if (!show) return null;

  return (
    <>
      <Stack screenOptions={{ headerShown: false, statusBarStyle: opening || dark ? 'light' : 'dark', contentStyle: { backgroundColor: C.ground } }}>
        <Stack.Protected guard={ready} redirectTo={start}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="camera" options={{ gestureEnabled: false, animation: 'fade', statusBarStyle: 'light', contentStyle: { backgroundColor: C.camera } }} />
          <Stack.Screen name="added/[id]" options={{ gestureEnabled: false }} />
          <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
          {['ai-consent', 'exam', 'queue', 'search', 'write', 'capture/[id]', 'reason/[id]', 'topic/[id]', 'question/[id]', 'practice', 'booklet/[id]', 'limit', 'reminder', 'appearance', 'data', 'delete-account']
            .map((name) => <Stack.Screen key={name} name={name} />)}
        </Stack.Protected>
        <Stack.Protected guard={!!me && !ready} redirectTo={start}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!me} redirectTo={start}>
          <Stack.Screen name="welcome" />
          <Stack.Screen name="sign-in" />
          <Stack.Screen name="code" />
        </Stack.Protected>
      </Stack>
      <Opening onDone={opened} />
    </>
  );
}
