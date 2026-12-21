import { I18nManager } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { C } from '@/theme';

const PATHS = {
  back: ['M15 5l-7 7 7 7'],
  next: ['M9 5l7 7-7 7'],
  close: ['M6 6l12 12M18 6L6 18'],
  flash: ['M13 2L5 14h6l-1 8 9-13h-6z'],
  notebook: ['M6 3h13v18H6zM3 7h5M3 12h5M3 17h5'],
  insight: ['M4 20V11M10 20V4M16 20v-7M22 20H2'],
  camera: ['M3 7h4l2-3h6l2 3h4v13H3z'],
  pdf: ['M5 2h9l5 5v15H5zM14 2v5h5M9 13h6M9 17h6'],
  account: ['M4 21c0-4 3.5-7 8-7s8 3 8 7'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
} as const;
export type IconName = keyof typeof PATHS;
const MIRRORED: IconName[] = ['back', 'next'];

export function Icon({ name, size = 24, color = C.ink, width = 2 }: { name: IconName; size?: number; color?: string; width?: number }) {
  const flip = I18nManager.isRTL && MIRRORED.includes(name);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      {PATHS[name].map((d) => <Path key={d} d={d} />)}
      {name === 'camera' && <Circle cx={12} cy={13} r={4} />}
      {name === 'account' && <Circle cx={12} cy={8} r={4} />}
    </Svg>
  );
}

/** Beş yuvarlaktan oluşan T işareti. */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {[[4, 4], [12, 4], [20, 4], [12, 12]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.6} fill={C.ink} />)}
      <Circle cx={12} cy={20} r={3.6} fill={C.blue} />
    </Svg>
  );
}
