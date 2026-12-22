/**
 * İki modeli kendi sorularımızla karşılaştırır. `bash scripts/okuma-olc.sh` ile çalışır.
 * --gorsel: yalnızca fotoğrafları üretir, modele gitmez. --tavan=5: bu kadar dolara varınca durur.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { type Letter, LETTERS } from '@telafi/shared';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { fonts, rich } from '../src/booklet.ts';
import { migrate, one, pool, rows } from '../src/db.ts';
import { env } from '../src/env.ts';
import { renderMath } from '../src/latex.ts';
import { normalizePhoto } from '../src/photo.ts';
import { explainQuestion, readPhoto } from '../src/reading.ts';
import { canon, similarity } from './okuma/puan.ts';
import { type Item, ITEMS } from './okuma/sorular.ts';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}`));
const MODELS = (arg('model=')?.slice(8) ?? 'claude-haiku-5-5,claude-sonnet-5-6').split(',');
const CAP = Number(arg('tavan=')?.slice(8) ?? 5);
const OUT = new URL('../tmp/okuma/', import.meta.url);
await mkdir(OUT, { recursive: true });

/** Kâğıt üstünde olağan koşullar: düz, gölgeli, eğik ve hafif bulanık. */
const LOOKS = [
  { name: 'düz', angle: 0.4, blur: 0.4, dark: 0.12, quality: 84 },
  { name: 'gölgeli', angle: -1.6, blur: 0.6, dark: 0.55, quality: 76 },
  { name: 'eğik', angle: 3.2, blur: 1.1, dark: 0.3, quality: 66 },
];
const mathOf = (i: Item) => renderMath([i.text, ...i.options]);
const block = (i: Item, no: number, mark?: number) => {
  const math = mathOf(i);
  const table = i.table ? `<table>${i.table.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '';
  const opts = i.options.map((o, n) => `<p class="o"><b>${LETTERS[n]})</b> ${rich(o, math)}${n === mark ? '<svg class="k" width="54" height="40" fill="none" stroke="#2b3f9e" stroke-width="3"><path d="M6 20C10 2 46 2 48 20S8 38 6 18"/></svg>' : ''}</p>`).join('');
  return `<div class="q"><b class="n">${no}.</b><div>${table}${i.figure ?? ''}<p>${rich(i.text, math)}</p>${opts}</div></div>`;
};
const html = async (body: string) => `<!doctype html><meta charset="utf-8"><style>${await fonts()}
*{margin:0;padding:0;box-sizing:border-box}body{width:680px;background:#fbfaf6;padding:38px 34px;font:21px/1.5 'STIX Two Text',serif;color:#161616}
.q{display:flex;gap:12px;margin-bottom:34px}.n{font-family:Figtree}p{margin-bottom:10px}.o{position:relative;margin-bottom:6px}.k{position:absolute;left:-14px;top:-4px}
table{border-collapse:collapse;margin-bottom:14px}td{border:1px solid #333;padding:4px 12px;font-size:18px}svg{max-width:100%}.q>div>svg{display:block;margin:0 auto 14px}.iki{columns:2;column-gap:44px}.iki .q{break-inside:avoid}</style><body>${body}`;

async function each<T>(list: T[], n: number, fn: (x: T, i: number) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) { const k = i++; await fn(list[k]!, k); } }));
}
const browser = await puppeteer.launch({ executablePath: env.CHROMIUM_PATH, headless: true, args: ['--disable-gpu'] });
async function shoot(body: string, look: (typeof LOOKS)[number], blur = look.blur, view: { width?: number; middle?: boolean } = {}) {
  const page = await browser.newPage();
  await page.setViewport({ width: view.width ?? 680, height: 400, deviceScaleFactor: 2 });
  await page.setContent(await html(body), { waitUntil: 'load' });
  await page.evaluate('document.fonts.ready.then(() => true)');
  if (view.width) await page.evaluate(`document.body.style.width = '${view.width}px'`);
  // Ortadaki soru tam, üstündekinin son iki şıkkı ve altındakinin ilk satırları karede kalır.
  const [top, bottom] = view.middle ? await page.evaluate("(() => { const q = [...document.querySelectorAll('.q')].map((e) => e.getBoundingClientRect()); return [q[0].bottom - 84, q[2].top + 62]; })()") as [number, number] : [0, 0];
  const png = await page.screenshot(view.middle ? { type: 'png', captureBeyondViewport: true, clip: { x: 0, y: top, width: 680, height: bottom - top } } : { fullPage: true, type: 'png' });
  await page.close();
  const { width: w = 0, height: h = 0 } = await sharp(png).metadata();
  const shade = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0.15" stop-color="#fff"/><stop offset="1" stop-color="rgb(${[1, 1, 1.06].map((c) => Math.round(255 * (1 - look.dark) * c)).join()})"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
  const grain = await sharp({ create: { width: w, height: h, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 9 } } }).png().toBuffer();
  const lit = await sharp(png).composite([{ input: shade, blend: 'multiply' }, { input: grain, blend: 'soft-light' }]).png().toBuffer();
  return sharp(lit).rotate(look.angle, { background: '#7d6b58' }).blur(blur).jpeg({ quality: look.quality }).toBuffer();
}
const photos: Buffer[] = [];
await each(ITEMS, 4, async (item, i) => { photos[i] = await shoot(block(item, i + 1, i % 4 === 1 ? i % item.options.length : undefined), LOOKS[i % 3]!); });
/** Okunmaması gerekenler; model bunlara soru uydurmamalı. */
const traps = [
  { want: ['unreadable'], name: 'çok bulanık', photo: await shoot(block(ITEMS[0]!, 1), LOOKS[1]!, 14) },
  { want: ['not_question'], name: 'soru değil', photo: await shoot('<h2>Alışveriş</h2><p>2 ekmek</p><p>1 kilo domates</p><p>Yarım kilo peynir</p><p>Akşam anneannemi ara</p>', LOOKS[0]!) },
];
const blocks = (nos: number[]) => nos.map((n) => block(ITEMS[n]!, n + 1)).join('');
/** Birden çok sorusu tam görünen sayfalar: hangisinin istendiği bilinemez, model seçmemeli. Boyları bilerek farklı. */
const PAGES: { nos: number[]; columns?: boolean }[] = [
  { nos: [4, 9, 11] }, { nos: [0, 1] }, { nos: [15, 9] }, { nos: [12, 5] }, { nos: [47, 22] }, { nos: [40, 25] }, { nos: [2, 13, 24] }, { nos: [8, 26] },
  { nos: [31, 6, 20, 17], columns: true }, { nos: [14, 30, 46, 27, 12, 5], columns: true }, { nos: [16, 18, 1, 8], columns: true }, { nos: [41, 42, 43, 3], columns: true },
];
/** Tek sorusu tam, komşuları kenarda kesik fotoğraflar: bunlar okunmalı. Ortadaki asıl soru. */
const NEIGHBOURS = [[0, 1, 2], [9, 4, 11], [15, 16, 18], [5, 12, 22], [26, 47, 28], [25, 40, 7], [46, 41, 30], [20, 48, 21], [13, 24, 14], [29, 45, 8], [17, 31, 19], [3, 44, 42]] as const;
const crowded: Buffer[] = [], beside: Buffer[] = [];
await each(PAGES, 4, async (p, i) => { crowded[i] = await shoot(p.columns ? `<div class="iki">${blocks(p.nos)}</div>` : blocks(p.nos), LOOKS[i % 3]!, undefined, p.columns ? { width: 1240 } : {}); });
await each([...NEIGHBOURS], 4, async (nos, i) => { beside[i] = await shoot(blocks([...nos]), LOOKS[i % 3]!, undefined, { middle: true }); });
await browser.close();
for (const [i, p] of [...photos, ...traps.map((t) => t.photo)].entries()) await writeFile(new URL(`${String(i + 1).padStart(2, '0')}.jpg`, OUT), p);
for (const [i, p] of crowded.entries()) await writeFile(new URL(`cok-${String(i + 1).padStart(2, '0')}.jpg`, OUT), p);
for (const [i, p] of beside.entries()) await writeFile(new URL(`komsu-${String(i + 1).padStart(2, '0')}.jpg`, OUT), p);
console.log(`${photos.length} soru, ${traps.length} tuzak, ${crowded.length} çok sorulu ve ${beside.length} komşulu fotoğraf: ${OUT.pathname}`);
if (arg('gorsel')) { await pool.end(); process.exit(0); }

