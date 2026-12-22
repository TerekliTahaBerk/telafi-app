import { CameraView } from 'expo-camera';
import { type Ref, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import type { Size } from '@/lib/crop';
import type { TextLine } from '@/lib/find-question';

export type LiveCameraRef = { take: () => Promise<string> };
export type LiveCameraProps = { ref: Ref<LiveCameraRef>; active: boolean; reading: boolean; flash: boolean; onLines: (lines: TextLine[], image: Size) => void; onFail: () => void };

/** Android: canlı görüntüde soru aranmaz, hep elle çekilir. iOS karşılığı `live-camera.ios.tsx`. */
export function LiveCamera({ ref, active, flash, onFail }: LiveCameraProps) {
  const camera = useRef<CameraView>(null);
  useImperativeHandle(ref, () => ({ take: async () => (await camera.current!.takePictureAsync({ quality: 1, exif: false }))!.uri }), []);
  return <CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" active={active} flash={flash ? 'on' : 'off'} onMountError={onFail} />;
}
