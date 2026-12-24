import { describe, expect, it } from 'vitest';
import { captureRoute, keepsPhoneData, nextStep, queueStateFor, retryDelay, writeRoute } from './access';
import { keptBooklet } from './booklet';
import { cropRect, dragCorner, MIN_FRAME, shownRect, photoPart, viewPart } from './crop';
import { linesOf, markRects } from './mark-lines';
import { mathFlow, runs } from './math-flow';
import { blankOptions, draftOf, draftProblem, sameDraft, toConfirm, withExam } from './options';
import { plain } from './plain';
import { letterList, photoSource, stepsDone } from './reading';
import { me, question } from './test-data';

const five = (['A', 'B', 'C', 'D', 'E'] as const).map((letter, i) => ({ letter, text: String(i + 1) }));
const emptied = five.map((o) => (o.letter === 'A' ? { ...o, text: ' ' } : o));

describe('telefondaki veri kimin', () => {
  it('yalnızca aynı hesap girerse kalır', () => {
    expect(keepsPhoneData(me({ id: 'elif' }), me({ id: 'elif', email: 'yeni@b.test' }))).toBe(true);
    expect(keepsPhoneData(me({ id: 'elif' }), me({ id: 'can' }))).toBe(false);
  });
  it('aynı adresle yeniden açılan hesap da yeni hesaptır', () => {
    expect(keepsPhoneData(me({ id: 'eski', email: 'a@b.test' }), me({ id: 'yeni', email: 'a@b.test' }))).toBe(false);
  });
  it('sahibi bilinmeyen veri kalmaz', () => expect(keepsPhoneData(null, me())).toBe(false));
});

describe('kayıt ve izinler', () => {
  it('eksik adımı sırasıyla ister', () => {
    expect(nextStep(me({ birthYear: null }))).toBe('birth-year');
    expect(nextStep(me({ isMinor: true, guardian: { status: 'missing', email: null }, exam: null }))).toBe('guardian');
    expect(nextStep(me({ exam: null }))).toBe('exam');
    expect(nextStep(me({ isMinor: true, guardian: { status: 'pending', email: 'v@b.test' } }))).toBeNull();
  });
  it('kamera veli onayı, izin ve haktan sonra açılır', () => {
    const usage = { questions: 18, questionLimit: 20, pdfs: 0, pdfLimit: 1, resetsOn: '2027-01-01' };
    expect(captureRoute(me({ isMinor: true, guardian: { status: 'pending', email: 'v@b.test' }, aiConsent: false }), 0)).toBe('/guardian-status');
    expect(captureRoute(me({ aiConsent: false }), 0)).toBe('/ai-consent');
    expect(captureRoute(me({ usage }), 2)).toBe('/limit');
    expect(captureRoute(me({ usage }), 1)).toBe('/camera');
  });
  it('elle yazmak yapay zekâ izni istemez, veli onayı ve hak yine gerekir', () => {
    const usage = { questions: 20, questionLimit: 20, pdfs: 0, pdfLimit: 1, resetsOn: '2027-01-01' };
    expect(writeRoute(me({ aiConsent: false }), 0)).toBe('/write');
    expect(writeRoute(me({ aiConsent: false, usage }), 0)).toBe('/limit');
    expect(writeRoute(me({ isMinor: true, guardian: { status: 'pending', email: 'v@b.test' } }), 0)).toBe('/guardian-status');
  });
  it('yüklenemeyen fotoğraf nedenine göre bekler, durur ya da geri çevrilir', () => {
    expect((['offline', 'server', 'quota_questions', 'photo_invalid'] as const).map(queueStateFor)).toEqual(['waiting', 'waiting', 'blocked', 'rejected']);
    expect([0, 1, 20].map(retryDelay)).toEqual([2000, 4000, 300_000]);
  });
});

describe('son kitapçık', () => {
  const booklet = { id: 'k', count: 12, createdAt: '2026-12-24T09:00:00.000Z' };
  it('dosyası sunucuda durduğu sürece gösterilir', () => {
    expect(keptBooklet(booklet, new Date('2026-12-31T08:00:00.000Z'))).toBe(booklet);
    expect(keptBooklet(booklet, new Date('2026-12-31T10:00:00.000Z'))).toBeNull();
    expect(keptBooklet(null, new Date())).toBeNull();
  });
});

