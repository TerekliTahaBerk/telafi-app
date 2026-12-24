import React from 'react'
import { AbsoluteFill } from 'remotion'
import { BASLA, ILK, TOPLAN, halkalar } from '../halkalar'
import { METIN, R, SORU } from '../tema'
import { Yazi } from '../Yazi'
import { ARA, CIK, GIR, deger, giris, soz, useSaniye } from '../zaman'

/** Logonun, halkaların toplandığı orta noktası. */
export const MERKEZ = { x: 540, y: 830 }

export const Kesir: React.FC = () => (
  <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', fontSize: '0.62em', lineHeight: 1.02, margin: '0 0.12em' }}>
    <span>1</span>
    <span style={{ borderTop: '0.06em solid currentColor', padding: '0 0.14em' }}>3</span>
  </span>
)

const Kalem: React.FC<{ yol: string; an: number; sure: number; renk: string; kalin: number }> = ({ yol, an, sure, renk, kalin }) => {
  const t = useSaniye()
  const g = giris(t, an, sure, ARA)
  if (g <= 0) return null
  return (
    <path d={yol} fill="none" stroke={renk} strokeWidth={kalin} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
  )
}

const Sayfa: React.FC = () => {
  const t = useSaniye()
  const itis = deger(t, [0, 3.2], [0, 1], (x) => x)
  const vur = deger(t, [1.74, 1.8, 2.2], [0, 1, 0])
  const dus = giris(t, BASLA, 0.62, GIR)
  return (
    <div
      style={{
        position: 'absolute', left: -60, top: 712, width: 1240, height: 1500, background: '#fff', borderRadius: 10,
        boxShadow: '0 30px 80px rgba(30,24,10,0.16), 0 4px 14px rgba(30,24,10,0.10)',
        transformOrigin: '30% 20%',
        rotate: `${-2.2 + 0.7 * itis + 9 * dus}deg`,
        scale: String(1 + 0.05 * itis + 0.012 * vur),
        translate: `0px ${1500 * dus}px`,
      }}
    >
      <div style={{ position: 'absolute', left: 130, right: 130, top: 46, display: 'flex', justifyContent: 'space-between', fontFamily: METIN, fontWeight: 600, fontSize: 30, color: '#8b90a8' }}>
        <span>Deneme, TYT Matematik</span>
        <span>12</span>
      </div>
      <div style={{ position: 'absolute', left: 130, right: 130, top: 96, height: 3, background: '#d9dcea' }} />
      <div style={{ position: 'absolute', left: 162, top: 152, width: 960, fontFamily: SORU, fontSize: 53, lineHeight: 1.44, color: '#1c2036' }}>
        <b style={{ position: 'absolute', left: 0 }}>7.</b>
        <div style={{ marginLeft: 92 }}>
          Bir top kumaşın önce <Kesir />’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 40, width: 900 }}>
          {['A) 24', 'B) 30', 'C) 36', 'D) 42', 'E) 48'].map((s) => <span key={s}>{s}</span>)}
        </div>
      </div>
      <div style={{ position: 'absolute', left: 162, top: 700, width: 960, fontFamily: SORU, fontSize: 53, lineHeight: 1.44, color: '#1c2036', opacity: 0.26 }}>
        <b style={{ position: 'absolute', left: 0 }}>8.</b>
        <div style={{ marginLeft: 92 }}>
          Bir sınıftaki kız öğrencilerin sayısı, erkek öğrencilerin sayısının 2 katından 3 eksiktir. Sınıfta 33 öğrenci olduğuna göre erkek öğrenci sayısı kaçtır?
        </div>
      </div>
      <svg width={1240} height={1500} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <Kalem an={0.02} sure={0.5} renk="#2b46c9" kalin={7} yol="M 728 538 C 746 494 888 486 902 532 C 914 584 746 604 722 556 C 714 528 776 500 850 504" />
        <Kalem an={1.66} sure={0.2} renk={R.kirmizi} kalin={13} yol="M 736 484 C 788 518 846 568 906 614" />
        <Kalem an={1.84} sure={0.2} renk={R.kirmizi} kalin={13} yol="M 914 478 C 856 522 788 572 726 622" />
      </svg>
    </div>
  )
}

