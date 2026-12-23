import React from 'react'
import { Audio } from '@remotion/media'
import { AbsoluteFill, staticFile } from 'remotion'
import { R } from './tema'
import { Kanca } from './sahne/Kanca'
import { Cek } from './sahne/Cek'
import { Oku } from './sahne/Oku'
import { Tekrar } from './sahne/Tekrar'
import { Karanlik } from './sahne/Karanlik'
import { Kitapcik } from './sahne/Kitapcik'
import { Kapanis } from './sahne/Kapanis'

export type Son = 'appstore' | 'yakinda'

// Sahneler tek saatle çalışır; sonra gelen öncekinin üstüne açılır.
export const Video: React.FC<{ son: Son }> = ({ son }) => (
  <AbsoluteFill style={{ background: R.kagit }}>
    <Audio src={staticFile('ses/karisim.wav')} />
    <Kanca />
    <Cek />
    <Oku />
    <Tekrar />
    <Karanlik />
    <Kitapcik />
    <Kapanis son={son} />
  </AbsoluteFill>
)
