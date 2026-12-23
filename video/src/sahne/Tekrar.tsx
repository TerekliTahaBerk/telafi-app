import React from 'react'
import { Img, staticFile } from 'remotion'
import { R } from '../tema'
import { Dokunus, Klip, Telefon, type Kamera } from '../Telefon'
import { Yazi } from '../Yazi'
import { Zemin } from '../Zemin'
import { ARA, CIK, GIR, YAY, deger, giris, soz, useSaniye } from '../zaman'

const AC = 16.72
export const KAPAN = 23.5
// Beş doğru cevabın vuruşları; sonuncusu "dolar" sözüne denk gelir.
export const DOLUS = [19.6, 20.5, 21, 21.5, 22]
const INIS = 22.42

const kamera = (t: number): Kamera => {
  const a = [AC, 17.3, 18.1, 18.75, 19.3, 19.85, 21.98, 22.45, 23.5]
  return {
    olcek: deger(t, a, [1.5, 1.5, 1.5, 1.84, 1.84, 1.6, 1.62, 2.02, 2.05], CIK),
    x: 540,
    y: deger(t, a, [560, 520, 520, 520, 520, 690, 690, 520, 520], CIK),
  }
}

/** Uygulamanın kendi "Doğru, telafi edildi" kartı. */
const DogruKart: React.FC = () => {
  const t = useSaniye()
  if (t < 19.2 || t > 22.4) return null
  const g = giris(t, 19.22, 0.5, YAY)
  const git = giris(t, 21.98, 0.3, GIR)
  const vur = DOLUS.slice(1, 4).reduce((v, an) => v + deger(t, [an - 0.04, an + 0.04, an + 0.3], [0, 1, 0]), 0)
  return (
    <div
      style={{
        position: 'absolute', left: 50, top: 1330, width: 980, height: 415, borderRadius: 72, overflow: 'hidden', background: '#fff',
        translate: `0px ${(1 - g) * 760 + git * 760}px`, scale: String(1 + 0.022 * vur),
        boxShadow: '0 34px 80px rgba(80,20,40,0.26), 0 6px 18px rgba(80,20,40,0.12)',
      }}
    >
      <Img src={staticFile('kare/dogru-kart.png')} style={{ width: '100%' }} />
    </div>
  )
}

/** Telefondaki beş küçük halka büyüyüp öne çıkar, her doğruda biri dolar, sonunda ekrandaki yerlerine iner. */
const Besli: React.FC = () => {
  const t = useSaniye()
  if (t < 19.3 || t > INIS + 0.55) return null
  const k = kamera(t)
  const cik = giris(t, 19.3, 0.5, CIK)
  const in_ = giris(t, 22.02, INIS - 22.02, ARA)
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
      {DOLUS.map((an, i) => {
        const kucuk = { x: k.x + (178.2 + i * 21.05 - 220) * k.olcek, y: k.y + 89.2 * k.olcek, r: 6.6 * k.olcek }
        const buyuk = { x: 540 + (i - 2) * 186, y: 566, r: 66 }
        const ekran = { x: k.x + (45 + i * 87.53 - 220) * k.olcek, y: k.y + 158.2 * k.olcek, r: 25 * k.olcek }
        const ara = (a: number, b: number, c: number) => a + (b - a) * cik + (c - b) * in_
        const x = ara(kucuk.x, buyuk.x, ekran.x)
        const y = ara(kucuk.y, buyuk.y, ekran.y) - Math.sin(in_ * Math.PI) * 40
        const r = ara(kucuk.r, buyuk.r, ekran.r)
        const dolu = giris(t, an - 0.02, 0.26, YAY)
        const zip = deger(t, [an - 0.04, an + 0.07, an + 0.4], [0, 1, 0])
        const dalga = giris(t, an, 0.6, CIK)
        const soluk = 1 - giris(t, INIS + 0.05, 0.1)
        return (
          <g key={i} transform={`translate(${x} ${y})`} opacity={Math.min(1, cik * 3) * soluk}>
            <circle r={r * (1 + 0.9 * dalga)} fill="none" stroke={R.lacivert} strokeWidth={5} opacity={dalga > 0 ? 0.4 * (1 - dalga) : 0} />
            <circle r={Math.max(0, r - 5)} fill="#fff" stroke={R.kirmizi} strokeWidth={r * 0.14} />
            {dolu > 0 ? <circle r={r * dolu * (1 + 0.12 * zip)} fill={R.lacivert} /> : null}
          </g>
        )
      })}
      {/* İnişte kısa parıltı */}
      {DOLUS.map((_, i) => {
        const d = giris(t, INIS + i * 0.03, 0.5, CIK)
        if (d <= 0 || d >= 1) return null
        return <circle key={`d${i}`} cx={k.x + (45 + i * 87.53 - 220) * k.olcek} cy={k.y + 158.2 * k.olcek} r={25 * k.olcek * (1 + 0.8 * d)} fill="none" stroke={R.mavi} strokeWidth={6} opacity={0.5 * (1 - d)} />
      })}
    </svg>
  )
}

export const Tekrar: React.FC = () => {
  const t = useSaniye()
  return (
    <Zemin renk={R.pembeKoyu} an={AC} bitis={KAPAN} merkez={{ x: 540, y: 1400 }} sure={0.45}>
      <Telefon kamera={kamera(t)}>
        <Klip dosya="tekrar" an={AC} bitis={18.6} kaynak={2.5} />
        <Klip dosya="tekrar" an={18.6} bitis={19.95} kaynak={8.4} />
        <Klip dosya="tekrar" an={19.95} bitis={20.5} kaynak={16.6} hiz={1.3} />
        <Klip dosya="tekrar" an={20.5} bitis={21} kaynak={23.12} hiz={1.3} />
        <Klip dosya="tekrar" an={21} bitis={21.5} kaynak={30.65} hiz={1.3} />
        <Klip dosya="tekrar" an={21.5} bitis={22} kaynak={38.35} hiz={1.3} />
        <Klip dosya="tekrar" an={22} bitis={INIS} kaynak={39.84} hiz={0.25} />
        <Klip dosya="tekrar" an={INIS} bitis={KAPAN} kaynak={41.3} hiz={0.5} />
        <Dokunus an={17.52} x={220} y={716} renk="255,255,255" />
        <Dokunus an={18.94} x={150} y={451} />
      </Telefon>
      <DogruKart />
      <Besli />
      <Yazi
        boy={94} renk={R.lacivert} cikis={19.85} ust={220}
        satirlar={[
          [{ yazi: 'Günü', an: soz('gunu', 15.22) }, { yazi: 'gelince', an: soz('gunu', 15.46) }, { yazi: 'aynı', an: soz('gunu', 16.22) }],
          [{ yazi: 'soruyu', an: soz('gunu', 16.5) }, { yazi: 'yeniden', an: soz('gunu', 16.84), renk: R.mavi }, { yazi: 'sorar.', an: soz('gunu', 17.3) }],
        ]}
      />
      <Yazi
        boy={108} renk={R.lacivert} cikis={KAPAN + 1}
        satirlar={[
          [{ yazi: 'Doğru', an: soz('dolar', 18.04) }, { yazi: 'çözdükçe', an: soz('dolar', 18.4) }],
          [{ yazi: 'yuvarlaklar', an: soz('dolar', 18.98) }, { yazi: 'dolar.', an: soz('dolar', 19.74), renk: R.mavi }],
        ]}
      />
    </Zemin>
  )
}
