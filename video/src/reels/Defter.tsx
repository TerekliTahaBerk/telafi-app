import React from 'react'
import { AbsoluteFill } from 'remotion'
import { Dokunus, Klip, Telefon, type Kamera } from '../Telefon'
import { ARA, CIK, deger, useSaniye } from '../zaman'
import { Son, sonBoyu } from './Son'
import { ICGORU, IcgoruReel, KITAPCIK, KitapcikReel, TEKRAR, TekrarReel } from './DefterDiger'
import { Anlatici, Ses, Soz } from './parca'
import { ZEMIN, type DefterVeri } from './veri'

const CEKTI = 2.63
const OKU = 3.0
const SOR = 6.4
const DOL = 9.75
const BIT = 13.2
const DIGER = { kitapcik: [KITAPCIK, KitapcikReel], tekrar: [TEKRAR, TekrarReel], icgoru: [ICGORU, IcgoruReel] } as const
const diger = (v: DefterVeri) => DIGER[v.ekran as keyof typeof DIGER]
export const defterBoyu = (v: DefterVeri) => (diger(v)?.[0] ?? BIT) + sonBoyu('siradaki')
const DOLUS = [10.05, 10.6, 11.15, 11.7, 12.25]

const kamera = (t: number): Kamera => {
  const a = [0, 2.2, 3.1, 6.2, 6.8, 9.6, 10.1, 12.2, 12.7]
  return { olcek: deger(t, a, [1.46, 1.46, 1.76, 1.8, 1.62, 1.62, 1.9, 1.9, 2.05], CIK), x: 540, y: deger(t, a, [520, 520, 520, 520, 520, 520, 520, 520, 520], ARA) }
}

/** Cuma videosu: `ekran` hangi özelliğin gösterileceğini söyler. */
export const Defter: React.FC<{ v: DefterVeri }> = ({ v }) => {
  const Diger = diger(v)?.[1]
  return Diger ? <Diger v={v} /> : <Cek v={v} />
}

/** Uygulamanın gerçek kaydı: çek, okusun, günü gelince sorsun, yuvarlak dolsun. */
const Cek: React.FC<{ v: DefterVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Telefon kamera={kamera(t)} koyu>
        <Klip dosya="cekim" an={0} bitis={OKU} kaynak={3.2} />
        <Klip dosya="oku" an={OKU} bitis={SOR} kaynak={0.14} />
        <Klip dosya="tekrar" an={SOR} bitis={8.3} kaynak={2.5} />
        <Klip dosya="tekrar" an={8.3} bitis={DOL} kaynak={8.4} />
        <Klip dosya="tekrar" an={DOL} bitis={DOLUS[1]} kaynak={16.6} />
        <Klip dosya="tekrar" an={DOLUS[1]} bitis={DOLUS[2]} kaynak={23.12} />
        <Klip dosya="tekrar" an={DOLUS[2]} bitis={DOLUS[3]} kaynak={30.65} />
        <Klip dosya="tekrar" an={DOLUS[3]} bitis={DOLUS[4]} kaynak={38.35} />
        <Klip dosya="tekrar" an={DOLUS[4]} bitis={BIT + 1} kaynak={39.84} hiz={0.9} />
        <Dokunus an={0.75} x={386} y={888} renk="255,255,255" />
        <Dokunus an={SOR + 0.8} x={220} y={716} renk="255,255,255" />
        <Dokunus an={8.64} x={150} y={451} />
      </Telefon>
      <AbsoluteFill style={{ background: '#fff', opacity: deger(t, [CEKTI - 0.03, CEKTI, CEKTI + 0.35], [0, 0.6, 0]) }} />
      <Anlatici
        boy={112} renk={r.yazi} ust={250}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: r.nokta },
          { an: OKU, yazi: 'Çek,\nTelafi okusun', nokta: 'halka', noktaRenk: r.nokta },
          { an: SOR, yazi: 'Günü gelince\nyeniden sorsun', nokta: 'halka', noktaRenk: r.nokta },
          { an: DOL, yazi: 'Çözdükçe\nyuvarlak dolsun', nokta: 'dolu', noktaRenk: r.nokta },
        ]}
      />
      <Son an={BIT} ad="siradaki" zemin={r.kapanis} soru={'Sıradaki\nyanlışını'} />
      {[0.1, OKU + 0.1, SOR + 0.1, DOL + 0.1].map((an, i) => <Soz key={i} ad={`${v.id}-s${i}`} an={an} />)}

      <Ses ad="yatak" an={0} sure={BIT} dongu />
      <Ses ad="tik" an={0.75} ses={1.4} sure={0.2} />
      <Ses ad="son" an={CEKTI} sure={0.2} />
      <Ses ad="gecis" an={SOR - 0.25} sure={0.6} />
      <Ses ad="tik" an={SOR + 0.8} ses={1.4} sure={0.2} />
      <Ses ad="tik" an={8.64} ses={1.4} sure={0.2} />
      {DOLUS.map((an) => <Ses key={an} ad="nota" an={an} />)}
      <Ses ad="dogru" an={DOLUS[4] + 0.1} />
    </AbsoluteFill>
  )
}
