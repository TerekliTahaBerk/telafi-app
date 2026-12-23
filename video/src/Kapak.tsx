import React from 'react'
import { AbsoluteFill } from 'remotion'
import { Kanca } from './sahne/Kanca'
import { LOGO } from './sahne/Cek'
import { BASLIK, R } from './tema'

/** Kapak görseli, videonun 162. karesinden (2,7. saniye) çizilir. Instagram profilinde 3:4 kırpılır (240-1680 arası görünür): yazı ve logo bu aralıkta durur. */
export const Kapak: React.FC = () => (
  <AbsoluteFill style={{ background: R.kagit }}>
    <AbsoluteFill style={{ translate: '0px 206px' }}>
      <Kanca />
    </AbsoluteFill>
    <div style={{ position: 'absolute', left: 86, top: 278, display: 'flex', alignItems: 'center', gap: 20, fontFamily: BASLIK, fontWeight: 700, fontSize: 66, lineHeight: 1, letterSpacing: '-0.03em', color: R.lacivert }}>
      <svg width={64} height={64} viewBox="-1.46 -1.46 2.92 2.92">
        {LOGO.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={0.44} fill={i === 4 ? R.mavi : R.lacivert} />)}
      </svg>
      Telafi
    </div>
  </AbsoluteFill>
)
