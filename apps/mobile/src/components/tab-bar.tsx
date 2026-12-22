import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Navbar, type TabName } from './navbar';

/** Sekmeli ekranların çubuğu; gezinmeyi expo-router yapar. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const active = state.routes[state.index]!.name as TabName;
  return (
    <Navbar
      active={active}
      onTab={(name) => {
        const route = state.routes.find((r) => r.name === name)!;
        const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (name !== active && !e.defaultPrevented) navigateToTab(route.key);
      }}
    />
  );
}