const Halkalar: React.FC = () => {
  const t = useSaniye()
  const hepsi = halkalar()
  if (t < 2.05 || t > 7.3) return null
  const kare = Math.max(0, Math.round((t - BASLA) * 60))
  const ciz = giris(t, 2.1, 0.42, ARA)
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      {hepsi.map((h, i) => {
        if (t < h.dogus && i > 0) return null
        const p = h.yol[Math.min(kare, h.yol.length - 1)]
        // Toplanma: önce hafifçe havalanır, sonra merkeze dönerek çekilir.
        const uzak = Math.hypot(p.x - MERKEZ.x, p.y - MERKEZ.y) / 1300
        const bas = TOPLAN + 0.02 + 0.24 * uzak
        const g = giris(t, bas, 6.98 - bas, (n) => n * n * n)
        const kalk = deger(t, [TOPLAN, TOPLAN + 0.3], [0, 26], CIK) * (1 - g)
        const aci = g * 0.85
        const dx = (p.x - MERKEZ.x) * (1 - g)
        const dy = (p.y - kalk - MERKEZ.y) * (1 - g)
        const x = MERKEZ.x + dx * Math.cos(aci) - dy * Math.sin(aci)
        const y = MERKEZ.y + dx * Math.sin(aci) + dy * Math.cos(aci)
        const olcek = 1 - 0.72 * g
        const ilk = i === 0 && t < BASLA
        // Başlığın arkasından geçerken soluk kalır, yazı hep okunur.
        const gorunur = t > TOPLAN ? 1 : deger(p.y, [520, 680], [0.14, 1], (v) => v)
        return (
          <g key={i} transform={`translate(${ilk ? ILK.x : x} ${ilk ? ILK.y : y}) rotate(${(p.a * 180) / Math.PI}) scale(${olcek})`} opacity={ilk ? 1 : gorunur}>
            <circle r={h.r - 6} fill={ilk ? 'none' : 'rgba(255,255,255,0.86)'} stroke={R.kirmizi} strokeWidth={11} strokeLinecap="round"
              pathLength={1} strokeDasharray={ilk ? '1 1' : undefined} strokeDashoffset={ilk ? 1 - ciz : undefined} transform="rotate(-70)" />
            {ilk ? null : (
              <text textAnchor="middle" dy="0.35em" fontFamily={METIN} fontWeight={700} fontSize={h.r * 0.82} fill={R.kirmizi}>{h.no}</text>
            )}
          </g>
        )
      })}
    </svg>
  )
}

export const Kanca: React.FC = () => {
  const t = useSaniye()
  if (t > 7.4) return null
  const sars = t > 6.4 && t < 7 ? (t - 6.4) * 14 : 0
  return (
    <AbsoluteFill style={{ background: R.kagit, translate: `${Math.sin(t * 90) * sars}px ${Math.cos(t * 77) * sars}px` }}>
      <Sayfa />
      <Yazi
        boy={114} renk={R.lacivert} cikis={2.86}
        satirlar={[
          [{ yazi: 'Bu', an: -0.4 }, { yazi: 'soruyu', an: -0.3 }, { yazi: 'geçen', an: soz('kanca', 0.66) }],
          [{ yazi: 'denemede', an: soz('kanca', 1.02) }, { yazi: 'de', an: soz('kanca', 1.44) }],
          [{ yazi: 'yanlış', an: soz('kanca', 1.56), renk: R.kirmizi }, { yazi: 'yapmıştın.', an: soz('kanca', 1.92) }],
        ]}
      />
      <Halkalar />
      <Yazi
        boy={106} renk={R.lacivert} cikis={6.1}
        satirlar={[
          [{ yazi: 'Çünkü', an: soz('cunku', 3.18) }, { yazi: 'yanlışlarına', an: soz('cunku', 3.52), renk: R.kirmizi }],
          [{ yazi: 'bir', an: soz('cunku', 4.16) }, { yazi: 'daha', an: soz('cunku', 4.28) }, { yazi: 'dönüp', an: soz('cunku', 4.48) }],
          [{ yazi: 'bakmadın.', an: soz('cunku', 4.76) }],
        ]}
      />
    </AbsoluteFill>
  )
}
