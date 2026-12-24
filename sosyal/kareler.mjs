/**
 * Telafi'nin sosyal medya kareleri. Her kare tek bir HTML parçası; `ciz.mjs` png'ye çevirir.
 * Kurallar `README.md` içinde. Soruları biz yazdık, ekranlar uygulamanın gerçek çekimi.
 */

// Uygulamanın renkleri (apps/mobile/src/lib/palette.ts).
export const R = { blue: '#2743D6', navy: '#16204A', red: '#D3284A', yellow: '#FFE55A', light: '#FFD75E', rose: '#F6D3DA', tint: '#DDE4FF', night: '#0B0D13', white: '#FFFFFF', soft: '#5A648A', line: '#D5DBEA' };

const HEAD = "font-family:'Bricolage Grotesque',sans-serif;font-weight:700;letter-spacing:-0.022em;line-height:1.02;margin:0;white-space:nowrap";
const TEXT = 'font-family:Figtree,sans-serif;font-weight:600;line-height:1.3;margin:0';
const SORU = "font-family:'STIX Two Text',serif;font-weight:400;margin:0";
const br = (s) => s.replaceAll('\n', '<br>');
const at = (x, y, more = '') => `position:absolute;left:${x}px;top:${y}px;${more}`;

/** Başlığın sonundaki nokta: halka açık soru, dolu telafi edilmiş soru. */
const spot = (style) => `<span style="display:inline-block;box-sizing:border-box;width:0.44em;height:0.44em;border-radius:50%;margin-left:0.13em;vertical-align:-0.01em;${style}"></span>`;
const ring = (c) => spot(`border:0.095em solid ${c}`);
const full = (c, more = '') => spot(`background:${c};${more}`);
const head = (t, x, y, size, color, mark = '', tag = 'h1') => `<${tag} style="${at(x, y)}${HEAD};font-size:${size}px;color:${color}">${br(t)}${mark}</${tag}>`;
const text = (t, x, y, w, size, color, more = '') => `<p style="${at(x, y, `width:${w}px;`)}${TEXT};font-size:${size}px;color:${color};${more}">${br(t)}</p>`;
const soru = (t, x, y, w, size, color = R.navy, more = '') => `<p style="${at(x, y, `width:${w}px;`)}${SORU};font-size:${size}px;line-height:1.4;color:${color};${more}">${br(t)}</p>`;
const box = (x, y, w, h, style, inner = '') => `<div style="${at(x, y, `width:${w}px;height:${h}px;box-sizing:border-box;`)}${style}">${inner}</div>`;

const bubble = (key, x, y, d, style) => `<div style="${at(x, y, `width:${d}px;height:${d}px;`)}box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:Figtree,sans-serif;font-weight:600;line-height:1;font-size:${Math.round(d * 0.43)}px;${style}">${key}</div>`;
const empty = (c, d) => `border:${Math.max(2, d * 0.05)}px solid ${c};color:${c}`;
const fill = (bg, c) => `background:${bg};color:${c}`;

/** Kırmızı kalem. Ölçüler kutuya göre; çizgi kutudan taşar, elle atılmış gibi. */
const pen = (x, y, w, h, d, sw, c = R.red) => `<svg aria-hidden="true" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" style="${at(x, y)}overflow:visible"><path d="${d}"></path></svg>`;
const scale = (w, h, cmds) => cmds.map(([c, ...n]) => c + n.map((v, i) => (v * (i % 2 ? h : w)).toFixed(1)).join(' ')).join(' ');
const cross = (x, y, w, h, sw, c) => pen(x, y, w, h, scale(w, h, [['M', 0.04, 0.08], ['C', 0.3, 0.3, 0.62, 0.64, 0.95, 0.9], ['M', 0.93, 0.03], ['C', 0.66, 0.3, 0.36, 0.62, 0.05, 0.95]]), sw, c);
const loop = (x, y, w, h, sw, c) => pen(x, y, w, h, scale(w, h, [['M', 0.03, 0.66], ['C', -0.05, 0.2, 0.42, -0.04, 0.8, 0.1], ['C', 1.12, 0.26, 1.03, 0.92, 0.54, 1], ['C', 0.14, 1.06, -0.07, 0.78, 0, 0.46], ['C', 0.05, 0.16, 0.3, -0.02, 0.6, -0.04]]), sw, c);
const strike = (x, y, w, h, sw, c) => pen(x, y, w, h, scale(w, h, [['M', 0, 0.8], ['C', 0.3, 0.62, 0.7, 0.36, 1, 0.12]]), sw, c);

