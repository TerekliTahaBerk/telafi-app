/** Tasarım anlayışını anlatan panolar. `post(id)` çizilmiş gönderinin adresini verir. */
import { at, box, bubble, cross, empty, fill, full, head, logo, loop, R, ring, SHADOW, soru, strike, text } from './kareler.mjs';

const W = 1600;
const thumb = (src, x, y, w, h, alt, more = '') => `<img src="${src}" alt="${alt}" style="${at(x, y)}width:${w}px;height:${h}px;object-fit:cover;display:block;${more}">`;
const dash = (x, y, w, h, c) => box(x, y, w, h, `border:4px dashed ${c}`);

const GRID = ['appstore', 'soru-1', 'neden-1', 'gece', 'ayni-d', 'biliyordum', 'takvim', 'kitapcik', 'soru-lgs'];
const SERIES = [
  ['Günün yanlışı', 'Bir soru, yapılan yanlış, doğrusu. İlk karede açılır, son karede kapanır.', '3-4 kare kaydırmalı', 'Pazartesi', ['soru-1', 'soru-lgs']],
  ['Yöntem', 'Yanlışla ne yapılır: dört neden, tekrar aralığı. Her karede tek öneri.', 'Kaydırmalı, tek kare', 'Çarşamba', ['neden-1', 'takvim']],
  ['Deneme akşamı', 'Herkesin kurduğu cümle, optik formun cevabı. En kısa seri, tek bakışta okunur.', 'Tek kare', 'Pazar', ['biliyordum', 'ayni-d']],
  ['Defterden', 'Uygulamanın gerçek ekranı ve kitapçık. Bir gönderide bir özellik.', 'Tek kare, Reels', 'Cuma', ['gece', 'kitapcik']],
  ['Boya, paylaş', 'Ekran görüntüsü alınıp kalemle doldurulan form. Takipçi kendi denemesini anlatır.', 'Hikâye', 'Hafta sonu', ['hikaye-form', 'hikaye-soru']],
];
const VOICE = [
  ['Optik öyle demiyor.', 'Başarı tesadüf değildir!'],
  ['Satırı bul, oradan düzelt.', 'Hatalarından ders çıkarmalısın.'],
  ['Yarın bir daha çöz.', 'Netlerini uçuracak yöntem!'],
  ['5 soru bekliyor.', 'Binlerce öğrenci bize güveniyor.'],
];