describe('kırpma', () => {
  const view = { w: 390, h: 668 };
  const frame = { x: 22, y: 226, w: 346, h: 206 };
  it('kamera önizlemesinde görünen yeri keser', () => {
    const photo = { w: 3024, h: 4032 };
    const shown = shownRect(view, photo, 'cover');
    expect(shown.h).toBeCloseTo(668);
    expect(shown.x).toBeLessThan(0);
    const r = cropRect(view, frame, photo, 'cover', 0);
    expect(r.width / r.height).toBeCloseTo(346 / 206, 1);
    expect(r.originX).toBe(Math.floor((22 - shown.x) * (3024 / shown.w)));
  });
  it('fotoğrafın dışına taşmaz', () => {
    const photo = { w: 800, h: 400 };
    expect(cropRect(view, shownRect(view, photo, 'contain'), photo, 'contain')).toEqual({ originX: 0, originY: 0, width: 800, height: 400 });
  });
  it('köşe çekince karşı köşe durur ve çerçeve çok küçülmez', () => {
    const bounds = { x: 0, y: 0, w: 390, h: 668 };
    expect(dragCorner(frame, 'br', 10, 20, bounds)).toEqual({ x: 22, y: 226, w: 356, h: 226 });
    expect(dragCorner(frame, 'tl', 999, -999, bounds)).toEqual({ x: 22 + 346 - MIN_FRAME, y: 0, w: MIN_FRAME, h: 432 });
  });
});

describe('onay formu', () => {
  it('sınav değişince şık sayısı ve konu uyar', () => {
    const d = withExam(draftOf(question({ options: [{ letter: 'A', text: '1' }], correctAnswer: 'E' }), 'YKS'), 'LGS');
    expect(d.options.map((o) => o.letter)).toEqual(['A', 'B', 'C', 'D']);
    expect(d).toMatchObject({ topicId: null, correctAnswer: null, yourAnswer: 'A' });
    expect(draftProblem(d)).toBe('topic');
  });
  it('eksikleri sırayla söyler, boş bırakılan cevap kabul edilir', () => {
    const d = draftOf(question({ yourAnswer: null, options: five }), 'YKS');
    expect(draftProblem(d)).toBeNull();
    expect(draftProblem({ ...d, text: '  ' })).toBe('text');
    expect(draftProblem({ ...d, correctAnswer: null })).toBe('correct');
    expect(draftProblem({ ...d, correctAnswer: null, options: emptied })).toBe('option');
    expect(draftProblem({ ...d, yourAnswer: 'B' })).toBe('same');
    expect(toConfirm({ ...d, text: ' x ' }, 'sure', ' not ')).toMatchObject({ text: 'x', note: 'not', reason: 'sure' });
  });
  it('boşaltılan ya da hiç yazılmayan şık söylenir', () => {
    const q = question({ options: five });
    expect(blankOptions({ ...draftOf(q, 'YKS'), options: emptied }, q)).toEqual(['A']);
    const typed = question({ status: 'failed', options: emptied, missing: ['A'] });
    expect(blankOptions(draftOf(typed, 'YKS'), typed)).toEqual(['A']);
    const lgs = question({ exam: 'LGS', options: five.slice(0, 4) });
    expect(blankOptions(withExam(draftOf(lgs, 'LGS'), 'YKS'), lgs)).toEqual(['E']);
  });
  it('resim olan şık okunurken boş gelir ve boş kalabilir', () => {
    const q = question({ status: 'review', options: emptied });
    expect(blankOptions(draftOf(q, 'YKS'), q)).toEqual([]);
    expect(draftProblem(draftOf(q, 'YKS'), q)).toBeNull();
  });
  it('değişiklik olup olmadığını bütün alanlardan anlar', () => {
    const d = draftOf(question({ options: five }), 'YKS');
    expect(sameDraft(d, draftOf(question({ options: five }), 'YKS'))).toBe(true);
    expect([{ text: 'y' }, { options: emptied }, { yourAnswer: null }, { correctAnswer: 'C' as const }, { topicId: null }].map((x) => sameDraft(d, { ...d, ...x }))).toEqual([false, false, false, false, false]);
  });
});

