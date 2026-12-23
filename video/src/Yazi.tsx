import React from 'react'
import { BASLIK } from './tema'
import { CIK, GIR, deger, giris, useSaniye } from './zaman'

export type Kelime = { yazi: string; an: number; renk?: string; fosfor?: string }

/** Seslendirmeyle aynı anda, kelime kelime yükselen başlık. */
export const Yazi: React.FC<{
  satirlar: Kelime[][]
  boy: number
  renk: string
  cikis: number
  ust?: number
  sol?: number
}> = ({ satirlar, boy, renk, cikis, ust = 196, sol = 84 }) => {
  const t = useSaniye()
  const ilk = satirlar[0][0].an
  if (t < ilk - 0.1 || t > cikis + 0.3) return null
  const git = giris(t, cikis, 0.22, GIR)
  return (
    <div
      style={{
        position: 'absolute',
        left: sol,
        top: ust,
        fontFamily: BASLIK,
        fontWeight: 700,
        fontSize: boy,
        lineHeight: 1.06,
        letterSpacing: '-0.025em',
        color: renk,
        opacity: 1 - git,
        translate: `0px ${-40 * git}px`,
        whiteSpace: 'nowrap',
      }}
    >
      {satirlar.map((satir, i) => (
        <div key={i} style={{ display: 'flex', gap: '0.24em' }}>
          {satir.map((k, j) => {
            const g = giris(t, k.an - 0.06, 0.38, CIK)
            const f = k.fosfor ? deger(t, [k.an + 0.05, k.an + 0.4], [0, 100]) : 0
            return (
              <span
                key={j}
                style={{
                  display: 'inline-block',
                  position: 'relative',
                  opacity: Math.min(1, g * 1.6),
                  translate: `0px ${(1 - g) * 0.55}em`,
                  rotate: `${(1 - g) * 5}deg`,
                  transformOrigin: '0% 100%',
                  color: k.renk,
                }}
              >
                {k.fosfor ? (
                  <span
                    style={{
                      position: 'absolute',
                      inset: '0.12em -0.1em -0.02em -0.1em',
                      background: k.fosfor,
                      borderRadius: '0.12em',
                      clipPath: `inset(0 ${100 - f}% 0 0)`,
                    }}
                  />
                ) : null}
                <span style={{ position: 'relative' }}>{k.yazi}</span>
              </span>
            )
          })}
        </div>
      ))}
    </div>
  )
}