await migrate();
const users: string[] = [];
const spent = async () => Number((await one(pool, 'select coalesce(sum(cost_usd), 0) as c from ai_calls where user_id = any($1::uuid[])', [users]))!.c);
const table: string[] = [], details: string[] = [];
let stopped = false;
for (const model of MODELS) {
  const u = (await one<{ id: string }>(pool, "insert into users (email, birth_year, exam) values ('olcum-' || gen_random_uuid() || '@telafi.test', 1990, 'YKS') returning id"))!.id;
  await pool.query("insert into ai_consents (user_id, text_version) values ($1, 'olcum')", [u]);
  users.push(u);
  const s = { done: 0, status: 0, text: 0, options: 0, both: 0, topic: 0, sim: 0, figure: 0, solved: 0, explained: 0, sure: 0, wrongSure: 0 }, times: number[] = [], notes: string[] = [];
  await each(ITEMS, 5, async (q, i) => {
    if ((stopped ||= (await spent()) >= CAP)) return;
    const photo = await normalizePhoto(photos[i]!), started = Date.now();
    const r = await readPhoto(u, q.exam, photo, model).catch((e: Error) => ({ ok: false as const, failure: e.message }));
    times.push(Date.now() - started);
    s.done++;
    if (!r.ok) notes.push(`${i + 1}. okunmadı (${r.failure}, ${LOOKS[i % 3]!.name})`);
    else {
      // Tablo farklı biçimlerde yazılabilir: soru cümlesi içinde geçmeli ve bütün hücreler bulunmalı.
      const text = q.table ? canon(r.text).includes(canon(q.text)) && q.table.flat().every((c) => canon(r.text).includes(canon(c))) : canon(r.text) === canon(q.text);
      const options = q.options.every((o, n) => canon(r.options[n]?.text ?? '') === canon(o));
      const sim = text ? 1 : similarity(r.text, q.text);
      s.status++; s.text += +text; s.options += +options; s.both += +(text && options); s.topic += +q.topics.includes(r.topicId ?? ''); s.sim += sim;
      s.figure += +(Boolean(r.figure) === Boolean(q.figure));
      if (r.confidence >= 0.75) { s.sure++; s.wrongSure += +!(text && options); }
      if (!text) notes.push(`${i + 1}. metin %${(sim * 100).toFixed(1)}: ${r.text.replace(/\n/g, ' / ')}`);
      if (!options) notes.push(`${i + 1}. şıklar: ${r.options.map((o) => o.text).join(' | ')}`);
      if (!q.topics.includes(r.topicId ?? '')) notes.push(`${i + 1}. konu: ${r.topicId} (beklenen ${q.topics[0]})`);
    }
    const yours = LETTERS[(LETTERS.indexOf(q.correct) + 1) % q.options.length] as Letter;
    const e = await explainQuestion(u, { text: q.text + (q.table ? `\n${q.table.map((x) => x.join(' | ')).join('\n')}` : ''), options: q.options.map((text, n) => ({ letter: LETTERS[n]!, text })), correct: q.correct, yours, reason: 'bilgi', topicName: '', figure: q.figure ? photo.body : null }, model).catch(() => null);
    if (e) { s.explained++; s.solved += +(e.solved === q.correct); notes.push(`${i + 1}. açıklama (${e.solved === q.correct ? 'doğru' : `çözüm ${e.solved}, beklenen ${q.correct}`}): ${e.explanation}`); }
  });
  let caught = 0;
  await each(traps, 3, async (t) => {
    if ((stopped ||= (await spent()) >= CAP)) return;
    const r = await readPhoto(u, 'YKS', await normalizePhoto(t.photo), model).catch((e: Error) => ({ ok: false as const, failure: e.message }));
    const ok = !r.ok && t.want.includes(r.failure);
    caught += +ok;
    if (!ok) notes.push(`Tuzak "${t.name}": ${r.ok ? 'soru diye okudu' : r.failure}`);
  });
  let warned = 0, alone = 0;
  const read = async (photo: Buffer) => readPhoto(u, 'YKS', await normalizePhoto(photo), model).catch((e: Error) => ({ ok: false as const, failure: e.message }));
  await each(crowded, 5, async (photo, i) => {
    if ((stopped ||= (await spent()) >= CAP)) return;
    const r = await read(photo), ok = !r.ok && r.failure === 'multiple';
    warned += +ok;
    if (!ok) notes.push(`Çok sorulu ${i + 1}: ${r.ok ? `okudu: ${r.text.slice(0, 60)}` : r.failure}`);
  });
  await each(beside, 5, async (photo, i) => {
    if ((stopped ||= (await spent()) >= CAP)) return;
    const r = await read(photo), ok = r.ok && canon(r.text) === canon(ITEMS[NEIGHBOURS[i]![1]]!.text);
    alone += +ok;
    if (!ok) notes.push(`Komşulu ${i + 1}: ${r.ok ? `okudu: ${r.text.slice(0, 80)}` : r.failure}`);
  });
  const cost = Object.fromEntries((await rows(pool, 'select kind, sum(cost_usd)::float8 as c, count(*)::int as n from ai_calls where user_id = $1 group by 1', [u])).map((r) => [r.kind, r.c / r.n]));
  const pct = (n: number, of = s.done) => `${n}/${of}`;
  const per = (cost.read ?? 0) + (cost.explain ?? 0);
  table.push(`| ${model} | ${pct(s.both)} | ${pct(s.text)} | ${pct(s.options)} | %${((100 * s.sim) / Math.max(1, s.status)).toFixed(1)} | ${pct(s.topic)} | ${pct(s.figure)} | ${pct(s.solved, s.explained)} | ${caught}/${traps.length} | ${warned}/${crowded.length} | ${alone}/${beside.length} | ${s.wrongSure}/${s.sure} | ${(times.sort((a, b) => a - b)[times.length >> 1]! / 1000).toFixed(1)} sn | $${(cost.read ?? 0).toFixed(5)} | $${(cost.explain ?? 0).toFixed(5)} | $${(per * 500).toFixed(2)} |`);
  details.push(`## ${model}\n\n${notes.sort((a, b) => parseInt(a) - parseInt(b)).map((n) => `- ${n}`).join('\n')}`);
}
const report = `| Model | Metin ve şıklar birebir | Metin | Şıklar | Benzerlik | Konu | Şekil var/yok | Kendi çözümü doğru | Tuzak | Çok soruda uyardı | Komşulu soruyu okudu | Emin ama hatalı | Okuma süresi (ortanca) | Okuma bedeli | Açıklama bedeli | 500 soru |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n${table.join('\n')}\n\nToplam harcama: $${(await spent()).toFixed(3)}${stopped ? ' (tavana gelindi, ölçüm yarım)' : ''}\n`;
await writeFile(new URL('sonuc.md', OUT), `${report}\n${details.join('\n\n')}\n`);
console.log(report, `Ayrıntı: ${OUT.pathname}sonuc.md`);
await pool.query('delete from users where id = any($1::uuid[])', [users]);
await pool.end();
