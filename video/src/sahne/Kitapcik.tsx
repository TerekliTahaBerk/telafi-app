import React from 'react'
import { Img, staticFile } from 'remotion'
import { R } from '../tema'
import { Dokunus, Klip, Telefon } from '../Telefon'
import { Yazi } from '../Yazi'
import { Zemin } from '../Zemin'
import { ARA, CIK, deger, giris, soz, useSaniye } from '../zaman'
import { SON_NOKTA, karanlikKamera } from './Karanlik'

export const AC = 25.32
const UC = 27.05
const YAKIN = 27.7
// Kitapçığın 990 birimlik sayfasında: 4. soru (kumaş) ve C şıkkı.
const SORU4 = { x: 721, y: 236 }
const SIK_C = { x: 707, y: 304.6 }

// Kalemle çözüm: kumaş üçe bölünür, satılan iki parça taranır, kalan 12 üçle çarpılır, C şıkkı işaretlenir.
export const COZUM: [an: number, sure: number, yol: string][] = [
  [27.92, 0.2, 'M 534 356 C 590 353 660 355 711 354 C 713 368 711 384 712 396 C 660 398 590 395 535 397 C 533 384 535 370 534 356'],
  [28.1, 0.06, 'M 593 355 L 594 396'],
  [28.15, 0.06, 'M 653 354 L 652 396'],
  [28.2, 0.14, 'M 541 390 L 566 361 M 556 392 L 584 360 M 573 392 L 589 373'],
  [28.31, 0.14, 'M 600 390 L 626 361 M 615 392 L 643 360 M 632 392 L 648 373'],
  [28.42, 0.05, 'M 670 368 L 675 364 L 674 387'],
  [28.46, 0.08, 'M 683 369 C 686 362 697 364 695 372 C 693 379 687 382 683 387 L 698 386'],
  [28.52, 0.06, 'M 728 368 L 741 383 M 741 367 L 728 384'],
  [28.57, 0.07, 'M 754 366 C 763 362 768 370 759 374 C 770 375 767 389 753 385'],
  [28.63, 0.05, 'M 781 371 L 796 370 M 781 380 L 796 379'],
  [28.67, 0.07, 'M 809 366 C 818 362 823 370 814 374 C 825 375 822 389 808 385'],
  [28.73, 0.07, 'M 843 363 C 832 368 828 387 838 387 C 848 386 846 374 836 376 C 833 377 831 380 831 382'],
  [28.86, 0.3, 'M 694 300 C 698 284 754 280 760 300 C 765 322 700 332 690 311 C 687 298 712 286 742 288'],
]

const sayfa = (t: number) => {
  const g = giris(t, UC, 0.62, CIK)
  const z = giris(t, YAKIN, 0.75, ARA)
  const olcek = deger(t, [UC, UC + 0.6, YAKIN, YAKIN + 0.75, 29.9], [0.5, 0.98, 1.0, 2.16, 2.22], z > 0 && t < YAKIN + 0.75 ? ARA : CIK)
  // Sayfanın hangi noktası tuvalin neresinde duruyor.
  const fx = 495 + (SORU4.x - 495) * z
  const fy = 700 + (SORU4.y - 700) * z
  const x = 540
  const y = 1960 + (1290 - 1960) * g + (1150 - 1290) * z
  const aci = deger(t, [UC, UC + 0.62, YAKIN, YAKIN + 0.75], [14, -2.4, -2.2, -1.2], CIK)
  return { olcek, fx, fy, x, y, aci, g }
}

/** C şıkkının tuvaldeki yeri; kapanışın mavisi buradan büyür. */
export const sikC = (t: number) => {
  const s = sayfa(t)
  const a = (s.aci * Math.PI) / 180
  const dx = (SIK_C.x - s.fx) * s.olcek
  const dy = (SIK_C.y - s.fy) * s.olcek
  return { x: s.x + dx * Math.cos(a) - dy * Math.sin(a), y: s.y + dx * Math.sin(a) + dy * Math.cos(a), r: 13 * s.olcek }
}

export const Kitapcik: React.FC = () => {
  const t = useSaniye()
  const kk = karanlikKamera(AC)
  const s = sayfa(t)
  const gel = giris(t, 25.42, 0.6, CIK)
  const git = giris(t, UC + 0.02, 0.5, ARA)
  return (
    <Zemin
      renk={R.sari} an={AC} bitis={30.1} sure={0.42} ilkR={SON_NOKTA.r * kk.olcek}
      merkez={{ x: kk.x + (SON_NOKTA.x - 220) * kk.olcek, y: kk.y + SON_NOKTA.y * kk.olcek }}
    >
      <Telefon kamera={{ olcek: 1.5, x: 540, y: 600 + (1 - gel) * 1300 + git * 1500, egim: (1 - gel) * 20 }}>
        <Klip dosya="pdf" an={25.32} bitis={27.6} kaynak={7.05} hiz={0.7} />
        <Dokunus an={26.13} x={150} y={193} />
        <Dokunus an={26.38} x={150} y={394} />
        <Dokunus an={26.78} x={150} y={494} />
      </Telefon>
      {t >= UC ? (
        <div
          style={{
            position: 'absolute', left: s.x - s.fx, top: s.y - s.fy, width: 990, height: 1401, background: '#fff', borderRadius: 4,
            transformOrigin: `${s.fx}px ${s.fy}px`, transform: `rotate(${s.aci}deg) scale(${s.olcek})`,
            boxShadow: '0 30px 60px rgba(70,54,0,0.28), 0 4px 12px rgba(70,54,0,0.16)',
          }}
        >
          <Img src={staticFile('kare/kitapcik-1.png')} style={{ width: 990, height: 1401 }} />
          <svg width={990} height={1401} style={{ position: 'absolute', inset: 0 }}>
            {COZUM.map(([an, sure, yol], i) => {
              const g = giris(t, an, sure, ARA)
              return g > 0 ? (
                <path key={i} d={yol} fill="none" stroke={R.mavi} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} />
              ) : null
            })}
          </svg>
        </div>
      ) : null}
      <Yazi
        boy={112} renk={R.lacivert} cikis={29.5}
        satirlar={[
          [{ yazi: 'İstersen', an: soz('pdf', 20.46) }, { yazi: 'hepsini', an: soz('pdf', 21.04) }],
          [{ yazi: 'PDF', an: soz('pdf', 21.52) }, { yazi: 'olarak', an: soz('pdf', 22.08) }, { yazi: 'al,', an: soz('pdf', 22.48) }],
          [{ yazi: 'kâğıtta', an: soz('pdf', 22.72), renk: R.mavi }, { yazi: 'çöz.', an: soz('pdf', 23.16), renk: R.mavi }],
        ]}
      />
    </Zemin>
  )
}
