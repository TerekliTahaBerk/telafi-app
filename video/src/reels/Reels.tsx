import React from 'react'
import { Composition } from 'remotion'
import { Defter, defterBoyu } from './Defter'
import { Hangisi, hangisiBoyu } from './Hangisi'
import { Hata, hataBoyu } from './Hata'
import { Sozcuk, sozcukBoyu } from './Sozcuk'
import { Sure, sureBoyu } from './Sure'
import { GUNLER, type Veri } from './veri'

const FPS = 30
const boy = (v: Veri) => (v.kalip === 'sure' ? sureBoyu(v) : v.kalip === 'hata' ? hataBoyu(v) : v.kalip === 'sozcuk' ? sozcukBoyu(v) : v.kalip === 'hangisi' ? hangisiBoyu(v) : defterBoyu(v))
const Reel: React.FC<{ v: Veri }> = ({ v }) =>
  v.kalip === 'sure' ? <Sure v={v} /> : v.kalip === 'hata' ? <Hata v={v} /> : v.kalip === 'sozcuk' ? <Sozcuk v={v} /> : v.kalip === 'hangisi' ? <Hangisi v={v} /> : <Defter v={v} />

/** Takvimdeki her gün bir kompozisyon. */
export const Reels: React.FC = () => (
  <>
    {GUNLER.map((v) => (
      <Composition key={v.id} id={v.id} component={Reel} width={1080} height={1920} fps={FPS} durationInFrames={Math.ceil(boy(v) * FPS)} defaultProps={{ v }} />
    ))}
  </>
)