describe('soru metni akışı', () => {
  const svg = { svg: '<svg/>', width: 2, height: 1, depth: 0.2 };
  it('formül ile bitişik noktalama aynı sözcükte kalır', () => {
    expect(mathFlow('Eğer $x$, ise', { x: svg })).toEqual([{ word: [{ text: 'Eğer' }] }, { word: [{ svg, display: false }, { text: ',' }] }, { word: [{ text: 'ise' }] }]);
  });
  it('emin olunmayan yer bitişiğindeki noktalamadan ayrı işaretlenir', () => {
    expect(mathFlow('önce %20, son', {}, ['%20'])).toEqual([{ word: [{ text: 'önce' }] }, { word: [{ text: '%20', unsure: true }, { text: ',' }] }, { word: [{ text: 'son' }] }]);
  });
  it('formülün içindeki emin olunmayan yer formülün tamamını işaretler', () => {
    expect(mathFlow('a $x^2$ b', { 'x^2': svg }, ['^2'])).toEqual([{ word: [{ text: 'a' }] }, { word: [{ svg, display: false, unsure: true }] }, { word: [{ text: 'b' }] }]);
  });
  it('metinde kalmayan yer işaretlenmez', () => {
    expect(mathFlow('önce %25', {}, ['%20', ''])).toEqual([{ word: [{ text: 'önce' }] }, { word: [{ text: '%25' }] }]);
  });
  it('formülsüz metin tek yazı olarak akar; yan yana iki şüpheli sözcüğün arası da işaretlidir', () => {
    expect(runs(mathFlow('sayının 3 katından\n5 eksik.', {}, ['3 katından']))).toEqual([{ text: 'sayının ', unsure: false }, { text: '3 katından', unsure: true }, { text: '\n5 eksik.', unsure: false }]);
  });
  it('ayrı satırdaki formül kendi anahtarıyla bulunur', () => {
    const flow = mathFlow('Bul:\n$$x^2$$ kaçtır?', { '$$x^2': svg });
    expect(flow.map((x) => ('break' in x ? '|' : 'svg' in x.word[0]! ? 'F' : x.word[0]!.text))).toEqual(['Bul:', '|', 'F', '|', 'kaçtır?']);
  });
  it('çizimi olmayan formül düz yazıyla görünür', () => {
    expect(mathFlow(String.raw`$\frac{2}{3}$`, {})).toEqual([{ word: [{ text: '2/3' }] }]);
    expect(mathFlow('$a$', {})).toEqual([{ word: [{ text: 'a' }] }]);
  });
  it('sade kesir parantezsiz okunur', () => {
    expect(plain(String.raw`Önce $\frac{1}{3}$ ü`)).toBe('Önce 1/3 ü');
    expect(plain(String.raw`$\frac{a+b}{2}$`)).toBe('(a+b)/(2)');
  });
  it('üslü ifadeler kesrin içinde de doğru okunur', () => {
    expect(plain(String.raw`$\frac{2^{5}+2^{5}}{2^{3}}$`)).toBe('(2^5+2^5)/(2^3)');
    expect(plain(String.raw`$3^{x+1}=81$`)).toBe('3^(x+1)=81');
    expect(plain(String.raw`$\mathrm{CO_{2}}$ gazı`)).toBe('CO2 gazı');
    expect(plain(String.raw`$90^{\circ}$`)).toBe('90°');
  });
});

describe('sarı vurgu', () => {
  it('kelimeleri satırlara toplar, uzun formül satırı büyütür', () => {
    const words = [{ x: 4, y: 2, width: 40, height: 20 }, { x: 48, y: 0, width: 10, height: 26 }, { x: 4, y: 30, width: 30, height: 20 }];
    expect(linesOf(words)).toEqual([{ x: 4, y: 0, width: 54, height: 26 }, { x: 4, y: 30, width: 30, height: 20 }]);
  });
  it('kutu satırda ortalanır, boş satır boyanmaz', () => {
    expect(markRects([{ x: 0, y: 10, width: 50, height: 30 }, { x: 0, y: 40, width: 0, height: 30 }], 20)).toEqual([{ left: 0, top: 11, width: 58, height: 28 }]);
  });
});

describe('kadrajı düzeltme', () => {
  const photo = { w: 3000, h: 4000 };
  it('çerçevenin fotoğraftaki yeri başka bir görünümde aynı yere oturur', () => {
    const camera = { w: 390, h: 654 };
    const frame = { x: 22, y: 220, w: 346, h: 206 };
    const part = photoPart(camera, frame, photo, 'cover');
    expect(part.x).toBeGreaterThan(0);
    const back = viewPart(camera, part, photo, 'cover');
    for (const k of ['x', 'y', 'w', 'h'] as const) expect(back[k]).toBeCloseTo(frame[k], 5);
    const contained = viewPart({ w: 390, h: 500 }, part, photo, 'contain');
    expect(contained.w / contained.h).toBeCloseTo(frame.w / frame.h, 5);
  });
});

describe('okuma adımları', () => {
  it('yalnızca sunucudan gelen bilgiyle ilerler', () => {
    const options = [{ letter: 'A' as const, text: '1' }];
    expect([
      stepsDone(undefined),
      stepsDone(question({ status: 'queued', text: '' })),
      stepsDone(question({ status: 'reading', text: 'x kaçtır?' })),
      stepsDone(question({ status: 'reading', text: 'x kaçtır?', options })),
      stepsDone(question({ status: 'review', options })),
    ]).toEqual([0, 1, 2, 3, 4]);
  });
  it('fotoğraf değişince telefondaki eski kopyası gösterilmez, yalnızca imzası yenilenince gösterilir', () => {
    const at = (photoUrl: string | null) => photoSource(question({ photoUrl }))?.cacheKey;
    expect(at('https://x.test/dosya/a?e=1&s=2')).toBe(at('https://x.test/dosya/a?e=9&s=8'));
    expect(at('https://x.test/dosya/a?e=1&s=2')).not.toBe(at('https://x.test/dosya/b?e=1&s=2'));
    expect(at(null)).toBeUndefined();
  });
  it('görünmeyen şıkları sayar', () => {
    expect([letterList(['E']), letterList(['D', 'E']), letterList(['C', 'D', 'E'])]).toEqual(['E', 'D ve E', 'C, D ve E']);
  });
});
