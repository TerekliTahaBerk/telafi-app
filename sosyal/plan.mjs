/** Günlük planı anlatan panolar. `still(id)` videodan alınmış karenin adresini verir (plan/kare/). */
import { at, box, bubble, fill, full, head, R, ring, text } from './kareler.mjs';
import { anlar, baslik, gunler, saat, sure, tarih } from './takvim.mjs';

const W = 2240, X = 90;
const esc = (s) => s.replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const shot = (src, x, y, w, alt = '') => `<img src="${src}" alt="${esc(alt)}" style="${at(x, y)}width:${w}px;height:${Math.round((w * 16) / 9)}px;object-fit:cover;display:block;border-radius:18px">`;
const GUN = { Pzt: 'Pazartesi', Sal: 'Salı', Çar: 'Çarşamba', Per: 'Perşembe', Cum: 'Cuma', Cmt: 'Cumartesi', Paz: 'Pazar' };
const RITIM = [
  ['5 saniyelik soru', 'Şıkkını yazar'],
  ['Hatalı çözüm, 5 saniyede bul', 'Satırın harfini yazar'],
  ['Beş sözcük, iki yazım', 'Doğru sayısını yazar'],
  ['5 saniyelik soru', 'Şıkkını yazar'],
  ['Uygulamadan bir özellik', 'Sorusunu yazar'],
  ['5 saniyelik soru', 'İlk cevabını yazar'],
  ['Deneme akşamı, A’dan E’ye', 'Harfini yazar, arkadaşını etiketler'],
];
const ilk = anlar(gunler[0]);
const sn = (s) => `${Math.round(s)}. saniye`;
const ADIM = [
  ['adim-1', 'İlk kare', '“Cevap 100 değil. 5 saniyen var!” Soru ve şıklar baştan ekranda.'],
  ['adim-2', sn(ilk.bit - 5), 'Beş yuvarlak, beş saniye. Her saniye biri boşalır, ses susar.'],
  ['adim-3', sn(ilk.bit), '“100 mü dedin?” Tuzak şık çizilir, nedeni tek cümle.'],
  ['adim-4', sn(ilk.cevap), '“Cevap 96!” Doğru şık sarıya döner, çözüm sesle birlikte gelir.'],
  ['adim-5', sn(ilk.son), '“Yanlış mı yaptın? Telafi et.” Beş yuvarlak logo olur.'],
];
const SON = [['son-1', 'Süreli soru'], ['son-2', 'Hatalı çözüm'], ['son-3', 'Sözcük'], ['son-4', 'Deneme akşamı'], ['son-5', 'Uygulama'], ['adim-5', 'Hepsinin cevabı']];
const GUNLUK = [
  ['Yükle', '5 dakika', 'Aynı video Reels’e ve TikTok’a. Metin takvimden, yapay zekâ etiketi açık.'],
  ['Sabitle', '1 dakika', 'Hazır yorumu yaz, sabitle: “Kaç dedin? Harfini yaz.”'],
  ['Cevapla', '8 dakika', 'İlk yorumlara tek tek: “D’ye götüren adım şu.”'],
  ['Hikâye', '1 dakika', 'Dünkü soru, üstünde test çıkartması.'],
];
const OLCU = [
  ['Çoğu ilk 3 saniyede gidiyor', 'Kancayı değiştir, soru kalsın'],
  ['Beş saniye bitmeden gidiyorlar', 'Soruyu tek satıra indir'],
  ['Cevaptan sonra gidiyorlar', 'Kapanışı 3 saniyeye indir'],
  ['İzleniyor, profile bakan yok', 'Uygulamayı metnin ilk satırına al'],
  ['Profile bakan var, indiren yok', 'Mağaza sayfasına bak, videoya değil'],
];
const hafta = (h) => {
  const g = gunler.filter((r) => r.hafta === h);
  return { id: `p${h + 5}-hafta-${h}`, w: W, h: 970, bg: R.white, title: `${h}. hafta`, html:
    head(`${h}. hafta`, X, 72, 104, R.navy, h === 4 ? full(R.navy) : ring(R.red)) + text(`${tarih(g[0].tarih)} – ${tarih(g[6].tarih)}<br>saat ${saat(g[0])}`, 1640, 92, 510, 36, R.soft, 'text-align:right') +
    g.map((r, i) => { const x = X + i * 296; return shot(still(r.id), x, 236, 272, baslik(r)) + text(`${tarih(r.tarih)} ${GUN[r.gun]}`, x, 736, 284, 28, R.soft) + text(esc(r.kanca.replaceAll('~', '')), x, 776, 290, 31, R.navy, 'line-height:1.22;white-space:nowrap') + text(`${sure(r)} saniye${r.dogru && r.kalip === 'sure' ? `, cevap ${r.dogru}` : r.yer ? `, hata ${r.yer}’de` : ''}`, x, 866, 280, 28, R.soft); }).join('') };
};
let still;

