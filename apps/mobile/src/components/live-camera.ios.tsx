import { useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { QuestionCameraView, type QuestionCameraRef } from '../../modules/question-camera';
import type { LiveCameraProps } from './live-camera';

/** Kendi kamera görünümümüz: önizleme sürerken yazı satırlarını da bildirir. */
export function LiveCamera({ ref, active, reading, flash, onLines, onFail }: LiveCameraProps) {
  const camera = useRef<QuestionCameraRef>(null);
  useImperativeHandle(ref, () => ({ take: () => camera.current!.takePicture() }), []);
  return (
    <QuestionCameraView
      ref={camera} style={StyleSheet.absoluteFill} active={active} reading={reading} flash={flash} onFail={onFail}
      onLines={({ nativeEvent: { lines, width, height } }) => onLines(lines, { w: width, h: height })}
    />
  );
}