export const guide = (post) => [
  { id: 'k1-profil', w: W, h: 1180, bg: R.white, title: 'Profil', html:
    box(90, 90, 220, 220, `border-radius:50%;background:${R.blue};overflow:hidden`, logo(38, 38, 44, 50, '#fff', R.yellow)) + head('Telafi', 90, 350, 84, R.navy) +
    text('Yanlış defterin cebinde.<br>YKS, LGS, ALES ve KPSS için.', 90, 456, 560, 36, R.soft) +
    ['Başla', 'Sorular', 'Yöntem', 'Defter', 'Destek'].map((t, i) => bubble('ABCDE'[i], 90 + i * 118, 610, 98, i === 0 ? fill(R.yellow, R.navy) : empty(R.navy, 98)) + text(t, 78 + i * 118, 722, 122, 25, R.navy, 'text-align:center')).join('') +
    text('Öne çıkanlar bir cevap satırı gibi dizilir. Akışta soru, söz ve ekran sırayla gelir; aynı zemin yan yana düşmez.', 90, 890, 560, 36, R.navy) +
    GRID.map((id, i) => thumb(post(id), 760 + (i % 3) * 254, 90 + Math.floor(i / 3) * 336, 248, 330, '')).join('') },
  { id: 'k2-fikir', w: W, h: 1000, bg: R.blue, title: 'Fikir', html:
    head('Akış bir deneme,\nher gönderi bir soru', 90, 90, 134, '#fff', ring('#fff')) +
    text('Gönderi bir yanlışla açılır, telafisiyle kapanır. Başlığın sonundaki nokta nerede olduğumuzu söyler: halka açık soru, dolu nokta telafi edilmiş soru.', 90, 414, 1080, 42, '#fff') +
    [...'ABCDE'].map((k, i) => bubble(k, 90 + i * 150, 642, 126, i === 4 ? fill(R.yellow, R.navy) : fill('#fff', R.navy))).join('') + logo(1130, 594, 96, 110, '#fff', R.yellow) +
    text('Beş şık yan yana cevap satırı, toplanınca Telafi’nin T’si.', 90, 804, 900, 42, '#fff') },
  { id: 'k3-parcalar', w: W, h: 1000, bg: R.white, title: 'Parçalar', html:
    head('Dört parça yeter', 90, 84, 104, R.navy, full(R.navy)) +
    [
      ['Nokta', 'Başlığın sonunda, bir tane. Soru açıkken halka, telafi edilince dolu.', R.tint, box(52, 128, 104, 104, `border-radius:50%;border:22px solid ${R.red}`) + box(182, 128, 104, 104, `border-radius:50%;background:${R.navy}`)],
      ['Kırmızı kalem', 'Yanlışı çizer, doğrusunu yazar. Süs değildir; karede en çok iki yerde.', R.rose, soru('72', 96, 96, 200, 150, R.navy, 'line-height:1.1') + cross(74, 88, 190, 184, 18)],
      ['Cevap satırı', 'İşaretlenen beyaz ya da lacivert, doğrusu sarı. LGS’de dört şık, ötekilerde beş.', R.blue, [['B', -38, empty('#fff', 128)], ['C', 106, fill(R.yellow, R.navy)], ['D', 250, fill('#fff', R.navy)]].map(([k, x, s]) => bubble(k, x, 116, 128, s)).join('')],
      ['Deneme kâğıdı', 'Soru ve işlem hep beyaz kâğıtta. Şerit hafif eğik durur, sağdan taşar.', R.yellow, box(40, 106, 420, 150, `background:#fff;box-shadow:${SHADOW};transform:rotate(-3deg)`, soru('2x = 8', 34, 34, 300, 74, R.navy, 'line-height:1.2;white-space:nowrap'))],
    ].map(([t, d, bg, demo], i) => box(90 + i * 360, 274, 340, 360, `background:${bg};overflow:hidden`, demo) + head(t, 90 + i * 360, 672, 46, R.navy, '', 'h2') + text(d, 90 + i * 360, 740, 330, 31, R.navy)).join('') },
  { id: 'k4-renk-yazi', w: W, h: 1000, bg: R.white, title: 'Renk ve yazı', html:
    head('Zemin seriyi söyler', 90, 84, 104, R.navy, full(R.navy)) +
    [['Beyaz', R.white, R.navy, 'soru'], ['Mavi', R.blue, '#fff', 'söz, duyuru'], ['Sarı', R.yellow, R.navy, 'yöntem'], ['Kırmızı', R.red, '#fff', 'kitapçık, Reels'], ['Gül', R.rose, R.navy, 'ara kare'], ['Açık mavi', R.tint, R.navy, 'ara kare'], ['Lacivert', R.navy, '#fff', 'süre, hikâye'], ['Gece', R.night, '#F5F6FA', 'karanlık tema']].map(([n, c, ink, use], i) =>
      box(90 + (i % 4) * 196, 274 + Math.floor(i / 4) * 316, 184, 304, `background:${c};${c === R.white ? `border:3px solid ${R.line}` : ''}`, head('Aa', 20, 20, 72, ink, c === R.night ? full(R.light) : full(c === R.white || c === R.rose || c === R.tint || c === R.yellow ? R.navy : c === R.navy || c === R.blue ? R.yellow : '#fff'), 'h2') + text(`${n}<br>${c}<br>${use}`, 20, 156, 160, 25, ink))).join('') +
    head('Bricolage Grotesque', 930, 268, 58, R.navy, '', 'h2') + text('Başlık. Kalın ve sıkı, 1080 genişlikte 115 ile 200 piksel arası.', 930, 344, 580, 31, R.navy) +
    `<p style="${at(930, 494)}font-family:Figtree,sans-serif;font-weight:600;font-size:54px;line-height:1.1;margin:0;color:${R.navy}">Figtree</p>` + text('Anlatım. Kısa cümle, en az 42 piksel.', 930, 570, 580, 31, R.navy) +
    soru('STIX Two Text, <span style="white-space:nowrap">3(x − 2) = 2x + 5</span>', 930, 690, 600, 50, R.navy, 'line-height:1.25') + text('Yalnızca soru ve işlem. Uygulamadaki sorular da bu yazıyla.', 930, 830, 580, 31, R.navy) },
  { id: 'k5-seriler', w: W, h: 1400, bg: R.white, title: 'Seriler', html:
    head('Beş seri, bir hafta', 90, 84, 104, R.navy, full(R.navy)) +
    SERIES.map(([t, d, f, day, ids], i) => { const y = 268 + i * 216; return bubble('ABCDE'[i], 90, y + 38, 104, i === 0 ? fill(R.yellow, R.navy) : empty(R.navy, 104)) + ids.map((id, k) => thumb(post(id), 236 + k * 156, y, 144, 180, '', `outline:2px solid ${R.line}`)).join('') + head(t, 576, y + 4, 54, R.navy, '', 'h2') + text(d, 576, y + 74, 560, 31, R.navy) + text(`${day}<br>${f}`, 1190, y + 16, 330, 31, R.soft); }).join('') },
  { id: 'k6-olculer', w: W, h: 1120, bg: R.tint, title: 'Ölçüler', html:
    head('Üç kalıp', 90, 84, 104, R.navy, full(R.navy)) +
    thumb(post('neden-3'), 90, 268, 432, 540, '') + dash(104, 268, 404, 540, R.red) + dash(116, 294, 380, 488, R.navy) +
    text('Gönderi, 1080 × 1350', 90, 838, 432, 34, R.navy) + text('Kenar boşluğu 84. Profil ızgarası yanlardan 34’er piksel keser (kırmızı).', 90, 888, 432, 29, R.navy) +
    thumb(post('hikaye-soru'), 610, 130, 384, 683, '') + dash(610, 219, 384, 462, R.yellow) +
    text('Hikâye, 1080 × 1920', 610, 838, 384, 34, R.navy) + text('Yazı ve şıklar 250 ile 1550. piksel arasında. TikTok fotoğrafı da bu kalıpta.', 610, 888, 384, 29, R.navy) +
    thumb(post('reels-kapak'), 1082, 130, 384, 683, '') + dash(1082, 215, 384, 512, R.yellow) +
    text('Reels kapağı, 1080 × 1920', 1082, 838, 420, 34, R.navy) + text('Izgarada yalnız ortadaki 3:4 bölüm kalır; başlık ve işlem onun içinde.', 1082, 888, 400, 29, R.navy) },
  { id: 'k7-dil', w: W, h: 1060, bg: R.yellow, title: 'Dil', html:
    head('Sıra arkadaşı gibi', 90, 84, 104, R.navy, full(R.navy)) + text('Kısa cümle, sen dili. Önce olan biteni söyler, sonra ne yapacağını.', 90, 214, 1300, 38, R.navy) +
    VOICE.map(([yes, no], i) => head(yes, 90, 334 + i * 104, 56, R.navy, '', 'h2') + `<p style="${at(870, 340 + i * 104)}font-family:Figtree,sans-serif;font-weight:600;font-size:42px;line-height:1.1;margin:0;color:${R.navy};white-space:nowrap">${no}</p>` + strike(850, 334 + i * 104, [500, 640, 556, 670][i], 58, 9)).join('') +
    [['Uydurma yok', 'Kullanıcı sayısı, yorum, net artışı ve başarı vaadi yazılmaz.'], ['Sorular bizim', 'Çıkmış soru ve yayınevi sorusu kullanılmaz. Yayından önce bir kişi daha çözer.'], ['Bağlantı yok', 'ÖSYM ve MEB adı, logosu ya da “resmî” havası taşımaz.']].map(([t, d], i) => head(t, 90 + i * 486, 800, 44, R.navy, '', 'h2') + text(d, 90 + i * 486, 862, 440, 31, R.navy)).join('') },
];
