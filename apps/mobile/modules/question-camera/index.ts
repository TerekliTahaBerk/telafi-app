import { requireNativeView } from 'expo';
import type { ComponentType, Ref } from 'react';
import type { NativeSyntheticEvent, ViewProps } from 'react-native';

export type CameraLines = { lines: { text: string; x: number; y: number; w: number; h: number }[]; width: number; height: number };
export type QuestionCameraRef = { takePicture: () => Promise<string> };
type Props = ViewProps & {
  ref?: Ref<QuestionCameraRef>;
  active: boolean;
  /** Görüntüdeki satırlar okunsun mu. */
  reading: boolean;
  flash: boolean;
  onLines?: (e: NativeSyntheticEvent<CameraLines>) => void;
  onFail?: () => void;
};

/** Yalnızca iOS. Android'de `live-camera.tsx` expo-camera kullanır. */
export const QuestionCameraView = requireNativeView('QuestionCamera') as ComponentType<Props>;
