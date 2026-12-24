import React from 'react'
import { AbsoluteFill, Img, staticFile } from 'remotion'
import { COZUM } from '../sahne/Kitapcik'
import { BOY, Dokunus, EN, Ekran, Klip, Telefon } from '../Telefon'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { Son } from './Son'
import { Anlatici, METIN, R, Serit, Ses, Soz, at, type Durak } from './parca'
import { ZEMIN, type DefterVeri } from './veri'

type Parca = { v: DefterVeri }

const Sahne: React.FC<{ v: DefterVeri; bit: number; duraklar: Omit<Durak, 'nokta'>[]; children: React.ReactNode; ust?: React.ReactNode }> = ({ v, bit, duraklar, children, ust }) => {
  const r = ZEMIN[v.zemin]
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      {children}
      <Anlatici boy={v.kanca.split('\n').some((s) => s.length > 16) ? 102 : 112} renk={r.yazi} ust={250} duraklar={[{ an: 0, yazi: v.kanca }, ...duraklar].map((d, i, h) => ({ ...d, nokta: i === h.length - 1 ? 'dolu' : 'halka', noktaRenk: r.nokta }))} />
      {ust}
      <Son an={bit} ad="siradaki" zemin={r.kapanis} soru={'Sıradaki\nyanlışını'} />
      {[0, ...duraklar.map((d) => d.an)].map((an, i) => <Soz key={i} ad={`${v.id}-s${i}`} an={an + 0.1} />)}
      <Ses ad="yatak" an={0} sure={bit} dongu />
    </AbsoluteFill>
  )
}

/** Basılı kitapçık aşağıdan gelir, kumaş sorusuna yaklaşılır, kalemle çözülür. */
export const KitapcikSayfa: React.FC<{ an: number }> = ({ an }) => {
  const t = useSaniye()
  const g = giris(t, an, 0.6, CIK)
  const z = giris(t, an + 0.7, 0.8, ARA)
  // Sayfanın 990 birimlik ölçüsünde 4. soru (kumaş) ekrana yaklaşır.
  const fx = 495 + (721 - 495) * z
  const fy = 700 + (236 - 700) * z
  const olcek = 0.9 + 1.2 * z
  const y = 2500 - 1230 * g - 220 * z
  if (g <= 0) return null
  return (
    <AbsoluteFill style={{ clipPath: 'inset(520px 0 0 0)' }}>
      <div style={{ position: 'absolute', left: 540 - fx, top: y - fy, width: 990, height: 1401, background: '#fff', borderRadius: 4, transformOrigin: `${fx}px ${fy}px`, transform: `rotate(${-2 + z}deg) scale(${olcek})` }}>
        <Img src={staticFile('kare/kitapcik-1.png')} style={{ width: 990, height: 1401 }} />
        <svg width={990} height={1401} style={{ position: 'absolute', inset: 0 }}>
          {COZUM.map(([ciz, sure, yol], i) => {
            const p = giris(t, an + 1.5 + (ciz - COZUM[0][0]) * 1.6, sure * 1.6, ARA)
            return p > 0 ? <path key={i} d={yol} fill="none" stroke={R.mavi} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} /> : null
          })}
        </svg>
      </div>
    </AbsoluteFill>
  )
}

export const KITAPCIK = 12
const KAGIT = 7.5
/** Konu seç, mailine gelsin, kâğıtta çöz. */
export const KitapcikReel: React.FC<Parca> = ({ v }) => {
  const t = useSaniye()
  return (
    <Sahne v={v} bit={KITAPCIK} duraklar={[{ an: 3.4, yazi: 'Telafi dizsin,\nmailine atsın' }, { an: KAGIT, yazi: 'Çıktısını al,\nkâğıtta çöz' }]}>
      <Telefon koyu kamera={{ olcek: deger(t, [0, 3, 3.6], [1.62, 1.62, 1.56], CIK), x: 540, y: 520 + giris(t, KAGIT, 0.5, ARA) * 1500 }}>
        <Klip dosya="pdf" an={0} bitis={3.4} kaynak={6.6} hiz={0.7} />
        <Klip dosya="pdf" an={3.4} bitis={5.4} kaynak={19.6} />
        <Klip dosya="pdf" an={5.4} bitis={KAGIT + 0.6} kaynak={22.5} hiz={0.4} />
        <Dokunus an={1.46} x={150} y={193} />
        <Dokunus an={1.7} x={150} y={394} />
        <Dokunus an={2.1} x={150} y={494} />
      </Telefon>
      <KitapcikSayfa an={KAGIT} />
      {[1.46, 1.7, 2.1].map((an) => <Ses key={an} ad="tik" an={an} ses={1.4} sure={0.2} />)}
      <Ses ad="gecis" an={KAGIT - 0.1} sure={0.6} />
      {[1.5, 2.1, 3.0].map((k) => <Ses key={k} ad="kalem" an={KAGIT + k} sure={0.45} />)}
      <Ses ad="dogru" an={KAGIT + 3.4} />
    </Sahne>
  )
}

