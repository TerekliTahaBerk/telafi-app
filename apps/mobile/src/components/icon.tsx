import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useDark } from '@/data/appearance';
import { C } from '@/theme';

const PATHS = {
  back: ['M15 5l-7 7 7 7'],
  next: ['M9 5l7 7-7 7'],
  close: ['M6 6l12 12M18 6L6 18'],
  flash: ['M13 2L5 14h6l-1 8 9-13h-6z'],
  notebook: ['M7 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z', 'M4 8h4M4 12h4M4 16h4'],
  insight: ['M5 12h2a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1z', 'M11 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M17 9h2a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z'],
  camera: ['M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z'],
  cameraOff: ['M4 8h3.2l1.6-2.5h6.4L16.8 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z', 'M4 21L20 4'],
  pdf: ['M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M14 3v5h5M9.5 13h5M9.5 17h5'],
  account: ['M4.5 20.5c.6-4 3.7-6 7.5-6s6.9 2 7.5 6z'],
  lock: ['M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  search: ['M16 16l4.5 4.5'],
  clock: ['M12 7v5l3 2'],
  offline: ['M3 9a14 14 0 0 1 5-3M12 5c3.5 0 6.7 1.4 9 4M6 13a9 9 0 0 1 3-2M15 11.5a9 9 0 0 1 3 1.5M12 18.5v.01M4 3l16 17'],
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, color = C.text, width = 2, fill = 'none' }: { name: IconName; size?: number; color?: ColorValue; width?: number; fill?: ColorValue }) {
  return (
    <Drawing width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name].map((d) => <Path key={d} d={d} />)}
      {(name === 'camera' || name === 'cameraOff') && <Circle cx={12} cy={13.2} r={3.4} />}
      {name === 'account' && <Circle cx={12} cy={8} r={4} />}
      {name === 'search' && <Circle cx={10.5} cy={10.5} r={6.5} />}
      {name === 'clock' && <Circle cx={12} cy={12} r={9} />}
    </Drawing>
  );
}

/** Çizim, renklerini bir kez okur; tema değişince yeniden çizilir. */
export const Drawing = (p: ComponentProps<typeof Svg>) => <Svg key={useDark() ? 'karanlik' : 'acik'} {...p} />;

/** Beş yuvarlaktan oluşan T işareti. */
export function LogoMark({ size = 24, color = C.logo, last = C.logoLast }: { size?: number; color?: ColorValue; last?: ColorValue }) {
  return (
    <Drawing width={size} height={size} viewBox="0 0 24 24">
      {[[4, 4], [12, 4], [20, 4], [12, 12]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.6} fill={color} />)}
      <Circle cx={12} cy={20} r={3.6} fill={last} />
    </Drawing>
  );
}