export const plan = (adres) => {
  still = adres;
  return [
    { id: 'p1-ritim', w: W, h: 1010, bg: R.white, title: 'Haftanın ritmi', html:
      head('Her gün bir soru, cuma defter', X, 72, 104, R.navy, full(R.navy)) +
      RITIM.map(([ad, yazar], i) => { const x = X + i * 296, r = gunler[i]; return shot(still(r.id), x, 236, 272, baslik(r)) + head(GUN[r.gun], x, 742, 44, R.navy, '', 'h2') + text(ad, x, 800, 276, 31, R.navy, 'line-height:1.22') + text(yazar, x, 890, 276, 28, R.soft, 'line-height:1.25'); }).join('') },
    { id: 'p2-adimlar', w: W, h: 1080, bg: R.tint, title: 'Bir video, beş adım', html:
      head('Bir video, beş adım', X, 72, 104, R.navy, full(R.navy)) +
      ADIM.map(([k, an, t], i) => { const x = X + i * 418; return shot(still(k), x, 236, 340, an) + head(an, x, 872, 44, R.navy, '', 'h2') + text(t, x, 930, 372, 30, R.navy, 'line-height:1.28'); }).join('') },
    { id: 'p3-kapanis', w: W, h: 960, bg: R.yellow, title: 'Kapanış', html:
      head('Soru değişir, cevap hep aynı', X, 72, 104, R.navy, full(R.navy)) +
      SON.map(([k, t], i) => { const x = X + i * 347; return shot(still(k), x, 236, 322, t) + text(t, x, 836, 322, 34, R.navy); }).join('') },
    { id: 'p4-her-gun', w: 1080, h: 1080, bg: R.white, title: 'Her gün 15 dakika', html:
      head('Günde 15 dakika', 84, 72, 96, R.navy, full(R.navy)) +
      GUNLUK.map(([t, s, d], i) => { const y = 236 + i * 200; return bubble('ABCD'[i], 84, y, 112, i === 0 ? fill(R.yellow, R.navy) : fill(R.navy, '#fff')) + head(t, 236, y - 2, 54, R.navy, '', 'h2') + text(s, 700, y + 8, 296, 34, R.soft, 'text-align:right') + text(d, 236, y + 66, 760, 34, R.navy); }).join('') },
    { id: 'p5-olcu', w: 1080, h: 1080, bg: R.rose, title: 'Neye bakacağız', html:
      head('Pazar akşamı bak', 84, 72, 96, R.navy, ring(R.red)) +
      OLCU.map(([a, b], i) => { const y = 236 + i * 160; return box(84, y, 912, 144, 'background:#fff;border-radius:28px') + text(a, 124, y + 24, 840, 33, R.soft) + head(b, 124, y + 74, 42, R.navy, '', 'h2'); }).join('') },
    ...[1, 2, 3, 4].map(hafta),
  ];
};