const frac = (a, b) => `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;font-size:0.62em;line-height:1.05;margin:0 0.12em"><span>${a}</span><span style="border-top:0.06em solid;padding:0 0.14em">${b}</span></span>`;

/** Logo: beş yuvarlak. Cevap satırındaki beş şık, toplanınca T. */
const SPOTS = [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]];
const logo = (x, y, d, step, color, last) => SPOTS.map(([c, r], i) => box(x + c * step, y + r * step, d, d, `border-radius:50%;background:${i === 4 ? last : color}`)).join('');
const sign = (h, color, last) => logo(84, h - 84 - 47, 13, 17, color, last) + `<p style="${at(148, h - 84 - 50)}${HEAD};font-size:46px;line-height:1.1;color:${color}">Telafi</p>`;
/** Kaydırmalıda ilerleme: okunan kare dolar, kalan açık durur. */
const steps = (n, i, h, done, open, w = 1080) => Array.from({ length: n }, (_, k) => box(w - 84 - (n - k) * 34 - (n - k - 1) * 16, h - 84 - 41, 34, 34, `border-radius:50%;${k <= i ? `background:${done}` : `border:6px solid ${open}`}`)).join('');

const phone = (src, w, x, y, shadow) => box(x, y, w, Math.round(w * 0.958 * 2868 / 1320 + w * 0.042), `border-radius:${w * 0.158}px;background:#05060b;padding:${w * 0.021}px;border:${w * 0.004}px solid #4a5170;box-shadow:0 ${w * 0.05}px ${w * 0.1}px ${shadow}`, `<img src="${src}" alt="Telafi uygulamasından ekran" style="display:block;width:100%;border-radius:${w * 0.137}px">`);
/** Deneme kâğıdının baş satırı: solda seri, sağda sınav ve ders. */
const page = (left, right) => text(left, 84, 78, 500, 36, R.navy) + text(right, 496, 78, 500, 36, R.soft, 'text-align:right') + box(84, 144, 912, 4, `background:${R.navy}`);

const W = 1080, H = 1350, S = 1920;
/** Optik formdan bir satır: soru numarası ve beş şık. */
const row = (no, x, y, d, gap, mark, ink = R.navy, n = 5) => `<p style="${at(x, y, `width:${d * 1.2}px;height:${d}px;`)}${TEXT};line-height:${d}px;font-size:${Math.round(d * 0.46)}px;color:${ink}">${no}</p>` + [...'ABCDE'].slice(0, n).map((k, i) => bubble(k, x + d * 1.35 + i * (d + gap), y, d, k === mark ? fill(ink, '#fff') : empty(ink, d))).join('');

const reason = (letter, title, i, bg, ink, open, body, visual) => ({
  id: `neden-${i + 1}`, w: W, h: H, bg, title: `Dört neden, ${letter}`,
  html: bubble(letter, 84, 84, 124, fill(ink, bg)) + head(title, 84, 244, 148, ink) + visual + text(body, 84, 926, 900, 54, ink) + sign(H, ink, ink) + steps(5, i, H, ink, open),
});
const SHADOW = '0 26px 60px rgba(12,18,52,0.18)';
const strip = (y, h, turn, inner, x = 84) => box(x, y, 1160, h, `background:#fff;box-shadow:${SHADOW};transform:rotate(${turn}deg);transform-origin:0 50%`, inner);

/** Sayfaya sığan form deseni. `on` dolu yuvarlakları verir. */
const field = (cols, rows, d, step, x0, y0, on, skip) => Array.from({ length: cols * rows }, (_, i) => [i % cols, Math.floor(i / cols)]).filter(([c, r]) => !skip?.(c, r)).map(([c, r]) => bubble('ABCDE'[((c % 5) + 5) % 5], x0 + c * step, y0 + r * step, d, on(c, r) ?? empty('rgba(255,255,255,0.24)', d))).join('');

