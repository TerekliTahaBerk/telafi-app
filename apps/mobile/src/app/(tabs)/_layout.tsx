import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/tab-bar';
import { C } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.ground } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="insight" />
      <Tabs.Screen name="pdf" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