export const TEKRAR = 12.4
const GUN = ['yarın', '+3 gün', '+7 gün', '+15 gün', '+30 gün']
const SIRA = 5.9
/** Aynı soru beş kez: her doğruda bir yuvarlak dolar, beşincide kapanır. */
export const TekrarReel: React.FC<Parca> = ({ v }) => {
  const t = useSaniye()
  const g = giris(t, SIRA - 0.3, 0.45, CIK)
  return (
    <Sahne v={v} bit={TEKRAR} duraklar={[{ an: 2.4, yazi: 'Doğru yaptın,\nyine soracak' }, { an: SIRA, yazi: 'Beşinci doğruda\nsoru kapanır' }]}
      ust={g > 0 ? (
        <div style={{ position: 'absolute', inset: 0, translate: `${(1 - g) * 1150}px 0px` }}>
          <Serit ust={900} boy={360}>
            {GUN.map((ad, i) => {
              const an = SIRA + 0.5 + i * 0.95
              const p = giris(t, an, 0.3, YAY)
              const vur = deger(t, [an, an + 0.1, an + 0.45], [0, 1, 0])
              return (
                <div key={ad} style={at(40 + i * 178, 74, { width: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 })}>
                  <div style={{ position: 'relative', width: 126, height: 126, boxSizing: 'border-box', borderRadius: '50%', border: `11px solid ${p > 0.5 ? R.lacivert : R.kirmizi}`, scale: String(1 + 0.16 * vur) }}>
                    <div style={{ position: 'absolute', inset: -9, borderRadius: '50%', background: R.lacivert, scale: String(p) }} />
                  </div>
                  <div style={{ fontFamily: METIN, fontWeight: 600, fontSize: 42, lineHeight: 1, color: R.lacivert, whiteSpace: 'nowrap' }}>{ad}</div>
                </div>
              )
            })}
          </Serit>
        </div>
      ) : null}>
      <Telefon koyu kamera={{ olcek: deger(t, [0, 2.2, 2.8, SIRA, SIRA + 0.5], [1.62, 1.62, 1.56, 1.56, 1.5], CIK), x: 540, y: 520 }}>
        <Klip dosya="tekrar" an={0} bitis={2.4} kaynak={2.2} />
        <Klip dosya="tekrar" an={2.4} bitis={5.2} kaynak={8.4} hiz={0.55} />
        <Klip dosya="tekrar" an={5.2} bitis={TEKRAR + 1} kaynak={9.9} hiz={0.02} />
        <div style={{ position: 'absolute', inset: 0, background: '#0B0D13', opacity: 0.55 * g }} />
        <Dokunus an={1.1} x={220} y={716} renk="255,255,255" />
        <Dokunus an={3.02} x={150} y={451} />
      </Telefon>
      <Ses ad="tik" an={1.1} ses={1.4} sure={0.2} />
      <Ses ad="tik" an={3.02} ses={1.4} sure={0.2} />
      <Ses ad="nota" an={3.3} />
      <Ses ad="gecis" an={SIRA - 0.35} sure={0.6} />
      {GUN.map((ad, i) => <Ses key={ad} ad={i === 4 ? 'dogru' : 'nota'} an={SIRA + 0.5 + i * 0.95} />)}
    </Sahne>
  )
}

export const ICGORU = 11.6
// Kartlar aynı ekran görüntüsünün büyütülmüş parçaları (1320 × 2868 piksel içinde).
const Kart: React.FC<{ an: number; bitis: number; ust: number; x: number; y: number; w: number; h: number }> = ({ an, bitis, ust, x, y, w, h }) => {
  const t = useSaniye()
  const g = giris(t, an, 0.45, YAY) * (1 - giris(t, bitis, 0.25, ARA))
  if (g <= 0) return null
  const k = 960 / w
  return (
    <div style={at(60, ust, { width: 960, height: h * k, borderRadius: 60, overflow: 'hidden', boxShadow: '0 40px 90px rgba(0,0,0,0.55)', translate: `0px ${(1 - g) * 500}px`, opacity: Math.min(1, g * 2) })}>
      <Img src={staticFile('kare/icgoru.png')} style={{ position: 'absolute', left: -x * k, top: -y * k, width: 1320 * k, height: 2868 * k }} />
    </div>
  )
}
/** Karne günü: hangi hafta, hangi neden, nereden başlanır. */
export const IcgoruReel: React.FC<Parca> = ({ v }) => {
  const t = useSaniye()
  const koyu = giris(t, 2.9, 0.4)
  return (
    <Sahne v={v} bit={ICGORU} duraklar={[{ an: 2.9, yazi: 'Kaçını kapattın,\nhafta hafta' }, { an: 6, yazi: 'Çoğunu neden\nkaçırdın' }, { an: 8.9, yazi: 'Tatilde\noradan başla' }]}
      ust={
        <>
          <Kart an={2.9} bitis={5.9} ust={720} x={60} y={803} w={1200} h={790} />
          <Kart an={6} bitis={ICGORU + 1} ust={840} x={60} y={2237} w={1200} h={237} />
        </>
      }>
      <Telefon koyu kamera={{ olcek: deger(t, [0, 2.9, 3.4], [1.62, 1.68, 1.5], CIK), x: 540, y: 520 }}>
        <Ekran dosya="icgoru" />
        <div style={{ position: 'absolute', left: 0, top: 0, width: EN, height: BOY, background: '#0B0D13', opacity: 0.6 * koyu }} />
      </Telefon>
      <Ses ad="gecis" an={2.75} sure={0.6} />
      <Ses ad="nota" an={3} />
      <Ses ad="gecis" an={5.85} sure={0.6} />
      <Ses ad="nota" an={6.1} />
      <Ses ad="dogru" an={8.9} />
    </Sahne>
  )
}