/** Soru serisinin son karesi: doğru şık sarı, senin işaretin çizili. */
const closing = (id, title, count, n, good, bad) => {
  const d = n === 5 ? 168 : 192, gap = (912 - n * d) / (n - 1), x = (k) => 84 + 'ABCDE'.indexOf(k) * (d + gap);
  return { id, w: W, h: H, bg: R.blue, title, html:
    head('Kapandı', 84, 90, 200, '#fff', full(R.yellow)) + text('Yarın bir daha çöz. Bakmadan yapabiliyorsan gerçekten kapanmıştır.', 84, 346, 880, 56, '#fff') +
    [...'ABCDE'].slice(0, n).map((k) => bubble(k, x(k), 690, d, k === good ? fill(R.yellow, R.navy) : k === bad ? fill('#fff', R.navy) : empty('#fff', d))).join('') + cross(x(bad) - 12, 678, d + 24, d + 24, 20) +
    text('Kendi yanlışını çek, günü gelince Telafi yeniden sorsun.', 84, 972, 880, 56, '#fff') + sign(H, '#fff', R.yellow) + steps(count, count - 1, H, R.yellow, '#fff') };
};

export const posts = (img) => [
  // A. Günün yanlışı
  { id: 'soru-1', w: W, h: H, bg: R.white, title: 'Günün yanlışı, 1', html:
    page('Günün yanlışı', 'TYT Matematik') + soru('<b>12.</b>', 84, 190, 100, 62) +
    soru(`Bir top kumaşın önce ${frac(1, 3)}’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?`, 190, 190, 806, 62) +
    ['A) 24', 'B) 36', 'C) 48', 'D) 72', 'E) 96'].map((s, i) => soru(s, 84 + i * 194, 690, 180, 60, R.navy, 'white-space:nowrap')).join('') +
    loop(640, 676, 178, 116, 8, R.blue) + cross(626, 646, 214, 178, 18) + head('Nerede\nkaçtı?', 84, 850, 152, R.navy, ring(R.red)) + sign(H, R.navy, R.blue) + steps(4, 0, H, R.navy, R.red) },
  { id: 'soru-2', w: W, h: H, bg: R.white, title: 'Günün yanlışı, 2', html:
    page('Günün yanlışı', 'TYT Matematik') + soru('sonra&nbsp; kalanın<br>yarısı satılıyor', 84, 196, 940, 122, R.navy, 'line-height:1.3;white-space:nowrap') + loop(400, 204, 446, 154, 14) +
    soru(`1 − ${frac(1, 3)} − ${frac(1, 2)} = ${frac(1, 6)}`, 84, 588, 900, 84, R.soft, 'white-space:nowrap') + soru('12 × 6 = 72', 84, 716, 900, 84, R.soft, 'white-space:nowrap') + strike(372, 742, 130, 80, 14) +
    head('Sen bütünün\nyarısını aldın', 84, 926, 118, R.navy, ring(R.red)) + sign(H, R.navy, R.blue) + steps(4, 1, H, R.navy, R.red) },
  { id: 'soru-3', w: W, h: H, bg: R.white, title: 'Günün yanlışı, 3', html:
    page('Günün yanlışı', 'TYT Matematik') + head('Kalanın yarısı,\nüçte bir eder', 84, 206, 118, R.navy, ring(R.red)) +
    [['önce satılan', R.tint], ['kalanın yarısı', R.rose], ['geriye kalan', R.yellow]].map(([t, c], i) => box(84 + i * 308, 560, 296, 250, `background:${c};display:flex;align-items:center;justify-content:center`, `<p style="${SORU};font-size:104px;line-height:1;color:${R.navy}">12</p>`) + text(t, 84 + i * 308, 830, 296, 38, R.navy)).join('') +
    soru('3 × 12 = 36', 84, 948, 700, 150, R.navy, 'line-height:1.2;white-space:nowrap') + bubble('B', 852, 966, 144, fill(R.yellow, R.navy)) + sign(H, R.navy, R.blue) + steps(4, 2, H, R.navy, R.red) },
  closing('soru-4', 'Günün yanlışı, 4', 4, 5, 'B', 'D'),

  // B. Yöntem
  { id: 'neden-1', w: W, h: H, bg: R.yellow, title: 'Dört neden, kapak', html:
    head('Bu soru\nneden kaçtı?', 84, 90, 134, R.navy, ring(R.red)) +
    ['Bilgi eksiği', 'İşlem hatası', 'Dikkat hatası', 'Süre'].map((t, i) => bubble('ABCD'[i], 84, 516 + i * 158, 118, empty(R.navy, 118)) + head(t, 246, 530 + i * 158, 82, R.navy, '', 'h2')).join('') + sign(H, R.navy, R.navy) + steps(5, 0, H, R.navy, R.red) },
  reason('A', 'Bilgi eksiği', 1, R.blue, '#FFFFFF', '#FFFFFF', 'Şıkları savunamadın. Önce konuya dön, soruyu sonra çöz.',
    strip(452, 420, -2, row(11, 44, 34, 100, 48, 'C') + row(12, 44, 160, 100, 48, '') + row(13, 44, 286, 100, 48, 'A') + loop(148, 142, 756, 138, 14))),
  reason('B', 'İşlem hatası', 2, R.rose, R.navy, R.red, 'Yolun doğru, sonucun değil. Baştan başlama; satırı bul, oradan düzelt.',
    strip(470, 360, 2, soru('7 × 8 = 54', 56, 84, 1000, 180, R.navy, 'line-height:1.2;white-space:nowrap') + strike(662, 128, 212, 130, 18) +
      pen(724, -12, 70, 112, 'M62 6 C44 4 28 4 14 8 C12 24 10 38 10 50 C30 38 60 44 62 72 C64 100 30 112 6 98', 13) + pen(816, -14, 76, 116, 'M62 6 C30 18 8 52 8 82 C10 114 62 116 66 84 C66 56 26 52 10 78', 13))),
  reason('C', 'Dikkat hatası', 3, R.tint, R.navy, R.red, 'Soru başka şey sormuş. Kökü oku, olumsuz sözcüğün altını çiz.',
    strip(470, 360, -2, soru('Buna göre hangisi<br>söylenemez?', 56, 34, 1000, 112, R.navy, 'line-height:1.3;white-space:nowrap') + loop(26, 188, 640, 156, 15))),
  reason('D', 'Süre', 4, R.navy, '#FFFFFF', R.yellow, 'Bilmediğinden değil, yetişmediğinden boş kaldı. Aynı soruyu evde süre tutarak çöz.',
    strip(462, 384, 2, Array.from({ length: 40 }, (_, i) => box(50 + (i % 10) * 88, 34 + Math.floor(i / 10) * 82, 62, 62, `border-radius:50%;${i < 34 ? `background:${R.navy}` : `border:7px solid ${R.red}`}`)).join(''))),
  { id: 'takvim', w: W, h: H, bg: R.yellow, title: 'Beş kez', html:
    head('Aynı\nsoru,\nbeş\nkez', 84, 90, 172, R.navy, full(R.navy)) + text('Doğru çözdükçe arası açılır.', 84, 1010, 440, 50, R.navy) +
    Array.from({ length: 56 }, (_, i) => box(626, 120 + i * 20.4, 36, 4, `background:${R.navy};opacity:0.35`)).join('') +
    // Aralık bir önceki doğrudan sayılır (packages/shared/src/srs.ts): 1, 4, 11, 26 ve 56. gün.
    [[1, 'yarın'], [4, '3 gün sonra'], [11, '7 gün sonra'], [26, '15 gün sonra'], [56, '30 gün sonra']].map(([d, t]) => box(620, 98 + (d - 1) * 20.4, 48, 48, `border-radius:50%;background:${R.navy}`) + head(t, 700, 98 + (d - 1) * 20.4, 48, R.navy, '', 'h2')).join('') + sign(H, R.navy, R.navy) },

  // C. Deneme akşamı
  { id: 'biliyordum', w: W, h: H, bg: R.blue, title: 'Biliyordum', html:
    head('“Bunu\nbiliyordum”', 84, 90, 162, '#fff') + [['C', -175, fill(R.yellow, R.navy)], ['D', 325, fill('#fff', R.navy)], ['E', 825, empty('#fff', 430)]].map(([k, x, s]) => bubble(k, x, 510, 430, s)).join('') + cross(292, 480, 496, 490, 46) +
    head('Optik öyle demiyor', 84, 1060, 92, '#fff', ring('#fff'), 'h2') + sign(H, '#fff', R.yellow) },
  { id: 'ayni-d', w: W, h: H, bg: R.rose, title: 'Aynı D', html:
    head('Aynı soru,\naynı D', 84, 90, 176, R.navy, ring(R.red)) +
    [['Salı', 530, -1.5], ['Cuma', 762, 1.5]].map(([t, y, a]) => strip(y, 192, a, head(t, 44, 60, 66, R.navy, '', 'h2') + [...'ABCDE'].map((k, i) => bubble(k, 262 + i * 144, 36, 120, k === 'D' ? fill(R.navy, '#fff') : empty(R.navy, 120))).join('') + cross(676, 14, 156, 164, 18))).join('') +
    text('Telafi olsa çarşamba yeniden sorardı.', 84, 1036, 900, 54, R.navy) + sign(H, R.navy, R.red) },

  // D. Defterden
  { id: 'gece', w: W, h: H, bg: R.night, title: 'Gece', html:
    head('Ev uyudu.\nDefter açık', 84, 90, 160, '#F5F6FA', full(R.light, 'box-shadow:0 0 0.35em rgba(255,213,102,0.75),0 0 1em rgba(255,213,102,0.4)')) + phone(img('karanlik'), 912, 84, 500, 'rgba(0,0,0,0)') },
  { id: 'kitapcik', w: W, h: H, bg: R.red, title: 'Kitapçık', html:
    head('Bu kitapçığın\nyazarı sensin', 84, 90, 134, '#fff', full('#fff')) +
    [['kitapcik-2', 800, 392, 560, 7], ['kitapcik-1', 850, 90, 470, -4]].map(([n, w, x, y, a]) => `<img src="${img(n)}" alt="Telafi'nin yanlışlardan bastığı kitapçık" style="${at(x, y)}width:${w}px;transform:rotate(${a}deg);box-shadow:0 40px 90px rgba(70,0,18,0.42)">`).join('') },
  { id: 'appstore', w: W, h: H, bg: R.blue, title: 'App Store’da', html:
    field(5, 4, 180, 216, 18, 18, (c, r) => (r === 0 && c > 0 && c < 4) || (r === 1 && c === 2) ? fill('#fff', R.navy) : r === 2 && c === 2 ? fill(R.yellow, R.navy) : null) +
    head('Telafi artık\nApp Store’da', 84, 912, 134, '#fff', full(R.yellow)) + text('iPhone için. Ara: telafi yanlış defteri', 84, 1216, 912, 42, '#fff') },
  { id: 'soru-lgs', w: W, h: H, bg: R.white, title: 'Günün yanlışı, LGS', html:
    page('Günün yanlışı', 'LGS Türkçe') + soru('<b>4.</b>', 84, 184, 100, 58) + soru('Aşağıdaki cümlelerin hangisinde yazım yanlışı vardır?', 168, 184, 828, 58) +
    ['Sınava herkes erken geldi.', 'Bu konuyu bir çok kez okudum.', 'Hiçbir soruyu boş bırakmadı.', 'Birkaç gün sonra yeniden çözdü.'].map((s, i) => soru('ABCD'[i] + ')', 168, 388 + i * 100, 70, 54) + soru(s, 256, 388 + i * 100, 780, 54, R.navy, 'white-space:nowrap')).join('') +
    loop(152, 582, 84, 88, 8, R.blue) + cross(126, 558, 136, 134, 15) + head('Dört cümle,\nbir yanlış', 84, 850, 150, R.navy, ring(R.red)) + sign(H, R.navy, R.blue) + steps(3, 0, H, R.navy, R.red) },
  { id: 'soru-lgs-2', w: W, h: H, bg: R.white, title: 'Günün yanlışı, LGS 2', html:
    page('Günün yanlışı', 'LGS Türkçe') + soru('bir çok', 84, 178, 900, 210, R.navy, 'line-height:1.2;white-space:nowrap') + strike(72, 250, 620, 130, 18) + soru('birçok', 84, 436, 900, 210, R.navy, 'line-height:1.2;white-space:nowrap') +
    text('“Hiçbir” ve “birkaç” da bitişik yazılır. Yani C ve D doğru.', 84, 742, 880, 54, R.navy) + head('Birçok,\ntek sözcük', 84, 926, 118, R.navy, ring(R.red)) + sign(H, R.navy, R.blue) + steps(3, 1, H, R.navy, R.red) },
  closing('soru-lgs-3', 'Günün yanlışı, LGS 3', 3, 4, 'B', 'C'),

  // E. Boya, paylaş
  { id: 'hikaye-form', w: W, h: S, bg: R.blue, title: 'Hikâye, boya', html:
    head('Bugünün\ndenemesi', 84, 264, 168, '#fff', ring('#fff')) +
    box(60, 660, 960, 744, `background:#fff;box-shadow:${SHADOW}`, ['Türkçe', 'Sosyal', 'Matematik', 'Fen'].map((t, r) => head(t, 50, 38 + r * 174, 50, R.navy, '', 'h2') + Array.from({ length: 10 }, (_, i) => box(50 + i * 87, 104 + r * 174, 74, 74, `border-radius:50%;border:5px solid ${R.navy}`)).join('')).join('')) +
    text('Yanlışın kadar yuvarlak boya, bizi etiketle.', 84, 1440, 900, 46, '#fff') + sign(1666, '#fff', R.yellow) },
  { id: 'hikaye-soru', w: W, h: S, bg: R.navy, title: 'Hikâye, 5 saniye', html:
    head('5 saniyen var', 84, 264, 116, '#fff', ring(R.yellow)) + strip(446, 270, -2, soru('3, 5, 9, 17, ?', 56, 40, 1000, 150, R.navy, 'line-height:1.2;white-space:nowrap')) +
    [29, 31, 33, 34, 36].map((n, i) => bubble('ABCDE'[i], 84, 790 + i * 136, 116, empty('#fff', 116)) + soru(String(n), 250, 784 + i * 136, 300, 100, '#fff', 'line-height:1.25')).join('') + text('Cevabı yarın burada.', 84, 1476, 900, 46, '#fff') + sign(1700, '#fff', R.yellow) },
  { id: 'reels-kapak', w: W, h: S, bg: R.red, title: 'Reels kapağı', html:
    head('Eksi, parantezin\niçine de girer', 84, 500, 118, '#fff', ring('#fff')) + strip(850, 300, -2, soru('−(x − 3) = −x − 3', 50, 82, 1100, 122, R.navy, 'line-height:1.2;white-space:nowrap') + loop(792, 104, 108, 108, 12) + pen(814, 16, 66, 66, 'M33 3 C35 24 33 44 31 63 M3 34 C24 32 44 32 63 31', 12), 0) + sign(1684, '#fff', R.yellow) },
];

