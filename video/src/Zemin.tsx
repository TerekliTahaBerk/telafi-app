import React from 'react'
import { AbsoluteFill } from 'remotion'
import { ARA, deger, useSaniye } from './zaman'

/** Sahnenin zemini: bir noktadan büyüyen daire olarak açılır (dolan yuvarlak). */
export const Zemin: React.FC<{
  renk: string
  an: number
  bitis: number
  sure?: number
  merkez?: { x: number; y: number }
  ilkR?: number
  easing?: (n: number) => number
  children?: React.ReactNode
}> = ({ renk, an, bitis, sure = 0.42, merkez = { x: 540, y: 960 }, ilkR = 0, easing = ARA, children }) => {
  const t = useSaniye()
  if (t < an || t >= bitis) return null
  const uzak = Math.max(...[[0, 0], [1080, 0], [0, 1920], [1080, 1920]].map(([x, y]) => Math.hypot(x - merkez.x, y - merkez.y))) + 4
  const r = deger(t, [an, an + sure], [ilkR, uzak], easing)
  return (
    <AbsoluteFill style={{ background: renk, clipPath: t < an + sure ? `circle(${r}px at ${merkez.x}px ${merkez.y}px)` : undefined, overflow: 'hidden' }}>
      {children}
    </AbsoluteFill>
  )
}
