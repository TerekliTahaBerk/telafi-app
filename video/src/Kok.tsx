import React from 'react'
import { Composition } from 'remotion'
import { ACILIS_BOYU, Acilis } from './acilis/Acilis'
import { Kapak } from './Kapak'
import { Reels } from './reels/Reels'
import { Video, type Son } from './Video'

const FPS = 60
export const SURE = 34.5

export const Kok: React.FC = () => (
  <>
    <Composition id="Telafi" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={SURE * FPS} defaultProps={{ son: 'appstore' as Son }} />
    <Composition id="TelafiYakinda" component={Video} width={1080} height={1920} fps={FPS} durationInFrames={SURE * FPS} defaultProps={{ son: 'yakinda' as Son }} />
    <Composition id="Kapak" component={Kapak} width={1080} height={1920} fps={FPS} durationInFrames={170} />
    <Composition id="acilis" component={Acilis} width={1080} height={1920} fps={30} durationInFrames={Math.ceil(ACILIS_BOYU * 30)} />
    <Reels />
  </>
)