export const profile = () => [
  { id: 'profil-resmi', w: W, h: W, bg: R.blue, title: 'Profil resmi', html: logo(261, 261, 170, 194, '#fff', R.yellow) },
  // Facebook telefonda kapağın yanlarını kırpar: yazı ve satır ortadaki 1080 pikselde durur.
  { id: 'facebook-kapak', w: 1640, h: 624, bg: R.blue, title: 'Facebook kapağı', html:
    head('Yanlış defterin\ncebinde', 280, 56, 146, '#fff', full(R.yellow)) + [...'ABCDE'].map((k, i) => bubble(k, 280 + i * 232, 412, 152, k === 'B' ? fill(R.yellow, R.navy) : k === 'D' ? fill('#fff', R.navy) : empty('#fff', 152))).join('') + cross(280 + 3 * 232 - 12, 402, 176, 172, 18) },
  ...[...'ABCDE'].map((k, i) => ({ id: `one-cikan-${k.toLowerCase()}`, w: W, h: W, bg: R.white, title: ['A Başla', 'B Sorular', 'C Yöntem', 'D Defter', 'E Destek'][i], html: bubble(k, 90, 90, 900, i === 0 ? fill(R.yellow, R.navy) : empty(R.navy, 900)) })),
];

export { at, box, br, bubble, cross, empty, fill, full, head, logo, loop, pen, ring, row, SHADOW, sign, soru, strike, text };
